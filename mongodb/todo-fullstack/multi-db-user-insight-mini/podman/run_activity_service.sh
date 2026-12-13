#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR=$(cd "$(dirname "$0")"/.. && pwd)
cd "$ROOT_DIR/services/activity_service"

IMAGE=activity-service:latest

podman build -t $IMAGE .

podman run --rm -it \
  --name activity-service \
  -p 8001:8001 \
  -e MONGO_URL="${MONGO_URL:-mongodb://localhost:27017}" \
  -e MONGO_DB="${MONGO_DB:-activity_db}" \
  $IMAGE
