#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

: "${GATEPOST_DIR:?Set GATEPOST_DIR to the Gatepost checkout}"
: "${GATE3_WORKING_REF:?Set GATE3_WORKING_REF to the Gate 3 fix revision}"
: "${GATE3_CRASH_REF:?Set GATE3_CRASH_REF to the revision used by the Gate 3 crash scenario}"
: "${OFFLINE_ADMISSION_REF:?Set OFFLINE_ADMISSION_REF to a revision with the hub client and network LED}"
[[ ! -e .venue-state ]] || { echo 'An entrance is already running; stop it first' >&2; exit 1; }
gatepost_dir=$(cd "$GATEPOST_DIR" && pwd)
for ref in "$GATE3_WORKING_REF" "$GATE3_CRASH_REF" "$OFFLINE_ADMISSION_REF"; do
  git -C "$gatepost_dir" show -s --format='%h %s' "$ref"
done

gate3_crash_tree=
cleanup() {
  if [[ -e .venue-state ]]; then scripts/venue.sh down; fi
  if [[ -n $gate3_crash_tree ]]; then
    git -C "$gatepost_dir" worktree remove --force "$gate3_crash_tree"
    gate3_crash_tree=
  fi
}
trap cleanup EXIT

gate3_crash_tree=$(mktemp -d "${TMPDIR:-/tmp}/gatepost-sim-gate3-crash.XXXXXXXX")
git -C "$gatepost_dir" worktree add --detach "$gate3_crash_tree" "$GATE3_CRASH_REF"
scripts/venue.sh up --gatepost "$gatepost_dir" --ref "$GATE3_WORKING_REF" --mode devices --gate3-crash "$gate3_crash_tree"
docker run --rm -v "$gate3_crash_tree:/src" gatepost-build:local sh -c \
  'mkdir -p build/debug && gcc -std=c17 -g -O0 -Ilibgate libgate/tickets.c gated/main.c -o build/debug/gated'
GATE3_CRASH_DIR=$gate3_crash_tree GATEPOST_DIR=$(sed -n '3p' .venue-state) \
  docker compose -p gatepost-sim-devices -f compose.devices.yaml -f compose.gate3-crash.yaml start gate3
./node_modules/.bin/playwright test e2e/real-gate3-stopped.spec.ts --reporter=line
scripts/venue.sh down
git -C "$gatepost_dir" worktree remove --force "$gate3_crash_tree"
gate3_crash_tree=

scripts/venue.sh up --gatepost "$gatepost_dir" --ref "$OFFLINE_ADMISSION_REF" --mode devices
./node_modules/.bin/playwright test e2e/real-offline-double-admission.spec.ts --reporter=line
scripts/venue.sh down

remaining=$(docker ps -a --filter label=com.docker.compose.project=gatepost-sim-devices --format '{{.Names}} {{.Status}}')
[[ -z $remaining ]] || { echo "Compose containers remain: $remaining" >&2; exit 1; }
echo 'Requested screenshot pairs captured; no gatepost-sim-devices containers remain.'
