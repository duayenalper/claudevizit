# P17 benchmark

Chromium 158.0.8127.0, Linux isolated environment, Node 24.22.3. Physical devices not tested. Synthetic JPEG gradients at quality .95 compressed at .8. Raw evidence: BATCH-BENCHMARK-P17.json. Browser wall-clock includes UI polling; file mean and median measured in runner; ZIP includes download initiation/read. No measured user time savings or physical memory guarantee.

CPU reported AMD EPYC 9V74. One browser worker; synthetic gradients are relatively compressible and not representative of all phone photos.

| Files | Dimensions | Wall ms | Mean ms/file | Median ms/file | Input bytes | Output bytes | ZIP ms |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1 | 320×240 | 88 | 27.4 | 27.4 | 6380 | 3102 | 49 |
| 10 | 320×240 | 210 | 13.0 | 7.8 | 63800 | 31020 | 56 |
| 25 | 1200×900 | 905 | 18.1 | 15.5 | 962725 | 386925 | 46 |
| 50 | 3000×2000 | 3708 | 69.8 | 62.5 | 6642150 | 2843350 | 87 |
| 100 | 640×480 | 2115 | 16.1 | 16.4 | 1613600 | 660600 | 85 |

All 186 files succeeded and ZIP contents independently reopened. The one-file reference uses the same runner/settings at the same dimensions as the 10-file case; it is not a controlled repeated CPU speedup measurement. Full mixed-invalid, metadata, PNG/JPEG/WebP, PDF text and OCR checks are E2E fixtures. Existing P13/P15/P16 large-image and 100-page PDF benchmarks rerun separately; bulk PDF raster and scanned PDF OCR are not implemented. Peak browser heap and long tasks were not measured; the limits are conservative resource guardrails, not mobile capacity certification.
