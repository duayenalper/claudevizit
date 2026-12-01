# P14 synthetic general OCR benchmark — 2026-12-01

Chromium desktop headless, existing local Tesseract.js TUR+ENG, Node 24.22.3. 22 deterministic generated images (20 categories + 2 distinct held-out text samples), 44 recognitions in each run. No personal data. Compare original visual filter (full geometry, shared decode and PNG encoding, no enhancement; not a direct untouched-byte engine baseline) to optional auto filter; same OCR PSM AUTO for both. Whitespace normalized for CER/WER; macro-average per image. Browser UI timing includes interaction/wait overhead, first resource preparation and concurrent tests, not isolated CPU performance.

| Metric | Original (final run) | Initial auto | Revised auto (final run) |
|---|---:|---:|---:|
| Mean CER | 4.26% | 5.27% | 0.73% |
| Mean WER | 8.55% | 7.79% | 3.25% |
| Technical errors | 0/22 | 0/22 | 0/22 |
| Extracted normalized characters | 766 | see initial JSON | 792 |
| Median preparation | 1373.5 ms | 1372.5 ms | 1365.5 ms |
| Median OCR UI elapsed | 229.5 ms | 226.5 ms | 231.0 ms |
| Median total | 1618 ms | 1631.5 ms | 1633 ms |
| Holdout CER/WER | 0/0 both | 0/0 both | 0/0 both |

Discovery: original shadow CER 68.3%, WER 83.3%; initial auto shadow yielded empty text (100%/100%). Added conservative coarse-grid paper illumination normalization with interpolation only for nonuniform light paper, preserving existing mild profile on other inputs. Revised auto shadow 0/0; original table 9.4% CER / 33.3% WER, revised auto 0/0. Numbers remain 16% CER / 71.4% WER in both. Other final samples exact after whitespace normalization. Original remains default; auto is user-selected. Real-world accuracy, math/handwriting and physical memory pressure are not guaranteed. Perspective sample simulates affine distortion, not a real phone capture.

| Multi-page synthetic session | Add pages | Sequential OCR incl. first resource prep | Recognized |
|---|---:|---:|---:|
| 1 | 171 ms | 1561 ms | 1/1 |
| 5 | 306 ms | 891 ms | 5/5 |
| 10 | 348 ms | 1356 ms | 10/10 |
| 20 | 1022 ms | 1883 ms | 20/20 |

Warm worker after first sample; identical small 800×600 synthetic pages, not a physical memory stress guarantee. Source bytes 21,783/page. Raw evidence DOCUMENT-OCR-BENCHMARK-P14-INITIAL.json, DOCUMENT-OCR-BENCHMARK-P14.json and DOCUMENT-MULTIPAGE-P14.json.

Existing card OCR 48/49 standard and 40/48 challenge (unchanged), P12 phone holdout false positives 0; new snapshots OCR-BENCHMARK-P14.json, OCR-CHALLENGE-P14.json, OCR-HOLDOUT-P14.json. P13 image utility benchmark passed, snapshot IMAGE-TOOLS-BENCHMARK-P14.json. No previous benchmark overwritten.

Repeat: `P14_DOCUMENT_OUTPUT=/tmp/p14-doc.json P14_MULTIPAGE_OUTPUT=/tmp/p14-multi.json npm run benchmark:p14` against production build.
