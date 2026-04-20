[English](README.md) | 简体中文

# 演示截图

每个场景有 `<name>.png`（浅色）和 `<name>.dark.png`（深色）。截图由无界面 Chromium 在 1440 × 900 视口、设备缩放比例 2 下生成。

在仓库根目录运行：

```sh
SCREENSHOT_PAIRS=double-admission GATEPOST_DIR=../gatepost \
DOUBLE_ADMISSION_BEFORE_REF=e842b5eb48e4292e1272db21fde44388ce98cc46 \
DOUBLE_ADMISSION_FIXED_REF=60f2c2349cdbadfb14146b2656bb1c4ec164012e \
scripts/screenshots.sh
```

| 截图名称                      | 场景                                                                                   | Gatepost 引用                          |
| ----------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------- |
| `gate3-stopped`               | 四次接受、一次拒绝，然后 Gate 3 遇到 `UNKNOWN` 停止，Gate 4 继续运行                   | `2b4843b` 与崩溃修复前的提交 `a058409` |
| `double-admission-before-fix` | 第 51 次尝试中两台闸机同时放行同一票据；两台均亮绿灯且闸门打开                         | `50781c0`                              |
| `double-admission-fixed`      | 30 次尝试中，每次恰好一台闸机放行；末次截图中 Gate 1 亮绿灯且打开，Gate 2 亮红灯且锁定 | `ee77ea6`                              |
| `offline-double-admission`    | Gate 2 网线拔出且网络灯熄灭后独立放行；在线的 Gate 1 随后经 hub 放行同一票据           | `69c5ea6`                              |

双闸机测试在每轮开始前等待四台闸机的指示灯全部熄灭、闸门全部锁定。若要重拍全部四组，请去掉 `SCREENSHOT_PAIRS`，并设置 `GATE3_WORKING_REF`、`GATE3_CRASH_REF` 和 `OFFLINE_ADMISSION_REF`。后者须包含 hub 客户端与网络灯。事件日志依据闸机报告的网络灯状态标出决策来源；文件名保持不变。
