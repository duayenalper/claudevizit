# P17 batch engine / P18 operation contract

`batch-modes.ts` defines the lightweight navigation IDs; `batch-engine.ts` owns the typed BatchOptions, BatchRow, BatchResult and sequential runner without UI or IndexedDB. Each operation is one mode and its natural settings, not a multi-step workflow.

| Mode | Input | Output / validation |
|---|---|---|
| compress / target / resize / convert | JPEG, PNG, WebP, HEIF only if browser decoder succeeds | JPEG, PNG or WebP verified by P13; target checks actual bytes, explicit unmet failure |
| clean | supported still image | P16 verified fresh PNG, no EXIF/IPTC/XMP, visible content remains |
| inspect | supported still image | JSON with format/dimensions and presence flags (no coordinates or raw fields) |
| watermark | supported still image | P16 fresh PNG, normalized position, text/logo |
| OCR | supported still image | P14 shared serial OCR, nonempty TXT |
| PDF text | PDF | P15 selectable text, ordered page boundaries; empty document is failure, mixed missing layers flagged |
| PDF clean | PDF | P16 scoped Info/catalog XMP verified removal; explicit consent |
| rename | nonempty file up to 50 MiB | unchanged bytes; names sanitized and collision-resolved |

Call `addBatch(rows, files, mode)`, then `runBatch(rows, options, signal, update)`. `processBatchFile` is also independently callable. States: waiting → validating → processing → done/failed/cancelled. Cancellation checks before each file and after each asynchronous result; unmount aborts and stale outputs are discarded. No automatic retry; retryBatch retains successful outputs and only resets failed/cancelled rows. Progress is measured terminal-row count; no ETA. Completed results lock settings until cleared; new inputs can use the same settings. Distinct selections sharing names remain separate; identical File object references are deduplicated.

Limits: 100 files, 20 PDF files, 80 MiB cumulative input, 50 MiB retained outputs; P13/P15 per-file limits remain. One active file, one shared OCR worker, PDF reader destroyed per file. ZIP uses existing fflate async store mode, bounded by 50 MiB output, reads one file at a time and creates one archive. ZIP entry names are flat and collision-safe; no external paths. ZIP memory still includes input and output buffers; split into smaller sessions on resource-constrained devices.

P18 may use the typed options, processor and result contract directly; no general workflow graph, preset persistence or automation added. Conditional PDF raster compression/render/watermark and PDF OCR are deferred to keep batch resources and consent simple.
