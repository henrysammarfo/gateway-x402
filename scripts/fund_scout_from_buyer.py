"""
Fund scout from buyer wallet (testnet ALGO + USDC) so agent identity can settle GATEWAY.
Does NOT print mnemonics.

Usage:
  python scripts/fund_scout_from_buyer.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from algosdk import mnemonic, transaction
from algosdk.v2client import algod

ROOT = Path(__file__).resolve().parents[1]
WALLETS = ROOT / "secrets" / "gateway-wallets.json"
ALGOD = "https://testnet-api.algonode.cloud"
USDC = 10458941


def main() -> int:
    if not WALLETS.exists():
        print("Missing secrets/gateway-wallets.json", file=sys.stderr)
        return 1
    data = json.loads(WALLETS.read_text(encoding="utf-8"))
    buyer = data["wallets"].get("buyer") or data["wallets"].get("buyer1")
    scout = data["wallets"].get("scout")
    # fallback roles
    if not buyer:
        for k, v in data.get("wallets", {}).items():
            if "buyer" in k and "buyer2" not in k:
                buyer = v
                break
    if not buyer or not scout:
        print("Need buyer + scout in gateway-wallets.json", file=sys.stderr)
        print("Keys:", list(data.get("wallets", {}).keys()), file=sys.stderr)
        return 1

    client = algod.AlgodClient("", ALGOD)
    b_addr, b_mn = buyer["address"], buyer["mnemonic"]
    s_addr, s_mn = scout["address"], scout["mnemonic"]
    b_sk = mnemonic.to_private_key(b_mn)
    s_sk = mnemonic.to_private_key(s_mn)

    b_info = client.account_info(b_addr)
    print(f"buyer {b_addr[:8]}… algo={b_info['amount']} assets={[a['asset-id'] for a in b_info.get('assets',[])]}")
    print(f"scout {s_addr}")

    # 1) Send ALGO only if scout is thin
    s0 = client.account_info(s_addr)
    if int(s0.get("amount") or 0) < 400_000:
        sp = client.suggested_params()
        pay = transaction.PaymentTxn(sender=b_addr, sp=sp, receiver=s_addr, amt=500_000)  # 0.5 ALGO
        txid = client.send_transaction(pay.sign(b_sk))
        transaction.wait_for_confirmation(client, txid, 6)
        print("ALGO fund", txid)
    else:
        print("ALGO already funded")

    # 2) Scout opt-in USDC
    s_info = client.account_info(s_addr)
    opted = any(a.get("asset-id") == USDC for a in s_info.get("assets", []))
    if not opted:
        sp = client.suggested_params()
        opt = transaction.AssetTransferTxn(
            sender=s_addr, sp=sp, receiver=s_addr, amt=0, index=USDC
        )
        txid = client.send_transaction(opt.sign(s_sk))
        transaction.wait_for_confirmation(client, txid, 6)
        print("USDC opt-in", txid)
    else:
        print("USDC already opted in")

    # 3) Fund USDC — default 0.25 for volume lattice (override: --usdc 0.25)
    usdc_amt = 250_000
    for i, arg in enumerate(sys.argv[1:], 1):
        if arg == "--usdc" and i < len(sys.argv) - 1:
            usdc_amt = int(float(sys.argv[i + 1]) * 1_000_000)
    sp = client.suggested_params()
    axfer = transaction.AssetTransferTxn(
        sender=b_addr, sp=sp, receiver=s_addr, amt=usdc_amt, index=USDC
    )
    txid = client.send_transaction(axfer.sign(b_sk))
    transaction.wait_for_confirmation(client, txid, 6)
    print("USDC fund", txid, f"{usdc_amt / 1e6} USDC")

    s_info = client.account_info(s_addr)
    usdc = next((a for a in s_info.get("assets", []) if a.get("asset-id") == USDC), None)
    print(f"scout ready algo={s_info['amount']} usdc={usdc}")
    print("Next: cd server && npm run drive:volume")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
