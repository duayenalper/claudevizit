# P21 Adım Playbook

Her adım: kapsam → dokunulacak yerler → kabul → regresyon → hafıza güncellemesi. Adımlar sırayla uygulanır; atlama yok.

---

## S0 — Proje hafızası sistemi

**Kapsam:** Kapılı ilerleme, proje hafızası, yetki belgesi.

**Kabul:**
- `docs/P21-UI-REDESIGN-START.md`, `docs/P21-PROJECT-MEMORY.md`, `docs/P21-STEP-PLAYBOOK.md` mevcut.
- ROADMAP ve AGENTS P21’i referanslar.
- Durum `AWAITING_ADVANCE`; sıradaki adım S1.

---

## S1 — M3 renk token’ları (light/dark)

**Kapsam:** Rapor A bölümü tonal yüzey hiyerarşisi. Marka DNA `#4340B4` korunur; mevcut CSS değişkenleri M3 adlarıyla eşlenir veya aliaslanır. Görsel kırılma olmadan light + dark.

**Dokunulacak yerler:** `src/design-tokens.css`, gerekirse `src/styles.css` tüketimleri.

**Token hedefleri:**
- primary / on-primary / primary-container
- surface / surface-container-low / surface-container-high
- outline-variant
- tertiary (gizlilik vurgusu: açık `#006B5E`, koyu `#6CD8C6`)
- Kategori pastel kutuları (Görsel / PDF / Belge / İş Akışı) — henüz UI bağlanmasa da token olarak tanımlanır

**Kabul:** Light ve dark temada derleme + görsel tutarlılık; mevcut bileşenler kırılmaz; `prefers-color-scheme` ve `data-theme` yolları çalışır.

**Regresyon:** lint, typecheck, test; kritik layout dumanı.

---

## S2 — Tipografi (Plus Jakarta Sans + Inter)

**Kapsam:** Rapor B. Display/Headline/Title → Plus Jakarta Sans; Body/Label → Inter. Türkçe glifler.

**Dokunulacak yerler:** font yükleme (`index.html` veya CSS `@font-face` / self-host tercih; gizlilik için mümkünse self-host veya mevcut bağımlılık politikasına uyum), `design-tokens.css`, tipografi utility sınıfları.

**Kabul:** Rapor punto hiyerarşisi CSS değişkenleriyle tanımlı; ana başlıklar ve gövde metinleri yeni yığınları kullanır; layout taşması yok (320–1440).

**Not:** Harici font CDN eklenirse offline shell etkisi belgelenir; tercihen yerel/self-host.

---

## S3 — Adaptif navigasyon

**Kapsam:** Rapor D — Mobile-first NavigationSuiteScaffold benzeri tek yapı.

| Genişlik | Davranış |
|---|---|
| &lt; 600px | Bottom Navigation: Ana Sayfa, Kartvizitim, Arşiv, Araçlar + FAB Tara/Hızlı |
| 600–840px | ~80px Navigation Rail (ikon + kısa etiket) |
| &gt; 840px | 240px daraltılabilir Navigation Drawer |

**Dokunulacak yerler:** `src/main.tsx`, `src/styles.css` / layout CSS.

**Kabul:** Dört birincil hedef erişilebilir; Kartvizitim birincil sırada (S4’te tam IA; S3’te iskelet hazır olabilir ama S4 olmadan “Kartvizitim ana menüde” iddiası S4’e aittir). Mevcut route allowlist bozulmaz. 44px dokunma hedefleri.

**S3 notu:** Kartvizitim’in birincil nav’a taşınması S4 ile tamamlanır; S3 layout shell’i hazırlar. İsteğe bağlı: S3’te dört slot iskeleti, S4’te personal bağlama — playbook S3’te bottom nav iskeletini Ana/Arşiv/Araçlar + yer tutucu veya mevcut secondary’den personal bağlayarak ilerletebilir; hafızada net yazılır.

---

## S4 — Kartvizitim ana menüye; Arşiv odaklı

**Kapsam:** IA değişikliği. `personal` / Kartvizitim birincil nav. Arşiv yalnızca taranan/kaydedilen kişiler (Tümü, Favoriler, Son, Etiketler). Empty state: “Örnek Kartvizitlerle Dene” (mevcut demo/lazy generation sınırları içinde).

**Dokunulacak yerler:** `main.tsx` navigation, Archive secondary, `Archive.tsx` empty state, route/breadcrumb.

**Kabul:** `?tool=my-card` / personal birincil menüden açılır; Arşiv altında gömülü birincil sekme değildir; legacy URL’ler çalışır.

---

## S5 — Ana sayfa Bento hero + canlı widget

**Kapsam:** Sayfa 1 + Senaryo A.

- Sol (~55%): değer önerisi, “Kartvizit Tara”, “Hızlı Araç Aç”, arama satırı.
- Sağ (~45%): canlı hızlı kartvizit + QR; 3 input; renk noktaları; VCF/QR indir; “Tümünü Özelleştir →” stüdyoya veri aktarır.
- Alt 3×2 bento: Fotoğraf Küçült, Görselden PDF, OCR, Toplu İşlem, Hazır İş Akışları spotlight.

**Ne çıkar:** Dikey 3 beyaz buton listesi ve ana akıştaki uzun çevrimdışı akordeon (durum üst bara taşınır — S6 ile tamamlanabilir).

**Dokunulacak yerler:** `ToolCenter.tsx` home, `WorkspaceLaunch.tsx` / CSS, yeni widget bileşeni.

**Kabul:** İlk ekranda canlı önizleme; veri kaybı olmadan stüdyo aktarımı; mobil tek sütun düzeni.

---

## S6 — Üst bar durum hapı + altbilgi

**Kapsam:** Sayfa 5.

- Sarı “Çevrimdışı” yerine yeşil/turkuaz “Çevrimdışı Hazır • Cihazda” hapı; tıklanınca ~17 MB önbellek popover.
- Cmd+K tetikleyici (S8’de işlev) ve Yedekle ikonu (mevcut yedek akışına).
- Tüm sayfalarda ince M3 footer: Kılavuz, Gizlilik, Kaynak Kodu, sürüm.

**Kabul:** Online iken hata hissi vermeyen durum dili; footer her birincil sayfada; mevcut Settings keşif linkleri bozulmaz.

---

## S7 — Araçlar vitrini yeniden kurgusu

**Kapsam:** Sayfa 2.

- Standart / Gelişmiş sekmeleri kaldırılır.
- Üst bar: arama + yatay Filter Chips (Tümü, Favoriler, Kartvizit & Kişi, Görsel, PDF, Belge & OCR, Toplu İşlem, Hazır İş Akışları).
- Eğitim materyalleri → Belge & Üretkenlik altında.
- Gelişmiş araçlarda küçük Toplu/Pro tonal rozet; aynı ızgara.
- Üstte “En Popüler İş Akışları” carousel.

**Dokunulacak yerler:** `ToolCenter.tsx`, araç meta/katalog, ilgili CSS.

**Kabul:** Tek katalog; chip ile filtre; eski deep-link’ler; arama TR/EN.

---

## S8 — Komut paleti (Cmd+K)

**Kapsam:** TinyWow/niyet çıkarımı. Araç, sayfa ve sık eylem araması.

**Kabul:** Cmd/Ctrl+K ve UI tetikleyici; klavye navigasyonu; Esc kapatır; seçim mevcut allowlist route’una gider; dosya içeriği saklanmaz.

---

## S9 — Kartvizitim split-screen stüdyo

**Kapsam:** Sayfa 3.

- Desktop: %60 editör / %40 sticky canlı önizleme.
- Sekmeler: Bilgiler · Tasarım · Gizlilik & Paylaşım (12 checkbox → 3 grup switch + ince ayar).
- Önizleme altında Paylaş/İndir (QR, VCF, PNG; e-posta imzası ve Meet/Zoom arka planı — yerel üretim, hesap yok).

**Kabul:** Yazarken anlık önizleme; mobil’de önizleme erişilebilir (üstte sticky veya sekme); mevcut personalCards sözleşmesi bozulmaz.

---

## S10 — Hızlı Araç Çekmecesi

**Kapsam:** Senaryo B. Tek adımlı araçlar (sıkıştır, format, OCR, hızlı QR) side sheet / ~800px modal.

**Kabul:** Ana sayfa terk edilmeden çalışır; dalgalı/ilerleme göstergesi; Esc; “Gelişmiş ayarları tam ekranda aç”; geçici dosya persist edilmez.

---

## S11 — Birleşik Paylaşım + yerel yedek popover

**Kapsam:** Senaryo C (local-first uyarlanmış).

- Paylaşım: Anlık yerel (QR, VCF, PNG, paylaş) · Kurumsal çıktılar (e-posta imzası HTML, QR’lı arka plan) — sunucusuz.
- Yedek popover: JSON indir / QR ile aktar; bulut hesabı yok.

**Kabul:** Tek merkezî diyalog; mevcut export/share bozulmaz; hesap UI’si eklenmez.

---

## S12 — Toplu kabul ve kapanış

**Kapsam:** Raporun öncelikli üç fazındaki tüm iyileştirmelerin doğrulanması.

**Kontrol listesi (hepsi PASS olmalı):**
1. M3 light/dark token’lar ve tipografi canlı.
2. Adaptif nav: mobil bottom, tablet rail, masaüstü drawer.
3. Kartvizitim birincil nav’da; Arşiv kartvizitim-gömülü değil.
4. Ana sayfa bento + canlı widget.
5. Üst bar hazır-hapı + kalıcı footer.
6. Araçlarda tek katalog + chips; Standart/Gelişmiş yok.
7. Cmd+K çalışıyor.
8. Stüdyo split + gruplu gizlilik.
9. Hızlı araç çekmecesi.
10. Birleşik paylaşım + yerel yedek; hesap yok.
11. lint, typecheck, test, build, build:artifact, e2e yeşil (veya belgelenmiş bilinen kısıt).
12. P20 sözleşmeleri / IndexedDB / Artifact regresyon yok.

**Çıktı:** `docs/P21-ACCEPTANCE.md` gerçek sonuçlarla; hafızada tüm adımlar DONE; durum `COMPLETE`.

---

## Hafıza güncelleme şablonu (her adım sonrası)

```md
### S? — <tarih Europe/Istanbul>
- Yapılanlar: …
- Dosyalar: …
- Kabul: PASS/FAIL + kısa kanıt
- Regresyon: …
- Sıradaki: S? (AWAITING_ADVANCE)
```
