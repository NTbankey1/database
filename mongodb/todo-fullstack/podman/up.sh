#!/usr/bin/env sh
set -euo pipefail
SCRIPT_DIR=""$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)""
cd "$SCRIPT_DIR"

podman-compose -f podman-compose.yml up -d
