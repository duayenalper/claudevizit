# P21 Proje Hafızası

> Tek doğruluk kaynağı. Her adım sonrası güncellenir. Otomatik adım atlama yok.

## Durum makinesi

| Alan | Değer |
|---|---|
| Paket | P21 — M3 UI/UX Yeniden Tasarım |
| Durum | `AWAITING_ADVANCE` |
| Aktif adım | **S7** — Araçlar vitrini (tamamlandı) |
| Sıradaki adım | **S8** — Komut paleti (Cmd+K) |
| İlerleme kapısı | `sonraki adıma geç` / `devam et` |
| Son güncelleme | 2026-12-06 21:00 Europe/Istanbul |
| Dal | `cursor/p21-s7-tools-vitrine-2fee` |

## Adım kaydı

| ID | Durum |
|---|---|
| S0–S7 | DONE |
| S8 | PENDING — Komut paleti Cmd+K |
| S9–S12 | PENDING |

## Adım günlüğü

### S7 — 2026-12-06 21:00 Europe/Istanbul

- Standart/Gelişmiş sekmeleri kaldırıldı; tek katalog + yatay filter chips (Tümü, Favoriler, Kartvizit & Kişi, Görsel, PDF, Belge & OCR, Toplu İşlem, Hazır İş Akışları).
- Eğitim materyalleri **Belge ve üretkenlik** grubuna alındı.
- Gelişmiş araçlarda Toplu/Pro tonal rozet; üstte “En Popüler İş Akışları” carousel.
- p20 e2e Standart/Gelişmiş ve kategori sırası chip/katalog sözleşmesine güncellendi.
- Dosyalar: `ToolCenter.tsx`, `styles.css`, `tests/p20-product.spec.ts`, bu hafıza.
- Kabul: lint PASS · typecheck PASS · 212 test PASS · build PASS · build:artifact PASS.

### S6 — 2026-12-06 20:55 Europe/Istanbul

- Sarı çevrimiçi/çevrimdışı ağ hapı kaldırıldı; turkuaz **Çevrimdışı Hazır • Cihazda** durum hapı + ~17 MB OCR popover.
- Üst bara Cmd/Ctrl+K tetikleyici (S8’de tam palet) ve Yedekle (mevcut export/full backup diyaloğu).
- Kalıcı M3 footer: Kılavuz · Gizlilik · Kaynak Kodu · v1.0.0; Settings gizlilik/rehber linkleri korunur.
- Ana sayfadaki geçici offline hapı kaldırıldı (S5).
- e2e: çevrimdışı kabuk metni yeni hap etiketine güncellendi.
- Dosyalar: `OfflineStatusPill.tsx`, `main.tsx`, `styles.css`, `ToolCenter.tsx`, `tests/app.spec.ts`, `tests/personal.test.ts`, bu hafıza.
- Kabul: lint PASS · typecheck PASS · 212 test PASS · build PASS · build:artifact PASS.

### S5 — 2026-12-06 20:50 Europe/Istanbul

- Ana sayfa dikey 3 buton listesi kaldırıldı; Bento hero (%55 kopya / %45 canlı widget) + alt bento ızgarası.
- `QuickCardWidget`: 3 alan, canlı QR, renk noktaları, VCF/QR indirme; “Tümünü Özelleştir →” `sessionStorage` ile `MyBusinessCard` taslağına aktarır (`personalSchema` doğrulamalı).
- Ana akıştaki uzun OCR/PDF akordeonu home’dan çıkarıldı; kısa çevrimdışı durum hapı bırakıldı (S6 üst bar ile tamamlanır).
- e2e seçicileri korundu: `Bugün ne yapmak istiyorsunuz?`, `/^Kartvizit tara Kamerayla/`.
- Dosyalar: `QuickCardWidget.tsx`, `ToolCenter.tsx`, `MyBusinessCard.tsx`, `styles.css`, `tests/personal.test.ts`, bu hafıza.
- Kabul: lint PASS · typecheck PASS · 211 test PASS · build PASS · build:artifact PASS.

## Bekleyen kullanıcı komutu

```
sonraki adıma geç
```

S8: Komut paleti (Cmd+K).
