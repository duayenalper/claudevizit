# P15 PDF benchmark — 2026-12-01

Chromium desktop headless, Node 24.22.3. Synthetic non-personal fixtures. Timing measured through UI on the shared test host; not isolated engine time or mobile performance guarantee. Input and output byte counts are from actual files. PDF output re-opened and structural page count, order and mixed dimensions verified. PDF.js preview/text independently exercised by E2E; PDF-lib structural verification at service output.

| Pages | Input bytes | Output bytes | Open ms | Preview ms | Copy ms |
|---:|---:|---:|---:|---:|---:|
| 1 | 866 | 863 | 1028 | 7 | 114 |
| 5 | 1712 | 1749 | 288 | 222 | 101 |
| 10 | 2751 | 2833 | 235 | 113 | 94 |
| 20 | 4819 | 4984 | 257 | 111 | 102 |
| 50 | 11288 | 12102 | 245 | 212 | 103 |
| 100 | 21980 | 23589 | 258 | 251 | 140 |

These are small text PDFs with alternating dimensions, not 100-page high-resolution scans or physical memory pressure tests. Copy may increase size; no lossless optimization claim.

## Image-based target compression
1600×1200 deterministic noisy PNG in a 600×450pt synthetic single-page PDF. 5,762,718 bytes → 277,596 bytes (95.2% reduction), target 500,000 bytes reached at 120 DPI / 64% JPEG in 2 attempts, measured UI 1020 ms. Output reopens with 1 page and original point dimensions. Noise fixture represents a worst-case compressible raster, not typical savings. Lossy resampling/JPEG quality trade-off; no measured perceptual fidelity or preserved selectable text. Impossible 1-byte target explicitly reports not reached. PDF copy, which preserves page stream content as supported, is separate from raster compression.

12 MP synthetic gradient photo (4000×3000) input 279,536 bytes → PDF 55,832 bytes, input inspection 303 ms, PDF creation 1396 ms, landscape A4 841.89×595.28pt. Reopened page count 1. P13 scales to max 2400 long edge. Not a noisy camera-photo memory stress test.

Text extraction E2E checks English, embedded Turkish glyphs (DejaVu Sans synthetic fixture), raster-only detection then explicit local OCR, invalid/encrypted rejection (synthetic pypdf fixture), rotated and mixed-size pages, sequential PNG/JPEG output and correct dimensions, cancellation and offline reload. Data files are generated entirely from synthetic inputs; no user data.

Existing reruns: card OCR 48/49 standard, 40/48 challenge, 0 holdout phone false positives; P14 original CER 4.26%/WER 8.55%, auto CER 0.73%/WER 3.25%, unchanged, 0 technical errors. P13 image benchmark and P14 1/5/10/20-page benchmark passed. Raw snapshots suffix -P15.json preserve all prior evidence.

Repeat: `P15_PDF_OUTPUT=/tmp/p15-pdf.json P15_COMPRESS_OUTPUT=/tmp/p15-compress.json P15_PHOTO_OUTPUT=/tmp/p15-photo.json npm run benchmark:p15`.
