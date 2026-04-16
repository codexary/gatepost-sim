English | [简体中文](README.zh-CN.md)

# Demonstration screenshots

Every scenario has `<name>.png` (light) and `<name>.dark.png` (dark), captured in headless Chromium at a 1440 × 900 viewport and device scale 2.

Run from the repository root:

```sh
GATEPOST_DIR=../gatepost \
GATE3_WORKING_REF=2b4843b GATE3_CRASH_REF=a058409 \
DOUBLE_ADMISSION_BEFORE_REF=ed6ea9c DOUBLE_ADMISSION_FIXED_REF=69b11cd \
OFFLINE_ADMISSION_REF=69c5ea6 \
scripts/screenshots.sh
```

| Pair name                     | Scenario                                                                                                                      | Gatepost refs                                    |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `gate3-stopped`               | Four accepted scans, a rejection, then Gate 3 stops on `UNKNOWN` while Gate 4 keeps working                                   | `2b4843b` and crash revision `a058409`           |
| `offline-double-admission`    | Gate 2 admits locally with its cable unplugged and network LED off; online Gate 1 then admits the same ticket through the hub | `69c5ea6`                                        |
| `double-admission-before-fix` | Both gates admit the same ticket                                                                                              | `ed6ea9c`, immediately before race fix `6b7659e` |
| `double-admission-fixed`      | Exactly one gate admits on each of 30 tries                                                                                   | `69b11cd`                                        |

Set the five ref variables to other commits when retaking the pairs. `OFFLINE_ADMISSION_REF` needs a hub client and network LED. The event log labels decisions using the LED reported by each gate. The filenames describe the documented scenarios and remain stable.
