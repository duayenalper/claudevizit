# Üç ürün — kalite odaklı iyileştirme

Baseline: 84437d7 (three-product Pages deployment). No new backend, API, repository, schema version or user data. Existing PWA identity, local archive/backup contracts and legacy tool URLs remain. DuayenPDF repository untouched.

## Addressed findings

- Card scanner uses the shared BusinessCardParser with bounded image preparation and sparse layout recognition, not the former first-line heuristic/projection. Recognition drafts retain complete Card arrays; both personal and saved contacts support multiple phone/email/web entries. Source photo preview is temporary, and raw recognized text is available for manual review before saving. OCR guesses are never guaranteed; no automatic archive save. Multiple Claude response cards are selectable; the external manual JSON path is in advanced options.
- In the audited synthetic company-first card (EXAMPLE STUDIO / DENIZ KAYA / PRODUCT MANAGER / two phones / two emails), the old live UI swapped the name/company and omitted second values. Local new OCR returned DENİZ KAYA, EXAMPLE STUDIO, PRODUCT MANAGER, both numbers and both emails. Turkish/English OCR may differ on dotted I; review remains necessary.
- ImageBatch includes actual before/after previews, localized actionable per-file errors, and a confirmed path to keep failed inputs while changing settings after successful outputs have been downloaded. The existing bounded sequential runner and actual ZIP verification are preserved. No promise that all files achieve a byte target.
- DocPrep's scanner groups optional OCR and prepares all reviewed pages for PDF in one action. The separate compression tool is explicitly named scanned PDF compression; raster loss and source preservation are stated. Legacy tool workflows retain their documented controls.

## Acceptance scope

Use `npm run e2e -- tests/p21-acceptance.spec.ts tests/products.spec.ts tests/document-tools.spec.ts tests/pdf-tools.spec.ts` with the production build, including real OCR, multiple fields, partial ZIP, synthetic 4000×3000 JPEG input, PDF download and reopen. The test fixtures are synthetic; actual phone camera, native VCF import, physical HEIC/low-memory performance, and real Claude host/user studies remain unverified.
