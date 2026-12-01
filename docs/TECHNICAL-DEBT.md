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
