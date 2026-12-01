# Mobil platform entegrasyonları (P9)

## Kullanım
Rehber Köprüsü → Telefon Rehberinden Seç yalnız güvenli üst seviye bağlamda API ve dönen desteklenen alanlar mevcutsa gösterilir. Kullanıcı eylemiyle multiple:true, name/tel/email/address kesişimi istenir; icon istenmez. Ad/soyad tahmini, şirket, unvan, telefon türü veya fotoğraf yoktur. Seçim geçici P2 alanına eklenir, VCF/CSV/XLSX veya P7 rehber kasası oluşturulabilir; arşiv ancak açık onayla değişir. İptal normal durumdur. Destek yoksa VCF kullanılır.

Kurulu uyumlu PWA'da sistem paylaşım hedefi manifest üzerinden kayıt edilebilir. Web Share API gönderim, Share Target alımdır. Kurulum ve etkin SW gereklidir; işletim sistemi menüsünde görünme veya güncelleme anı garanti edilmez. Kurulu olmayan veya eski SW'li ortamda dosyayı kaydedin ve uygulamadan seçin; kişisel dosyayı SW kontrolü doğrulanmadan paylaşım girişine göndermeyin.

Manifest id /kartvizit/, start_url ve scope /claudevizit/ korunur. POST multipart action /claudevizit/share-target/; Worker yalnız bu tam yol ve yöntem için yerel yanıt verir, gövdeyi ağa yönlendirmez. 303 uygulama köküne sadece incoming=ready/error ile döner; kişisel veri URL'de değildir. Normal navigasyon, OCR cache ve SEO yolları değişmez. Kontrol etmeyen SW koşulu fiziksel kabulde doğrulanmalıdır; statik sunucu POST işleyemez.

Kuyruk: ayrı claudevizit-incoming-v1 IndexedDB, en fazla 16 öğe / 70 MiB toplam; tek paylaşım ≤8 dosya, metin ≤128 KiB, multipart taşıma payı 1 MiB. Öğeler 1 saat sonra geçersizdir; sonraki listeleme/aktivasyon/uygulama açıkken periyodik kontrol fiziksel veriyi siler (kapalı uygulamada zamanında silme garantisi yok). Atomik teslim alma tekrar işlemeyi önler. Dosya/metin normal arşiv, P0/P7 ve genel SW cache kapsamı dışındadır. Açık kişi editörü gelen içerikten dolayı otomatik kapanmaz. Kullanıcı açıkça işlem seçtiğinde çalışma ekranı değişebilir. Kullanılan öğe geçici kuyruktan kaldırılır, modül belleğine aktarılır. Depolama/biçim hatasında manuel alternatif gösterilir.

Yönlendirme: JPEG/PNG/WebP → P1 OCR (çoklu görsel) veya P8 QR; VCF/CSV/XLSX → P2; kartvizit v1 JSON → P0 mevcut şema ve geri yükleme önizlemesi (tam ve sade P2/transfer çıktısı aynı sözleşmeyi kullanır); CVAULT01 → kullanıcı uygulama/rehber kasasını seçer, parola öncesinde tür şifreli olduğu için bilinmez; TXT veya metin → P8, vCard/MECARD ve güvenli URL açık inceleme. Uzantı, MIME ve imza ön kontrolü; ayrıntılı şema/format kontrolü hedef modülde. URL açılması yalnız açık kullanıcı eylemiyle. P10: HEIC/HEIF paylaşım dosyaları imza kontrolü sonrası OCR akışına yönlendirilebilir. Yalnız tarayıcının yerleşik decode başarısı varsa işlenir; QR seçeneği sunulmaz.

File Handling değerlendirildi: masaüstü kurulu Chromium koşullu; genel JSON/görsel ilişkilendirmesi ve OS kabulü doğrulanmadığı için file_handlers/launchQueue kaydı yapılmadı. Manuel dosya seçici desteklenir.

## Platform matrisi (1 Aralık 2026, dokümantasyon; fiziksel test yok)
B: belgelenmiş veya koşullu destek; H: hayır; ?: OS veya tarayıcı koşuluna göre doğrulanmalı. Pano her durumda kullanıcı eylemi/izin gerektirebilir. Dosya açma manuel tüm ortamlarda.

| Ortam | Picker / çoklu | Dosya gönder | Paylaşım alma | Dosya açma | Pano | Alternatif |
|---|---|---|---|---|---|---|
| Android Chrome | B/B | B | Kurulum gerekli | Manuel | B | VCF/dosya/metin |
| Android kurulu PWA | B/B | B | B, OS testi bekliyor | Manuel | B | VCF/dosya/metin |
| iPhone Safari | H/H | B, türe bağlı | H | Manuel | B | Dosyalar/galeri/yapıştır |
| iPhone ana ekran PWA | H/H | ? | H | Manuel | ? | Dosyalar/galeri/yapıştır |
| Masaüstü Chrome | H/H | ? | Koşullu, kurulum/OS | Manuel | B | Dosya/metin |
| Masaüstü Edge | H/H | ? | Koşullu, kurulum/OS | Manuel | B | Dosya/metin |
| Masaüstü Safari | H/H | ? | H | Manuel | B | Dosya/metin |
| Firefox | H/H | ? | H | Manuel | B | Dosya/metin |

Kaynaklar (resmî): https://developer.chrome.com/docs/capabilities/web-apis/contact-picker ; https://developer.chrome.com/docs/capabilities/web-apis/web-share-target ; https://developer.chrome.com/docs/capabilities/web-apis/file-handling ; https://developer.mozilla.org/en-US/docs/Web/API/Web_Share_API ; https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/share_target ; https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API ; https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerGlobalScope/fetch_event .

## Fiziksel cihaz kabulü (bekliyor)
Android Chrome ve kurulu PWA: picker alanları/çoklu/iptal/izin; geçici önizleme, VCF ve kasa; galeri, dosya yöneticisi, WhatsApp/e-posta paylaşımı; QR/OCR/metin/VCF/CSV/XLSX/JSON/kasa; uçak modu, geçici temizleme, manifest güncellemesi ve mevcut veri korunması. iPhone Safari/ana ekran: manuel VCF/galeri/QR/pano/kasa, sistem paylaşımı ve desteklenmeyen özelliklerin mesajları. Masaüstü: Chrome/Edge/Safari/Firefox manuel dosya, çoklu görsel, metin ve kurulu PWA OS davranışı. Sentetik veriler kullanın; model/OS/sürüm/işlem sonucu kaydedin. Otomatik mock ve yerel POST testi fiziksel sistem menüsü testi değildir.

## Otomatik kabul ve performans
`npm ci`, lint, TypeScript, production build, Artifact build ve SEO doğrulaması başarılı; 149/149 unit/integration, 74/74 E2E (37 desktop + 37 Pixel 7 Chromium emulation, 3 dakika). 10 P9 E2E örneği gerçek tarayıcı SW üzerinden çevrimdışı multipart POST, navigasyon 303, yenileme, karma içerik, QR/JSON/kasa/VCF/metin ve çoklu OCR yönlendirme, açık editör ve geçici temizleme; Contact Picker mock ile çoklu seçim, VCF ve şifreli rehber çıktısı ve açık arşiv onayı. Cihaz menüsü fiziksel doğrulaması değildir. Standart dosya doğrulaması hedef modülün mevcut servislerine bırakılır.

Sentetik 10,11 MiB CSV kuyruğu (Node/fake IndexedDB): hazırlık+enqueue 22,7 ms, teslim 0,3 ms, RSS farkı 30,3 MiB (önce/sonra, tepe bellek değil). Tarayıcıda iki küçük PNG için yerel POST 6 ms desktop / 7 ms mobile emulation; test senaryosu tamamı 592/614 ms. Bunlar gerçek telefon veya işletim sistemi paylaşım süreleri değildir. Workbox 44 entries, 1702,51 KiB (P8 1690,10 KiB; +12,41 KiB). Ek npm bağımlılığı veya kalıcı arşiv migrasyonu yok.

P1 OCR benchmark: 1/1 passed; 12 synthetic cards, 48/49 fields (97.96%), 0 technical errors, mean 1510 ms and median 1571 ms (not an across-device performance comparison). OCR-BENCHMARK-P9.json.
