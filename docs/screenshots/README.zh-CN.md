[English](README.md) | 简体中文

# 演示截图

每个场景有 `<name>.png`（浅色）和 `<name>.dark.png`（深色）。截图由无界面 Chromium 在 1440 × 900 视口、设备缩放比例 2 下生成。

在仓库根目录运行：

```sh
GATEPOST_DIR=../gatepost \
GATE3_WORKING_REF=2b4843b GATE3_CRASH_REF=a058409 \
OFFLINE_ADMISSION_REF=69c5ea6 \
scripts/screenshots.sh
```

| 截图名称                   | 场景                                                                         | Gatepost 引用                          |
| -------------------------- | ---------------------------------------------------------------------------- | -------------------------------------- |
| `gate3-stopped`            | 四次接受、一次拒绝，然后 Gate 3 遇到 `UNKNOWN` 停止，Gate 4 继续运行         | `2b4843b` 与崩溃修复前的提交 `a058409` |
| `offline-double-admission` | Gate 2 网线拔出且网络灯熄灭后独立放行；在线的 Gate 1 随后经 hub 放行同一票据 | `69c5ea6`                              |

重拍时可将三个引用变量设为其他提交；`OFFLINE_ADMISSION_REF` 须包含 hub 客户端与网络灯。事件日志依据闸机报告的网络灯状态标出决策来源；文件名保持不变。

## 重复放行截图

这些截图使用浅色主题。

| 文件                              | 状态与代码版本                     | 命令                                                                                        |
| --------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------- |
| `double-admission-before-fix.png` | 双闸机放行，竞态修复前的 `ed6ea9c` | `ADMISSION_SCENARIO=before-fix pnpm exec playwright test e2e/real-double-admission.spec.ts` |
| `double-admission-fixed.png`      | 双闸机放行，`69b11cd`              | `ADMISSION_SCENARIO=fixed pnpm exec playwright test e2e/real-double-admission.spec.ts`      |
