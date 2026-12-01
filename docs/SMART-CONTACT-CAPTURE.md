# Smart Contact Capture / Akıllı kişi yakalama (P8)

Tara → QR Kod Oku: açıkça kamerayı başlatın, arka kamera tercih edilir; kamera değiştirilebilir. Görsel seçme alternatifi JPEG, PNG, WebP (25 MiB, çözümleme sonrası 48 MP sınırı; canvas 1800 px/1000 px). Tek QR sonucu; birden fazla kod garantisi yok. jsQR 1.4.0 (Apache-2.0), önceden geliştirme bağımlılığıydı, artık yerel çalışma zamanı bağımlılığı. BarcodeDetector'a bağlı değil. Kamera 960 px ve 250 ms aralıkla taranır. Başarı, iptal, ekran değiştirme, arka plan veya hata halinde track'ler durdurulur.

vCard 2.1/3.0/4.0 mevcut P2 okuyucusunu kullanır; desteklenmeyen özellikler inceleme uyarısı verir. MECARD N/TEL/EMAIL/ADR/ORG/URL/NOTE; tel/mailto ve güvenli HTTP(S) web adresleri; düz metin. Bağlantı yalnız kullanıcı tıklarsa açılır. Wi-Fi, OTP, ödeme ve diğer desteklenmeyen içerikler işlenmez.

Tara → Metinden Kişi Oluştur: manuel yapıştırma, açık pano düğmesi, UTF-8 TXT (128 KiB); boş satırlar veya açık başlıklarla ayrı adaylar; belirsiz metni elle seçip işleyin. OCR ayrıştırıcısının unvan/şirket/adres sınıflandırıcısı yeniden kullanılır, fakat OCR skoru veya ham OCR verisi yazılmaz. İsim önerileri inceleme gerektirir, e-posta kullanıcı adından veya alan adından isim/şirket türetilmez. Adaylar tek tek mevcut editörde incelenir; kaydetmeden arşive yazılmaz. Kullanılmayan kaynak metin geçicidir; not alanına yalnız kullanıcı seçtiği metni ekler. Uzun veya karmaşık zincirlerin kusursuz ayrıştırılması vaat edilmez.

Kayıtlar manual sourceType + importSource qr/text kullanır; P6 kaynak sayımları ve filtreler güncellendi. Mevcut JSON/CVault v1 formatları veri kaybı olmadan yeni kaynakları destekler; eski sürümlerin yeni kaynak değerini okuyabilmesi garanti edilmez. Artifact v1 portatif çıktıda QR/metin kaynak etiketi kaldırılır, ham kaynak gönderilmez. Editör benzer kayıt kararı, mevcut kayıt koruma, birleştirme ve etkinlik bağlantısını kullanır. Yeni taslakların mevcut kaydı güncellemesi geri alınabilir. PWA önbelleği lazy chunk dahil çevrimdışı çalışmayı destekler.

## Fiziksel cihaz planı (bekliyor)
iPhone Safari/PWA ve Android Chrome/PWA: kamera izni verme/reddetme, arka/ön kamera, diğer telefondan P3 QR, ekran görüntüsü ve galeri, bozuk görsel, Türkçe ve çoklu telefon/e-posta, düzenleme/iptal/kaydetme, aynı QR mükerrer kararı, etkinlik bağlantısı, imza ve WhatsApp metni, pano reddi, TXT, arka plana geçiş ve kamera kapanması, internet kapalı QR/metin ve kayıt, P7 tam kasa oluşturma/geri yükleme. Önce sentetik veriyle test edin. Tarayıcı emülasyonu fiziksel cihaz doğrulaması değildir.

## Sınırlar
HEIC/HEIF dönüşümü P10; işletim sistemi paylaşım hedefi P9. Tek QR, çok yoğun/küçük veya kötü çekilmiş kodlar başarısız olabilir. Fiziksel kamera algılama süresi, kaynak kullanımı ve gerçek kullanıcı doğruluğu ölçülmedi.

## Sentetik benchmark (Node/Vitest, 1 Aralık 2026)
`npx vitest run tests/smart-capture.test.ts`: 26/26. QR veri eşleşmesi 6/6 pozitif; beyaz negatif örnek doğru reddedildi. Sade 22 ms, yoğun 47 ms, MECARD 2 ms, küçük 1 ms, 90° döndürülmüş 7 ms, kart yüzeyi 35 ms (ortalama 19 ms, medyan 14,5 ms). On metin örneğinde aday sayıları ve açık alan beklentileri kontrol edildi; 0,06–1,32 ms, ortalama yaklaşık 0,43 ms, 15 açık alan beklentisi + 2 telefon eşleşmesi doğrulandı. Belirsiz e-posta kimliği boş bırakıldı; tüm metin taslakları inceleme işaretli. Bu veri seti gerçek kullanıcı doğruluğu veya canlı kamera hızı garantisi değildir.

Build: SmartCapture lazy chunk 144,54 kB / gzip 52,92 kB; Workbox precache 44 entries, 1690,10 KiB vs P7 1535,07 KiB. No additional runtime service, no database migration.

## Automated acceptance
138/138 unit/integration tests passed. Full E2E run: 60 passed, 2 P3-to-P8 privacy assertions had an ambiguous text selector; the selector was corrected without reducing coverage. Subsequent targeted run passed all 10 cases (both P3 end-to-end tests and eight P8 cases), including screen QR image, QR-only PNG, full card PNG, multiple candidates, existing contact/event link and camera stop on cancellation/editor/navigation. Combined unique E2E cases: 64/64. Lint, TypeScript, production, Artifact and SEO build checks passed. Physical device acceptance remains pending.

Existing P1 OCR benchmark: 1/1 passed, 12 synthetic cards, 48/49 fields (97.96%), 0 technical failures, mean 1553 ms and median 1616 ms. Report: OCR-BENCHMARK-P8.json. Timing is not comparable to prior hardware/runtime without controlling conditions.
