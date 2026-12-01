# Modular expansion decisions — Roadmap 3

Stay in the current repository and static PWA. Professional contact workflows remain the default product; no module hub or document feature is added in P12.

| Existing boundary | Future use and constraint |
|---|---|
| images.ts, card-geometry.ts, image-profiles.ts | P13 separate bounded generic decode/transform/encode from card-only corner heuristics. Keep current signatures as compatibility wrappers. Explicit disposal and byte/pixel limits; never persist intermediate image copies. |
| ocr.ts and parser.ts | Recognizer returns raw text/line confidence; contact parser independent of database. P14 document extraction consumes OCR text without assuming contact fields. No invented text, local model assets and serial worker ownership. |
| file-contract.ts, export.ts, bridge-reader/worker and vault-worker | Reuse bounded local file reading, typed results, explicit cancellation and delivery outcomes. Do not use full backups as generic file conversion payload. |
| PDF operations (P15) | Evaluate local PDF library by fixture, bundle, memory, license and browser support only at P15. No library or PDF execution engine now. |
| Privacy tools (P16) | Explicit opt-in transform, preview and export; distinguish cosmetic covering from actual removal. Never assert unrecoverable redaction without tests. |
| Batch jobs (P17) | Start from measured resource use, bounded work queue and per-file result; no universal framework now. |
| Professional workflows (P18) | Explicit user presets, local data contracts; no automatic sending. |
| Duayen PDF (P19) | Conditional validation of user need; versioned portable handoff with explicit consent, no shared DB, cross-origin storage assumption or compulsory account. |

P13 start: preserve P12 acceptance baseline and original OCR fixtures; test image format, pixel bounds, aspect ratio, orientation, cancellation, memory cleanup and caller compatibility. Measure independent images and use existing local pipeline before adding libraries. Only extract code where a real caller needs it.

P13 implementation boundary is now image-decode.ts and image-tools.ts (see IMAGE-TOOLS.md). P14 can reuse decoded dimensions, bounded transformations, cancellation and verified output; keep the card heuristics separate and do not introduce persistence by default.

P14 adds the temporary DocumentPage/DocumentSession contract and document OCR layout. P15 may consume confirmed processed Files and ordered page dimensions; no PDF dependency was added by P14. See DOCUMENT-TOOLS.md.

P15 implements shared local PDF engine, immutable page references, bounded render, and explicit verified output. P16 may reuse these boundaries but secure redaction needs separate design and verification; no redaction implemented. P19 remains conditional and no external repository touched.

P16 adds verified privacy transforms and document preparation; P17 may reuse the service contracts in DOCUMENT-PREPARATION.md with bounded sequential work, explicit cancellation and delivery; no batch engine exists yet.

P17 adds a bounded sequential operation runner and per-file typed outcome, described in BATCH-ENGINE.md. P18 may reuse it for explicit presets; no saved presets or chains implemented.

P18 provides strict v1 linear workflow definitions, P17 sequential reuse and separate settings-only template persistence. Future P19 requires demand and explicit portable contract; no Duayen PDF changes.
