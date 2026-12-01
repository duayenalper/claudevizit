# Sentetik OCR benchmark (P1)

`npm ci && npm run build` ardından `npx playwright install chromium` ve `npm run benchmark`. Üretim önizlemesini masaüstü Chromium ile çalıştırır. İsteğe bağlı `OCR_BENCHMARK_OUTPUT` ile sonuç dosyası seçilebilir (varsayılan `docs/OCR-BENCHMARK-BASELINE.json`). Farklı ortamda süre kıyaslaması yaparken donanımı, tarayıcıyı, model sürümünü ve örnekleri sabit tutun.

12 örnek Canvas ile aynı boyutta üretildi: Türkçe/İngilizce, Unicode, çoklu telefon/e-posta, uzun şirket, karmaşık unvan, uluslararası telefon, çift yüz, düşük kontrast, küçük yazı ve 4 derece eğik metin. Veriler kurgusal; örnek alan adları .test, telefonlar örnek numaralar. Beklenen alanlar test kodunda tanımlı. İsim/şirket/unvan Unicode ve boşluk normalizasyonuyla, e-posta listeleri sırasız normalize edilmiş tam eşleşmeyle, telefonlar mevcut telefon normalizasyonuyla karşılaştırılır. Yalnızca beklenen dolu alanlar puanlanır; yanlış pozitif boş alan ölçümü yoktur. Teknik hata ilgili beklenen alanların eşleşmemesi sayılır. Alan eşleşme oranı toplam doğru alan / beklenen alan sayısıdır. Süreler gerçek tarama işleminden alınır; her örnek yeni sayfa açılışıyla worker yeniden başlatır; ilk örnekte kaynak hazırlığı da dahil olabilir.

Başlangıç JSON dosyası gerçek çalıştırma çıktısıdır. Sentetik eşleşme gerçek dünyadaki doğruluk garantisi değildir; P10 için özellikle karmaşık unvan, Türkçe karakterler ve görüntü bozulmalarındaki farklar incelenmelidir. OCR motoru/modeli başarı oranını yükseltmek için değiştirilmedi.

## Başlangıç bulgusu (2026-11-30)
12/12 örnek teknik olarak tamamlandı. 48/49 beklenen alan eşleşti (%97,96). Eğik örneğin e-posta listesi eşleşmedi (9/10 e-posta örneği); P10'da eğiklik ve e-posta ayrıştırma birlikte incelenmeli. İsim, şirket, unvan ve telefon örnekleri tam eşleşti. Ortalama yaklaşık 815 ms, medyan 790 ms (bu çalışma ortamı, masaüstü Chromium; gerçek telefon performansı değildir). Ham kayıt: [baseline](OCR-BENCHMARK-BASELINE.json).

## P10 — same-session Chromium synthetic comparison

P1 historical results remain unchanged. The P10 start was measured at eda11c4 before algorithm changes. Both runs used the same Chromium executable, local Tesseract resources and fixtures, sequentially, on the development host; not a physical phone. Timing includes recognition and draft construction, not all interactive cropping or user review. Cache and host load may vary. P10 challenge enhanced mode explicitly accepts crop suggestions, rotates the 90° example manually, selects appropriate profiles and uses sparse layout for the two-column example. It is not an unattended recognition benchmark.

| Metric | P1 historical | P10 start | P10 final |
|---|---:|---:|---:|
| Reference cases / technical errors | 12 / 0 | 12 / 0 | 12 / 0 |
| Reference matched fields | 48/49 (97.96%) | 48/49 (97.96%) | 48/49 (97.96%) |
| Reference name/company/title | 12/12 each | 12/12 each | 12/12 each |
| Reference phones / emails | 3/3; 9/10 | 3/3; 9/10 | 3/3; 9/10 |
| Reference mean ms | 815 | 1450 | 1229 |
| Reference median ms | 790 | 1629 | 1493 |
| Challenge matches | — | 29/48 (60.42%) | 40/48 (83.33%) |
| Challenge wrong / missing | — | 3 / 16 | 4 / 4 |
| Challenge name/company/title | — | 5/8; 6/8; 6/8 | 8/8 each |
| Challenge phone/email/web | — | 4/8; 4/8; 4/8 | 5/8; 4/8; 7/8 |
| Challenge mean / median ms | — | 1781 / 1819 | 1614 / 1682 |
| Challenge OCR mean ms | — | 406 | 318 |
| Challenge image preparation mean ms | — | not instrumented | 963 |

Challenge per case matched fields (out of six): border 4→6, perspective 6→6, shadow 4→5, faint 0→5, small 5→4, dark 6→5, rotated90 0→5, two-columns 4→4. 8/8 suggestions accepted in the curated enhanced examples; not a general crop success rate. Challenge gain +22.92 percentage points, but incorrectly extracted fields increased by one, small and dark examples regressed, and email accuracy remains limited. Reference median decreased 8.3%; no causal speed claim given caching/load and excluded interactive time. No isolated causal estimate for every transformation or physical memory measurement. No new dependency or language model. Keep the explicit original/profile selection and review.

Reproduce: `npm run build`, then `P10_ENHANCED=1 OCR_BENCHMARK_OUTPUT=docs/OCR-BENCHMARK-P10-FINAL.json P10_CHALLENGE_OUTPUT=docs/OCR-CHALLENGE-P10-FINAL.json npm run benchmark`. Start evidence is stored separately (original code at eda11c4, challenge fixture runner without enhanced mode). See IMAGE-PROCESSING.md for device checklist.

P12 fresh start/final runs preserved 48/49 standard and 40/48 challenge. Independent four-card contact holdout: emails 4/5 both, phones 3/3 both, false-positive phones 1→0. Exact results stored as OCR-BENCHMARK-P12-{START,FINAL}.json, OCR-CHALLENGE-P12-{START,FINAL}.json and OCR-HOLDOUT-P12-{START,FINAL}.json. Run with explicit output paths; npm run benchmark:p12 is independent of historical fixtures.
