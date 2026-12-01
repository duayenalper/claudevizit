# Yedekleme Kasası / Backup Vault (P7)

Ayarlar → Veri ve yedekleme → Yedekleme Kasası. Standart JSON seçeneği korunur ve şifrelenmez. Kasa oluşturmak için kapsamı seçin, en az 12 karakterli bir parola cümlesi girin ve doğrulayın. Hazırlanan .cvault dosyasını indirin veya sistem paylaşım menüsünden paylaşın. Parolayı ayrı saklayın; kurtarma sunucusu yoktur. Kasa IndexedDB'yi kilitlemez.

Tam kapsam: aktif arşiv, fotoğraflar, kişisel kartvizitler ve tasarımları, logo/profil fotoğrafı, şablonlar, görüşmeler, takipler, etkinlikler, çöp kutusu ve ilişkileri, akıllı listeler, yok sayılan öneriler. Hafif kapsam: aynı yapılandırılmış veriler, ancak fotoğraf/logo alanları hariç. Yerel orijinaller değiştirilmez. OCR kaynakları ve ölçümleri, geçici çalışma alanı, geri alma geçmişi, yeniden hesaplanabilir istatistikler ve cihaz ayarları dahil değildir.

Dosya seçin, parolayı girin, açıp doğrulayın. Önizleme kimlik çakışmalarını ve eklenecek kayıtları gösterir. Açık onay sonrası mevcut geri yükleme transaction'ı yeni kayıtları ekler; mevcut kimlikleri ve görselleri korur. İptal halinde kalıcı yazma yoktur. Tam kasa indirme/paylaşma başlatıldığında tam yedek parmak izi güncellenir; hafif kasa ve rehber kasası bu durumu değiştirmez. Dosyanın teslimi doğrulanamaz.

Rehber Köprüsü → Şifreli rehber kasası: seçili kişilerin VCF çıktısını korur; açılan kasa geçici çalışma alanına eklenir. Daha sonra standart VCF indirin ve telefonun rehber uygulamasında manuel içe aktarın. Uygulama kasası telefon rehberinin tamamı değildir. Sıfırlamadan önce dosyayı açıp doğrulayın, ayrı cihazda erişilebilirliğini kontrol edin. WhatsApp teslimi veya sıfırlama sonrası erişim garanti edilmez.

Sınırlar: standart JSON 50 MiB; kasa açılmış manifest dahil 64 MiB, şifreli kapsayıcı 68 MiB, rehber VCF 50 MiB (P2 kayıt sınırları ayrıca geçerli). 25.000 kartvizit, iletişim kaydı ve arşiv aracı kaydı; 30 kişisel kartvizit sınırları korunur. 100/200 MiB desteği vaat edilmez. Daha büyük arşivlerde hafif yedek veya dışarıda ayrıca saklanan seçili kartvizit dosyaları kullanın; bunlar tam görselli yedeğin yerine geçmez. Sıkıştırma ve şifreleme worker'da çalışır; hazırlık/geri yükleme bellek kullanır. Fiziksel mobil sınırlar ölçülmemiştir.

## Fiziksel kabul (bekliyor)

iPhone Safari ve kurulu PWA, Android Chrome ve kurulu PWA: tam/hafif oluşturma, Unicode parola ve yanlış parola, büyük arşiv, indirme ve manuel WhatsApp paylaşımı, diğer cihazda açma, önizleme ve geri yükleme, fotoğraf/ilişki karşılaştırması, rehber kasası→VCF→sistem rehberi, uçak modunda oluşturma/açma, güncelleme sonrası eski kasayı açma. Cihaz modeli, OS, tarayıcı, dosya boyutu, süre ve sonuç kaydedilmeli. Gerçek kişisel veri yerine sentetik veri kullanın.

## Ölçüm (Node/Vitest, sentetik JPEG etiketli rastgele base64 verisi)

| Özgün MiB | Kasa MiB | Azalma | Oluşturma ms | Açma ms | Restore ms | RSS farkı MiB |
|---:|---:|---:|---:|---:|---:|---:|
|10.01|7.74|22.6%|638|688|—|98|
|25.01|19.35|22.6%|1178|1048|—|214|
|50.02|38.70|22.6%|2233|1959|—|215|
|60.03|46.44|22.6%|2596|2267|63|267|
|63.03|48.76|22.6%|2890|2355|—|278|

60 MiB verinin fake IndexedDB restorasyonu doğrulandı. RSS farkı işlem öncesi/sonrasıdır, tepe bellek veya fiziksel cihaz ölçümü değildir. Önceki deneyde 95 MiB veri 73.52 MiB kasa üretmiş, 4864 ms oluşturma / 3752 ms açma ve 660 MiB RSS farkı görülmüştür; bu nedenle 64 MiB sınırı tercih edildi. 50 MiB borcu kısmen çözülmüştür. Sıkıştırma yaklaşık 22.6% azalma sağladı; gerçek JPEG/PNG sonuçları farklı olabilir.

| Yapılandırılmış kişi sayısı | JSON MiB | Kasa MiB | Oluşturma ms | Açma ms |
|---:|---:|---:|---:|---:|
|1.000|0.454|0.031|133|113|
|5.000|2.274|0.154|256|239|
|10.000|4.548|0.307|370|223|
|25.000|11.386|0.767|1097|522|

Bu ikinci sentetik veri kümesi görselsiz ve tekrarlı alanlara sahiptir; sıkıştırma oranı gerçek rehbere genellenemez.

## Otomatik doğrulama durumu

112 unit/integration tests passed (8 files). Lint, typecheck, production build, Artifact build and SEO check passed. Initial browser runner was lost during an environment restart. An isolated npm-distributed Chromium 158.0.8127.0 executable (not a project dependency) recovered the test environment; all six original P7 cases passed on desktop and mobile emulation, including the 55 MiB creation and preview. Additional final cases cover validation before sealing, transactional rollback, sharing cancellation/no password disclosure, and 55 MiB restoration to a clean browser profile.

**P7 final automated acceptance:** 56/56 Playwright tests passed (28 desktop + 28 Pixel 7 Chromium emulation, 2.5 min), including all eight P7 project cases. A 55 MiB synthetic archive was created, decrypted, previewed and restored to a separate clean browser profile; all 55 contact records and exact synthetic image strings were verified. Light vault creation and cancelled sharing did not mark a full backup complete. Successful mocked sharing exposed only the encrypted file, not passwords. Both automated suites passed (168 tests total). Final Workbox precache: 43 entries, 1535.07 KiB. Physical devices and actual OS share targets remain unverified. Deployment is separate from local technical acceptance.

The previous 50 MiB JSON constraint is addressed by a measured, bounded alternative, not removed: the 64 MiB expanded vault and 68 MiB container policy remains in place.
