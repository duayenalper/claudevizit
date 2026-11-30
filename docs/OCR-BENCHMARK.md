# Sentetik OCR benchmark (P1)

`npm ci && npm run build` ardından `npx playwright install chromium` ve `npm run benchmark`. Üretim önizlemesini masaüstü Chromium ile çalıştırır. İsteğe bağlı `OCR_BENCHMARK_OUTPUT` ile sonuç dosyası seçilebilir (varsayılan `docs/OCR-BENCHMARK-BASELINE.json`). Farklı ortamda süre kıyaslaması yaparken donanımı, tarayıcıyı, model sürümünü ve örnekleri sabit tutun.

12 örnek Canvas ile aynı boyutta üretildi: Türkçe/İngilizce, Unicode, çoklu telefon/e-posta, uzun şirket, karmaşık unvan, uluslararası telefon, çift yüz, düşük kontrast, küçük yazı ve 4 derece eğik metin. Veriler kurgusal; örnek alan adları .test, telefonlar örnek numaralar. Beklenen alanlar test kodunda tanımlı. İsim/şirket/unvan Unicode ve boşluk normalizasyonuyla, e-posta listeleri sırasız normalize edilmiş tam eşleşmeyle, telefonlar mevcut telefon normalizasyonuyla karşılaştırılır. Yalnızca beklenen dolu alanlar puanlanır; yanlış pozitif boş alan ölçümü yoktur. Teknik hata ilgili beklenen alanların eşleşmemesi sayılır. Alan eşleşme oranı toplam doğru alan / beklenen alan sayısıdır. Süreler gerçek tarama işleminden alınır; her örnek yeni sayfa açılışıyla worker yeniden başlatır; ilk örnekte kaynak hazırlığı da dahil olabilir.

Başlangıç JSON dosyası gerçek çalıştırma çıktısıdır. Sentetik eşleşme gerçek dünyadaki doğruluk garantisi değildir; P10 için özellikle karmaşık unvan, Türkçe karakterler ve görüntü bozulmalarındaki farklar incelenmelidir. OCR motoru/modeli başarı oranını yükseltmek için değiştirilmedi.

## Başlangıç bulgusu (2026-11-30)
12/12 örnek teknik olarak tamamlandı. 48/49 beklenen alan eşleşti (%97,96). Eğik örneğin e-posta listesi eşleşmedi (9/10 e-posta örneği); P10'da eğiklik ve e-posta ayrıştırma birlikte incelenmeli. İsim, şirket, unvan ve telefon örnekleri tam eşleşti. Ortalama yaklaşık 815 ms, medyan 790 ms (bu çalışma ortamı, masaüstü Chromium; gerçek telefon performansı değildir). Ham kayıt: [baseline](OCR-BENCHMARK-BASELINE.json).
