# Veri sınırları

Yerel OCR ve yerel arşiv cihaz içindedir. İsteğe bağlı tam PWA yedeği fotoğraf/ham OCR içerebilir. Claude aktarım dosyası bunları çıkarır; ayrıştırılmış iletişim bilgileri yine kişisel veri olabilir. İndirme, pano ve sistem paylaşımı kullanıcı tarafından başlatılır. Silme taşınmaz.

Claude içinde veya Claude sohbetinde göndermeyi seçtiğiniz fotoğraf Anthropic tarafından işlenir. Fotoğrafı Claudevizit arşivine yazmamak, hizmet tarafında saklama olmaması anlamına gelmez. Claudevizit oturum çerezi, API anahtarı veya şifre tutmaz. Shared Storage kullanmaz. Personal Storage ve ikinci hesap izolasyonu, hedef ortamda test edilmeden üretime açılmaz.

P0 yedekleme durumu yalnızca cihazda tutulur. Kayıt kimlikleri, içerik özetleri, son yedekleme zamanı ve hatırlatma tercihleri IndexedDB'dedir. Paylaşım hedefini kullanıcı seçer; uygulama otomatik aktarım yapmaz. İndirme başlatılması veya paylaşım API'sinin tamamlanması dosyanın harici konumda saklandığını doğrulamaz. StorageManager tahminleri origin genelindeki arşiv ve önbellekleri içerir; kalıcı depolama kullanıcı tarafından silinmeye veya cihaz sıfırlamasına karşı garanti değildir.

P1 teknik ölçümleri varsayılan olarak cihazda tutulur (son 200 deneme). Motor, zaman/süre, durum, güven, alan sayıları, inceleme ve kayıt durumu, hata kategorisi dışında kartvizit içeriği saklanmaz. Deneme kimliği kayıt güncellemesi içindir; kullanıcı kimliği değildir. Ölçüm toplama kapatılabilir, yerel kayıtlar temizlenebilir veya kullanıcının isteğiyle JSON indirilebilir. Harici analitik yoktur. Claude dış hizmetinde gerçekleşen ölçümler uydurulmaz.

P2 dosyalar yalnızca kullanıcı seçimiyle cihazda okunur. Geçici çalışma alanı sayfadan ayrılınca veya yenilemede silinir. Arşive ancak açık kullanıcı onayıyla yazılır. Harici resim/URL istekleri, otomatik rehber erişimi, telemetri veya senkronizasyon yoktur. VCF/CSV/XLSX/JSON çıktıları kişisel veri içerebilir; paylaşım kullanıcı tarafından başlatılır.

P3 kişisel kartlar cihazda IndexedDB'de saklanır. Fotoğraf/logo Canvas ile yeniden kodlanır; QR doğrudan seçili vCard verisini taşır, sunucu veya takip yoktur. Paylaşım seçimi gizli alanları çıktıdan çıkarır. Tam JSON yedeği ise özel alanlar ve görseller dahil her şeyi içerir; güvenli yerde saklayın. Paylaşım kullanıcı tarafından başlatılır.

P4 şablonlar, manuel görüşme notları, takipler ve etkinlikler yalnızca cihazda saklanır. Tam yedek bunları içerir; paylaşım ve ICS kullanıcı tarafından başlatılır. WhatsApp/e-posta geçmişi okunmaz, otomatik mesaj gönderilmez, harici API/telemetri yoktur. Açılan harici uygulamanın kendi veri işleme koşulları geçerlidir.

P5: Normal deletion retains the contact and its relationships locally in Trash for 30 days; expired entries are removed on app startup. Full JSON backups include Trash, saved smart lists and ignored suggestions. Permanent deletion removes the local trash snapshot, not previously exported backups. Health analysis and formatting checks are entirely local and do not verify contact ownership or reachability. Temporary undo snapshots are held in memory for up to one minute.

P6 personal insights are calculated locally from existing active records. Shareable summaries contain aggregate values only; product sharing uses the public URL without tracking parameters. Static guides do not read local contacts or load the application bundle.

R1-FINAL: JSON backup generation rejects files above the supported restore limit (50 MiB or 25,000 cards/tool records) instead of recording an unrecoverable export as successful. Data remains on device; smaller selected-card exports are available, but do not replace a complete application backup. Older draft writes are rejected when a newer existing revision is detected.

P7: Kasa dosyaları yerel Web Crypto ile şifrelenir. Parola veya anahtar kalıcı olarak saklanmaz veya ağ üzerinden gönderilmez. Normal JSON/VCF şifrelenmemiştir; yerel veritabanı parola ile kilitlenmez. Tam kasa çöp kutusu dahil mevcut tam yedek verilerini içerir; hafif kasa görselleri dışlar. Rehber kasası geçici seçilmiş VCF verilerini içerir. Şifre çözülmüş önizleme geçicidir ve kullanıcı onayı olmadan arşive yazılmaz.

P8: QR görüntüsü/kamera ve açıkça yapıştırılan veya seçilen metin yalnız cihazda işlenir. Pano otomatik okunmaz, bağlantı otomatik ziyaret edilmez, ham kaynak arşive veya Artifact'a gönderilmez. Kayıt kullanıcı onayı gerektirir. Kamera ekranı kapatıldığında, başka modüle geçildiğinde veya arka plana alındığında stream durdurulur.

P9: Desteklenen sistem seçicisi yalnız açıkça seçilen kişi alanlarını döndürür; sürekli rehber erişimi veya yazma yoktur. Share Target POST yalnız aktif Service Worker tarafından yerelde işlenir, normal önbelleğe yazılmaz. Ayrı geçici IndexedDB veritabanındaki içerikler bir saat sonra geçersiz olur ve uygulama/worker sonraki çalıştığında temizlenir; açık işlem veya silme ile hemen kaldırılır. Normal yedek ve istatistiklere dahil değildir.

P10 görüntü sınırı önerisi, perspektif, filtreleme ve OCR cihazda yapılır; geçici görüntüler kalıcı yedeğe yazılmaz. Özgün dosya değişmez, mevcut fotoğraf tercihleri korunur. Yerel teknik ölçümlerde görüntü hazırlama süresi/profil/kırpma bilgisi bulunabilir, kişisel veri bulunmaz.

P11: Claude sohbetine kullanıcı tarafından yüklenen görseller harici hizmette işlenir. Uygulama otomatik göndermez; Claude için seçili fotoğrafsız JSON notları ve etiketleri varsayılan olarak çıkarır. Kasa, parolalar, OCR ölçümleri ve diğer uygulama tabloları dahil değildir.

P13 image utilities use transient local File/Canvas/Blob objects, not persistent archive records; no upload or analytics. Only explicit file delivery leaves the app, and receiving apps have their own policies. Browser re-encoding does not copy original EXIF metadata, but is not a comprehensive metadata redaction guarantee.

P14: Belge oturumu kaynak ve işlenmiş dosyaları, önizlemeleri ve ham/düzenlenmiş OCR metnini geçici tarayıcı belleğinde tutar. Normal arşiv, yedek, OCR kartvizit ölçümleri ve Service Worker önbelleğine eklenmez. Yalnızca açık indirme, paylaşma, kopyalama veya kişi taslağına geçiş kullanıcı verisini ilgili hedefe taşır; kişi kaydı yine onay gerektirir.

P15 PDF files and extracted text stay in ephemeral workspace memory; no automatic archive, backups or network transmission. Optional static PDF engine assets are cached separately, never user PDF contents. Preview renders without executing document actions or navigating links. Rasterization needs explicit consent; it is not a certified redaction process.

P16 privacy tools process user-selected files, masks, and signature drawings in temporary memory. No automatic upload, archive, analytics or backup; only static engine assets may be cached. Clear/leave releases references, not forensic erasure. Metadata cleanup does not remove visible private data or every hidden PDF object. Redaction creates fresh raster output and requires manual review of all visible sensitive regions.

P17 batch files and outputs remain temporary in memory; no automatic upload or archive. JSON reports contain file names and settings, not contents, OCR text or GPS coordinates. Metadata cleanup is scoped, not anonymity; clear session releases references, not forensic deletion.

P18 persists only validated template settings in IndexedDB; source files, intermediate outputs and OCR content are temporary. Template JSON is a separate explicit export; names, description and watermark settings may contain user-entered information. No automatic runs, upload, or external execution.

P19 educational sources/questions and OCR text remain temporary; native bank ZIP contains only supported question metadata and PNGs, not original PDF, file names, student or contact data. User explicitly initiates downloads/sharing; use authorized materials only.

### P20 tool preferences

Favorite and recent tools store only allowlisted tool identifiers locally (no user files, filenames, OCR or document content). Temporary sessions are not durable; download results before navigating or updating. PDF/OCR preparation downloads application resources, not user files. External sharing and Claude actions remain explicit user actions.
