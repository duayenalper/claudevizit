# Duayen Tools R0-FINAL — release candidate (NOT RELEASED)

Date: 2026-12-11. Base: `767aa68ecf9f4b9fc44218fa6cb18b5528f0ddb2`.
Remote branch: release/duayen-tools-r0. The source remains the existing repository.

## Delivered
- P01: Duayen Tools hub, Duayen Cards, existing three module names; TR/EN slogan, original four-tile SVG and PNG/PWA icons; HTML, social metadata, generated SEO, privacy, documentation and legacy visible branding.
- P02: Root build verified with target canonical; same-origin PWA identity/scope and persisted storage keys retained. See [migration plan](DOMAIN-MIGRATION.md). No production DNS, redirects, storage schema or hosting changes.
- P03: Existing regression suite retained, only expected brand strings updated. Added release smoke for the four routes, 375/768/1440 widths, theme/language and example processing upload observation.
- P04: Manifest description and legacy logo aligned. No new dependencies or processing engines.

## Evidence and gates
Baseline source tree (P01–P03): `fbb1c25e4329d388402889b1a8d4917e51b1d3f8`. Local verified:
- npm ci succeeded; lint and typecheck succeeded; Vitest 226/226, 24 files passed.
- npm run build and npm run build:artifact succeeded. SEO: 93 canonical URLs, 88 unique descriptions, reciprocal languages and internal links.
- Target-origin build with VITE_DEPLOY_ROOT=1 and VITE_PUBLIC_URL=https://tools.duayenalper.com/ succeeded (same SEO counts).
- Focused Playwright: 34 cases could not launch the local Chromium executable (missing /usr/lib/chromium/chromium); Playwright Chromium/WebKit installation failed due CDN access. These are environment-blocked, not passing cases. Full E2E and physical Safari/Chrome are unverified in this run.

| Gate | Status | Evidence / outstanding |
|---|---|---|
| K01 | KAL / unverified | All four build entries and HTML/SEO verified; new tree runtime not yet tested |
| K02 | KAL / partial | Visible branded source, HTML and manifest updated; runtime sweep pending; legacy identifiers, URLs, export filenames and calendar IDs deliberately retained |
| K03 | KAL / unverified | 10 DocPrep operations unchanged; browser functional tests blocked |
| K04 | KAL / unverified | Existing test checks 3 real WebP entries in ZIP; new tree browser test blocked |
| K05 | KAL / unverified | Existing test checks 3 verified questions and BANK v1 bytes; actual receiver import not rerun |
| K06 | KAL / unverified | Existing backup contract untouched; browser restore verification blocked |
| K07 | KAL / partial | Unit 226/226, lint/typecheck/build successful; full E2E pending |
| K08 | KAL / partial | SEO link validation passed; critical runtime console sweep pending |
| K09 | KAL / unverified | Added test at 375/768/1440; browser unavailable |
| K10 | KAL / unverified | No upload mechanism introduced; smoke request observation pending |
| K11 | KAL / partial | Production and target-origin build passed; deployment not performed/verified |
| K12 | KAL / partial | No persistence or scope changes; old origin intact; cross-origin migration still requires independent hosting, DNS/TLS and synthetic export/import proof |

## Commits (GitHub)
- P01: 909db5648fb9349bf490281f38b1a64f45f804f5
- P02: ba3fcac4263aaa0d09e73a6075c9739091d1d9be
- P03: 07783949d9177d1c4cc4cee2e4588f1f98958e87
- P04: this report's commit.

## Release decision
Existing public address: https://claudevizit.duayenalper.com/ (previous production; unchanged).
Target address: https://tools.duayenalper.com/ (not verified live).
Use PR CI for regression evidence, then verify new domain and old-origin migration before production cutover. Don't tag v1.0 or assert release completion until mandatory gates pass. Keep the previous origin available; do not automatically redirect users away from their IndexedDB data.
