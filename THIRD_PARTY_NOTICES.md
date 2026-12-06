# Üçüncü taraf bileşenleri

Özgün Kartvizit kodunun hakları saklıdır. Aşağıdaki bileşenler kendi lisanslarıyla dağıtılır. Kesin sürümler `package-lock.json` içinde yer alır. Üretim paketindeki lisans metinleri Ayarlar ekranından erişilen `licenses.txt` dosyasındadır.

| Bileşen | Lisans |
| --- | --- |
| React, React DOM, Dexie, Tailwind CSS, libphonenumber-js, write-excel-file, Zod | MIT |
| Lucide | ISC ve ikon kaynağına göre MIT |
| Tesseract.js, Tesseract.js Core ve Tesseract OCR dil modelleri | Apache-2.0 |
| @tesseract.js-data/eng ve /tur npm sarmalayıcıları | MIT |
| Workbox, Playwright | Apache-2.0 |
| Vite, Vite React ve PWA eklentileri, Vitest, ESLint, typescript-eslint, fake-indexeddb | MIT |
| TypeScript | Apache-2.0 |
| Plus Jakarta Sans (self-hosted woff2 subsets) | OFL-1.1 |
| Inter (self-hosted woff2 subsets) | OFL-1.1 |

- P21 S2: Plus Jakarta Sans and Inter are vendored under `src/assets/fonts/` (latin + latin-ext) for offline PWA use; no Google Fonts CDN. OFL-1.1.

OCR JS/WASM ve sıkıştırılmış dil dosyaları build sırasında npm kilidindeki sürümlerden kopyalanır. `ocr/` dizini motorun Apache-2.0 lisans metinlerini de içerir. Dil paketleri Tesseract OCR proje modellerinin tarayıcı uyumlu dağıtımlarıdır. [Tesseract modelleri](https://github.com/tesseract-ocr/tessdata_best) · [Dil paketi dağıtımı](https://github.com/naptha/tessdata)

- P2 XLSX reader: read-excel-file 9.3.20 (MIT); local parsing, dynamically loaded in the file worker. Transitive licenses are included in the generated public/licenses.txt.

- P3 QR generator: qrcode 1.5.4 (MIT), browser implementation, local generation. jsQR 1.4.0 (Apache-2.0) is a local QR decoder used by P8 and tests; pngjs 7.0.0 (MIT) is development-only; type packages are development-only. Runtime and transitive notices generated in public/licenses.txt.

- P4: ical.js 2.2.1 (MPL-2.0), yalnız bağımsız ICS test ayrıştırıcısı olarak devDependency; üretim uygulamasına dahil edilmez.

- P7: fflate 0.8.3 (MIT), existing transitive ZIP dependency now explicitly declared; compression/decompression runs locally.
