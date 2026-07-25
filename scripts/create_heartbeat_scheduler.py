"""Create GCP Cloud Scheduler job for GATEWAY heartbeat (no secret prints)."""
from __future__ import annotations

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


def main() -> int:
    env = load_env()
    secret = env.get("REINDEX_SECRET") or env.get("CRON_SECRET")
    if not secret:
        print("REINDEX_SECRET missing", file=sys.stderr)
        return 1
    project = env.get("GOOGLE_CLOUD_PROJECT") or "covenant-502517"
    region = "us-central1"
    job = "gateway-heartbeat-5m"
    url = "https://gateway-x402.vercel.app/admin/heartbeat"
    headers = f"Authorization=Bearer {secret},X-Reindex-Secret={secret}"

    subprocess.run(
        f'gcloud scheduler jobs delete {job} --location={region} --project={project} --quiet',
        shell=True,
        check=False,
    )
    r = subprocess.run(
        "gcloud scheduler jobs create http "
        f"{job} --project={project} --location={region} "
        '--schedule="*/5 * * * *" --time-zone=UTC '
        f'--uri={url} --http-method=GET '
        f'--headers="Authorization=Bearer {secret},X-Reindex-Secret={secret}" '
        '--attempt-deadline=60s '
        '--description="GATEWAY guaranteed Exact settles every 5m (testnet Zeus)"',
        shell=True,
        capture_output=True,
        text=True,
    )
    print((r.stdout or "")[-200:].replace(secret, "[redacted]"))
    err = (r.stderr or "").replace(secret, "[redacted]")
    if err.strip():
        print(err[-300:], file=sys.stderr)
    if r.returncode != 0:
        return r.returncode
    d = subprocess.run(
        f"gcloud scheduler jobs describe {job} --location={region} --project={project} "
        '--format="yaml(name,schedule,state,httpTarget.uri)"',
        shell=True,
        capture_output=True,
        text=True,
    )
    print((d.stdout or "").replace(secret, "[redacted]"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
