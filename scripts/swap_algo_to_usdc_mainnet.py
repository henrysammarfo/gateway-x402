"""
Mainnet: opt into USDC ASA 31566704, then Tinyman v2 swap ALGO -> USDC.

Reads mnemonics from repo-root .env (GATEWAY_WALLET_*, BUYER_WALLET_*).
Leaves a fee reserve in ALGO so wallets stay usable.

Usage:
  python scripts/swap_algo_to_usdc_mainnet.py --watch
  python scripts/swap_algo_to_usdc_mainnet.py --once
  python scripts/swap_algo_to_usdc_mainnet.py --once --roles buyer
"""
from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.request
from pathlib import Path

from algosdk import account, mnemonic, transaction
from algosdk.v2client import algod
from tinyman.v2.client import TinymanV2MainnetClient

ROOT = Path(__file__).resolve().parents[1]
ENV_PATH = ROOT / ".env"

ALGOD_URL = "https://mainnet-api.algonode.cloud"
USDC_ASA = 31566704
# Keep enough for min-balance + ASA slot + several txs
RESERVE_MICRO = 2_500_000  # 2.5 ALGO
MIN_SWAP_MICRO = 500_000  # don't bother swapping dust
SLIPPAGE = 0.02

ROLES = {
    "merchant": ("GATEWAY_WALLET_ADDRESS", "GATEWAY_WALLET_MNEMONIC"),
    "buyer": ("BUYER_WALLET_ADDRESS", "BUYER_WALLET_MNEMONIC"),
}


def load_env(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    for ln in path.read_text(encoding="utf-8").splitlines():
        ln = ln.strip()
        if not ln or ln.startswith("#") or "=" not in ln:
            continue
        k, v = ln.split("=", 1)
        env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def account_info(addr: str) -> dict:
    with urllib.request.urlopen(f"{ALGOD_URL}/v2/accounts/{addr}", timeout=30) as r:
        return json.load(r)


def opted_in(info: dict, asa: int) -> bool:
    return any(a.get("asset-id") == asa for a in (info.get("assets") or []))


def usdc_balance(info: dict, asa: int) -> int:
    for a in info.get("assets") or []:
        if a.get("asset-id") == asa:
            return int(a.get("amount") or 0)
    return 0


def opt_in_usdc(client: algod.AlgodClient, address: str, sk: bytes) -> str | None:
    info = client.account_info(address)
    if opted_in(info, USDC_ASA):
        return None
    if int(info.get("amount") or 0) < 200_000:
        raise RuntimeError(f"{address} needs ALGO before USDC opt-in")
    sp = client.suggested_params()
    txn = transaction.AssetTransferTxn(
        sender=address, sp=sp, receiver=address, amt=0, index=USDC_ASA
    )
    txid = client.send_transaction(txn.sign(sk))
    transaction.wait_for_confirmation(client, txid, 6)
    return txid


def swap_algo_to_usdc(
    algod_client: algod.AlgodClient, address: str, sk: bytes, amount_in_micro: int
) -> dict:
    tm = TinymanV2MainnetClient(algod_client=algod_client, user_address=address)
    algo = tm.fetch_asset(0)
    usdc = tm.fetch_asset(USDC_ASA)
    pool = tm.fetch_pool(algo, usdc)
    quote = pool.fetch_fixed_input_swap_quote(
        amount_in=algo(amount_in_micro), slippage=SLIPPAGE
    )
    txn_group = pool.prepare_swap_transactions_from_quote(quote=quote)
    txn_group.sign_with_private_key(address, sk)
    result = tm.submit(txn_group, wait=True)
    return {
        "group": getattr(txn_group, "id", None),
        "amount_in_algo": amount_in_micro / 1e6,
        "quote_out_usdc": float(quote.amount_out.amount) / (10 ** usdc.decimals),
        "result": result,
    }


def process_role(role: str, env: dict[str, str], dry_run: bool) -> bool:
    addr_key, mn_key = ROLES[role]
    mn = env.get(mn_key) or ""
    if not mn:
        print(f"[{role}] missing {mn_key}", file=sys.stderr)
        return False
    sk = mnemonic.to_private_key(mn)
    address = account.address_from_private_key(sk)
    expected = env.get(addr_key)
    if expected and expected != address:
        print(f"[{role}] address mismatch env vs mnemonic", file=sys.stderr)
        return False

    info = account_info(address)
    algo = int(info.get("amount") or 0)
    usdc = usdc_balance(info, USDC_ASA)
    print(
        f"[{role}] {address[:8]}… algo={algo/1e6:.6f} usdc={usdc/1e6:.6f} "
        f"opted={opted_in(info, USDC_ASA)}"
    )

    if algo < RESERVE_MICRO + MIN_SWAP_MICRO:
        print(f"[{role}] waiting — need >{(RESERVE_MICRO+MIN_SWAP_MICRO)/1e6:.2f} ALGO")
        return False

    swap_amt = algo - RESERVE_MICRO
    if dry_run:
        print(f"[{role}] dry-run would opt-in + swap {swap_amt/1e6:.6f} ALGO -> USDC")
        return True

    client = algod.AlgodClient("", ALGOD_URL)
    opt_txid = opt_in_usdc(client, address, sk)
    if opt_txid:
        print(f"[{role}] USDC opt-in tx {opt_txid}")
    else:
        print(f"[{role}] already opted into {USDC_ASA}")

    # refresh balance after opt-in fee
    info = account_info(address)
    algo = int(info.get("amount") or 0)
    swap_amt = algo - RESERVE_MICRO
    if swap_amt < MIN_SWAP_MICRO:
        print(f"[{role}] after opt-in, not enough ALGO left to swap")
        return False

    out = swap_algo_to_usdc(client, address, sk, swap_amt)
    print(
        f"[{role}] swapped {out['amount_in_algo']:.6f} ALGO -> "
        f"~{out['quote_out_usdc']:.6f} USDC group={out['group']}"
    )
    info = account_info(address)
    print(
        f"[{role}] final algo={int(info.get('amount') or 0)/1e6:.6f} "
        f"usdc={usdc_balance(info, USDC_ASA)/1e6:.6f}"
    )
    return True


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--once", action="store_true", help="single pass")
    parser.add_argument("--watch", action="store_true", help="poll until both done")
    parser.add_argument("--interval", type=int, default=20)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument(
        "--roles",
        nargs="+",
        choices=list(ROLES),
        default=["merchant", "buyer"],
    )
    args = parser.parse_args()
    if not args.once and not args.watch:
        args.watch = True

    if not ENV_PATH.exists():
        print(f"Missing {ENV_PATH}", file=sys.stderr)
        return 1
    env = load_env(ENV_PATH)

    done: set[str] = set()
    while True:
        for role in args.roles:
            if role in done:
                continue
            try:
                if process_role(role, env, args.dry_run):
                    done.add(role)
            except Exception as e:
                print(f"[{role}] FAIL: {e}", file=sys.stderr)

        if done.issuperset(args.roles):
            print("All roles ready.")
            return 0
        if args.once:
            print("Not all roles ready yet.")
            return 2
        print(f"Watching… {len(done)}/{len(args.roles)} done; sleep {args.interval}s")
        time.sleep(args.interval)


if __name__ == "__main__":
    raise SystemExit(main())
