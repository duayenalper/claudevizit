# Duayen Tools

**Powerful everyday tools. Private by design.** — Local-first Productivity Suite.

Günlük işleriniz için güçlü, gizlilik odaklı araçlar.

Duayen Tools, hesap veya sunucu gerektirmeyen dört ürünün ortak giriş noktasıdır. Ana sayfa istediğiniz uygulamayı seçmenizi sağlar. Her ürün aynı yerel motorları paylaşır; dosyalar otomatik olarak yüklenmez.

| Ürün | Adres | Kullanım |
|---|---|---|
| Duayen Cards | [cards/](https://tools.duayenalper.com/cards/) | Kişisel kartvizit, QR/VCF, yerel OCR ve rehber |
| ImageBatch | [imagebatch/](https://tools.duayenalper.com/imagebatch/) | Toplu boyutlandırma, sıkıştırma, format dönüşümü, metadata temizleme ve ZIP |
| DocPrep | [docprep/](https://tools.duayenalper.com/docprep/) | Belge tarama, PDF oluşturma/birleştirme/ayırma/düzenleme, OCR ve metin |
| QuestionPrep | [questionprep/](https://tools.duayenalper.com/questionprep/) | PDF soru bölgesi, OCR, manuel/otomatik cevap anahtarı ve doğrulanmış DuayenPDF ZIP v1 |

Dört uygulama gerçek çok sayfalı statik Vite girişleridir; GitHub Pages üzerinde doğrudan URL ile açılır. Türkçe/İngilizce ve açık/koyu tema ortak ayarlardan gelir. Eski URL'ler ve IndexedDB, PWA kimliği, yedekleme sözleşmeleri uyumluluk için korunur. Aşağıdaki tarihsel ayrıntılar eski araç adreslerini de kapsar.

- [Kaynak deposu](https://github.com/duayenalper/duayen-tools)
- [GitHub Pages yayın hedefi](https://tools.duayenalper.com/)

## Kullanım

QuestionPrep için [PDF soru bankası hazırlama ve DuayenPDF aktarımı](docs/QUESTIONPREP.md) rehberine bakın.

1. **Kartvizit Tara** ile kamerayı açın veya galeriden JPEG, PNG ya da WebP seçin. Masaüstünde dosya bırakabilir, birden fazla kartvizit ekleyebilir ve her karta arka yüz ekleyebilirsiniz.
2. Gerekirse kenarları kırpın, fotoğrafı döndürün ve taramayı başlatın. Düşük güvenli alanları ham OCR metniyle karşılaştırın.
3. Kaydetmeden önce formu düzenleyin. Benzer kayıt bulunduğunda mevcut kaydı güncelleme, birleştirme veya ayrı kayıt oluşturma seçeneğini kullanın.
4. Arşivde ad veya iletişim bilgileriyle arayın. Şirket ve etiket filtreleri, favoriler, çoklu seçim ve toplu işlemler kullanılabilir.
5. Kayıtları Excel, CSV, vCard veya JSON olarak indirin. Kartvizit detayında vCard dosyasını paylaşabilir veya telefonunuzun rehber uygulamasıyla açabilirsiniz.

## Kurulum ve çevrimdışı kullanım

- **iPhone Safari** üzerinden Paylaş → Ana Ekrana Ekle → Ekle.
- **Android Chrome** üzerinden üç nokta → Uygulamayı yükle veya Ana ekrana ekle.
- İnternete bağlıyken **Ayarlar → OCR kaynaklarını indir** seçeneğini kullanın. Yaklaşık 17 MB OCR kaynağı indirilir. **Çevrimdışı tarama hazır** durumu göründüğünde uygulamayı bağlantısız açabilir, tarayabilir ve dışa aktarabilirsiniz.

## Claude ile sunucusuz kullanım

**Tara → JSON aktarımı** bölümünden Kartvizit v1 dosyası seçebilir, JSON yapıştırabilir, kartları dosyaya indirebilir veya panoya kopyalayabilirsiniz. Bu işlemler cihazda çalışır. Özel Yapıt bağlantısı yalnızca kullanıcının cihazında ayarlanabilir.

Aktarım önizleme ve açık kullanıcı onayı gerektirir. Fotoğraflar ve ham OCR aktarımda çıkarılır; tam yerel yedek davranışı değişmez. Otomatik eşitleme veya silme yayılımı yoktur. Çakışma algılandığında kayıtlar karşılaştırılır ve seçiminiz beklenir.

[Mimari](docs/ARCHITECTURE.md) · [Claude entegrasyonu](docs/CLAUDE-INTEGRATION.md) · [Artifact yayınlama](docs/ARTIFACT-DEPLOYMENT.md) · [Test](docs/TESTING.md) · [Gizlilik](docs/PRIVACY.md) · [Kullanım](docs/USER-GUIDE.md)

## Veri ve yedekleme

Tesseract.js, WASM motorunu bir Web Worker içinde çalıştırır. Görsel işleme ve kural tabanlı alan ayrıştırma cihazda yapılır. Kartvizitler Dexie üzerinden IndexedDB’ye yazılır. Fotoğraf saklama tercihi varsayılan olarak kapalıdır. Etkinleştirildiğinde yeni taramaların küçültülmüş JPEG kopyaları saklanır.

Ayarlar → Dışa aktar ve yedekle → JSON yoluyla tam bir arşiv yedeği alın. Yedeği uygulama dışında saklayın. `/kartvizit/` adresinden geçişte aynı tarayıcı profilindeki yerel arşiv ve ayarlar kullanılır. Yeni adreste çevrimdışı tarama için OCR kaynaklarını yeniden hazırlayın.

Geri yükleme mevcut kimlikleri korur ve yeni kimlikleri ekler. Uygulama cihazlar arasında eşitleme yapmaz. Tarayıcı verileri silindiğinde veya yer açmak için boşaltıldığında yerel arşiv kaybolabilir.

[Gizlilik politikası / Privacy policy](public/privacy.html) · [Üçüncü taraf lisansları](THIRD_PARTY_NOTICES.md)

## Geliştirme ve test

Node.js 24 ve npm ile:

```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run build:artifact
npx playwright install chromium
npm run e2e
```

Geliştirme ve önizleme adresi `/claudevizit/` altındadır. Playwright üretim önizlemesinde masaüstü ve mobil Chromium profilleriyle çalışır. Sentetik Türkçe ve İngilizce kartvizitler test sırasında Canvas ile üretilir. `PLAYWRIGHT_CHROMIUM_EXECUTABLE` mevcut bir Chromium ikilisine işaret edebilir.

## Yayın

Yayın alan adı: `https://tools.duayenalper.com/`. 12 Aralık 2026 tarihinde, henüz kullanıcı bulunmadığına ilişkin ürün sahibi onayıyla doğrudan geçiş başlatıldı; [alan adı geçiş notları](docs/releases/DOMAIN-MIGRATION.md).

GitHub Pages kaynağı **GitHub Actions** olarak ayarlandığında `main` dalına yapılan push, kilitli kurulum, lint, TypeScript, Vitest, üretim derlemesi, Playwright ve Pages dağıtımı adımlarını çalıştırır. Depo görünürlüğü ve Pages erişimi GitHub hesabının planına bağlıdır. Üretim derlemesi özel alan adının kökünde (`/`) yayınlanır. Yerel geliştirme ve eski test yolları uyumluluk için korunur.

## Bilinen kısıtlamalar

- HEIC/HEIF açılması tarayıcının görüntü çözümleyicisine bağlıdır. JPEG’e dönüştürmek eşdeğer bir giriş yoludur.
- OCR doğruluğu baskıya, odak ve ışığa göre değişir. Alan ayrıştırma bir tahmindir ve kaydetmeden önce kullanıcı onayı gerekir.
- Mobil Chromium emülasyonu fiziksel kamera, iOS Safari kurulum akışı veya cihazın rehber uygulamasını doğrulamaz.
- JSON içe aktarma üst sınırı 50 MB ve 25.000 kayıttır. Çok sayıda saklanan fotoğraf varsa arşivi seçili kayıt grupları halinde yedekleyin.

## Teknik bileşenler

React, strict TypeScript, Vite, Tailwind CSS, Lucide, Tesseract.js, Dexie, Zod, write-excel-file ve Workbox. OCR sağlayıcısı ile ayrıştırıcı ayrı modüllerdir.


### Akıllı yedekleme (P0)
Ayarlar → Veri ve yedekleme altında kayıt sayısıyla tam JSON yedeği oluşturun veya sistem paylaşımını açın. Dosya paylaşımı desteklenmezse indirme başlatılır; iptal halinde son yedek değişmez. Son yedekle karşılaştırılan net ekleme, düzenleme ve silme sayıları yereldir. İlk yedek, 10 yeni kayıt, 5 düzenlenen/silinen kayıt veya değişmiş arşivde 30 gün sonra hatırlatma gösterilir; 7 gün erteleyebilir veya kapatabilirsiniz. Geri yükleme önizlemesi mevcut kimlikleri korur, yeni kimlikleri atomik olarak ekler. Depolama tahminleri tüm origin kullanımını içerir. Kalıcı depolama isteği desteklenirse kullanılabilir; izin verilmesi harici yedek yerine geçmez.

### P1 tarama deneyimi
İlk açılışta isteğe bağlı üç maddelik rehber gösterilir; Ayarlar'dan yeniden açılabilir. İlk tarama OCR kaynaklarını otomatik hazırlar (yaklaşık 17 MB); hazır kaynaklar tekrar indirilmez. Çevrimdışı tarama için hizmet çalışanı ve doğrulanmış OCR önbelleği gerekir. Tarama performansı bölümünde yalnızca yerel teknik ölçümler görülür; kapatılabilir, silinebilir veya JSON indirilebilir. OCR güveni gerçek doğruluk oranı değildir. [Sentetik benchmark](docs/OCR-BENCHMARK.md) · [Fiziksel cihaz kabul testi](docs/MOBILE-ACCEPTANCE.md).

### P2 Rehber Köprüsü
Ana menüden VCF (2.1/3.0/4.0), CSV ve XLSX kişi listelerini cihazdaki geçici alanda açın, sütunları eşleyin, seçin ve dışa aktarın. Arşive ekleme ayrı modda açık onay gerektirir. Telefon rehberinin tamamına erişim yoktur; desteklenen ortamlarda yalnız açıkça seçilen kişiler alınabilir. [Kullanım, veri sınırları, performans ve cihaz kabul testi](docs/CONTACT-BRIDGE.md).

### P3 Kartvizitim
Kendi kartvizitlerinizi yerel olarak oluşturun, dört şablon ve renk seçenekleriyle düzenleyin, paylaşılacak alanları seçin. QR/PNG/VCF/metin çıktıları cihazda üretilir; dinamik profil URL'si yoktur. Tam P0 yedeği kişisel kartları da içerir. [Kullanım ve cihaz kabul planı](docs/MY-BUSINESS-CARD.md).

### P4 Profesyonel ilişkiler
Hazır/özel WhatsApp ve e-posta taslakları, manuel görüşmeler, takip merkezi ve ICS takvim dosyaları; etkinlik bağlamında mevcut OCR taraması ve etkinlik bazında kişi yönetimi. Tamamen yerel, otomatik mesaj gönderimi veya takvim API'si yok. [Kullanım ve fiziksel kabul testi](docs/PROFESSIONAL-NETWORKING.md).

- P5: Yerel Rehber Sağlığı, kontrollü mükerrer inceleme, gelişmiş arşiv filtreleri, akıllı listeler ve 30 günlük çöp kutusu. [Arşiv yönetimi](docs/ARCHIVE-MANAGEMENT.md).

- Yerel istatistikler ve sayısal raporlar; [Türkçe ürün kılavuzu](https://tools.duayenalper.com/hakkinda/) · [English guide](https://tools.duayenalper.com/en/).

Roadmap 1 stabilization: [acceptance matrix](docs/ROADMAP-1-ACCEPTANCE.md), [quality audit](docs/ROADMAP-1-QUALITY-AUDIT.md), [physical device checklist](docs/DEVICE-ACCEPTANCE-TESTS.md), [technical debt](docs/TECHNICAL-DEBT.md). Automatic verification is not a substitute for physical-device acceptance.

### Yedekleme Kasası (P7)

Ayarlar ve Rehber Köprüsü üzerinden çevrimdışı, parola korumalı .cvault dosyası oluşturun; tam/hafif kapsam, doğrulama ve onaylı geri yükleme. Standart JSON şifrelenmez. Kasa sınırları ve cihaz testleri: [Yedekleme Kasası](docs/BACKUP-VAULT.md), [format](docs/VAULT-FORMAT.md).

### Akıllı kişi yakalama (P8)

Tara ekranından QR Kod Oku veya Metinden Kişi Oluştur seçin. Kameradan ve JPEG/PNG/WebP görsellerden yerel QR çözümleme; vCard/MECARD, telefon/e-posta, web adresi ve açıkça yapıştırılan iletişim metni için düzenlenebilir kişi adayları. Bağlantılar otomatik açılmaz; yalnızca açık kullanıcı onayıyla arşiv kaydı oluşturulur. [Kullanım ve kabul planı](docs/SMART-CONTACT-CAPTURE.md).

### Mobil platform entegrasyonları (P9)

Desteklenen Android Chrome ortamlarında Rehber Köprüsü içinden telefon rehberinden kişi seçin. Kurulu ve aktif Service Worker ile çalışan uyumlu PWA ortamlarında paylaşım menüsünden dosya/metin alma, yerel geçici kuyruk ve mevcut modüllere açık yönlendirme. iPhone ve diğer desteklenmeyen ortamlarda manuel dosya ve metin yöntemleri korunur. [Platform desteği ve cihaz kabulü](docs/MOBILE-INTEGRATION.md).

### Gelişmiş görüntü hazırlama (P10)

Yerel kartvizit sınırı önerisi, dört köşe düzeltme, perspektif, hazırlama profilleri ve isteğe bağlı çok sütun OCR. HEIC/HEIF yalnız tarayıcı gerçekten açabiliyorsa kullanılır; JPEG/PNG alternatifi vardır. [Görüntü hazırlama ve cihaz kabulü](docs/IMAGE-PROCESSING.md).

P11: İsteğe bağlı Claude sohbeti ve Artifact aktarımı — yapılandırılmış JSON taslak inceleme, açık kayıt onayı ve yerel OCR'a dönüş. Claude harici hizmettir; gerçek Artifact host erişimi ayrı doğrulama gerektirir.

## Roadmap 3
The next development direction is modular, local-first information processing. See [ROADMAP.md](ROADMAP.md), [development instructions](AGENTS.md) and [modular expansion decisions](docs/MODULAR-EXPANSION.md). P12 is stabilization; PDF, documents and new tools are not implemented by it.

P13 introduces **Araçlar / Image tools**: local photo compression, measured target-byte attempts, resize and JPEG/PNG/WebP conversion. See [image tools](docs/IMAGE-TOOLS.md). HEIC decode and WebP encode depend on browser capabilities.

### Belge ve metin araçları (P14)

Araçlar → Belge tara / Görselden metin çıkar / Çok sayfalı belge tara. Köşeleri, yönü ve filtreyi inceleyin; Türkçe veya İngilizce OCR ile metin çıkarın, düzenleyin, TXT veya sayfa görselini indirin. Geçici oturum arşive yazılmaz. Çevrimdışı OCR için kaynakları önce hazırlayın; PDF çıktısı P15 ile kullanılabilir. Ayrıntılar: [Belge araçları](docs/DOCUMENT-TOOLS.md).

### PDF araçları (P15)
Araçlar → Fotoğraflardan PDF oluştur / PDF birleştir / PDF ayır / PDF sayfalarını düzenle / PDF’i görsele dönüştür / PDF’den metin çıkar / PDF boyutunu küçült. P14 belge sayfaları PDF olarak dışa aktarılabilir. PDF kaynaklarını çevrimdışı kullanımdan önce hazırlayın. Sıkıştırma açık onaylı görüntü tabanlı, kayıplı dönüşümdür; kaynak korunur, hedef garanti edilmez. [PDF araçları](docs/PDF-TOOLS.md).

### Gelişmiş görsel, PDF ve belge işlemleri (P16)
Araçlar → Görsel araçları / PDF araçları (Gelişmiş): fotoğraf metadata inceleme/temizleme, manuel görsel/PDF karartma, PDF belge bilgileri, iki yüzlü A4 kopya, görsel imza, filigran. Evrak hazırlama, Standart → Belge tarama ve metin altında bulunur. PDF karartma açık onayla yeni raster PDF üretir; görünür diğer hassas bilgileri kontrol edin. Görsel imza elektronik imza değildir. [Gizlilik araçları](docs/PRIVACY-TOOLS.md).

### Toplu dosya işlemleri (P17)
Araçlar → Toplu işlemler: sırayla görsel sıkıştırma, hedef boyut, boyutlandırma, format, doğrulanmış PNG metadata temizleme, filigran, OCR, PDF metin/metadata ve isimlendirme; tekil/ZIP/TXT/JSON çıktıları. Oturum geçicidir ve kaynaklar değiştirilmez. [Toplu işlem araçları](docs/BATCH-PROCESSING.md).

### Hazır iş akışları (P18)
Araçlar → İş Akışları: web görselleri, ürün fotoğrafları, metadata temizleme, evrak hedef boyutu ve belge metni. Sıralı adımlardan kişisel şablon kaydedin, ayrı JSON aktarın ve tekrar kullanın. Dosyalar geçici, cihazda işlenir. [İş akışı rehberi](docs/WORKFLOW-USER-GUIDE.md).

### Eğitim materyali hazırlama (P19)
Araçlar → Eğitim materyali hazırlama: PDF/görsel seçimi, manuel soru kırpma, PNG optimizasyonu, cevap anahtarı ve Duayen PDF’in mevcut soru bankası ZIP v1 aktarımı. [Rehber](docs/EDUCATIONAL-MATERIALS.md).

## P20-FINAL

The shared temporary-work guard prompts before discarding unsaved tool work; output download/transfer is explicit. Do not rely on autosave or recovery after browser/OS termination. Synthetic samples are generated locally on demand and never auto-saved. See [Roadmap 3 software acceptance](docs/ROADMAP-3-FINAL.md), [P20 evidence](docs/P20-ACCEPTANCE.md) and [external device checklist](docs/DEVICE-ACCEPTANCE-TESTS.md).
