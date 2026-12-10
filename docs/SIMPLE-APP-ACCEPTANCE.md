# Sade kartvizit deneyimi — yazılım kabulü

Başlangıç: main 6950a10 (PR #36). Bu çalışma yeni bir roadmap paketi açmaz.

- Tek ana ekran: kişisel kartvizit, QR/VCF paylaşımı ve arama yapılabilen rehber.
- Manuel giriş ve yerel OCR ile kayıt; isteğe bağlı manuel Claude JSON aktarımı.
- Kart düzenleme, paylaşma ve geri alınabilir çöp kutusuna taşıma.
- Örnek profil otomatik oluşturma/değiştirme kaldırıldı; mevcut kayıtlar korunur.
- Eski App, doğrudan araç ve yedekleme bağlantıları için ayrı dinamik modüldür. Dexie sürümleri, PWA kimliği ve Artifact sözleşmesi değişmedi.
- Alt menü, kaydırma animasyonları ve kart QR'ındaki bağımsız URL/metin/logo seçenekleri kaldırıldı.

## Doğrulama

- npm ci, lint, typecheck, üretim derlemesi, Artifact derlemesi: PASS.
- Vitest: 23 dosya, 221 test PASS.
- Chromium masaüstü ve Pixel 7 emülasyonunda sade kartvizit, gerçek yerel OCR, kayıt, arama, düzenleme, silme, QR ve eski bağlantı testleri: 6/6 PASS.
- 390px mobil görünüm: yatay taşma yok (sentetik örnek veriler).
- Tam 232 testlik eski E2E regresyonu tamamlanmadı. İlk denemede 8 geçti, file:// Artifact önizleme testi yönetilen tarayıcı politikası (ERR_BLOCKED_BY_ADMINISTRATOR) nedeniyle başarısız oldu; son düzenlemeler öncesinde koşu durduruldu. Tarihsel testler devre dışı bırakılmadı.
- Fiziksel kamera, iOS rehber paylaşımı, gerçek Claude host ve yayın doğrulanmadı.

Test edilen kaynak değişiklikleri (bu kabul belgesi hariç) diff SHA-256: 40c379d35f84358858d3fada673412d524cea3456f2349722b1cdcc949cd1a9e.
