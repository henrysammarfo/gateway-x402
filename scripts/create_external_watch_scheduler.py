"""Create GCP external-watch Scheduler job (no secret prints)."""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load_env() -> dict[str, str]:
    out: dict[str, str] = {}
    for ln in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
        if not ln or ln.startswith("#") or "=" not in ln:
            continue
        k, v = ln.split("=", 1)
        out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def main() -> int:
    env = load_env()
    secret = env.get("REINDEX_SECRET") or env.get("CRON_SECRET")
    if not secret:
        print("REINDEX_SECRET missing", file=sys.stderr)
        return 1
    project = env.get("GOOGLE_CLOUD_PROJECT") or "covenant-502517"
    region = "us-central1"
    job = "gateway-external-watch-10m"
    url = "https://gateway-x402.vercel.app/admin/external-watch"
    headers = f"Authorization=Bearer {secret},X-Reindex-Secret={secret}"

    subprocess.run(
        f"gcloud scheduler jobs delete {job} --location={region} --project={project} --quiet",
        shell=True,
        check=False,
        capture_output=True,
        text=True,
    )
    r = subprocess.run(
        "gcloud scheduler jobs create http "
        f"{job} --project={project} --location={region} "
        '--schedule="*/10 * * * *" --time-zone=UTC '
        f"--uri={url} --http-method=GET "
        f'--headers="{headers}" --attempt-deadline=60s '
        '--description="GATEWAY external-always watch (no self-pay)"',
        shell=True,
        capture_output=True,
        text=True,
    )
    out = ((r.stdout or "") + (r.stderr or "")).replace(secret, "[redacted]")
    print(out[-400:])
    print("OK" if r.returncode == 0 else "FAIL", job)
    return r.returncode


if __name__ == "__main__":
    raise SystemExit(main())
