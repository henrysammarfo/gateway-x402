"""
Create buyer2 wallet for parallel testnet settles (gitignored secrets).
Does NOT print mnemonic to stdout by default — writes secrets only.

Usage:
  python scripts/create_buyer2.py
"""
from __future__ import annotations

import json
from pathlib import Path

from algosdk import account, mnemonic

ROOT = Path(__file__).resolve().parents[1]
SECRETS = ROOT / "secrets"
WALLETS_JSON = SECRETS / "gateway-wallets.json"
WALLETS_ENV = SECRETS / "gateway-wallets.env"


def main() -> int:
    SECRETS.mkdir(exist_ok=True)
    data = {"wallets": {}}
    if WALLETS_JSON.exists():
        data = json.loads(WALLETS_JSON.read_text(encoding="utf-8"))

    if data.get("wallets", {}).get("buyer2", {}).get("address"):
        addr = data["wallets"]["buyer2"]["address"]
        print(f"buyer2 already exists: {addr}")
        print("Fund testnet ALGO + USDC, then: python scripts/optin_usdc.py --network testnet --role buyer2")
        return 0

    priv, addr = account.generate_account()
    mn = mnemonic.from_private_key(priv)
    data.setdefault("wallets", {})["buyer2"] = {
        "address": addr,
        "mnemonic": mn,
        "role": "buyer2",
    }
    WALLETS_JSON.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")

    env_lines = []
    if WALLETS_ENV.exists():
        env_lines = WALLETS_ENV.read_text(encoding="utf-8").splitlines()
    # strip old buyer2 lines
    env_lines = [ln for ln in env_lines if not ln.startswith("BUYER2_WALLET_")]
    env_lines += [
        f"BUYER2_WALLET_ADDRESS={addr}",
        f"BUYER2_WALLET_MNEMONIC={mn}",
    ]
    WALLETS_ENV.write_text("\n".join(env_lines).rstrip() + "\n", encoding="utf-8")

    print("Created buyer2")
    print(f"ADDRESS={addr}")
    print("Mnemonic written to secrets/gateway-wallets.json + .env (gitignored)")
    print("1) Fund ALGO: https://lora.algokit.io/testnet/fund")
    print("2) Opt-in USDC: python scripts/optin_usdc.py --network testnet --role buyer2")
    print("3) Fund USDC: https://faucet.circle.com/ -> Algorand Testnet")
    print("4) Add BUYER2_WALLET_MNEMONIC to local .env for parallel soak")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
