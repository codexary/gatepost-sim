English | [简体中文](CONTRIBUTING.zh-CN.md)

# Contributing

Keep each pull request focused on one change. Include its tests and documentation, and update English and Chinese guides together.

## Branches and commits

Name branches `<type>/<topic>`, using a short, hyphenated topic, for example `fix/gate-controls`.

Use commit subjects of the form `type(scope): summary`. Use `feat`, `fix`, `test`, `docs`, `style`, `chore`, `ci`, `perf`, `refactor` or `revert` for the type. Name the affected area in the scope, such as `bridge`, `web`, `sim` or `repo`. Write the summary in the imperative, for example `fix(bridge): report failed power actions`.

## Before opening a pull request

Use the Node version in `.nvmrc` and pnpm 10.20.0, as specified by `package.json`. Run these commands from the repository root:

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install --with-deps chromium
```

Run the browser checks with a bridge and four fake gates. Keep ports 28080 and 7600 free, and stop any existing simulator first. Run this block in Bash after the build:

```sh
(
  set -e
  PORT=28080 DEVICE_PORT=7600 node bridge/dist/server.js &
  bridge_pid=$!
  node scripts/fake-gates.mjs &
  gates_pid=$!
  trap 'kill "$bridge_pid" "$gates_pid" 2>/dev/null || true' EXIT
  pnpm test:e2e
)
```

`pnpm test:e2e` runs `e2e/entrance.spec.ts`. The fake gates reconnect while the bridge starts. These checks cover the browser and simulated device connections. Changes to Docker controls, Compose files or Gatepost integration also need checks against a running entrance with Docker and a compatible Gatepost checkout. Include the exact revisions, commands and results in the pull request.

With Docker installed, check the image build:

```sh
docker build -t gatepost-sim:local .
```

Fix any failures and rerun the affected checks. Explain the reason for the change, what changed and how it was verified.

## Review and merge

Follow `CODEOWNERS` when requesting reviews. Mateo Rossi and Fatima Zahra own the simulator and device behaviour; Noah Williams owns tests and browser checks; Yuki Tanaka reviews routed lab changes; Ingrid Larsen owns CI. Obtain at least one approval from an owner of each touched area. Include the relevant security, network or operations owner when the change affects those responsibilities.

All required CI checks must be green before merge. CI runs on pull requests. Local checks are required before opening the pull request. CI also builds the container image, generates its SBOM and scans for high and critical vulnerabilities.
