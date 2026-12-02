# P20 performance — current measured snapshot

P19 baseline dcb9b58; same Node 24.22.3/npm 11.19.1 build configuration, local Chromium preview. Decimal kB Vite output; KiB Workbox. No dependency changes.

| Asset | P19 | P20 | Delta |
|---|---:|---:|---:|
| Main JS | 487.34 kB | 488.25 kB | +0.91 kB |
| Main JS gzip | 157.37 kB | 157.60 kB | +0.23 kB |
| CSS | 32.62 kB | 35.06 kB | +2.44 kB |
| New lazy ToolCenter | — | 11.46 kB / 4.67 gzip | lazy |
| Precache | 2400.45 KiB / 133 | 2414.96 KiB / 134 | +14.51 KiB / 1 |
| Artifact JS | 464.80 kB | 464.80 kB | unchanged |

Three cold browser contexts for each profile/build, local preview, concurrent test load: median elapsed to visible archive heading desktop 121 → 158 ms; mobile viewport 128 → 123 ms. DOMContentLoaded desktop 56 → 68 ms; mobile viewport 63 → 63 ms. Six resource entries in every sample at measurement; no PDF/OCR worker resource observed. These small samples are noisy, not an improvement or physical-device claim. No measured heap or battery comparison. Previous benchmark full rerun and final regression tracked separately.

Final discovery screenshots measured at 1440 and 390 px: home height 922/1415 px; tool center 2471/4885 px, no horizontal overflow. Seven-width automated check passed. Existing large resource restrictions unchanged.

Follow-up route fix final build above; load timings are the immediately preceding snapshot with main 488.00 kB, not a second measured route-fix timing.

## P20-FINAL final production build

| Metric | P20 reference | Final | Delta |
|---|---:|---:|---:|
| Main JS kB | 488.25 | 489.28 | +1.03 |
| Main gzip kB | 157.60 | 158.06 | +0.46 |
| CSS kB | 35.06 | 35.25 | +0.19 |
| Precache KiB | 2414.96 | 2419.65 | +4.69 |
| Precache entries | 134 | 135 | +1 |
| Artifact JS kB | 464.80 | 464.80 | 0 |
| Lazy demo module kB | — | 1.22 (0.77 gzip) | lazy |

Six cold Chromium browser contexts, local preview, concurrent test load: median initial archive heading 149 ms at 390 px and 171 ms at 1440 px, seven requests each; no PDF/OCR worker resource requests before archive heading. Not a physical device timing or statistically strong comparison. OCR benchmark no accuracy regression; source/outputs and resource limits remain unchanged.
