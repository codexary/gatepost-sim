[English](CONTRIBUTING.md) | 简体中文

# 贡献指南

每个拉取请求只处理一项改动，并附上相应的测试和文档。中英文指南应同步更新。

## 分支和提交

分支名采用 `<type>/<topic>`，主题要简短，单词之间用连字符连接，例如 `fix/gate-controls`。

提交标题采用 `type(scope): summary`。类型使用 `feat`、`fix`、`test`、`docs`、`style`、`chore`、`ci`、`perf`、`refactor` 或 `revert`。括号内写受影响的范围，例如 `bridge`、`web`、`sim` 或 `repo`。摘要使用祈使句，以动词原形说明要做的事，例如 `fix(bridge): report failed power actions`。

## 发起拉取请求前

使用 `.nvmrc` 指定的 Node 版本，以及 `package.json` 指定的 pnpm 10.20.0。在仓库根目录运行：

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install --with-deps chromium
```

浏览器检查需要一个 bridge 和四台假设备。确保端口 28080 和 7600 空闲，并先停止已有的模拟器。构建完成后，在 Bash 中运行以下代码块：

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

`pnpm test:e2e` 执行 `e2e/entrance.spec.ts`。bridge 启动期间，假设备会自动重连。这些检查覆盖浏览器和模拟设备连接。修改 Docker 控制、Compose 文件或 Gatepost 集成时，还须安装 Docker，准备兼容的 Gatepost 检出目录，并对运行中的入口进行检查。在拉取请求中写明准确的版本引用、命令和结果。

安装 Docker 后，检查镜像能否构建：

```sh
docker build -t gatepost-sim:local .
```

如有检查失败，修复后重新运行相关检查。在拉取请求中说明改动原因、具体改动和验证方式。

## 评审与合并

按照 `CODEOWNERS` 邀请评审。Mateo Rossi 和 Fatima Zahra 负责模拟器与设备行为；Noah Williams 负责测试和浏览器检查；Yuki Tanaka 评审路由实验环境的改动；Ingrid Larsen 负责 CI。每个受影响的领域都须至少有一名负责人批准。涉及安全、网络或运营职责时，也应邀请对应负责人参与。

合并前，所有必需的 CI 检查都必须通过。CI 在拉取请求上运行，发起拉取请求前须完成本地检查。CI 还会构建容器镜像、生成 SBOM，并扫描高危和严重漏洞。
