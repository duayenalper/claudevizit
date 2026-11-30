# Kartvizitim / My Business Card — P3

Ana menü → Kartvizitim. Boş bir kart oluşturun veya açıkça bir arşiv kaydını şablon seçin. Şablon aktarımı özel notları, OCR metnini, arşiv fotoğraflarını ve kimliğini kopyalamaz. Kartvizite bir yerel başlık verin; ad, görünen ad veya şirketten en az biri gerekir. 30 ayrı kart desteklenir; varsayılan kart modül açıldığında gösterilir. Çoğaltma yeni kimlik oluşturur; silme açık onay ister. Kişisel kartlar profesyonel arşivden ve OCR ölçümlerinden ayrıdır.

## Tasarım ve paylaşım
Minimal (beyaz), Kurumsal (açık mavi/gri ve sol vurgu), Koyu (koyu zemin/açık metin), Modern (kalın vurgu şeridi) şablonları; 8 hazır renk veya özel renk. Vurgu metin rengini değiştirmez. JPEG/PNG/WebP fotoğraf ve logo yerel Canvas ile oran korunarak en fazla 512 piksele küçültülür, PNG olarak yeniden kodlanır; şeffaflık korunur, EXIF taşınmaz. Kaynak başına 10 MB ve 40 megapiksel; depolanan data URL başına 600.000 karakter sınırı.

Paylaşılacak alanları seçin. Telefon ve e-posta satırları bağımsız gizlenebilir. Ad/soyad gizliyse görünen ad da çıkarılır. PNG, QR, VCF, pano ve metin aynı paylaşılabilir kişi görünümünü kullanır. Görsel dışında fotoğraf ve logo paylaşılmaz. Yerel başlık, UUID, OCR, arşiv notu paylaşılmaz; profesyonel açıklama açıkça seçilmişse NOTE alanına girer. PNG önizlemesi ve dosyası aynı Canvas üretiminden gelir. Metin satırları genişliğe göre sarılır, fazla büyük görsel hata verir. Kart PNG 1200 piksel genişler, yükseklik içeriğe göre değişir (10.000 piksel sınırı).

QR vCard 3.0 içerir; qrcode 1.5.4 (MIT), hata düzeltme M, dört modül beyaz boşluk, siyah/beyaz tam sayı modül boyutu. 1200 UTF-8 baytlık muhafazakâr sınır; fazla uzun veri kısaltılmaz. Alanları azaltın, QR'ı görselden kapatın veya VCF paylaşın. Tam ekran mobil QR'da desteklenirse Screen Wake Lock istenir, kapanınca/görünmezken bırakılır. Ekran parlaklığı değiştirilmez. QR, oluşturulduğu zamanki veri kopyasıdır; eski PNG/QR otomatik güncellenmez. Dinamik URL/profil yoktur. Kameranın vCard davranışı işletim sistemi/sürümüne göre farklı olabilir; VCF alternatifini kullanın.

PNG kart/QR, VCF ve metin sistem paylaşımına sunulur. API yoksa dosya indirilir veya pano/manüel kopyalama kullanılabilir. İptal hata değildir; alıcıya ulaşıldığı doğrulanmaz. İnternet olmadan precache hazır olduğunda kart oluşturma ve tüm çıktılar çalışır. QR üretimi yereldir.

## Veri ve yedekleme
Dexie v3 yalnızca personalCards tablosu ekler. P0 v1 tam JSON yedeğine isteğe bağlı personalCards dizisi eklenir (gizli alanlar, tasarım, fotoğraf/logo dahil). Tam yedek özel veri içerir; güvenli konumda saklayın. Eski P0/P2 JSON ve Artifact sözleşmesi korunur; P2 JSON ve Claude aktarımı kişisel kartları içermez. Geri yükleme tek transaction'da yeni kimlikleri ekler, mevcut kimlikleri korur; mevcut varsayılanı değiştirmez. Son yedek özetinde kişisel kayıtlar personal: isim alanında SHA-256 ile karşılaştırılır; toplam değişiklik sayısına ve hatırlatıcılara dahil edilir. 50 MB toplam geri yükleme sınırı devam eder; çok büyük birleşik yedekleri oluştururken bu sınıra dikkat edin. Kart arşivini silme kişisel kartları silmez.

## Fiziksel kabul planı (iPhone/Android)
Gerçek cihaz erişimi olmadı. Her cihaz için model, OS, tarayıcı, commit ve sonuç kaydedin. Sentetik bilgi kullanın.

| Senaryo | Beklenen | iPhone Safari | Android Chrome |
|---|---|---|---|
| İlk kart, birden fazla kart, varsayılan | Kaydedilir, yeniden açılır | Bekliyor | Bekliyor |
| Fotoğraf/logo, dört şablon, renk | Önizleme ve PNG uyumlu | Bekliyor | Bekliyor |
| Gizli telefon/e-posta | QR/VCF/PNG/metinde yok | Bekliyor | Bekliyor |
| Tam ekran QR ve başka cihaz kamerası | Okunabiliyorsa kişi verisi, yoksa VCF | Bekliyor | Bekliyor |
| Türkçe karakter/uluslararası telefon | Veri doğru gösterilir | Bekliyor | Bekliyor |
| VCF açma, manuel kişi ekleme | Hedef rehber uygulaması kullanıcı onayıyla ekler | Bekliyor | Bekliyor |
| PNG/QR sistem paylaşımı, WhatsApp | Kullanıcı hedef seçer | Bekliyor | Bekliyor |
| İnternet kapalı oluşturma, QR/PNG/VCF | Precache sonrası çalışır | Bekliyor | Bekliyor |
| Yedek ve geri yükleme | Gizli alanlar ve görseller korunur | Bekliyor | Bekliyor |
| PWA güncelleme | Kişisel ve profesyonel arşiv korunur | Bekliyor | Bekliyor |

Otomatik Chromium emülasyonu fiziksel kamera, gerçek sistem paylaşımı veya iOS Safari testi değildir. QR testleri bağımsız jsQR çözücüsüyle gerçek içerik karşılaştırması yapar; üretimde QR okuyucu yoktur.

## Paket boyutu
Üretim derlemesi: Kartvizitim dinamik JavaScript parçası yaklaşık 20,01 kB (gzip 7,13 kB), QR tarayıcı parçası 25,78 kB (gzip 10,13 kB). PWA precache 1080,24 KiB (P2) → 1160,86 KiB (P3), yaklaşık +80,62 KiB; bu boyut OCR kaynaklarını içermez. jsQR/pngjs test çözücüleri üretim bundle'ına eklenmez.
