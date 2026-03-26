#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export SIM_DIR=$(pwd)
export DOCKER_CONFIG=${DOCKER_CONFIG:-${TMPDIR:-/tmp}/gatepost-sim-docker-cli}
export DOCKER_HOST=${DOCKER_HOST:-unix:///var/run/docker.sock}
mkdir -p "$DOCKER_CONFIG"
[[ -f "$DOCKER_CONFIG/config.json" ]] || printf "{}\n" > "$DOCKER_CONFIG/config.json"
action=${1:-status}; shift || true
mode=devices; ref=; gate3_crash_dir=; source_dir=${GATEPOST_DIR:-../gatepost}
while (($#)); do
  case "$1" in
    --gatepost) source_dir=$2; shift 2;;
    --ref) ref=$2; shift 2;;
    --gate3-crash) gate3_crash_dir=$2; shift 2;;
    --mode) mode=$2; shift 2;;
    *) echo "Unknown option: $1" >&2; exit 2;;
  esac
done
state=.venue-state
if [[ $action == up ]]; then
  [[ $mode == devices ]] || { echo 'Invalid mode' >&2; exit 2; }
  [[ ! -e $state ]] || { echo 'Run down first' >&2; exit 1; }
  source_dir=$(cd "$source_dir" && pwd)
  worktree=
  if [[ -n $ref ]]; then
    worktree=$(mktemp -d "${TMPDIR:-/tmp}/gatepost-sim.XXXXXXXX")
    git -C "$source_dir" worktree add --detach "$worktree" "$ref"
    gatepost_dir=$worktree
  else gatepost_dir=$source_dir; fi
  export GATEPOST_DIR=$gatepost_dir DOCKER_GID=$(stat -f %g /var/run/docker.sock 2>/dev/null || stat -c %g /var/run/docker.sock) SIM_PORT=${SIM_PORT:-28080}
  project=gatepost-sim-devices
  if [[ -n $gate3_crash_dir ]]; then gate3_crash_dir=$(cd "$gate3_crash_dir" && pwd); fi
  printf '%s\n%s\n%s\n%s\n%s\n%s\n' "$source_dir" "$worktree" "$gatepost_dir" "$mode" "$SIM_PORT" "$gate3_crash_dir" > "$state"
    docker build -t gatepost-build:local -f "$gatepost_dir/Dockerfile.build" "$gatepost_dir"
    docker run --rm -v "$gatepost_dir:/src" gatepost-build:local sh -c 'cmake --preset debug && cmake --build --preset debug -j 4'
    hub_args=(); [[ -x "$gatepost_dir/build/debug/gate-hub" ]] && hub_args=(--profile hub)
    files=(-f compose.devices.yaml)
    if [[ -n $gate3_crash_dir ]]; then export GATE3_CRASH_DIR=$gate3_crash_dir; files+=(-f compose.gate3-crash.yaml); fi
    docker compose -p "$project" "${files[@]}" "${hub_args[@]}" up -d --build
  echo "Simulator: http://127.0.0.1:$SIM_PORT"
elif [[ $action == down || $action == status ]]; then
  [[ -e $state ]] || { echo 'No venue state'; exit 0; }
  source_dir=$(sed -n "1p" "$state");worktree=$(sed -n "2p" "$state");gatepost_dir=$(sed -n "3p" "$state");mode=$(sed -n "4p" "$state");SIM_PORT=$(sed -n "5p" "$state");gate3_crash_dir=$(sed -n "6p" "$state")
  export GATEPOST_DIR=$gatepost_dir SIM_PORT DOCKER_GID=$(stat -f %g /var/run/docker.sock 2>/dev/null || stat -c %g /var/run/docker.sock)
  project=gatepost-sim-devices
  files=(-f compose.devices.yaml);if [[ -n $gate3_crash_dir ]];then export GATE3_CRASH_DIR=$gate3_crash_dir;files+=(-f compose.gate3-crash.yaml);fi
  if [[ $action == down ]]; then
    docker compose -p "$project" "${files[@]}" --profile hub down -v
    if [[ -n $worktree ]];then git -C "$source_dir" worktree remove --force "$worktree";fi
    rm "$state"
  else docker compose -p "$project" "${files[@]}" ps; fi
else echo 'Usage: venue.sh up|down|status [--gatepost DIR] [--ref REF] [--mode devices] [--gate3-crash DIR]' >&2; exit 2;fi
