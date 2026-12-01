# P18 workflow benchmark — Chromium 158, Linux AMD EPYC 9V74, Node 24.22.3

Synthetic gradients, screenshot/text fixtures contain no personal data. Raw per-file step timings and summaries: WORKFLOW-BENCHMARK-P18.json. UI wall time includes terminal-state polling; ZIP timing includes download/read. Browser heap/long tasks and actual human interaction time were not measured.

| Scenario | Files | Input | Output | Wall ms | ZIP ms |
|---|---:|---:|---:|---:|---:|
| website (1200×900) | 10 | 385090 | 76080 | 1414 | 42 |
| commerce (1200×900) | 25 | 962725 | 497775 | 2019 | 58 |
| commerce (1600×1200) | 50 | 3021050 | 957150 | 4584 | 66 |
| P17 same 25-image pad/encode operation | 25 | 962725 | 497775 | 1930 | not measured |

85/85 P18 outputs and 25/25 P17 comparison succeeded. P17/P18 identical 25-file output volume. Single-run timing does not establish CPU speedup; P18 adds a small orchestration cost and avoids repeated manual settings. P17's previously measured 1-image case used different dimensions/settings; it is not a controlled comparison. P18 web uses clean PNG plus combined resize/encode and final verification; commerce uses P17 pad/encode. OCR, application, metadata, mixed invalid files, cancellation and retries verified in E2E rather than separate timed cohorts. No measured productivity or physical-device memory claims.
