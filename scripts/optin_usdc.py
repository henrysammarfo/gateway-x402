"""
Opt merchant + buyer into USDC ASA on the chosen network.
Requires ALGO already in each wallet (testnet faucet or mainnet fund).

Usage:
  python scripts/optin_usdc.py --network testnet
  python scripts/optin_usdc.py --network mainnet

Reads secrets/gateway-wallets.json (gitignored).
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from algosdk import mnemonic, transaction
from algosdk.v2client import algod

ROOT = Path(__file__).resolve().parents[1]
WALLETS = ROOT / "secrets" / "gateway-wallets.json"

NETWORKS = {
    "testnet": {
        "algod": "https://testnet-api.algonode.cloud",
        "asa": 10458941,
        "explorer": "https://lora.algokit.io/testnet/transaction/",
    },
    "mainnet": {
        "algod": "https://mainnet-api.algonode.cloud",
        "asa": 31566704,
        "explorer": "https://lora.algokit.io/mainnet/transaction/",
    },
}


def opt_in(client: algod.AlgodClient, address: str, mn: str, asa: int) -> str:
    sk = mnemonic.to_private_key(mn)
    info = client.account_info(address)
    if info["amount"] < 200_000:
        raise RuntimeError(
            f"{address} has insufficient ALGO ({info['amount']} microAlgos). "
            "Fund faucet/mainnet first, then re-run."
        )
    for asset in info.get("assets", []):
        if asset.get("asset-id") == asa:
            return f"ALREADY_OPTED_IN:{asa}"

    sp = client.suggested_params()
    txn = transaction.AssetTransferTxn(
        sender=address,
        sp=sp,
        receiver=address,
        amt=0,
        index=asa,
    )
    signed = txn.sign(sk)
    txid = client.send_transaction(signed)
    transaction.wait_for_confirmation(client, txid, 4)
    return txid


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--network", choices=("testnet", "mainnet"), default="testnet")
    parser.add_argument(
        "--role",
        action="append",
        dest="roles",
        help="wallet role(s) to opt-in (default: merchant,buyer). e.g. --role buyer2",
    )
    args = parser.parse_args()

    if not WALLETS.exists():
        print("Missing secrets/gateway-wallets.json — generate wallets first.", file=sys.stderr)
        return 1

    data = json.loads(WALLETS.read_text(encoding="utf-8"))
    cfg = NETWORKS[args.network]
    client = algod.AlgodClient("", cfg["algod"])
    asa = cfg["asa"]
    roles = args.roles or ["merchant", "buyer"]

    for role in roles:
        w = data.get("wallets", {}).get(role)
        if not w:
            print(f"Missing wallet role '{role}' in secrets/gateway-wallets.json", file=sys.stderr)
            return 1
        print(f"[{args.network}] opt-in {role} {w['address']} -> ASA {asa}")
        try:
            result = opt_in(client, w["address"], w["mnemonic"], asa)
            if result.startswith("ALREADY"):
                print(f"  OK {result}")
            else:
                print(f"  TX {result}")
                print(f"  {cfg['explorer']}{result}")
        except Exception as e:
            print(f"  FAIL: {e}", file=sys.stderr)
            return 1

    print("Done.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
