# P1 fiziksel cihaz kabul testi

Fiziksel iPhone Safari ve Android Chrome erişimi olmadığından sonuçlar **bekliyor**. Mobil Chromium emülasyonu kamera veya işletim sistemi paylaşımının kanıtı değildir. Her cihaz için model, işletim sistemi, tarayıcı sürümü, PWA commit'i ve tarih kaydedin. Gerçek kişisel veri yerine sentetik kartvizit kullanın.

| İşlem | Beklenen davranış | iPhone Safari | Android Chrome |
|---|---|---|---|
| Temiz profil ile ilk açılış | Rehber görünür; Atla ve Hemen Tara çalışır | Bekliyor | Bekliyor |
| Ana ekrana ekle | Safari Paylaş / Chrome menüsü; uygulama açılır | Bekliyor | Bekliyor |
| Kamera | Kamera seçici açılır; fotoğraf önizlenir; iptal hata değildir | Bekliyor | Bekliyor |
| Galeri | JPEG/PNG seçilir; bozuk dosya açıklanır, tekrar veya manuel giriş mümkün | Bekliyor | Bekliyor |
| OCR hazırlığı | İlk tarama kaynakları otomatik hazırlar; tekrar indirme yok | Bekliyor | Bekliyor |
| Bağlantıyı kapat, yeniden aç | PWA kabuğu çevrimdışı açılır | Bekliyor | Bekliyor |
| Çevrimdışı OCR | Hazır kaynaklarla aynı kart taranır | Bekliyor | Bekliyor |
| Ön ve arka yüz | İki fotoğraf tek kayıt olur | Bekliyor | Bekliyor |
| Toplu tarama | İki kart taranır, ayrı inceleme ve kayıt yapılır | Bekliyor | Bekliyor |
| Arşiv | Yeniden açınca kayıtlar durur | Bekliyor | Bekliyor |
| Düşük güven | Alan işaretleri görünür, kullanıcı düzeltip kaydeder | Bekliyor | Bekliyor |
| Yedekleme | JSON indirilir, tekrar içe aktarım mevcut kimlikleri korur | Bekliyor | Bekliyor |
| Paylaşım | Sistem menüsü açılır; iptal başarı sayılmaz | Bekliyor | Bekliyor |
| Sürüm güncellemesi | Eski arşiv ve P0 yedek durumu korunur | Bekliyor | Bekliyor |
| Ölçüm | Başarılı, hatalı, iptal ayrıdır; kapatma/temizleme arşivi etkilemez | Bekliyor | Bekliyor |
| Açık/koyu tema ve iki dil | Etiketler okunur; yatay taşma yok | Bekliyor | Bekliyor |

İlk çevrimdışı testten önce ayarlarda “Çevrimdışı tarama hazır” durumunun oluşmasını bekleyin. İzinleri reddetme ve dosya seçimini iptal durumlarını ayrı deneyin. Fiziksel cihaz sonuçlarına ekran görüntüsü ve varsa hata adımlarını ekleyin.
