# P21 Proje Hafızası

> Tek doğruluk kaynağı. Her adım sonrası güncellenir. Otomatik adım atlama yok.

## Durum makinesi

| Alan | Değer |
|---|---|
| Paket | P21 — M3 UI/UX Yeniden Tasarım |
| Durum | `AWAITING_ADVANCE` |
| Aktif adım | **S0** — Proje hafızası sistemi (tamamlandı) |
| Sıradaki adım | **S1** — M3 renk token’ları (light/dark) |
| İlerleme kapısı | Yalnızca kullanıcı komutu: `sonraki adıma geç` |
| Son güncelleme | 2026-12-06 20:17 Europe/Istanbul |
| Dal | `cursor/p21-m3-ui-memory-2fee` |

### Kapı kuralları

1. `IN_PROGRESS` olan adım bitmeden sonraki adım başlamaz.
2. Adım `DONE` olduktan sonra durum `AWAITING_ADVANCE` olur; ajan bekler.
3. Kullanıcı `sonraki adıma geç` / `sıradaki adıma geç` / `next step` dediğinde sıradaki adım `IN_PROGRESS` yapılır ve uygulanır.
4. Kabul kriterleri karşılanmadan adım `DONE` işaretlenmez.
5. S12 (kapanış) tüm S0–S11 `DONE` olmadan tamamlanamaz.

## Özümsenen teşhis (özet)

- Güçlü temel: local-first, ~17 MB OCR/PDF önbelleği, kartvizit + araç stüdyosu.
- Darboğazlar: Kartvizitim yan menüde birincil değil; ana sayfa dikey buton listesi; araçlar Standart/Gelişmiş + akordeon sürtünmesi; form–önizleme kopukluğu.
- Hedef IA: Ana Sayfa · Kartvizitim · Arşiv & Rehber · Araçlar & İş Akışları · küresel modallar · kalıcı altbilgi.

## Mevcut kod eşlemesi (başlangıç)

| Rapor hedefi | Bugünkü kod | Not |
|---|---|---|
| Ana navigasyon | `src/main.tsx` → `navigation` = home / archive / tools | Kartvizitim `secondaryNavigation` içinde |
| Kartvizitim | `?` / `personal` + `MyBusinessCard.tsx` | Arşiv bağlamında gömülü |
| Araçlar | `ToolCenter.tsx` Standart/Gelişmiş `mode-switch` | Filter chips yok |
| Token’lar | `design-tokens.css` | M3 surface hierarchy yok; primary ≈ `#4846ae` |
| Tipografi | sistem sans | Plus Jakarta Sans / Inter yok |
| Mobil nav | sidebar + mevcut layout | M3 Bottom Navigation yok |
| Ana sayfa | `ToolCenter` `home` / `WorkspaceLaunch` | Bento + canlı widget yok |

## Adım kaydı

| ID | Faz | Başlık | Durum | Kanıt |
|---|---|---|---|---|
| S0 | 0 | Proje hafızası + kapılı ilerleme sistemi | DONE | Bu dosya + playbook + ROADMAP/AGENTS kaydı |
| S1 | 1 | M3 renk token’ları (light/dark) | PENDING | — |
| S2 | 1 | Plus Jakarta Sans + Inter tipografi | PENDING | — |
| S3 | 1 | Adaptif navigasyon (Bottom Nav / Rail / Drawer) | PENDING | — |
| S4 | 2 | Kartvizitim ana menüye; Arşiv odaklı rehber | PENDING | — |
| S5 | 2 | Ana sayfa Bento hero + canlı kartvizit/QR widget | PENDING | — |
| S6 | 2 | Üst bar “Çevrimdışı Hazır” hapı + M3 altbilgi | PENDING | — |
| S7 | 3 | Araçlar: Standart/Gelişmiş kaldırma + Filter Chips + iş akışı şeridi | PENDING | — |
| S8 | 3 | Komut paleti (Cmd+K) | PENDING | — |
| S9 | 3 | Kartvizitim split-screen stüdyo + gizlilik grupları | PENDING | — |
| S10 | 3 | Hızlı Araç Çekmecesi (side sheet / modal) | PENDING | — |
| S11 | 3 | Birleşik Paylaşım diyaloğu + yerel yedek popover | PENDING | — |
| S12 | 4 | Toplu kabul: tüm iyileştirmelerin doğrulanması | PENDING | — |

## Adım günlüğü

### S0 — 2026-12-06 20:17 Europe/Istanbul

- Rapor özümsendi; P20 sınırları ve local-first kısıtlarla eşlendi.
- Kapılı ilerleme protokolü kuruldu.
- Playbook, başlangıç yetkisi ve hafıza dosyaları yazıldı.
- Kapsam dışı: hesaplı bulut eşitleme, sunucu dinamik QR, yeni backend.

## Bekleyen kullanıcı komutu

```
sonraki adıma geç
```

Bu komut S1’i başlatır (M3 renk token’ları).
