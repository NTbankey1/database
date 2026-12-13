#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR=$(cd "$(dirname "$0")"/.. && pwd)
cd "$ROOT_DIR/services/user_service"

IMAGE=user-service:latest

podman build -t $IMAGE .

# network and mysql assumed available as hostname 'localhost' or container 'mysql'
podman run --rm -it \
  --name user-service \
  -p 8000:8000 \
  -e MYSQL_URL="${MYSQL_URL:-mysql+pymysql://root:password@localhost:3306/users_db}" \
  $IMAGE
