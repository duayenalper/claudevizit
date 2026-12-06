# P21 Proje Hafızası

> Tek doğruluk kaynağı. Her adım sonrası güncellenir. Otomatik adım atlama yok.

## Durum makinesi

| Alan | Değer |
|---|---|
| Paket | P21 — M3 UI/UX Yeniden Tasarım |
| Durum | `AWAITING_ADVANCE` |
| Aktif adım | **S9** — Kartvizitim split-screen stüdyo (tamamlandı) |
| Sıradaki adım | **S10** — Hızlı Araç Çekmecesi |
| İlerleme kapısı | `sonraki adıma geç` / `devam et` |
| Son güncelleme | 2026-12-06 21:25 Europe/Istanbul |
| Dal | `cursor/p21-s9-studio-split-2fee` |

## Adım kaydı

| ID | Durum |
|---|---|
| S0–S9 | DONE |
| S10 | IN FLIGHT — PR #27 (S9 üstüne stack) |
| S11–S12 | PENDING |

## Adım günlüğü

### S9 CI düzeltme — 2026-12-06 21:25 Europe/Istanbul

- 320px üst çubuk taşması (status pill) giderildi.
- Düzenleme sırasında mobil bottom-nav + Tara FAB gizlenir (Kaydet tıklamasını engelliyordu).
- e2e: Favoriler `role=tab`, arşiv bölgesi `Kişi arşivi`, Pro rozetli araç adları, Shrink photo.
- Kabul: ilgili desktop/mobile e2e seti 24/24 PASS.

### S9 — 2026-12-06 21:15 Europe/Istanbul

- Desktop: %60 editör / %40 sticky canlı önizleme; mobilde önizleme aynı stüdyo akışında erişilebilir.
- Sekmeler: Bilgiler · Tasarım · Gizlilik & Paylaşım (3 grup switch + ince ayar).
- Önizlemede QR/VCF/PNG + e-posta imzası HTML + Meet/Zoom arka planı (yerel, hesap yok).
- personalCards sözleşmesi korunur; P3 e2e Tasarım sekmesine tıklayacak şekilde güncellendi.
- Dosyalar: `MyBusinessCard.tsx`, `my-card-render.ts`, `styles.css`, `tests/app.spec.ts`, `tests/personal.test.ts`, bu hafıza.
- Kabul: lint PASS · typecheck PASS · 214 test PASS · build PASS · build:artifact PASS.

## Bekleyen kullanıcı komutu

```
sonraki adıma geç
```

S10 PR #27 CI / merge sonrası S11.
