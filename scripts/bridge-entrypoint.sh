#!/bin/sh
set -eu
socket=${DOCKER_SOCKET:-/var/run/docker.sock}
if [ ! -S "$socket" ]; then
  echo "Docker socket is missing: $socket" >&2
  exit 1
fi
gid=$(stat -c %g "$socket")
echo "Bridge starting as node with Docker socket group $gid" >&2
exec setpriv --reuid=node --regid=node --groups="$gid" "$@"
