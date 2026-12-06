# P21 Proje Hafızası

> Tek doğruluk kaynağı. Her adım sonrası güncellenir. Otomatik adım atlama yok.

## Durum makinesi

| Alan | Değer |
|---|---|
| Paket | P21 — M3 UI/UX Yeniden Tasarım |
| Durum | `AWAITING_ADVANCE` |
| Aktif adım | **S8** — Komut paleti (tamamlandı) |
| Sıradaki adım | **S9** — Kartvizitim split-screen stüdyo |
| İlerleme kapısı | `sonraki adıma geç` / `devam et` |
| Son güncelleme | 2026-12-06 21:05 Europe/Istanbul |
| Dal | `cursor/p21-s8-command-palette-2fee` |

## Adım kaydı

| ID | Durum |
|---|---|
| S0–S8 | DONE |
| S9 | PENDING — Kartvizitim split-screen stüdyo |
| S10–S12 | PENDING |

## Adım günlüğü

### S8 — 2026-12-06 21:05 Europe/Istanbul

- Cmd/Ctrl+K ve üst bar / ana sayfa tetikleyicisi komut paletini açar.
- Araç + sayfa + sık eylem araması; ↑↓ / Enter / Esc; seçim mevcut `tools` allowlist route’una gider; dosya içeriği saklanmaz.
- Dosyalar: `command-catalog.ts`, `CommandPalette.tsx`, `main.tsx`, `ToolCenter.tsx`, `styles.css`, `tests/personal.test.ts`, bu hafıza.
- Kabul: lint PASS · typecheck PASS · 213 test PASS · build PASS · build:artifact PASS.

### S7 — 2026-12-06 21:00 Europe/Istanbul

- Standart/Gelişmiş sekmeleri kaldırıldı; tek katalog + yatay filter chips.
- Eğitim materyalleri **Belge ve üretkenlik** grubuna alındı.
- Gelişmiş araçlarda Toplu/Pro tonal rozet; üstte “En Popüler İş Akışları” carousel.
- Kabul: lint PASS · typecheck PASS · 212 test PASS · build PASS · build:artifact PASS.

### S6 — 2026-12-06 20:55 Europe/Istanbul

- Turkuaz **Çevrimdışı Hazır • Cihazda** durum hapı + OCR popover; Cmd/Ctrl+K tetik + Yedekle; M3 footer.
- Kabul: lint PASS · typecheck PASS · 212 test PASS · build PASS · build:artifact PASS.

## Bekleyen kullanıcı komutu

```
sonraki adıma geç
```

S9: Kartvizitim split-screen stüdyo.
