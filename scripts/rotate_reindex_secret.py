"""Rotate REINDEX_SECRET + refresh Vercel + GCP scheduler headers (no prints of secret)."""
from __future__ import annotations

import secrets
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENV = ROOT / ".env"


def load_env() -> dict[str, str]:
    out: dict[str, str] = {}
    for ln in ENV.read_text(encoding="utf-8").splitlines():
        if not ln or ln.startswith("#") or "=" not in ln:
            continue
        k, v = ln.split("=", 1)
        out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def write_env(env: dict[str, str], order_lines: list[str]) -> None:
    out: list[str] = []
    seen: set[str] = set()
    for ln in order_lines:
        if not ln or ln.startswith("#") or "=" not in ln:
            out.append(ln)
            continue
        k = ln.split("=", 1)[0].strip()
        if k in env:
            out.append(f"{k}={env[k]}")
            seen.add(k)
        else:
            out.append(ln)
    for k, v in env.items():
        if k not in seen:
            out.append(f"{k}={v}")
    ENV.write_text("\n".join(out).rstrip() + "\n", encoding="utf-8")


def main() -> int:
    raw_lines = ENV.read_text(encoding="utf-8").splitlines()
    env = load_env()
    new_secret = secrets.token_urlsafe(32)
    env["REINDEX_SECRET"] = new_secret
    if "CRON_SECRET" in env:
        env["CRON_SECRET"] = new_secret
    write_env(env, raw_lines)
    print("rotated REINDEX_SECRET in .env")

    server = ROOT / "server"
    for target in ("production", "preview"):
        r = subprocess.run(
            f'npx vercel env add REINDEX_SECRET {target} --force --sensitive --yes --value "{new_secret}"',
            cwd=server,
            shell=True,
            capture_output=True,
            text=True,
        )
        print(f"vercel REINDEX_SECRET {target}", "OK" if r.returncode == 0 else "FAIL")

    project = env.get("GOOGLE_CLOUD_PROJECT") or "covenant-502517"
    region = "us-central1"
    headers = f"Authorization=Bearer {new_secret},X-Reindex-Secret={new_secret}"
    for job, uri in [
        ("gateway-reindex-1m", "https://gateway-x402.vercel.app/admin/reindex"),
        ("gateway-heartbeat-5m", "https://gateway-x402.vercel.app/admin/heartbeat"),
    ]:
        # update headers via delete+create for reliability
        subprocess.run(
            f"gcloud scheduler jobs delete {job} --location={region} --project={project} --quiet",
            shell=True,
            check=False,
            capture_output=True,
            text=True,
        )
        schedule = "* * * * *" if "reindex" in job else "*/5 * * * *"
        r = subprocess.run(
            "gcloud scheduler jobs create http "
            f"{job} --project={project} --location={region} "
            f'--schedule="{schedule}" --time-zone=UTC '
            f"--uri={uri} --http-method=GET "
            f'--headers="{headers}" --attempt-deadline=60s '
            f'--description="{job}"',
            shell=True,
            capture_output=True,
            text=True,
        )
        # scrub secret from any accidental stderr
        err = (r.stderr or "").replace(new_secret, "[redacted]")
        print(f"gcloud {job}", "OK" if r.returncode == 0 else f"FAIL {err[-200:]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
