#!/usr/bin/env bash
# Create GCP Cloud Scheduler job → GATEWAY /admin/reindex every 1 minute.
# Floor: Cloud Scheduler minimum is 1 minute (not 5s).
# For ~5s loops you'd need a always-on Cloud Run ticker (costlier) — ask if needed.
#
# Usage (PowerShell/bash from repo root):
#   export REINDEX_SECRET=...   # from .env
#   export GATEWAY_PUBLIC_URL=https://gateway-x402.vercel.app
#   bash scripts/gcp_scheduler_reindex.sh
#
# Project default: covenant-502517 (gcloud config)

set -euo pipefail

PROJECT="${GOOGLE_CLOUD_PROJECT:-$(gcloud config get-value project 2>/dev/null)}"
REGION="${GCP_SCHEDULER_REGION:-us-central1}"
JOB_NAME="${GCP_REINDEX_JOB:-gateway-reindex-1m}"
URL="${GATEWAY_PUBLIC_URL:-https://gateway-x402.vercel.app}/admin/reindex"
SECRET="${REINDEX_SECRET:?REINDEX_SECRET required}"

echo "Enabling Cloud Scheduler API on ${PROJECT}…"
gcloud services enable cloudscheduler.googleapis.com --project="$PROJECT"

# Delete existing job if present (idempotent recreate)
gcloud scheduler jobs delete "$JOB_NAME" --location="$REGION" --project="$PROJECT" --quiet 2>/dev/null || true

gcloud scheduler jobs create http "$JOB_NAME" \
  --project="$PROJECT" \
  --location="$REGION" \
  --schedule="* * * * *" \
  --time-zone="UTC" \
  --uri="$URL" \
  --http-method=GET \
  --headers="Authorization=Bearer ${SECRET},X-Reindex-Secret=${SECRET}" \
  --attempt-deadline=60s \
  --description="GATEWAY catalog reindex every 60s (x402 challenge)"

echo "Created ${JOB_NAME} → ${URL} every 60s"
gcloud scheduler jobs describe "$JOB_NAME" --location="$REGION" --project="$PROJECT"
