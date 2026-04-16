English | [简体中文](README.zh-CN.md)

# Demonstration screenshots

Every scenario has `<name>.png` (light) and `<name>.dark.png` (dark), captured in headless Chromium at a 1440 × 900 viewport and device scale 2.

Run from the repository root:

```sh
GATEPOST_DIR=../gatepost \
GATE3_WORKING_REF=2b4843b GATE3_CRASH_REF=a058409 \
OFFLINE_ADMISSION_REF=69c5ea6 \
scripts/screenshots.sh
```

| Pair name                  | Scenario                                                                                                                      | Gatepost refs                          |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `gate3-stopped`            | Four accepted scans, a rejection, then Gate 3 stops on `UNKNOWN` while Gate 4 keeps working                                   | `2b4843b` and crash revision `a058409` |
| `offline-double-admission` | Gate 2 admits locally with its cable unplugged and network LED off; online Gate 1 then admits the same ticket through the hub | `69c5ea6`                              |

Set the three ref variables to other commits when retaking the pairs. `OFFLINE_ADMISSION_REF` needs a hub client and network LED. The event log labels decisions using the LED reported by each gate. The filenames describe the documented scenarios and remain stable.

## Double-admission captures

These captures use the light theme.

| File                              | State and code ref                              | Command                                                                                     |
| --------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `double-admission-before-fix.png` | Double admission, `ed6ea9c` before the race fix | `ADMISSION_SCENARIO=before-fix pnpm exec playwright test e2e/real-double-admission.spec.ts` |
| `double-admission-fixed.png`      | Double admission, `69b11cd`                     | `ADMISSION_SCENARIO=fixed pnpm exec playwright test e2e/real-double-admission.spec.ts`      |
