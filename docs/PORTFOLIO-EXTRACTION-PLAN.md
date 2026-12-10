# Claudevizit → portföy ürün ailesi

## Karar özeti

**Üç bağımsız küçük ürün, bir ortak motor katmanı, bir mevcut ürün entegrasyonu.** Üç ayrı projenin CV’de üç ayrı teknoloji gibi sunulması değil; birbirinden farklı kullanım problemleri ve bir ortak mühendislik altyapısı olarak belgelenmesi önerilir. Mevcut profilin backend/full-stack odağı ve TellBoss, DuayenPDF, PipeFrame, BENZE projeleri dikkate alındı.

İncelenen kaynak: Git main 6950a10, 103 erişilebilir commit, 56 servis dosyası, 35 feature dosyası, 53 test/fixture dosyası (git ls-files sayımı). Çalışma ağacındaki son sade kartvizit değişiklikleri de incelendi; korunur. Bu karar belgesi yeni ürünleri oluşturmaz ya da canlı yayımlamaz.

## Geçmişten ürün çıkarma

| Dönem | Commit örneği | Yeniden kullanılacak değer |
|---|---|---|
| İlk ürün / P0–P11 | ab9407d, 96a93ea, f47a201, 4bf8027, 4fee2f9, 7e163f3 | Kişi modelleme, VCF/CSV/XLSX, çevrimdışı OCR, kartvizit QR, IndexedDB, yedek ve şifreli kasa |
| P13 | 028b9e4 | Sınırlandırılmış görüntü çözümleme, yeniden boyutlandırma, format ve ölçülen hedef bayt |
| P14–P15 | cbd31e7, 932d410 | Belge geometrisi, filtreler, sıralı OCR, PDF açma/oluşturma/birleştirme/ayırma |
| P16 | 5e89274 | Fotoğraf metadata temizliği, gerçek yeni raster çıktı ile karartma, iki yüzlü belge |
| P17–P18 | c0834a3, b71805b | Sıralı toplu motor, hata/iptal/tekrar, ZIP, tipli ve doğrulanan işlem şablonları |
| P19 | dcb9b58 | Soru kırpma, doğrulanmış cevap anahtarı, DuayenPDF ZIP v1 aktarımı |
| P20–P21 | da93a335, 79e2564 | Sentetik demolar, test altyapısı, PWA yükseltme, responsive tasarım, geçici-kayıp koruması |
| Son ana ekran | 6950a10 + çalışma ağacı | İki amaçlı kartvizit deneyimi; eski modüllerin lazy ayrılması |

## Adaylar ve seçim

Puanlar analitik ürün yargısıdır; ölçülmüş talep, satış veya kullanıcı sayısı değildir. 1=zayıf, 5=güçlü. Hazırlık, mevcut modül ve otomasyon olgunluğuna dayanır. Ayrışma, mevcut kişisel portföye göre değerlendirilir.

| Aday | Hazırlık | Net kullanıcı işi | CV ayrışması | Bakım kolaylığı | Sonuç |
|---|---:|---:|---:|---:|---|
| Kartvizit yöneticisi | 5 | 5 | 4 | 4 | Yayınla |
| Toplu görsel hazırlayıcı | 5 | 5 | 5 | 4 | Yayınla |
| Belge/PDF hazırlayıcı | 5 | 5 | 4 | 3 | Yayınla |
| Rehber dönüştürücü/temizleyici | 5 | 3 | 2 | 4 | Kartvizitin içe/dışa aktarımında |
| Görsel/metadata gizlilik aracı | 4 | 4 | 3 | 3 | Görsel ve belge ürününde destekleyici özellik |
| Genel otomasyon/workflow editörü | 4 | 3 | 5 | 2 | Görsel ürününün hazır şablonlarına sadeleştir |
| Soru bankası hazırlayıcı | 4 | 5 | 3 | 3 | DuayenPDF öğretmen akışına entegre et |
| Şifreli dosya/backup kasası | 3 | 3 | 3 | 1 | Yeni bağımsız projeye dönüştürme; mevcut kart yedeğinde isteğe bağlı |

En az 8 anlamlı aday yüzey var, fakat 8 ürün çıkarmak kaliteyi ve bakım kapasitesini dağıtır. İki ürünlük minimum paket kartvizit + görsel hazırlayıcıdır. Üçüncü ürün belge/PDF hazırlayıcıdır; DuayenPDF'nin öğrenci/koç işlevlerini kopyalamaz.

## Ürün 1 — Claudevizit (Digital business card & contacts)

- Kullanıcı: müşteriyle görüşen profesyonel, satış çalışanı, freelancer, etkinlik katılımcısı.
- Tek cümle: kartını göster/paylaş, karşı tarafın kartını sakla ve bul.
- MVP: kişisel kart; QR/VCF; elle ekleme; yerel fotoğraf OCR; arama; düzenleme ve çöp kutusu; JSON/VCF aktarım/yedekleme.
- Menü dışı: çok şablonlu stüdyo, imza üreticisi, CRM takip/event/insights, belge/PDF/toplu işlem araçları. Claude manuel JSON isteğe bağlı ikincil yöntem; otomatik AI servisi iddiası yok.
- Kaynak: IdentityApp, components/card, CardScanner, card-contract, cards, my-card-contract/store/render, ocr, parser, images, archive-store, backup/contact-bridge gerekli alt parçaları.
- Teknik hikâye: offline-first PWA, IndexedDB veri sözleşmesi ve migration, OCR, doğrulanmış iletişim bilgisi, QR/VCF, local-first privacy.
- Canlı demo: sentetik kart oluştur → QR göster → fotoğraf OCR → gözden geçir → kaydet → sayfayı kapat/aç ve bul.

## Ürün 2 — ImageBatch (çalışma adı; Batch image prep)

- Kullanıcı: web geliştirici, freelance tasarımcı, küçük e-ticaret mağazası; aynı boyut/formatta çoklu görsel hazırlayan kişi.
- Tek cümle: görselleri seç, bir şablonla hepsini web/ürün/özel boyuta hazırla, ZIP indir.
- MVP: 1–100 dosya (bellek limitleri dahilinde), tek tasarım yüzeyi; boyut/format/kalite; ölçülmüş hedef KB; üç preset (web, ürün, özel); örnek önizleme; sıra/ilerleme; hata ve yeniden deneme; ZIP ve tekil çıktı; isteğe bağlı metadata temizliği.
- Menü dışı: genel dosya otomasyonu, PDF, OCR, kişisel rehber, serbest workflow graph, hesap ve bulut. Filigran daha sonra yalnız talep varsa.
- Kaynak: image-decode.ts, image-tools.ts, batch-engine.ts, batch-modes.ts, workflow-schema.ts, workflow-engine.ts, privacy-engine.ts'in görsel kısmı, ImageTools/BatchTools/WorkflowTools UI'dan daraltılmış akış, fflate.
- Teknik hikâye: bounded processing, typed job orchestration, cooperative cancellation, retry, bytes/MIME verification, deterministic ZIP.
- Canlı demo: 10 sentetik görsel → WebP 1600px preset → toplam önce/sonra bayt + tekil hatalar → ZIP aç ve doğrula.
- Metrik: P17 186/186 sentetik çıktı ve yeniden açılan ZIP; P18 85/85 workflow sonucu. Yeni bağımsız build üzerinde yeniden ölçülecek.

## Ürün 3 — DocPrep (çalışma adı; Local document preparation)

- Kullanıcı: öğrenci/iş başvurusu yapan, küçük ofis, evrak gönderen kişi.
- Tek cümle: belgeyi tara veya PDF aç, düzenle ve paylaşılabilir PDF/metin oluştur.
- MVP: fotoğraf/çok sayfa; kırp/döndür/yeniden sırala; A4 PDF; PDF birleştir/ayır; seçilebilir PDF metni veya açıkça seçilen yerel OCR; boyut azaltma (kayıplıysa uyarı ve gerçek çıktı baytı); indir.
- İkincil: iki yüzü tek A4, metadata temizliğinin sınırlı kapsamı. Güvenli karartma gibi hata maliyeti yüksek işlevleri ilk sürümde öne çıkarma; eklenirse yeni raster PDF ve doğrulama şart.
- Menü dışı: sınıf/öğrenci takibi, soru çözümü, dijital imza iddiası, toplu görsel, genel workflow editörü ve hesap.
- Kaynak: document-session/filter, images/card-geometry/image-profiles, pdf-engine, ocr ve image-tools, DocumentTools/PdfTools/PrivacyTools'un ilgili ekranları.
- Teknik hikâye: perspective correction, ordered page model, PDF.js/PDF-lib, OCR ve selectable text ayrımı, bounded native resource handling.
- Canlı demo: iki sentetik sayfa → döndür/sırala → PDF indir → yeniden aç ve iki sayfayı doğrula → metni çıkar.
- Metrik: P14 22 sentetik belge üzerinde auto-filter CER %0,73 / WER %3,25; P15 100 küçük sentetik sayfa kopyalama ve sayfa sırası doğrulaması. Yeni build yeniden test edilir. Gerçek telefon/karmaşık sayfa performansı iddiası yok.

## DuayenPDF entegrasyonu (ayrı CV maddesi değil)

P19 zaten gerçek DuayenPDF Study d5774567 receiver'ı ile tarihsel yerel tarayıcı kabulüne sahip. Soru hazırlamanın duayenpdf ve duayenpdf-study'de de işlevsel karşılıkları var; üçüncü/dördüncü kez aynı problemi çözmek portföyü şişirir. Mevcut P19 ZIP üreticisini örnek entegrasyon olarak koru. Receiver'ın güncel sürümü ile format ve var olan öğretmen hazırlama akışını karşılaştırmadan kod taşınmaz. PDF'den seçilen bölgeleri PNG/UUID/answer-key ile paketleme, dışarı aktarma ve öğrenci tarafında açma entegrasyon demosu yeterli. Geçmiş receiver kabulü yeni sürüm için garanti değildir.

## Gerçek teknik ayrıştırma

Modüller zaten ayrılmış ancak bağımsız build hazır değiller:
- image-tools → image-decode: temiz sınır.
- pdf-engine → image-tools: doğal ortak bağımlılık.
- document-session → card-geometry/images/image-profiles: isimler kartvizit odaklı olsa da geometri ve filtreler yeniden kullanılabilir.
- privacy-engine hem image hem PDF motoru içeriyor: alt paketlere bölünmeli; görsel uygulama PDF.js yüklememeli.
- batch-engine/workflow-engine dinamik PDF/OCR yolları da içeriyor: daraltılmış image-only operasyon registry gereklidir.
- workflow-store kartvizit IndexedDB db örneğine bağlı: yeni görsel ürünü gerekiyorsa yalnız ayar şablonlarını ayrı namespace'de saklamalı.
- file-contract içinde teslim ve kart dosya üretimi yan yana; ortak deliver, güvenli dosya isimleri gibi gerçekten bağımsız yardımcıları ayır.
- OCR modeli ve PDF worker varlıkları her ilgili PWA'ya özel, on-demand ve aynı origin; ihtiyaç duymayan uygulamaya yükleme.

Önerilen yapı (sadece öneri):
```
apps/
  claudevizit/   # mevcut PWA ID, kapsam ve kart verisi korunur
  imagebatch/    # yeni bağımsız Vite entry ve manifest
  docprep/       # yeni bağımsız Vite entry ve manifest
packages/
  image-core/
  pdf-core/
  ocr-core/
  processing-core/
  shared-ui/     # küçük erişilebilir UI ve dosya teslimi
```

İlk olarak tek repo içinde üç çalıştırılabilir entry/build ve küçük ortak servis sınırları; ayrı repo kopyalayıp üç farklı bağımlılık zinciri yaratma. Npm workspaces ancak gerçek ihtiyaç ortaya çıktığında. Ürünlerin bağımsız domain/README/demo görünümü olabilir. Eski URL'leri bitmiş ürünlere yönlendirmeden önce veri, eski kurulum ve SEO geçişi test edilmeli. IndexedDB origin'e bağlıdır: mevcut kart uygulaması aynı origin/manifest kimliği ile çalışmaya devam etmeli; diğer uygulamalar ayrı PWA ID/scope kullanmalıdır. Kişi verisi yeni ürünlere otomatik taşınmaz. Eski arşivli sürüm tarih/tag veya uyumluluk build'i olarak kalır. Git geçmişi yeniden yazılmaz.

## Uygulama sırası ve tamamlanma ölçütleri

1. Kartvizit sade ana ekranını bitir, eski kart/backup uyumluluğunu bağımsız doğrula; gerçek iPhone/Android QR, VCF, kamera. (Tahmin 1–2 gün.)
2. ImageBatch bağımsız demo: image-only motor, tek akış, örnek dosyalar, gerçek ZIP/MIME/dimension/target testleri, hatalı giriş/iptal/retry. (2–4 gün.)
3. DocPrep bağımsız demo: tek sıralı sayfa workspace, PDF ve OCR varlıkları isteğe bağlı; gerçek PDF yeniden açma, sıra, text, invalid/encrypted, offline ve kayıplı çıktı uyarısı. (3–5 gün.)
4. Her ürün için deploy, 30–60 saniye video, 3 özgün demo, tek README, English case study; 320/390/1280 px, keyboard, offline kabuk, temiz build/lint/typecheck/test. (2–3 gün.)
5. DuayenPDF format uyumluluğu ve portföy bağları; talep yoksa P19 ayrı ürün yapılmaz. (1–2 gün, koşullu.)

Toplam 8–14 geliştirici günü civarında tahmin; fiziksel cihaz ve doğrulama, yayın ve kullanıcı geri bildirimi ek süre gerektirebilir. Her ürün ancak fresh test, kaynak/demo ve sınırlamalar açıkça belgelenince bitmiş sayılır. Var olan yüzlerce özelliği yeniden yazmak yok.

## CV ve portföy

Tek sayfalık backend/full-stack CV'de TellBoss ve DuayenPDF Study üst sıralarda kalır. Claudevizit ürün ailesini tek güçlü proje altında ver; üç canlı demo portföyde göster. Ayrı CV maddesi için yalnız ImageBatch'in batch/pipeline mühendisliği gerçekten öne çıkarılabilir. Üç React uygulamasını üç ayrı teknoloji olarak sunma. PipeFrame (Go/WASM), regresyon ve veri modelleme gibi farklı katmanlarla dengeli ol.

İngilizce CV taslağı (ayrıştırma uygulanıp doğrulanınca):
- **Privacy-first Browser Utilities — React, TypeScript, PWA:** Refactored a multi-purpose local-first workspace into focused contact, batch image, and document preparation apps; reused bounded image/OCR/PDF services, typed job execution and validated file export.
- **Batch processing:** Built a sequential image pipeline with cancellation, per-file retry, output MIME/dimension/byte verification, and ZIP packaging; benchmarked against reproducible synthetic fixtures.
- **Offline-first:** Implemented IndexedDB-backed contacts, service-worker caching, QR/vCard share and local Tesseract OCR; preserved data across compatible updates.

Bugünkü doğrulanmış durum: Claudevizit sade ana ekranı yerel çalışma ağacında, 221/221 birim ve 6/6 odaklı browser test (bkz. SIMPLE-APP-ACCEPTANCE). Tam güncel 232 browser testi doğrulanmadı; file:// Artifact ortam politikası nedeniyle engellendi ve koşu durduruldu. P20 geçmişi 214/214 aynı ağaca ait tarihsel kabul, yeni üç bağımsız ürün kabulü değil. Yeni ürünler veya kullanıcı kitlesi henüz ölçülmüş değil. Gerçek ziyaretçi/indirilen dosya sayısı, gelir, kullanıcı memnuniyeti ve kullanım zamanı kazanımı uydurulmaz. Her benchmark için sentetik fixture, ortam ve commit belirtilmeli.

## Referanslar

- ROADMAP.md; docs/MODULAR-EXPANSION.md; docs/TECHNICAL-DEBT.md
- docs/IMAGE-TOOLS.md, DOCUMENT-TOOLS.md, PDF-TOOLS.md, BATCH-ENGINE.md, WORKFLOW-PRESETS.md
- docs/IMAGE-TOOLS-BENCHMARK.md, DOCUMENT-OCR-BENCHMARK.md, PDF-BENCHMARK.md, BATCH-BENCHMARK.md, WORKFLOW-BENCHMARK.md, EDUCATIONAL-MATERIAL-BENCHMARK.md
- docs/DUAYEN-PDF-INTEGRATION.md; docs/P20-ACCEPTANCE.md; docs/SIMPLE-APP-ACCEPTANCE.md
- https://github.com/duayenalper/duayenalper (CV/selected projects)
- https://github.com/duayenalper/duayenpdf-study (student/coach roles)
- LICENSE: mevcut izinler korunur; yeni açık kaynak lisansı veya public yayın otomatik seçilmez.
