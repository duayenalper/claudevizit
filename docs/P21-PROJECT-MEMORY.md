# P21 Proje Hafızası

> Tek doğruluk kaynağı. Her adım sonrası güncellenir. Otomatik adım atlama yok.

## Durum makinesi

| Alan | Değer |
|---|---|
| Paket | P21 — M3 UI/UX Yeniden Tasarım |
| Durum | `AWAITING_ADVANCE` |
| Aktif adım | **S5** — Bento hero + canlı widget (tamamlandı) |
| Sıradaki adım | **S6** — Üst bar durum hapı + altbilgi |
| İlerleme kapısı | `sonraki adıma geç` / `devam et` |
| Son güncelleme | 2026-12-06 20:50 Europe/Istanbul |
| Dal | `cursor/p21-s5-bento-hero-2fee` |

## Adım kaydı

| ID | Durum |
|---|---|
| S0–S5 | DONE |
| S6 | PENDING — Üst bar durum hapı + altbilgi |
| S7–S12 | PENDING |

## Adım günlüğü

### S5 — 2026-12-06 20:50 Europe/Istanbul

- Ana sayfa dikey 3 buton listesi kaldırıldı; Bento hero (%55 kopya / %45 canlı widget) + alt bento ızgarası.
- `QuickCardWidget`: 3 alan, canlı QR, renk noktaları, VCF/QR indirme; “Tümünü Özelleştir →” `sessionStorage` ile `MyBusinessCard` taslağına aktarır (`personalSchema` doğrulamalı).
- Ana akıştaki uzun OCR/PDF akordeonu home’dan çıkarıldı; kısa çevrimdışı durum hapı bırakıldı (S6 üst bar ile tamamlanır).
- e2e seçicileri korundu: `Bugün ne yapmak istiyorsunuz?`, `/^Kartvizit tara Kamerayla/`.
- Dosyalar: `QuickCardWidget.tsx`, `ToolCenter.tsx`, `MyBusinessCard.tsx`, `styles.css`, `tests/personal.test.ts`, bu hafıza.
- Kabul: lint PASS · typecheck PASS · 211 test PASS · build PASS · build:artifact PASS.

### S4 — 2026-12-06 20:35 Europe/Istanbul

- Primary nav etiketi: **Arşiv** / Archive; Kartvizitim birincil menüde (S3).
- Arşiv secondary’den Favoriler kaldırıldı; akıllı liste chip’leri: Tümü · Favoriler · Son tarananlar · Etiketler.
- Empty state: **Örnek Kartvizitlerle Dene** → `sample-cards.ts` sentetik kayıtlar (açık kullanıcı eylemi).
- Rehber (bridge) arşiv yardımcısı olarak kaldı; `?tool=my-card` / archive / favorites legacy route’lar çalışır.
- e2e etiketleri Arşiv/Archive olacak şekilde güncellendi.
- Kabul: lint, typecheck, 210 test, build, artifact PASS.

## Bekleyen kullanıcı komutu

```
sonraki adıma geç
```

S6: Üst bar durum hapı + altbilgi.
