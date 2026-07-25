#!/usr/bin/env bash
# GCP Cloud Scheduler → GATEWAY /admin/heartbeat every 5 minutes.
# Guarantees paid Exact AVM settles while GATEWAY is up (wallet must stay funded).
#
# Math (defaults): 2 settles × 12 ticks/hour × 24h ≈ 576 settles/day (~0.6–1.2 USDC
# depending on discover/diff/probe mix). Override HEARTBEAT_SETTLES / schedule as needed.
#
# Usage:
#   export REINDEX_SECRET=...   # same as Vercel
#   export GATEWAY_PUBLIC_URL=https://gateway-x402.vercel.app
#   bash scripts/gcp_scheduler_heartbeat.sh
#
# Project default: covenant-502517

set -euo pipefail

PROJECT="${GOOGLE_CLOUD_PROJECT:-$(gcloud config get-value project 2>/dev/null)}"
REGION="${GCP_SCHEDULER_REGION:-us-central1}"
JOB_NAME="${GCP_HEARTBEAT_JOB:-gateway-heartbeat-5m}"
EVERY_MIN="${HEARTBEAT_EVERY_MINUTES:-5}"
URL="${GATEWAY_PUBLIC_URL:-https://gateway-x402.vercel.app}/admin/heartbeat"
SECRET="${REINDEX_SECRET:?REINDEX_SECRET required}"

echo "Enabling Cloud Scheduler API on ${PROJECT}…"
gcloud services enable cloudscheduler.googleapis.com --project="$PROJECT"

gcloud scheduler jobs delete "$JOB_NAME" --location="$REGION" --project="$PROJECT" --quiet 2>/dev/null || true

gcloud scheduler jobs create http "$JOB_NAME" \
  --project="$PROJECT" \
  --location="$REGION" \
  --schedule="*/${EVERY_MIN} * * * *" \
  --time-zone="UTC" \
  --uri="$URL" \
  --http-method=GET \
  --headers="Authorization=Bearer ${SECRET},X-Reindex-Secret=${SECRET}" \
  --attempt-deadline=60s \
  --description="GATEWAY guaranteed Exact settles every ${EVERY_MIN}m (testnet Zeus)"

echo "Created ${JOB_NAME} → ${URL} every ${EVERY_MIN}m"
gcloud scheduler jobs describe "$JOB_NAME" --location="$REGION" --project="$PROJECT"
echo "Manual fire: gcloud scheduler jobs run ${JOB_NAME} --location=${REGION} --project=${PROJECT}"
