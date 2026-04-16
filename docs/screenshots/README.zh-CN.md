[English](README.md) | 简体中文

# 演示截图

每个场景有 `<name>.png`（浅色）和 `<name>.dark.png`（深色）。截图由无界面 Chromium 在 1440 × 900 视口、设备缩放比例 2 下生成。

在仓库根目录运行：

```sh
GATEPOST_DIR=../gatepost \
GATE3_WORKING_REF=2b4843b GATE3_CRASH_REF=a058409 \
DOUBLE_ADMISSION_BEFORE_REF=ed6ea9c DOUBLE_ADMISSION_FIXED_REF=69b11cd \
OFFLINE_ADMISSION_REF=69c5ea6 \
scripts/screenshots.sh
```

| 截图名称                      | 场景                                                                         | Gatepost 引用                            |
| ----------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------- |
| `gate3-stopped`               | 四次接受、一次拒绝，然后 Gate 3 遇到 `UNKNOWN` 停止，Gate 4 继续运行         | `2b4843b` 与崩溃修复前的提交 `a058409`   |
| `offline-double-admission`    | Gate 2 网线拔出且网络灯熄灭后独立放行；在线的 Gate 1 随后经 hub 放行同一票据 | `69c5ea6`                                |
| `double-admission-before-fix` | 两台闸机同时放行同一票据                                                     | `ed6ea9c`，竞态修复 `6b7659e` 之前的提交 |
| `double-admission-fixed`      | 30 次尝试中，每次恰好一台闸机放行                                            | `69b11cd`                                |

重拍时可将五个引用变量设为其他提交；`OFFLINE_ADMISSION_REF` 须包含 hub 客户端与网络灯。事件日志依据闸机报告的网络灯状态标出决策来源；文件名保持不变。
