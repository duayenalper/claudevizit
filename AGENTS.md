# Claudevizit development instructions

- Read README.md, ROADMAP.md, docs/ARCHITECTURE.md, docs/TECHNICAL-DEBT.md and current package acceptance evidence before changes.
- Local-first static PWA; no automatic uploads, accounts, external paid APIs or new backend. Explicit Claude manual transfer only.
- Preserve PWA ID/scope/base path, IndexedDB v1–v5 data, legacy JSON, CVault and Artifact v1 contracts; no destructive migrations, real user data or silent truncation.
- Keep Turkish/English, mobile layout and existing local OCR. Distinguish offline shell, downloaded OCR resources, host and physical device acceptance.
- Use existing dependencies and small targeted changes. Do not start later roadmap packages without instruction.
- Run npm ci, lint, typecheck, test, build, build:artifact, e2e; benchmark with explicit output paths so historical fixtures/results are never overwritten. Record actual outcomes, limitations and regression evidence. Do not weaken tests.
- For changes in image/OCR/file processing use pure service functions where practical. P13+ expansion boundaries are described in docs/MODULAR-EXPANSION.md.
- Preserve user changes and use fast-forward or reviewed merges; no force push. Verify Pages deployment when authorized. Do not claim deployment before checking live output.
- P13+ image tools use image-decode.ts and image-tools.ts; keep OCR wrappers compatible. Always verify output actual MIME/signature, measured bytes, pixel bounds, cancellation and cleanup. Do not add persistence or upload for utility images by default.
- P14 document tools keep temporary ordered page state in memory; raw OCR and edited text separate. Reuse shared OCR queue with document layout, never route general text to card parsing without explicit user action. P15 starts from the documented page contract, not persistent document storage.
- P15 PDF tools reuse pdf-engine.ts, P13 image transform and P14 document contract. Keep PDF chunks and resources optional and same-origin; reject encrypted/invalid inputs, verify page count and actual bytes, warn before losing interactive features or rasterization. Never claim copy/raster rectangles are secure redaction.
