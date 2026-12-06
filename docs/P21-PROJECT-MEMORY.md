# P21 Proje Hafızası

> Tek doğruluk kaynağı. Her adım sonrası güncellenir. Otomatik adım atlama yok.

## Durum makinesi

| Alan | Değer |
|---|---|
| Paket | P21 — M3 UI/UX Yeniden Tasarım |
| Durum | `COMPLETE` |
| Aktif adım | **S12** — Toplu kabul ve kapanış (tamamlandı) |
| Sıradaki adım | — |
| İlerleme kapısı | kapalı |
| Son güncelleme | 2026-12-06 21:56 Europe/Istanbul |
| Dal | `cursor/p21-s12-acceptance-2fee` |

## Adım kaydı

| ID | Durum |
|---|---|
| S0–S12 | DONE |

## Adım günlüğü

### S12 — 2026-12-06 21:56 Europe/Istanbul

- 12 maddelik checklist PASS; `docs/P21-ACCEPTANCE.md` gerçek sonuçlarla yazıldı.
- Kanıt ağacı: `acbc834` (+ S12 doc/test). lint/typecheck/217 unit/build/artifact/full e2e **230/230** PASS.
- Dosyalar: `docs/P21-ACCEPTANCE.md`, `docs/P21-PROJECT-MEMORY.md`, `tests/p21-acceptance.spec.ts`.
- Durum: `COMPLETE`. Deploy / fiziksel / gerçek kullanıcı ayrı kapılar.

### S11 — 2026-12-06 21:46 Europe/Istanbul

- Üst çubuk “Paylaş ve yedekle” tek merkezî diyaloğu açar: Anlık paylaşım (QR/VCF/PNG/metin + imza HTML + Meet arka planı) · Yerel yedek (JSON indir/paylaş + ürün QR aktarımı).
- Hesap / bulut / Passkey UI yok; arşiv “Dışa aktar” ve Ayarlar export akışı korunur.
- Dosyalar: `ShareBackupDialog.tsx`, `main.tsx`, `styles.css`, `tests/share-backup.test.ts`, `tests/p20-product.spec.ts`, `package.json`, bu hafıza.
- Kabul: lint PASS · typecheck PASS · 217 unit PASS · p20-product share hub desktop/mobile PASS · build PASS · build:artifact PASS.

### CI hotfix — 2026-12-06 21:35 Europe/Istanbul

- Düzenlemede Tara FAB gizlenir; form-actions alt boşluk (Kaydet tıklanabilir); bottom-nav açık kalır (Home).
- Favoriler `role=tab`; `Kişi arşivi`; S09 offline e2e editörü kapatıp Home’a döner.
- PR #29.

### S10 — 2026-12-06 21:11 Europe/Istanbul

- Ana sayfada `compress` / `convert` / `target` / `text-ocr` / `quick-qr` yan çekmece (~800px) açılır; URL/route değişmez.
- Esc + geçici çalışma onayı; ilerleme ImageTools/DocumentTools status ile; “Gelişmiş ayarları tam ekranda aç”.
- Hızlı QR: metinden yerel PNG, arşive yazılmaz.
- Dosyalar: `QuickToolDrawer.tsx`, `main.tsx`, `ToolCenter.tsx`, `OfflineStatusPill.tsx`, `styles.css`, `tests/p20-product.spec.ts`, `tests/p20-final.spec.ts`, `tests/quick-drawer.test.ts`, `package.json`, bu hafıza.
- Kabul: lint PASS · typecheck PASS · 215 unit PASS · p20-product desktop/mobile PASS · build PASS · build:artifact PASS.

### S9 — 2026-12-06 21:15 Europe/Istanbul

- Desktop: %60 editör / %40 sticky canlı önizleme; mobilde önizleme aynı stüdyo akışında erişilebilir.
- Sekmeler: Bilgiler · Tasarım · Gizlilik & Paylaşım (3 grup switch + ince ayar).
- Önizlemede QR/VCF/PNG + e-posta imzası HTML + Meet/Zoom arka planı (yerel, hesap yok).
- personalCards sözleşmesi korunur; P3 e2e Tasarım sekmesine tıklayacak şekilde güncellendi.
- Dosyalar: `MyBusinessCard.tsx`, `my-card-render.ts`, `styles.css`, `tests/app.spec.ts`, `tests/personal.test.ts`, bu hafıza.
- Kabul: lint PASS · typecheck PASS · 214 test PASS · build PASS · build:artifact PASS.

## Bekleyen kullanıcı komutu

Yok — P21 yazılım kabulü `COMPLETE`.
