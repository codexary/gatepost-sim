English | [简体中文](README.zh-CN.md)

# Gatepost simulator

This local entrance simulator gives device developers and venue staff a browser view of four synthetic gates. It models barcode scans, turnstile motion, lights, device connections, power and the venue network. It implements Gatepost's [device simulator protocol](../gatepost/docs/device/simulator-protocol.md).

## Run

Install Docker, then run from this repository:

```sh
scripts/venue.sh up --gatepost ../gatepost --ref 2b4843b --mode devices
scripts/venue.sh status
scripts/venue.sh down
```

The script builds `gated` in a detached temporary worktree, starts the standalone entrance at http://127.0.0.1:28080, and removes the worktree with `down`. For the Gate 3 crash scenario, build the revision before the fix in a separate detached worktree and pass `--gate3-crash DIR`; `down` includes `compose.gate3-crash.yaml` in cleanup. `scripts/e2e-gatepost.sh` runs the Playwright checks against an active entrance. The ticket file contains only synthetic barcodes.

`SIM_PORT` changes the local page port. `DOCKER_GID` defaults to the socket group. The bridge listens for the page on port 8080 inside its container, publishes only to host loopback, and accepts device TCP on the private `devices` network. `AUTO_PASS_MS` enables automatic passage after a relay opens. The bridge runs as the `node` user; it needs access to the Docker socket, usually via the socket's group ID.

## Browser messages

The browser WebSocket is `/ws`. The bridge sends `{ "type": "snapshot", "gates": [], "events": [], "tickets": [] }` and `{ "type": "error", "message": "..." }`. The browser sends `scan` (`gate`, `barcode`), `simultaneous` (`gates`, `barcode`), `burst` (`count`, `intervalMs`), `pass` (`gate`), `power` (`gate`, `on`), or `network` (`gate`, `on`). Gate IDs must be configured services. The event log records the wire lines and directions. The bridge does not decide ticket validity; `gated` does.

## Development

Use Node 26.12.1 and pnpm 10.20.0. Run `pnpm install --frozen-lockfile`, then `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. `pnpm test:e2e` runs browser checks against a running bridge and fake gates. CI also builds the image, produces an SBOM, and scans it.

## Screenshots

Install headless Chromium with `pnpm exec playwright install chromium`, then capture the Gate 3 crash scenario as light and dark pairs:

```sh
GATEPOST_DIR=../gatepost \
GATE3_WORKING_REF=2b4843b GATE3_CRASH_REF=a058409 \
scripts/screenshots.sh
```

These refs are examples from the current history. Set each variable to the desired Gatepost ref when retaking the final shots. The script builds detached temporary worktrees, checks the historical behavior, writes 1440 × 900 screenshots at 2× device scale under `docs/screenshots/`, and runs Compose `down -v` for every entrance. See [screenshot notes](docs/screenshots/README.md).

The bridge has the Docker Engine socket mounted. Anyone who can use that socket can manage every container on the host. This local development service publishes its page only on 127.0.0.1 and checks the configured Compose project and service allow-list before power or network actions. The network control disconnects and reconnects only the venue network, saving its address, MAC and aliases; the private device network stays connected. The simulator models hardware commands, not radio, power-supply behavior, or scanner optics.
