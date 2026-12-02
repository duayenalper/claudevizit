# P19 measured benchmark

Chromium headless on isolated Linux, synthetic 300×200 pt PDF pages with text. See EDUCATIONAL-MATERIAL-BENCHMARK-P19.json. PDF opening includes route/input overhead, render includes sequential 180 DPI page render + PNG question encoding; package includes validation and ZIP generation.

| Questions | PDF open ms | Render/crop ms | ZIP ms | ZIP bytes |
|---:|---:|---:|---:|---:|
| 5 | 441 | 842 | 91 | 98975 |
| 10 | 263 | 1332 | 99 | 199323 |
| 25 | 244 | 2841 | 138 | 502497 |
| 50 | 248 | 5865 | 341 | 1016201 |

All 90 questions in benchmark groups exported. Receiver final measured 47 ms for five-question bank, 83 ms for three-question bank in separate isolated browser test. Synthetic low-complexity pages, not representative of large commercial books or physical device memory. No peak heap or timed OCR/crop-only measurement claimed. 100 is a bounded session maximum, not confirmed physical-device capacity.
