# P21 Proje Hafızası

> Tek doğruluk kaynağı. Her adım sonrası güncellenir. Otomatik adım atlama yok.

## Durum makinesi

| Alan | Değer |
|---|---|
| Paket | P21 — M3 UI/UX Yeniden Tasarım |
| Durum | `AWAITING_ADVANCE` |
| Aktif adım | **S3** — Adaptif navigasyon (tamamlandı) |
| Sıradaki adım | **S4** — Kartvizitim IA / Arşiv odaklı rehber |
| İlerleme kapısı | `sonraki adıma geç` / `devam et` |
| Son güncelleme | 2026-12-06 20:31 Europe/Istanbul |
| Dal | `cursor/p21-m3-ui-memory-2fee` |

### Kapı kuralları

1. `IN_PROGRESS` olan adım bitmeden sonraki adım başlamaz.
2. Adım `DONE` sonrası `AWAITING_ADVANCE`.
3. Kullanıcı `sonraki adıma geç` / `devam et` / `next step` deyince sıradaki adım uygulanır.
4. Kabul olmadan `DONE` yok.
5. S12 tüm S0–S11 olmadan kapanmaz.

## Adım kaydı

| ID | Faz | Başlık | Durum | Kanıt |
|---|---|---|---|---|
| S0 | 0 | Proje hafızası | DONE | playbook + memory |
| S1 | 1 | M3 renk token’ları | DONE | design-tokens + P21-DESIGN-TOKENS |
| S2 | 1 | Tipografi Jakarta+Inter | DONE | fonts + P21-TYPOGRAPHY |
| S3 | 1 | Adaptif navigasyon | DONE | primary nav 4’lü + FAB; drawer/rail/bottom; lint/test/build PASS |
| S4 | 2 | Kartvizitim IA / Arşiv odaklı | PENDING | — |
| S5 | 2 | Bento hero + canlı widget | PENDING | — |
| S6 | 2 | Üst bar hapı + altbilgi | PENDING | — |
| S7 | 3 | Araçlar chips | PENDING | — |
| S8 | 3 | Cmd+K | PENDING | — |
| S9 | 3 | Stüdyo split-screen | PENDING | — |
| S10 | 3 | Hızlı araç çekmecesi | PENDING | — |
| S11 | 3 | Paylaşım + yedek | PENDING | — |
| S12 | 4 | Toplu kabul | PENDING | — |

## Adım günlüğü

### S3 — 2026-12-06 20:31 Europe/Istanbul

- Primary nav: Ana Sayfa · Kartvizitim · Kartvizitler · Araçlar (Kartvizitim S3’te birincil slota alındı; S4 Arşiv secondary temizliği + empty state).
- `<600px`: 4’lü bottom nav + Tara FAB; `600–839`: 80px rail; `≥840`: 240px drawer, daraltılabilir (`localStorage`).
- `activeNav`: personal kendi rozetini alır; scan/favorites/bridge/insights → archive.
- e2e `nav('Kartvizitim')` doğrudan primary nav.
- Kabul: lint, typecheck, 210 test, build, artifact PASS.
- Sıradaki: S4 (AWAITING_ADVANCE).

## Bekleyen kullanıcı komutu

```
sonraki adıma geç
```
