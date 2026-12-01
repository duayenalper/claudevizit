# P18 — Local workflow engine

`workflow-schema.ts` validates an allowlisted v1 definition; `workflow-engine.ts` calls the existing `runBatch` and `processBatchFile` for serial per-file execution. No scripts, network actions, external services or generic graph engine. Each file starts from its original input; one failed step stops that file, independent files continue. Abort is propagated to existing OCR/PDF/image operations; late results are discarded by P17. Retry starts failed/cancelled files from source; successful outputs retain their original settings.

| Step | Input → output | Constraints |
|---|---|---|
| image | still image → JPEG/PNG/WebP | P17 proportional contain/pad/crop, format and quality combined; no upscaling in contain/crop; crop needs run consent |
| target | image → JPEG/PNG/WebP | actual byte target, optional downscale; final output must satisfy smallest requested target |
| clean | image → PNG | P16 verified clean PNG |
| verify-clean | image → same image | actual decode and scoped metadata verification; final image checked again if needed |
| watermark | image → PNG | text only; no embedded logo/file in template |
| pdf-create | image → A4 PDF | one input, one output; P15 PDF creation |
| pdf-clean | PDF → PDF | scoped Info/catalog XMP, per-run consent; not sanitization |
| text | image/PDF → TXT | P14 OCR or P15 text layer; optional 20-page/file scanned-page fallback with run consent, actual nonempty OCR |
| tidy-text | TXT → TXT | whitespace only; line joining explicit |

Clean/verify steps require an image final output; unsupported chains rejected before execution. PDF merge/split, document session and two-sided PDF remain independent user-controlled tools. No multi-input aggregation except ZIP/combined TXT. Limits 8 steps, 100 files (20 PDF), 80 MiB input, 50 MiB output and existing P13/P15 bounds. PDF fallback scans only pages without text; no automatic scan without consent. No advanced raster PDF compression or searchable PDF.

P13 image size/format/quality combined in one logical step; P17 padding uses bounded intermediate PNG. No reordering or silent removal of steps. A final metadata check is scoped to supported fields; not anonymization. Explicit user share/download, safe flat ZIP names and collision handling inherited from P17.
