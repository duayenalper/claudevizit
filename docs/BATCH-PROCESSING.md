# P17 — Toplu işlemler / Batch operations

Araçlar → Toplu işlemler. Choose files (or folder where native browser control supports it), drop files, or explicitly send an image result from P13. Choose one operation/settings, preview first output, process sequentially, inspect per-file state and measured output bytes, download individual results or selected/all successful ZIP. Preserve original files; names apply only to derived output. A partial ZIP never includes a failed file.

Image resizing defaults to proportional fit without enlarging; bounding box, long edge and percentage supported. Fixed canvas padding or explicit center crop supported; crop rejects enlargement. JPEG removes transparency using chosen background. HEIF requires native decode; WebP encoding checked. Target bytes use decimal KB; keep already-small matching formats optionally, otherwise P13 bounded attempts. No guarantee of reaching target. Image metadata cleanup always returns verified PNG, possibly larger. Inspect report includes presence flags only. PDF metadata is limited to Info and catalog XMP; not document sanitization. PDF text extraction does not OCR scanned pages automatically.

No new dependencies. See [contract](BATCH-ENGINE.md), [guide](BATCH-USER-GUIDE.md) and [benchmark](BATCH-BENCHMARK.md).
