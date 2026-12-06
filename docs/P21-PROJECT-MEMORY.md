# P21 Proje Hafızası

> Tek doğruluk kaynağı. Her adım sonrası güncellenir. Otomatik adım atlama yok.

## Durum makinesi

| Alan | Değer |
|---|---|
| Paket | P21 — M3 UI/UX Yeniden Tasarım |
| Durum | `AWAITING_ADVANCE` |
| Aktif adım | **S2** — Plus Jakarta Sans + Inter tipografi (tamamlandı) |
| Sıradaki adım | **S3** — Adaptif navigasyon (Bottom Nav / Rail / Drawer) |
| İlerleme kapısı | Yalnızca kullanıcı komutu: `sonraki adıma geç` / `devam et` |
| Son güncelleme | 2026-12-06 20:26 Europe/Istanbul |
| Dal | `cursor/p21-m3-ui-memory-2fee` |

### Kapı kuralları

1. `IN_PROGRESS` olan adım bitmeden sonraki adım başlamaz.
2. Adım `DONE` olduktan sonra durum `AWAITING_ADVANCE` olur; ajan bekler.
3. Kullanıcı `sonraki adıma geç` / `sıradaki adıma geç` / `devam et` / `next step` dediğinde sıradaki adım uygulanır.
4. Kabul kriterleri karşılanmadan adım `DONE` işaretlenmez.
5. S12 (kapanış) tüm S0–S11 `DONE` olmadan tamamlanamaz.

## Özümsenen teşhis (özet)

- Güçlü temel: local-first, ~17 MB OCR/PDF önbelleği, kartvizit + araç stüdyosu.
- Darboğazlar: Kartvizitim yan menüde birincil değil; ana sayfa dikey buton listesi; araçlar Standart/Gelişmiş + akordeon sürtünmesi; form–önizleme kopukluğu.
- Hedef IA: Ana Sayfa · Kartvizitim · Arşiv & Rehber · Araçlar & İş Akışları · küresel modallar · kalıcı altbilgi.

## Mevcut kod eşlemesi

| Rapor hedefi | Bugünkü kod | Not |
|---|---|---|
| Ana navigasyon | `src/main.tsx` → home / archive / tools | Kartvizitim secondary (S3–S4) |
| Token’lar | `design-tokens.css` | S1 DONE |
| Tipografi | Jakarta + Inter self-host | **S2 DONE** |
| Mobil nav | sidebar + mevcut layout | M3 Bottom Navigation yok (S3) |
| Ana sayfa | `ToolCenter` home | Bento + canlı widget yok (S5) |

## Adım kaydı

| ID | Faz | Başlık | Durum | Kanıt |
|---|---|---|---|---|
| S0 | 0 | Proje hafızası + kapılı ilerleme sistemi | DONE | Hafıza + playbook |
| S1 | 1 | M3 renk token’ları (light/dark) | DONE | `design-tokens.css`, `P21-DESIGN-TOKENS.md` |
| S2 | 1 | Plus Jakarta Sans + Inter tipografi | DONE | `fonts.css`, `src/assets/fonts/*`, `P21-TYPOGRAPHY.md`; build precache +10 woff2 |
| S3 | 1 | Adaptif navigasyon (Bottom Nav / Rail / Drawer) | PENDING | — |
| S4 | 2 | Kartvizitim ana menüye; Arşiv odaklı rehber | PENDING | — |
| S5 | 2 | Ana sayfa Bento hero + canlı kartvizit/QR widget | PENDING | — |
| S6 | 2 | Üst bar “Çevrimdışı Hazır” hapı + M3 altbilgi | PENDING | — |
| S7 | 3 | Araçlar chips + Standart/Gelişmiş kaldırma | PENDING | — |
| S8 | 3 | Komut paleti (Cmd+K) | PENDING | — |
| S9 | 3 | Kartvizitim split-screen stüdyo | PENDING | — |
| S10 | 3 | Hızlı Araç Çekmecesi | PENDING | — |
| S11 | 3 | Birleşik Paylaşım + yerel yedek | PENDING | — |
| S12 | 4 | Toplu kabul ve kapanış | PENDING | — |

## Adım günlüğü

### S0 — 2026-12-06 20:17 Europe/Istanbul
- Kapılı ilerleme protokolü kuruldu.

### S1 — 2026-12-06 20:23 Europe/Istanbul
- M3 light/dark token’lar + legacy alias; lint/typecheck/210 test/build PASS.

### S2 — 2026-12-06 20:26 Europe/Istanbul
- Self-hosted Plus Jakarta Sans (600/700) + Inter (400/500/600), latin + latin-ext woff2; CDN yok.
- Tipografi scale CSS değişkenleri; h1–h4 / body / button bağlandı; PWA `woff2` precache.
- Kabul: lint, typecheck, 210 test, build (145 precache entries), artifact PASS.
- Sıradaki: S3 (AWAITING_ADVANCE).

## Bekleyen kullanıcı komutu

```
sonraki adıma geç
```

Bu komut S3’ü başlatır (adaptif navigasyon).
