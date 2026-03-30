[English](README.md) | 简体中文

# Gatepost 模拟器

本地入口模拟器在浏览器中展示四个使用合成票据的闸机，供设备开发与场馆演示使用。它模拟扫码、转闸、指示灯、设备连接、电源和场馆网络，并实现 Gatepost 的[设备模拟协议](../gatepost/docs/device/simulator-protocol.zh-CN.md)。

## 运行

安装 Docker，在本仓库执行：

```sh
scripts/venue.sh up --gatepost ../gatepost --ref 2b4843b --mode devices
scripts/venue.sh status
scripts/venue.sh down
```

脚本在独立的临时 worktree 中构建 `gated`，在 http://127.0.0.1:28080 启动入口；`down` 清理 Compose 项目和 worktree。要运行重现 Gate 3 崩溃的场景，在另一个独立 worktree 中构建崩溃修复前的提交，并以 `--gate3-crash DIR` 传入；`down` 会同时纳入 `compose.gate3-crash.yaml`。`scripts/e2e-gatepost.sh` 检查正在运行的入口。票据文件只含合成条码。

`SIM_PORT` 控制本地页面端口；`DOCKER_GID` 默认取 Docker socket 的组 ID。容器内页面端口为 8080，仅发布到主机回环地址；设备 TCP 只在私有 `devices` 网络监听。`AUTO_PASS_MS` 可配置转闸打开后的自动通行。bridge 以 `node` 用户运行，需要通过 socket 的组权限访问 Docker。

## 浏览器消息

WebSocket 路径是 `/ws`。bridge 发送 `snapshot`（含 `gates`、`events`、`tickets`）或 `error`（含 `message`）。浏览器发送 `scan`（`gate`、`barcode`）、`simultaneous`（`gates`、`barcode`）、`burst`（`count`、`intervalMs`）、`pass`（`gate`）、`power` 或 `network`（`gate`、`on`）。闸机 ID 必须属于配置的服务。事件日志记录协议行与方向。票据是否有效由 `gated` 决定。

## 开发与限制

使用 Node 26.12.1 与 pnpm 10.20.0。运行 `pnpm install --frozen-lockfile`，再运行 `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`。`pnpm test:e2e` 在 bridge 与假闸机运行时检查页面。CI 还构建镜像、生成 SBOM 并扫描漏洞。

## 截图

先运行 `pnpm exec playwright install chromium` 安装无界面 Chromium，再为Gate 3 停止场景生成浅色和深色截图：

```sh
GATEPOST_DIR=../gatepost \
GATE3_WORKING_REF=2b4843b GATE3_CRASH_REF=a058409 \
scripts/screenshots.sh
```

以上是当前历史中的示例引用。以后重拍最终截图时，可分别设置各变量。脚本在临时独立 worktree 中构建、验证历史行为，将 1440 × 900、设备缩放比例 2 的截图写入 `docs/screenshots/`，并对每次入口运行执行 Compose `down -v`。详见[截图说明](docs/screenshots/README.zh-CN.md)。

bridge 挂载了 Docker Engine socket。能够使用该 socket 的进程可以管理主机上的所有容器。因此本工具仅用于本地开发，页面只发布到 127.0.0.1；电源和网络操作会检查 Compose 项目与服务白名单。网络操作只断开并重新连接场馆网络，同时保存地址、MAC 与别名；私有设备网络保持连接。模拟器不模拟无线电、电源供电细节或扫码器光学特性。
