#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
case ${1:-} in
  gate3-stopped) pnpm exec playwright test e2e/real-gate3-stopped.spec.ts ;;
  *) echo 'Usage: e2e-gatepost.sh gate3-stopped (with the corresponding venue running)' >&2; exit 2 ;;
esac
