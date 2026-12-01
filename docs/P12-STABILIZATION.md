# P12 stabilization and modular expansion readiness

## Starting evidence (2026-12-01)
Fetched main 7e163f35aa2e64fdd1b0156cb120980439dc9f28; clean clone, branch p12-stabilization. Node 24.22.3, npm 11.19.1; 14 direct runtime and 19 direct dev dependencies; lockfile unchanged except compatible cross-spawn update. Chromium 158.0.8127.0 (local executable), desktop/mobile emulation; baseline 169/169 unit/integration and 80/80 E2E. Existing R1 historical quality grade 89/100, not recalculated. Sources: current code, README, ARCHITECTURE, TECHNICAL-DEBT, ROADMAP-1-ACCEPTANCE/QUALITY-AUDIT, DEVICE-ACCEPTANCE, MOBILE-ACCEPTANCE, OCR-BENCHMARK, IMAGE-PROCESSING, CLAUDE-INTEGRATION, PRIVACY, pages.yml and package scripts. No original AGENTS/ROADMAP files in clone.

## Findings and fixes
| ID | Finding | Fix / evidence |
|---|---|---|
| P12-01 | Switching away from device scan while Scanner remains mounted could continue work and open an unexpected editor. Global OCR worker also lacked serial ownership between caller lifetimes. | Abort on method switch, serialize recognition calls; real OCR cancel/retry desktop/mobile regression. |
| P12-02 | Conflicting geometry controls during asynchronous crop/re-render; photo canvas could retain pixels on failed encoding. | Disable conflicting controls while transforming; release canvas in finally. |
| P12-03 | Unlabelled impossible digit sequence classified as telephone. | Require possible number or explicit phone label; keep uncertain labelled values in review rather than guessing. Independent reference-ID fixture now has zero false phone positives. |
| P12-04 | Explicitly labelled OCR email with spaces around @ not extracted. | Conservative whitespace-only suggestion with low confidence and original raw OCR retained; malformed address rejection. Parser tests pass; real-image holdout still misses one email, no image-level accuracy gain claimed. |
| P12-05 | Actual P11→P12 waiting SW test exposed old update button could fail to reload. | P12 explicit waiting-worker message, controllerchange reload and timeout/error feedback. Guard update while editor/dialog/busy/scan. Two separate builds verified using manual activation fallback for the historical P11 UI, then next synthetic SW revision activated and reloaded through P12 UI. IndexedDB record and offline shell retained. Physical installed PWA remains pending. |
| P12-06 | npm audit found critical development transitive cross-spawn advisory plus four moderate PWA dev advisories. | Updated lockfile cross-spawn 7.0.6→7.1.2 within compatible major, npm ci and audit rerun; critical 1→0, moderate 4 remain, production-only 0→0. No forced incompatible downgrade. |

## Functional coverage
Full existing browser suite: P0 backup/restore/reminder/sharing, P1 local OCR and front/back/batch/error, P2 bridge and multiple formats, P3 personal QR/privacy, P4 templates/events/follow-ups/ICS, P5 filtering/merge/trash/undo, P6 insights/static pages, P7 CVault, P8 QR/text/camera, P9 mock OS picker/share and inbound files, P10 geometry and HEIF fallback, P11 explicit Claude transfer/standalone. Unit suite includes isolated v1→v5 migration, full backup/photo/relations/trash, encrypted tamper/size limits, stale writes, duplicate/repeated imports, invalid files and share cancellation. No DB schema, PWA identity, backup or Artifact contract changes. Real storage quota exhaustion, abrupt process death and real OS/host acceptance are not certified.

## OCR comparison (same fixtures, actual fresh runs)
| Metric | Start | P12 |
|---|---:|---:|
| Standard (12 cards) | 48/49 | 48/49 |
| Challenge (8 cards) | 40/48 | 40/48 |
| Challenge email / phone correct | 4/8 / 5/8 | 4/8 / 5/8 |
| Challenge wrong / missing fields | 4 / 4 | 4 / 4 |
| Independent holdout emails correct / false-positive / missing | 4 / 0 / 1 | 4 / 0 / 1 |
| Independent holdout phones correct / false-positive / missing | 3 / 1 / 0 | 3 / 0 / 0 |

Historical P10/P11 fixtures and evidence unchanged. Six new P12 JSON result files retain before/after standard, challenge and independent four-card results. Holdout includes differently named cards, international numbers, spaced email and non-contact reference. Parser-level whitespace suggestion tested, but one actual OCR image email remains missing; do not guess an address. Actual challenge count, wrong fields and missing fields unchanged. Benchmark output includes only synthetic test data. No causal accuracy claim beyond observed fixtures. P12 geometry/recognizer image pipeline unchanged except worker serialization and cancellation.

## Performance — observations, not causal speed claims
Same development host, separate sequential Chromium runs (cache/CPU load can vary). Holdout medians ms (4 cases, first open plus warm navigations):
| Operation | Start | P12 |
|---|---:|---:|
| Opening heading | 100.5 | 76.5 |
| Scan route | 108.5 | 100 |
| OCR prepare incl. worker startup/cache | 233.3 | 248.9 |
| Image preparation | 1063.7 | 75.6 |
| OCR recognition | 354.4 | 339.5 |
| Standard total median | 1506.4 | 1042.7 |
| Challenge total median | 1628.4 | 1681.5 |
| 10k VCF export/import (Node) | 686 | 607 |
| 10k CSV export/import (Node) | 106 | 148 |
| 10k backup encode/decode (Node) | 102 | 171 |
| 10k fingerprints | 596 | 499 |
| 10k insights | 110 | 127 |
| 10k batch update/trash/restore (fake IndexedDB) | 365/571/1366 | 353/501/1774 |
| 60 MiB vault create/open/restore (Node) | 3165/2165/36 | 2917/2381/59 |

Archive and vault figures from first completed post-fix unit run; variation includes scheduler/memory load, no archive algorithm changes. OCR assets (incl licenses) 16,929,909 bytes, unchanged. First/cold preparation not independently separated from resource download, only combined measured metric. Physical memory, larger-than-supported vaults, sustained CPU, low-storage and real device latency remain unmeasured. Existing P7 64 MiB expanded / 68 MiB container limit retained. P12 does not claim unmeasured performance wins.

## Release boundaries
P13 start conditions and architecture: MODULAR-EXPANSION.md. Roadmap 3 and AGENTS.md created, no new PDF/document or conversion engine. Physical/host validation: P12-DEVICE-ACCEPTANCE.md. Actual host not accessed, no credentials or paid API. Desktop/mobile Chromium and targeted Firefox browser simulation are distinct from installed device acceptance. WebKit binary downloaded but runtime lacks six Linux shared libraries; no sudo, smoke launch failed on environment, not evaluated as product failure. No app telemetry.

Additional XLSX measurement: 1,000 synthetic rows, 18,724-byte XLSX; export 127 ms, re-import 66 ms, 1,001 rows incl. header verified. First measured in final test run, no earlier comparable timing. Final bundle main 478.89→480.59 kB, gzip 154.48→155.12 kB, precache 1725.50→1727.16 KiB (44 entries); Artifact JS 464.80 kB unchanged. Build-time SEO 13 canonical URLs / 12 unique descriptions / reciprocal languages / internal links pass.

Cross-browser smoke: Firefox 159.0 three selected cases (archive/backup, seven widths, offline Claude import) passed; WebKit launch blocked by environment. The real P11→P12 update scenario and P12 next-revision update passed after correcting the test's ambiguous locator and explicitly recording the legacy P11 activation fallback. Test command: build P11 separately, retain its dist, build P12, then `P12_BASELINE_DIST=/absolute/path/to/p11/dist npm run e2e:update`. This is not an installed iOS/Android certification.

## Technical acceptance
Final: npm ci, lint, strict typecheck, 174/174 unit/integration (13 files), 82/82 Chromium E2E (final release rebuild, 3.3 min), Firefox smoke 3/3, real local SW upgrade 1/1, unchanged standard/challenge benchmark 2/2 and independent holdout benchmark 1/1 passed. WebKit smoke blocked (1 launch failure, no application assertion evaluated). Production and standalone Artifact builds passed. P12 technical acceptance PASS; external device/host acceptance pending, P13 not started.
