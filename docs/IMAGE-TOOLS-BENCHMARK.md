# P13 synthetic image benchmark

Development host Node 24.22.3, npm 11.19.1, Chromium 158.0.8127.0 headless. No physical phone. Synthetic gradient/pattern images generated locally, sequential test; decode and end-to-end transform measured in browser (transform includes decode/drawing/encode). Timing includes scheduler variability, not user interaction or network. No pre-P13 equivalent tool speed claim.

| Input | Output | Source bytes | Output bytes | Decode ms | Transform ms | Encodes |
|---|---|---:|---:|---:|---:|---:|
| PNG 320×240 | JPEG 320×240 | 81548 | 19433 | 8 | 1023 | 1 |
| JPEG 4000×3000 | JPEG 4000×3000 | 1884222 | 938757 | 91 | 1178 | 1 |
| PNG 2400×1800 | WebP 2400×1800 | 4273974 | 363408 | 89 | 449 | 1 |
| JPEG 1600×1200 target 100 KB | JPEG 1600×1200 | 790256 | 33803 | 23 | 5115 | 5 |

Output sizes are measured, not guarantees for other images. Target result fits without downscale. E2E also checks impossible one-byte target stays unmet, actual byte signatures, decoded dimensions/alpha, EXIF orientation 6, explicit cancel, offline and source/result URL cleanup. Native browser encode can take seconds; no worker or codec performance claims. Physical low-memory and prolonged soak unmeasured.

Run `P13_IMAGE_OUTPUT=/tmp/p13-images.json npm run benchmark:p13` after production build. Raw evidence: IMAGE-TOOLS-BENCHMARK.json.
