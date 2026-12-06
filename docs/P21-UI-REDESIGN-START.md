# P21 — M3 UI/UX Yeniden Tasarım (başlangıç yetkisi)

Yetki: 2027 Material Design 3 / M3 Expressive yeniden tasarım raporuna dayalı kapılı uygulama paketi. P20 kabul sınırları korunur; yeni motor, şema veya backend açılmaz.

## Ürün kısıtları (değişmez)

- Local-first statik PWA; hesap, otomatik yükleme, ücretli harici API veya yeni backend yok.
- PWA kimliği / scope / base path, IndexedDB v1–v6, legacy JSON, CVault ve Artifact v1 korunur.
- Türkçe / İngilizce, mobil düzen, yerel OCR ve mevcut route allowlist korunur.
- Raporadaki “Google / Passkey bulut eşitleme” ve sunucu gerektiren dinamik QR **kapsam dışı**dır. Yerel JSON yedek, QR ile cihaza aktarım ve mevcut manuel Claude aktarımı yeterlidir.
- “Bilgini Paylaş” alıcı formu yalnızca cihazda geçici oturum / yerel kayıt ise değerlendirilir; ağ hesabı açılmaz.

## Konumlandırma

Rakiplerden fark: kayıt gerektirmeyen yerel gizlilik + profesyonel kimlik + belge/görsel stüdyosu. Arayüz ilk 5 saniyede bu değeri göstermelidir; Standart/Gelişmiş sürtünmesi ve gömülü Kartvizitim kalkmalıdır.

## Çalışma protokolü

1. Tek doğruluk kaynağı: `docs/P21-PROJECT-MEMORY.md`.
2. Adım ayrıntıları: `docs/P21-STEP-PLAYBOOK.md`.
3. Kullanıcı yalnızca **sonraki adıma geç** (veya eşdeğer) deyince sıradaki adım uygulanır.
4. Her adım bitiminde proje hafızası güncellenir; kabul kanıtı yazılır; sonraki adıma otomatik geçilmez.
5. Son adım tüm iyileştirmelerin tamamlandığını doğrular; eksik varsa kapanış yapılmaz.

## Faz özeti

| Faz | Hedef |
|---|---|
| 0 | Proje hafızası ve kapılı ilerleme sistemi |
| 1 | M3 token’lar, tipografi, adaptif navigasyon |
| 2 | Ana menüde Kartvizitim, Bento hero + canlı widget, üst bar / altbilgi |
| 3 | Araçlar filter chips + Cmd+K, stüdyo split-screen, hızlı araç çekmecesi, paylaşım diyaloğu |
| 4 | Toplu kabul ve kapanış doğrulaması |

Detaylı adımlar playbook ve proje hafızasındadır.
