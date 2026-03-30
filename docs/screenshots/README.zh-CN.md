[English](README.md) | 简体中文

# 演示截图

每个状态有 `<name>.png`（浅色）和 `<name>.dark.png`（深色）。截图由无界面 Chromium 在 1440 × 900 视口、设备缩放比例 2 下生成。

在仓库根目录运行：

```sh
GATEPOST_DIR=../gatepost \
GATE3_WORKING_REF=2b4843b GATE3_CRASH_REF=a058409 \
scripts/screenshots.sh
```

| 截图名称        | 状态                                                                 | Gatepost 引用                          |
| --------------- | -------------------------------------------------------------------- | -------------------------------------- |
| `gate3-stopped` | 四次接受、一次拒绝，然后 Gate 3 遇到 `UNKNOWN` 停止，Gate 4 继续运行 | `2b4843b` 与崩溃修复前的提交 `a058409` |

重拍时可将两个引用变量设为其他提交；文件名保持不变。
