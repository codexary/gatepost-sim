#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
case ${1:-} in
  controls)
    [[ ! -e .venue-state ]] || { echo 'Stop the active venue first' >&2; exit 1; }
    cleanup() { if [[ -e .venue-state ]]; then scripts/venue.sh down; fi; }
    trap cleanup EXIT
    scripts/venue.sh up --gatepost "${GATEPOST_DIR:-../gatepost}" --ref "${GATEPOST_REF:-main}" --mode devices
    node scripts/real-controls.mjs
    cleanup
    remaining=$(docker ps -a --filter label=com.docker.compose.project=gatepost-sim-devices --format '{{.Names}}')
    [[ -z $remaining ]] || { echo "Compose containers remain: $remaining" >&2; exit 1; }
    ;;
  gate3-stopped) pnpm exec playwright test e2e/real-gate3-stopped.spec.ts ;;
  offline-double-admission) pnpm exec playwright test e2e/real-offline-double-admission.spec.ts ;;
  *) echo 'Usage: e2e-gatepost.sh controls|gate3-stopped|offline-double-admission' >&2; exit 2 ;;
esac
