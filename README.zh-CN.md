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

脚本在独立的临时 worktree 中构建 `gated`，在 http://127.0.0.1:28080 启动入口；`down` 清理 Compose 项目和 worktree。带 hub 的版本使用 `--ref main`。要运行重现 Gate 3 崩溃的场景，在另一个独立 worktree 中构建崩溃修复前的提交，并以 `--gate3-crash DIR` 传入；`down` 会同时纳入 `compose.gate3-crash.yaml`。`GATEPOST_REF=main scripts/e2e-gatepost.sh controls` 会启动独立入口，通过 bridge WebSocket 检查实际 Docker 网络与电源操作，然后清理；其他模式对运行中的入口执行历史 Playwright 检查。票据文件只含合成条码。

场馆实验室模式使用原项目的 Compose 基础文件：

```sh
scripts/venue.sh up --gatepost ../gatepost --ref main --mode lab
scripts/venue.sh down
```

实验室需要同时包含 `lab/compose.yaml` 和模拟设备后端的 Gatepost 版本。实验室覆盖文件提供了可独立检查配置的默认闸机镜像；若实验室使用其他闸机镜像，请设置 `LAB_GATE_IMAGE`。

`SIM_PORT` 控制本地页面端口；容器内页面端口为 8080，仅发布到主机回环地址；设备 TCP 只在私有 `devices` 网络监听。`AUTO_PASS_MS` 可配置转闸打开后的自动通行。bridge 启动时读取容器内 Docker socket 的组 ID，再以带该附加组的 `node` 用户运行。健康检查和页面都会显示 socket 的访问状态。

## 浏览器消息

WebSocket 路径是 `/ws`。bridge 发送 `snapshot`（含 `gates`、`events`、`tickets` 和 Docker socket 的 `docker` 状态）或 `error`（含 `message`）。浏览器发送 `scan`（`gate`、`barcode`）、`simultaneous`（`gates`、`barcode`）、`burst`（`count`、`intervalMs`）、`pass`（`gate`）、`power` 或 `network`（`gate`、`on`）。闸机 ID 必须属于配置的服务。事件日志记录协议行与方向。票据是否有效由 `gated` 决定。

## 开发与限制

使用 Node 26.13.1 与 pnpm 10.20.0。运行 `pnpm install --frozen-lockfile`，再运行 `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`。`pnpm test:e2e` 在 bridge 与假闸机运行时检查页面。CI 还构建镜像、生成 SBOM 并扫描漏洞。

## 截图

先运行 `pnpm exec playwright install chromium` 安装无界面 Chromium，再为四个场景生成浅色和深色截图：Gate 3 遇到未知条码停止、修复前两台闸机同时放行同一票据、修复后仅一台闸机放行，以及两台闸机的离线放行。在离线场景中，Gate 2 的网线已拔出、网络灯熄灭，它独立放行一张票据；仍然在线的 Gate 1 随后通过 hub 放行同一票据，因为 hub 没有收到 Gate 2 的记录。事件日志依据闸机报告的网络灯状态标出决策来源。

```sh
GATEPOST_DIR=../gatepost \
GATE3_WORKING_REF="$gate3_fix" GATE3_CRASH_REF="$gate3_crash" \
DOUBLE_ADMISSION_BEFORE_REF="$race_before" DOUBLE_ADMISSION_FIXED_REF="$race_after" \
OFFLINE_ADMISSION_REF=69c5ea6 \
scripts/screenshots.sh
```

先用 `git -C ../gatepost log --oneline --all` 选择引用并设置 shell 变量：`gate3_fix` 是 Gate 3 崩溃修复后的版本，`gate3_crash` 是仍会发生该崩溃的版本；`race_after` 是 hub 竞态修复后的版本，`race_before` 是仍会重复放行的版本。`OFFLINE_ADMISSION_REF` 须包含 hub 客户端与网络灯，`69c5ea6` 符合要求。脚本在临时独立 worktree 中构建、验证历史行为，将 1440 × 900、设备缩放比例 2 的截图写入 `docs/screenshots/`，并对每次入口运行执行 Compose `down -v`。详见[截图说明](docs/screenshots/README.zh-CN.md)。

bridge 挂载了 Docker Engine socket。能够使用该 socket 的进程可以管理主机上的所有容器。因此本工具仅用于本地开发，页面只发布到 127.0.0.1；电源和网络操作会检查 Compose 项目与服务白名单。网络操作只断开并重新连接场馆网络，同时保存地址、MAC 与别名；私有设备网络保持连接。模拟器不模拟无线电、电源供电细节或扫码器光学特性。
