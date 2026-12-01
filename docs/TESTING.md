# Test

- `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run build:artifact`, `npx playwright install chromium`, `npm run e2e`.
- Playwright masaüstü ve Pixel 7 adlı Chromium profillerini kullanır. Cihaz benzetimi fiziksel kamera, mobil Claude uygulaması veya gerçek PWA kurulumu değildir.
- Ünite testleri: fotoğraf/OCR ayıklama, yerel fotoğraf koruması, geçersiz satır sayımı, eski v1 biçimi, çakışma, tekrar yükleme, kesin şema ve depolama hatası.
- Canlı kanıt kontrol listesi: özel Artifact açılış ve girişe dönüş; sentetik ön/arka yüz analizi; onay, kayıt ve yeniden açma; Artifact → PWA ve PWA → Artifact JSON; tekrar yükleme; PWA offline; iki hesapla izolasyon ve dış ziyaretçi AI; servis hatası/kota; fiziksel telefon. Oturum önizlemesi bunların yerine geçmez.

P0 otomatik testleri: v1 yedek dosya adı ve içerik turu, fotoğraf dahil içerik değişikliği, tarih/eşik/erteleme/kapama, yerel tercih kalıcılığı, desteklenmeyen ve reddedilen StorageManager; masaüstü/mobil Chromium'da indirme alternatifi, paylaşım iptali, yeniden yükleme sonrası durum, geçersiz dosya, çevrimdışı geri yükleme ve iki dil. Gerçek sistem paylaşım menüsü ve Safari/Android kurulumları fiziksel cihazda ayrıca doğrulanmalıdır.

P1: onboarding, doğrudan ilk tarama, yerel ölçümler ve ayarları, bozuk OCR cache yenileme, bozuk görsel/manuel kurtarma; mevcut P0, OCR, Artifact ve çevrimdışı regresyonları. `npm run benchmark` sentetik 12 kategoriyi üretim OCR akışında ölçer. Metodoloji: [OCR benchmark](OCR-BENCHMARK.md). Fiziksel cihaz planı: [Mobil kabul](MOBILE-ACCEPTANCE.md).

P2: `npm test` VCF 2.1/3.0/4.0, özgün alan/quoted-printable, CSV ayraç ve tırnaklar, XLSX metin ve çok sayfalı dosya, aday karşılaştırması, atomik arşiv işlemi ve 1–10.000 kişilik sentetik ölçümleri çalıştırır. Playwright Contact Bridge senaryosu çevrimdışı worker, VCF seçili çıktı, CSV/XLSX içe aktarım, onay ve P0 regresyonunu içerir. [P2 cihaz planı ve ölçümler](CONTACT-BRIDGE.md).

P3: personal.test.ts varsayılan, çoğaltma, silme, bağımsız arşiv, eski/yeni yedek ve gizlilik projeksiyonu; jsQR ile 4 şablonun QR matrisi bağımsız çözülür. Playwright gerçek standalone ve kart PNG içindeki QR verisini VCF ile karşılaştırır; gizli veri değişince PNG baytlarının değişmediğini ve çevrimdışı yedek/geri yüklemeyi doğrular. [Fiziksel kabul planı](MY-BUSINESS-CARD.md).

P4 networking.test.ts iki dil, 12 şablon, gizli P3 alanları, güvenli URL kodlama, tarih/DST, bağımsız ical.js ICS doğrulama, ilişkilerin taşınması/silinmesi ve yedek geri yüklemeyi kapsar. Playwright P4 senaryoları çevrimdışı iletişim/takip, manuel ve OCR etkinlik bağlantısı, benzer kayıt, ICS indirme ve tam yedek regresyonunu kapsar. [Fiziksel kabul planı](PROFESSIONAL-NETWORKING.md).

P5: tests/archive.test.ts covers score, candidate classification, local normalization, grouping, trash/restore, related rows, transactional merge/undo, stale undo and synthetic archive sizes. Physical-device acceptance checklist: docs/ARCHIVE-MANAGEMENT.md.

P6 tests: tests/insights.test.ts and P6 browser scenarios in tests/app.spec.ts. See docs/INSIGHTS.md and docs/SEO-AND-DISCOVERY.md for physical acceptance and SEO limits.

R1-FINAL: tests/final.test.ts adds isolated full backup/restore, v1 migration, conflict checks, and synthetic transfer benchmarks. tests/app.spec.ts adds multi-tab edit conflict and seven-width responsive checks. See ROADMAP-1-QUALITY-AUDIT.md, ROADMAP-1-ACCEPTANCE.md, DEVICE-ACCEPTANCE-TESTS.md.

P7: tests/vault.test.ts covers authenticated round trips, malformed archives, limits, full/light snapshots and synthetic large datasets. Playwright exercises offline creation, verification, explicit restoration and temporary contacts vaults. Physical device checklist: BACKUP-VAULT.md.

P11: claude-integration.test.ts validates shared extraction, bounded JSON, capabilities and private-port readback. unit.test.ts covers transactional stale preview and trash rejection. P11 Playwright covers offline chat-result import, edit/exclude/confirm and return to local OCR; existing Artifact standalone round trip remains. Real Claude host and devices are distinct acceptance requirements in CLAUDE-INTEGRATION.md.
