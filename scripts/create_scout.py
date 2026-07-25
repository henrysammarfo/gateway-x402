"""
Create SCOUT wallet — public agent identity for organic gravity.
NOT a soak wallet. Used by Agentverse / OpenClaw agent path.

Usage:
  python scripts/create_scout.py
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
    data: dict = {"wallets": {}}
    if WALLETS_JSON.exists():
        data = json.loads(WALLETS_JSON.read_text(encoding="utf-8"))

    if data.get("wallets", {}).get("scout", {}).get("address"):
        addr = data["wallets"]["scout"]["address"]
        print(f"scout already exists: {addr}")
        print("Fund ALGO+USDC then: python scripts/optin_usdc.py --network testnet --role scout")
        print("Then: cd server && SCOUT_WALLET_MNEMONIC=... npm run drive:organic")
        return 0

    priv, addr = account.generate_account()
    mn = mnemonic.from_private_key(priv)
    data.setdefault("wallets", {})["scout"] = {
        "address": addr,
        "mnemonic": mn,
        "role": "scout",
        "note": "Public agent identity — NOT soak. Pays GATEWAY for organic gravity.",
    }
    WALLETS_JSON.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")

    env_lines: list[str] = []
    if WALLETS_ENV.exists():
        env_lines = WALLETS_ENV.read_text(encoding="utf-8").splitlines()
    env_lines = [ln for ln in env_lines if not ln.startswith("SCOUT_WALLET_")]
    env_lines += [
        f"SCOUT_WALLET_ADDRESS={addr}",
        f"SCOUT_WALLET_MNEMONIC={mn}",
    ]
    WALLETS_ENV.write_text("\n".join(env_lines).rstrip() + "\n", encoding="utf-8")

    print("Created scout (agent identity — not soak)")
    print(f"ADDRESS={addr}")
    print("Mnemonic in secrets/ only (gitignored). Append SCOUT_WALLET_* to .env for drive:organic.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
