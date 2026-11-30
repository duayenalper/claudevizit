# Profesyonel ilişkiler / Professional networking — P4

Arşivdeki Profesyonel ilişkiler panelinden Takipler, Etkinlikler ve Şablonlar merkezine gidilir; ana navigasyona yeni sekme eklenmedi. Kişi detayında Mesaj hazırla, İletişimi kaydet ve Yeni takip oluştur bulunur.

## Mesajlar
12 hazır profesyonel şablon Türkçe/İngilizce ve WhatsApp/e-posta için sunulur. Hazır şablonlar değişmez, çoğaltılarak özel şablon yapılır. Özel şablon adı, kategori, dil, kanal, konu, gövde, favori ve tarihlerle saklanır. Düzenleme/çoğaltma/silme yereldir.

Değişkenler: ad, soyad, tam_ad, sirket, unvan, departman, telefon, eposta, etkinlik, tanisma_tarihi, bugunun_tarihi, benim_adim, benim_sirketim, benim_unvanim, benim_telefonum, benim_epostam, benim_web_sitem. Her biri çift süslü parantez içinde kullanılır. Yalnızca sabit anahtarlar düz metin olarak işlenir; JavaScript/HTML çalıştırılmaz. İlk tanışma tarihi, varsa manuel etkinlik görüşmesinden gelir. P3 varsayılan veya seçilen kişisel kartın yalnızca paylaşılabilir alanları kullanılır. Eksikler boş bırakılır ve uyarı gösterilir; düzeltme veya açık kabul gerekir. Kanal/alıcı/şablon/kart değiştirilebilir, metin manuel düzenlenebilir. Yerel kopyalama mümkün değilse metni elle seçin.

WhatsApp linki doğrulanmış E.164 numaraya, e-posta mailto doğrulanmış adrese kodlanmış konu/gövdeyle gider. İçe aktarılmış yerel telefonlarda ülke kodu tahmin edilmez. Linke basmak yalnızca ilgili uygulamayı açmayı dener; gönderim, teslim, okunma veya iletişim gerçekleştiği doğrulanamaz. Otomasyon, toplu gönderim, harici API veya geçmiş okuma yoktur.

## Görüşmeler ve takipler
Kişi detayından manuel görüşme kaydı eklenir, düzenlenir, silinir; tarih/saat, kanal, kısa not, isteğe bağlı sonraki tarih saklanır. Son görüşme tarihi en yeni manuel kayıttır. Sonraki tarih üzerinden açıkça takip oluşturulabilir. Takipler başlık, tür, yerel tarih, isteğe bağlı saat, not, durum ve isteğe bağlı etkinlikle saklanır. Bir kişiye birden fazla takip mümkündür. Bugün/yarın/3 gün/hafta/ay seçenekleri yerel takvim günleriyle hesaplanır. Bekleyen takiplerin gecikmesi anlık hesaplanır; tamamlandı ve iptal durumları ayrı saklanır. Görünürlük/fokus değişiminde ve ön planda 30 saniyede bir güncellenir. Saatli takip aynı gün saat geçince gecikmiş olur; saatsiz takip ertesi gün gecikir. Tamamlanan takipten manuel görüşme kaydı oluşturulabilir; otomatik geçmiş kaydı yoktur. Erteleme yarına veya düzenleme ile özel tarihe.

## Takvim
ICS (RFC 5545): VCALENDAR/VEVENT, stable UID, UTC DTSTAMP, SUMMARY, DESCRIPTION, DTSTART/DTEND. Saatsiz takip tam gün ve bitiş ertesi gün (exclusive); saatli takip yerel saatin UTC karşılığı, 30 dk süre. Yaz/kış geçişinde mevcut olmayan yerel saat kaydedilemez; tekrarlanan saat tarayıcının yerel Date seçimine göre ilk eşleşmedir. CRLF, UTF-8 75 oktet satır katlama, noktalı virgül/virgül/ters eğik çizgi ve satır sonu kaçışları. Testte bağımsız ical.js parser kullanılır; üretim bağımlılığı değildir. Dosya indirilebilir/paylaşılabilir; kullanıcı takvimde içe aktarmayı tamamlar. Takvim alarmı/arka plan PWA bildirimi garanti edilmez. Önceden dışa aktarılmış ICS sonradan otomatik güncellenmez.

## Etkinlikler
Fuar, konferans, networking, iş toplantısı, sektörel buluşma, ziyaret, diğer. Etkinlik adı, tarih, konum, açıklama düzenlenebilir. Tek etkinlik toplama bağlamı aktiftir; yeni etkinliği başlatmak önceki toplama bağlamını kapatır (etkinliği tamamlamaz). Başlatınca mevcut P1 cihaz taraması açılır; tarama ve editör ekranında bağlam görünür/seçilebilir. OCR incelemesi, çift yüz, çoklu tarama ve manuel kayıt korunur. Kaydetme ve kişi-etkinlik bağlantısı tek transaction'da yazılır; mevcut kişi güncellenir/birleştirilirse hedef kimliğe bağlantı eklenir. Etkinlik bağlamı kapatılabilir, sonlandırıldığında kayıtlar kalır. Sabit kimlik sayesinde ad değişikliği ilişkileri bozmaz. Mevcut kişi ayrıca bağlanabilir; tekrar bağlama mükerrer ilişki oluşturmaz. Etkinlik özeti kişi/şirket/takip sayıları, kişi araması, seçili kişilerin CSV/XLSX/VCF/JSON dışa aktarımı ve tek kişiye mesaj/takip içerir. Arşivden etkinlik filtresi uygulanabilir.

## Veri güvenliği
Dexie v4 tek networking tablosu; kind/cardId/eventId indeksleri. 25.000 networking kayıt sınırı. P0 v1 tam yedeğe isteğe bağlı networking dizisi eklenir; SHA-256 parmak izleri network: ön ekiyle ayrı hesaplanır. P4 değişikliği arşiv değişikliği olarak gösterilmez. Tam yedek özel görüşme notları içerir. Geri yükleme mevcut kimliklerin üzerine yazmaz, ilişkileri doğrular, geçersiz/eksik ilişkileri atlar ve sayısını bildirir; kartlar, P3 ve P4 tek transaction'da. Eski yedekler kabul edilir; P2 ve Artifact standart aktarımı değişmez. Kişi silme onayında bağlı takip/geçmiş/etkinlik bağlantıları da silinir; etkinlik ve şablonlar korunur. Gerçek iki arşiv kaydı birleştirildiğinde kaynak kaydın ilişkileri hedefe taşınır, mükerrer bağlantılar engellenir ve kaynak kaldırılır. İki kartın toplam fotoğrafı iki sınırını aşarsa birleştirme reddedilir; mevcut veri modeli farklı tekil alan değerlerini aynı anda saklayamaz. Diğer veri ve OCR ölçüm akışları değişmez.

## Fiziksel iPhone / Android kabul planı
Gerçek cihaz erişimi yoktu. Aşağıdaki senaryoları iki fiziksel cihazda sentetik iletişim bilgileriyle ayrı ayrı uygulayın; model, OS, tarayıcı, commit, tarih ve sonucu kaydedin.

| İşlem | Beklenen sonuç | iPhone | Android |
|---|---|---|---|
| Şablon seçme, P3 kartı seçme | Gizli alan yok, Türkçe metin korunur | Bekliyor | Bekliyor |
| WhatsApp/e-posta açma | Kullanıcının onayıyla taslak açılır | Bekliyor | Bekliyor |
| Manuel metin düzenleme/kopyalama | İçerik korunur | Bekliyor | Bekliyor |
| Görüşme kaydı | Yerelde kalır, son görüşme güncellenir | Bekliyor | Bekliyor |
| Saatsiz/saatli takip, gecikme, erteleme | Yerel tarih doğru | Bekliyor | Bekliyor |
| Tamamlama ve manuel geçmiş | Otomatik geçmiş oluşmaz | Bekliyor | Bekliyor |
| ICS indir/paylaş/aç | Takvimde doğru gün ve saat, uyarı cihaz davranışına bağlı | Bekliyor | Bekliyor |
| Etkinlik oluştur/başlat, kamera/galeri | İnceleme sonrası kart ilişkilendirilir | Bekliyor | Bekliyor |
| Toplu/çift yüz ve benzer kayıt | Mevcut kişi korunur, bağlantı eklenir | Bekliyor | Bekliyor |
| Etkinlik filtreleme ve takip | İlişkiler/özet doğru | Bekliyor | Bekliyor |
| Çevrimdışı takip/etkinlik/ICS | Precache sonrası çalışır | Bekliyor | Bekliyor |
| Tam yedek/geri yükleme ve PWA güncelleme | P0–P4 verileri korunur | Bekliyor | Bekliyor |

Chromium mobil emülasyonu fiziksel kamera/WhatsApp/posta/takvim aktarımı değildir.

## Paket etkisi
P4 üretim önbelleği 1205,21 KiB; P3 1160,86 KiB. Artış yaklaşık 44,35 KiB (%3,82), OCR varlıkları hariç. Networking dinamik UI parçası 26,32 kB (gzip 7,95 kB). ical.js test bağımlılığı üretim paketinde yoktur. Takip durum özeti 30 saniyelik ön plan güncellemesi kullanır; 100 kayıtlık ilk liste ve gerektiğinde daha fazla gösterim, etkinlik kişileri arama ile sınırlı görünüm. Parmak izleri kart, kişisel kart ve networking gruplarında ayrı hesaplanır.
