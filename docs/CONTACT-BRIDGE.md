# Rehber Köprüsü / Contact Bridge (P2)

## Kullanım
Ana menü → Rehber. VCF, UTF-8 CSV ve XLSX açın; XLS desteklenmez. VCF doğrudan önizlenir. CSV/XLSX için çalışma sayfasını, başlık satırını ve sütun eşleşmelerini seçin. Tanınmayan sütunlar yok sayılır; kullanıcı telefon/e-posta sütunlarının her birini ayrı eşleyebilir. Önizleme toplam/geçerli/eksik/geçersiz/benzer/seçili sayıları, arama ve 50 kayıtlık sayfalama sunar.

- **Rehber taşıma:** Arşive hiçbir yazma olmaz. Birden fazla dosya eklenebilir; çalışma alanı sayfadan ayrılma/yenileme veya temizleme ile kaybolur.
- **Arşive aktarma:** Seçili kişiler açık onaydan sonra tek Dexie transaction içinde yazılır. Arşiv adaylarında varsayılan mevcut kaydı korumaktır; ayrı ekle, birleştir, güncelle veya atla seçilebilir. Çalışma alanı adayları ayrıca gösterilir, otomatik birleştirme yoktur. Aynı isim, telefon veya e-posta yalnızca aday üretir; ortak telefon kişilerin aynı olduğunu kanıtlamaz. Ülke kodu eksik numaraya ülke tahmini yapılmaz. Aday listesi anahtar başına 20 kayıtla sınırlıdır.
- **Dışa aktarma:** Seçili kişiler (veya tümünü seç) VCF/CSV/XLSX/JSON; seçilen biçim için sistem paylaşımı veya indirme. Paylaşım sonucu rehbere gerçekten kaydedildiğini doğrulamaz. Orijinal dosyayı saklayın.

## Model ve vCard uyumluluğu
2.1, 3.0 ve 4.0, UTF-8/BOM, CRLF/LF, katlanmış satırlar, vCard kaçışları ve quoted-printable (belirtilen charset, tarayıcının desteklediği ölçüde) okunur. FN/N/ORG/TITLE/ROLE/TEL/EMAIL/URL/ADR/NOTE/CATEGORIES modelde temsil edildiği ölçüde eşlenir. UUID yerel olarak üretilir; UID sadece geçici aday eşleşmesinde kullanılır. Arşivde isteğe bağlı importSource (vcf/csv/xlsx) bilgisi bulunur; eski JSON geçerlidir, OCR ölçümüne kayıt eklenmez.

Değiştirilmemiş VCF kartlarının özgün fiziksel satırları ve sürümleri geçici alanda saklanır, VCF çıktısında CRLF ile yeniden sunulur. PHOTO, BDAY, NICKNAME, IMPP, REV, UID, özel Apple etiketleri, ek adres bileşenleri vb. özgün VCF'de kalabilir ancak arşiv/CSV/XLSX/JSON'a dönüştürmede kaybolabilir. Fotoğraf verisi çözülmez, harici fotoğraf URL'si istenmez. VCF sürümleri karışık dosyalar hedef uygulamaya göre farklı desteklenebilir; fiziksel doğrulama yoktur. İki geçici kartı açık onayla birleştirme özgün özellikleri standart vCard 3.0 alanlarına dönüştürür; ek alanlar kaybolabilir. Yeni oluşturulan VCF kartları v3.0. Kayıpsız aktarım garanti edilmez. UTF-8 olmayan tüm dosya kodlamaları, 2.1'in eski katlanmamış BASE64 devam satırları ve tüm üretici uzantıları garanti edilmez.

CSV virgül, noktalı virgül ve sekme algılar; tırnak/çift tırnak/satır sonu destekler. XLSX verileri read-excel-file (MIT) ile yüklenir; formül çalıştırılmaz, önceden hesaplanmış hücre değerleri okunabilir. Telefon metin hücresiyse baştaki sıfır korunur; Excel'in kaybettiği sıfırlar veya yuvarlanmış sayılar tahmin edilmez. Mevcut formül enjeksiyonu koruması dışa aktarımda devam eder.

## Telefon taşıma / sıfırlama
1. iPhone Kişiler → Listeler → hedef listeye uzun bas → Dışa Aktar, veya iCloud.com Kişiler (tablet/bilgisayar). Android Google Kişiler → Düzenle/Yönet → Dosyaya aktar → VCF.
2. Dosyayı Rehber Köprüsü'ne açın, sayı ve alanları inceleyin, seçin ve VCF oluşturun.
3. Sıfırlamadan önce başka bir cihazda erişilebilir kopyayı doğrulayın. Manuel WhatsApp, e-posta veya Dosyalar paylaşım hedefi olabilir; WhatsApp geçmişi de sıfırlamadan etkilenebilir.
4. Hedef iPhone'da mesaj/e-posta VCF ekini açın; Android'de Kişiler uygulamasının dosyadan içe aktarma seçeneğini kullanın. Menü isimleri cihaz/sürümle değişebilir. Claudevizit telefon rehberine doğrudan yazmaz ve sonucu doğrulayamaz.

Resmî kaynaklar (30 Kasım 2026): [Apple iPhone dışa aktarma](https://support.apple.com/guide/iphone/iph075ddebf2/ios), [Apple iPhone içe aktarma](https://support.apple.com/guide/iphone/import-contacts-iph356499f31/ios), [iCloud vCard](https://support.apple.com/guide/icloud/import-export-and-print-contacts-mmfba748b2/icloud), [Google Android dışa aktarma](https://support.google.com/contacts/answer/7199294), [Google Kişiler içe aktarma](https://support.google.com/contacts/answer/15147365), [RFC 2426](https://www.rfc-editor.org/rfc/rfc2426), [RFC 6350](https://www.rfc-editor.org/rfc/rfc6350.html).

## Sınırlar ve performans
Toplam kaynak dosya boyutu 50 MiB, 25.000 kişi, 200 sütun, hücre başına 30.000 karakter; kart modelinin daha küçük alan sınırları ayrıca geçerlidir. XLSX ZIP merkezi dizininde bildirilen açılmış toplam boyut 100 MiB ve 2.000 girdi sınırıyla ön kontrol yapılır; bu tüm bozuk/sahte ZIP'lere karşı mutlak bellek garantisi değildir. Dosya okuma ayrı Worker'da ve iptal edilebilir; XLSX ayrıştırıcısı talep üzerine yüklenir. CSV/XLSX eşleme ve indeksleme ana iş parçacığında, DOM 50 kayıtla sınırlı. PWA precache worker ve kitaplıkları kapsar. Kullanıcı onayından sonra arşiv yazma atomiktir ve iptal düğmesi sunulmaz (yarım kalmış değişiklik önlenir).

Sentetik VCF parse + indeks kurma (Node 24, bu çalışma ortamı, fotoğrafsız):

| Kişi | Bayt | Süre (ms) |
|---:|---:|---:|
| 1 | 78 | 1 |
| 100 | 7.980 | 4 |
| 1.000 | 81.780 | 36 |
| 5.000 | 417.780 | 134 |
| 10.000 | 837.780 | 157 |

Bu süreler kaynak üretimini, ayrıştırmayı ve ilk indeks sorgusunu içerir; mobil cihaz, XLSX veya büyük fotoğraflı VCF performansı garantisi değildir. Yeniden ölçüm: `BRIDGE_BENCHMARK_OUTPUT=/tmp/contact-bridge.jsonl npm test` (yeni çıktı dosyası seçin).

## Fiziksel cihaz kabul testi
Gerçek cihaz erişimi olmadı. iPhone Safari ve Android Chrome için ayrı sütunlarda model/OS/tarayıcı ve sonucu kaydedin.

| Senaryo | Beklenen | iPhone | Android |
|---|---|---|---|
| Kaynak cihaz VCF dışa aktarma | Dosya oluşturulur | Bekliyor | Bekliyor |
| Claudevizit VCF aç ve say | Doğru kişi sayısı | Bekliyor | Bekliyor |
| Çoklu telefon/e-posta/Unicode | Özgün VCF alanları korunur | Bekliyor | Bekliyor |
| Sistem paylaşımı / WhatsApp | Kullanıcı hedef seçer, iptal hata değil | Bekliyor | Bekliyor |
| Hedef cihaz VCF açıp içe aktar | Rehberde kişi sayısı kullanıcıca kontrol edilir | Bekliyor | Bekliyor |
| 1/100/1.000/5.000/10.000 kişi | Seçim, arama, dışa aktarım | Bekliyor | Bekliyor |
| Çevrimdışı dosya aç/dışa aktar | Önbellek hazırken çalışır | Bekliyor | Bekliyor |
| PWA sürüm güncelleme | P0 arşivi ve önceki kayıtlar korunur | Bekliyor | Bekliyor |

Testte gerçek iletişim bilgileri yerine sentetik kişiler kullanın. Sıfırlama yapmayın; yalnızca yedek erişimini ayrı cihazda doğrulayın.

Tarayıcıda 10.000 fotoğrafsız sentetik kart için dosya seçimi → görünür önizleme ölçümü: masaüstü Chromium 666 ms, Pixel 7 emülasyonu 461 ms (aynı çalışma ortamı; fiziksel telefon değildir). Her iki koşuda yalnız 50 kart DOM'da ve arşiv boş kaldı. Paketlenmiş XLSX okuma parçası yaklaşık 47,4 kB (sıkıştırılmamış JS); runtime bağımlılık denetimi `npm audit --omit=dev` bu çalıştırmada 0 bildirilen açık döndürdü. Bu sonuç tüm gelecekteki güvenlik sorunlarının yokluğunu garanti etmez.

P9: Desteklenen Android seçicisi name/tel/email/address alanlarından yalnız kullanıcının paylaştıklarını getirir. Fotoğraf istenmez. Geçici çalışma alanı ve P2 dışa aktarma, P7 rehber kasası ve arşiv onayı aynı şekilde kullanılır.
