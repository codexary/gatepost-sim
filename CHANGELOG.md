English | [简体中文](CHANGELOG.zh-CN.md)

# Changelog

## Unreleased

- Update Node to 26.13.1 and the container base image to the node:26.13.1-bookworm-slim build of 2026-11-24.
- Update ws to 8.21.0 for CVE-2026-48779.
- Remove npm and npx from the runtime image; they are only used to build it.
- Apply Debian security updates when building the runtime image.

## 1.0.0 — 2026-11-02

- View four synthetic entrance gates in the browser, with barcode scanning, simultaneous scans, bursts, turnstile motion, lights and device connection state.
- Connect Gatepost devices through a TCP bridge and a browser WebSocket. Inspect snapshots, protocol events, Docker access and action failures.
- Control gate power and venue network connections through Docker, with Compose project and service checks. Run a standalone entrance or connect to a compatible routed venue lab, with temporary worktree and container cleanup.
- Run the Gate 3 crash scenario, compare double admission before and after the hub race fix, and inspect offline admission at two gates with local and hub decision labels.
- Use light and dark themes and capture paired scenario screenshots. Run protocol, state, browser, accessibility and real-device control checks.
- Check lint, types, tests and builds in CI, build the container image, generate an SBOM and scan for high and critical vulnerabilities.

The simulator uses synthetic barcodes. Gatepost decides ticket validity; the simulator models device commands and visible state. It does not model radio, power-supply behaviour or scanner optics. The browser service binds to host loopback; Docker controls require access to the host Docker Engine socket.
