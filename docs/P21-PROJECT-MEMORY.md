# P21 Proje Hafızası

> Tek doğruluk kaynağı. Her adım sonrası güncellenir. Otomatik adım atlama yok.

## Durum makinesi

| Alan | Değer |
|---|---|
| Paket | P21 — M3 UI/UX Yeniden Tasarım |
| Durum | `AWAITING_ADVANCE` |
| Aktif adım | **S4** — Arşiv IA (tamamlandı) |
| Sıradaki adım | **S5** — Bento hero + canlı kartvizit/QR widget |
| İlerleme kapısı | `sonraki adıma geç` / `devam et` |
| Son güncelleme | 2026-12-06 20:35 Europe/Istanbul |
| Dal | `cursor/p21-m3-ui-memory-2fee` |

## Adım kaydı

| ID | Durum |
|---|---|
| S0–S4 | DONE |
| S5 | PENDING — Bento hero + canlı widget |
| S6–S12 | PENDING |

## Adım günlüğü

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

S5: Ana sayfa Bento hero + canlı kartvizit/QR widget.
