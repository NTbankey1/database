#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR=$(cd "$(dirname "$0")"/.. && pwd)
cd "$ROOT_DIR/services/analytics_service"

IMAGE=analytics-service:latest

podman build -t $IMAGE .

podman run --rm -it \
  --name analytics-service \
  -p 8002:8002 \
  -e POSTGRES_URL="${POSTGRES_URL:-postgresql+asyncpg://postgres:password@localhost:5432/analytics_db}" \
  $IMAGE
