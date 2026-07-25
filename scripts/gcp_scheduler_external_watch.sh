#!/usr/bin/env bash
# GCP Cloud Scheduler → GATEWAY /admin/external-watch every 10 minutes.
# Warms pull surfaces + reports external SLA. NEVER self-pays.
#
# Usage:
#   export REINDEX_SECRET=...
#   export GATEWAY_PUBLIC_URL=https://gateway-x402.vercel.app
#   bash scripts/gcp_scheduler_external_watch.sh

set -euo pipefail

PROJECT="${GOOGLE_CLOUD_PROJECT:-$(gcloud config get-value project 2>/dev/null)}"
REGION="${GCP_SCHEDULER_REGION:-us-central1}"
JOB_NAME="${GCP_EXTERNAL_WATCH_JOB:-gateway-external-watch-10m}"
URL="${GATEWAY_PUBLIC_URL:-https://gateway-x402.vercel.app}/admin/external-watch"
SECRET="${REINDEX_SECRET:?REINDEX_SECRET required}"

gcloud services enable cloudscheduler.googleapis.com --project="$PROJECT"
gcloud scheduler jobs delete "$JOB_NAME" --location="$REGION" --project="$PROJECT" --quiet 2>/dev/null || true

gcloud scheduler jobs create http "$JOB_NAME" \
  --project="$PROJECT" \
  --location="$REGION" \
  --schedule="*/10 * * * *" \
  --time-zone="UTC" \
  --uri="$URL" \
  --http-method=GET \
  --headers="Authorization=Bearer ${SECRET},X-Reindex-Secret=${SECRET}" \
  --attempt-deadline=60s \
  --description="GATEWAY external-always watch — warm pull + SLA (no self-pay)"

echo "Created ${JOB_NAME} → ${URL}"
gcloud scheduler jobs describe "$JOB_NAME" --location="$REGION" --project="$PROJECT" \
  --format="yaml(name,schedule,state,httpTarget.uri)"
