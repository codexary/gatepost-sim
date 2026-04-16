#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
case ${1:-} in
  controls)
    [[ ! -e .venue-state ]] || { echo 'Stop the active venue first' >&2; exit 1; }
    cleanup() { if [[ -e .venue-state ]]; then scripts/venue.sh down; fi; }
    trap cleanup EXIT
    scripts/venue.sh up --gatepost "${GATEPOST_DIR:-../gatepost}" --ref "${GATEPOST_REF:?Set GATEPOST_REF to a revision with the hub client}" --mode devices
    node scripts/real-controls.mjs
    cleanup
    remaining=$(docker ps -a --filter label=com.docker.compose.project=gatepost-sim-devices --format '{{.Names}}')
    [[ -z $remaining ]] || { echo "Compose containers remain: $remaining" >&2; exit 1; }
    ;;
  gate3-stopped) pnpm exec playwright test e2e/real-gate3-stopped.spec.ts ;;
  double-admission-before-fix) ADMISSION_SCENARIO=before-fix pnpm exec playwright test e2e/real-double-admission.spec.ts ;;
  double-admission-fixed) ADMISSION_SCENARIO=fixed pnpm exec playwright test e2e/real-double-admission.spec.ts ;;
  offline-double-admission) pnpm exec playwright test e2e/real-offline-double-admission.spec.ts ;;
  *) echo 'Usage: e2e-gatepost.sh controls|gate3-stopped|double-admission-before-fix|double-admission-fixed|offline-double-admission' >&2; exit 2 ;;
esac
