#!/bin/bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
if [ "$#" -eq 0 ]; then
  echo "Usage: $0 mac|pkg|win|linux|deb|rpm|snap [--arch=x64|arm64] [--release]" >&2
  exit 1
fi
TARGET="$1"
shift
exec node "$ROOT_DIR/scripts/build-electron.js" "--target=$TARGET" "$@"
