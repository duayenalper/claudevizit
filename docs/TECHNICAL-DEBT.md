# Roadmap 1 remaining work
| Item | Severity | Estimate (engineering judgment) | Next step |
|---|---|---|---|
| Large full backups above supported limits | S2 | 1–3 days | P7 partially resolved: 64 MiB expanded vault, 68 MiB container, legacy JSON 50 MiB; physical memory profiling and larger archives pending |
| Development dependency advisories | S2 | 0.5–1 day when compatible fix exists | Recheck npm audit, test Workbox update; no forced major downgrade |
| Conflict-specific networking error messages | S3 | 0.5 day | Explain revision conflict and reopen form |
| Actual iOS/Android PWA, camera, share and calendar | Verification pending | 2–3 hours/device | Run device checklist before broad release |
| Actual SW upgrade and browser history | S3 | 0.5–1 day | Test installed old→new PWA with test records; evaluate history ergonomics |
| OCR email mismatch, difficult images | S4 | Follow-up | P10 partially resolved: challenge 29/48→40/48, reference 48/49 unchanged; wrong fields 3→4, small/dark regressions, email 4/8 unchanged; physical and holdout validation pending |
| Actual Claude host capabilities | Verification pending | P11 | Test host account/storage behavior, preserve explicit file contract |
| Full performance profile incl. XLSX/PNG/startup/memory | S4 | 0.5–1 day | Measure same hardware and data sets before optimizing |
| Search index and live deployment | Verification pending | After push | Verify Pages workflow and real public URLs; monitor indexing without analytics |
| P8 actual camera, image decoding and clipboard on iOS/Android | Verification pending | Device checklist | SMART-CONTACT-CAPTURE.md; one QR per image, HEIC/HEIF native OCR decode only in P10; QR remains unchanged |
| P9 real Android contacts and installed OS sharing, iOS alternatives | Verification pending | Device checklist | MOBILE-INTEGRATION.md; no generic File Handling registration |

- P11: gerçek Claude Artifact host görsel analizi, Personal Storage izolasyonu, mobil dosya davranışı ve gerçek Claude/P10 kalite karşılaştırması bekliyor. Manuel JSON yolu bağımsızdır.

P12: Critical development cross-spawn advisory fixed (compatible lockfile update); four moderate build-chain findings remain, runtime-only audit zero. Actual OCR holdout false-positive phone removed (1→0), standard/challenge unchanged, email still 4/8 challenge and 4/5 holdout. P11→P12 SW upgrade and P12 next-revision explicit activation tested locally; installed device upgrade and native OS integrations still require external validation. See P12-STABILIZATION.md and P12-DEVICE-ACCEPTANCE.md. No historical quality score replaced.

P13: native HEIC/HEIF decode and WebP encoding dependent on browser; physical OS/camera/share and low-memory/long sequential image processing pending. Native decode of JPEG/WebP/HEIF may allocate before post-decode pixel cap; PNG has header precheck. Native encode is cooperative cancel/discard, no universal worker guarantee. P12 OCR email accuracy and external device/Claude host debt unchanged. P16 advanced metadata privacy not implemented.

P13 Firefox 159 headless WebP download event remains unconfirmed after separate context and native download-link attempts. Verified WebP encoder output remains available via local open-image/preview; Firefox JPEG/PNG and Chromium WebP delivery pass. Do not claim Firefox WebP download acceptance until independent confirmation.

P14: physical mobile document capture, native HEIC decode, low-memory 20-page stress and OS share remain external checks. Generic document OCR does not guarantee table/formula/handwriting fidelity; geometry suggestion is conservative and manually adjustable. No PDF or semantic AI in P14.

P15: lossless structure-preserving size optimization not implemented; opt-in rasterization only. PDF.js legacy browser physical compatibility, large image-rich documents and low-memory/OS delivery require device validation. PDF copy intentionally does not preserve forms, annotations, signatures, bookmarks or document-level metadata; advanced redaction, OCR text layer and metadata editing not part of P15. P13 Firefox WebP issue and prior physical/Claude debt retained.

P16: selective GPS-only cleanup, advanced PDF metadata traversal, searchable aligned Unicode OCR PDF and repeated watermark are deferred or unsupported; no guarantee of anonymization. Actual native HEIF, iOS/Android touch/OS sharing, memory pressure and physical PDF rendering remain external. PDF visual signature/watermark uses rasterization, not digital signature. P17 contract documented, not implemented.

P17: advanced batch PDF raster compression/render/watermark and scanned PDF OCR deferred; content-based duplicate detection, worker memory instrumentation and more advanced streaming ZIP deferred. Physical mobile folder picker, memory pressure and share/ZIP delivery require external acceptance.

P18: multi-input PDF merge/split chains, document-session handoff and advanced combined-step optimizer deferred; existing independent tools remain available. No searchable OCR PDF, workflow usage-history analytics, scripted automation or contact outreach. P19 is conditional; see P19-EVALUATION-START.md. Physical resource pressure and native sharing remain external.

P19: optional AI structure, auto crop, advanced answer OCR, multi-page question composition, persistent drafts and direct program transfer deferred. Native bank supports cropped/full-page PNG, not embedded original PDF or arbitrary OCR text. Receiver importer has narrower validation than producer; future independent receiver hardening may add complete schema/size limits. Physical devices and real Claude remain external.

## P20
- Complete full same-tree acceptance and physical matrix before final closure; historical P19 receiver evidence is not a new P20 test.
- Expand consistent history and unsaved-work guard to all legacy navigation; current utility warning is informational.
- Full cross-module accessibility audit and first-use demo expansion remain pending; no official WCAG certification.

P20-FINAL local software gates passed: shared temporary guard, six demos, adaptive layout, ten chained scenarios, full exact-tree regression, benchmark/update/receiver tests. Earlier P20 open software-gate notes above are historical. Remaining: browser/OS kill may discard memory-only work (no autosave by design); explicit source/settings replacement may invalidate generated outputs; individually downloaded batch outputs conservatively warn until full successful ZIP export. Inline prose links retain inline sizing; no official accessibility certification. Physical Safari/iOS/Android, device resource limits, native camera/share/VCF, actual Claude host and real-user/commercial evidence remain external. No known critical/high-priority issue in tested Chromium scope.
