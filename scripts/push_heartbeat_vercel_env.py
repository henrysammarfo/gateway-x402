"""Push HEARTBEAT + SCOUT env to Vercel without printing secrets."""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENV = ROOT / ".env"


def load_env() -> dict[str, str]:
    out: dict[str, str] = {}
    if not ENV.exists():
        return out
    for ln in ENV.read_text(encoding="utf-8").splitlines():
        if not ln or ln.startswith("#") or "=" not in ln:
            continue
        k, v = ln.split("=", 1)
        out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def main() -> int:
    env = load_env()
    pairs = [
        ("HEARTBEAT_ENABLED", "1"),
        ("HEARTBEAT_SETTLES", "2"),
        ("HEARTBEAT_EVERY_MINUTES", "5"),
    ]
    if env.get("SCOUT_WALLET_MNEMONIC"):
        pairs.append(("SCOUT_WALLET_MNEMONIC", env["SCOUT_WALLET_MNEMONIC"]))
    if env.get("SCOUT_WALLET_ADDRESS"):
        pairs.append(("SCOUT_WALLET_ADDRESS", env["SCOUT_WALLET_ADDRESS"]))

    server = ROOT / "server"
    for name, val in pairs:
        for target in ("production", "preview"):
            r = subprocess.run(
                [
                    "npx",
                    "vercel",
                    "env",
                    "add",
                    name,
                    target,
                    "--force",
                    "--sensitive",
                    "--yes",
                    "--value",
                    val,
                ],
                cwd=server,
                capture_output=True,
                text=True,
                shell=True,
            )
            tail = ((r.stderr or "") + (r.stdout or ""))[-160:].replace("\n", " ")
            print(f"{name} {target} {'OK' if r.returncode == 0 else 'FAIL'} {tail}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
