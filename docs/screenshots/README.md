English | [简体中文](README.zh-CN.md)

# Demonstration screenshots

Every scenario has `<name>.png` (light) and `<name>.dark.png` (dark), captured in headless Chromium at a 1440 × 900 viewport and device scale 2.

Run from the repository root:

```sh
SCREENSHOT_PAIRS=double-admission GATEPOST_DIR=../gatepost \
DOUBLE_ADMISSION_BEFORE_REF=e842b5eb48e4292e1272db21fde44388ce98cc46 \
DOUBLE_ADMISSION_FIXED_REF=60f2c2349cdbadfb14146b2656bb1c4ec164012e \
scripts/screenshots.sh
```

| Pair name                     | Scenario                                                                                                                      | Gatepost refs                          |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `gate3-stopped`               | Four accepted scans, a rejection, then Gate 3 stops on `UNKNOWN` while Gate 4 keeps working                                   | `2b4843b` and crash revision `a058409` |
| `double-admission-before-fix` | Both gates admit the same ticket on try 51; both green and open                                                               | `50781c0`                              |
| `double-admission-fixed`      | Exactly one gate admits on each of 30 tries; final shot shows Gate 1 green and open, Gate 2 red and locked                    | `ee77ea6`                              |
| `offline-double-admission`    | Gate 2 admits locally with its cable unplugged and network LED off; online Gate 1 then admits the same ticket through the hub | `69c5ea6`                              |

The double-admission test waits for all four lights to turn off and all turnstiles to lock before each round. To retake all four pairs, omit `SCREENSHOT_PAIRS` and set `GATE3_WORKING_REF`, `GATE3_CRASH_REF`, and `OFFLINE_ADMISSION_REF` too. `OFFLINE_ADMISSION_REF` needs a hub client and network LED. The event log labels decisions using the LED reported by each gate. The filenames remain stable.
