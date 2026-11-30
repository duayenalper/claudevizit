# Veri sınırları

Yerel OCR ve yerel arşiv cihaz içindedir. İsteğe bağlı tam PWA yedeği fotoğraf/ham OCR içerebilir. Claude aktarım dosyası bunları çıkarır; ayrıştırılmış iletişim bilgileri yine kişisel veri olabilir. İndirme, pano ve sistem paylaşımı kullanıcı tarafından başlatılır. Silme taşınmaz.

Claude içinde veya Claude sohbetinde göndermeyi seçtiğiniz fotoğraf Anthropic tarafından işlenir. Fotoğrafı Claudevizit arşivine yazmamak, hizmet tarafında saklama olmaması anlamına gelmez. Claudevizit oturum çerezi, API anahtarı veya şifre tutmaz. Shared Storage kullanmaz. Personal Storage ve ikinci hesap izolasyonu, hedef ortamda test edilmeden üretime açılmaz.

P0 yedekleme durumu yalnızca cihazda tutulur. Kayıt kimlikleri, içerik özetleri, son yedekleme zamanı ve hatırlatma tercihleri IndexedDB'dedir. Paylaşım hedefini kullanıcı seçer; uygulama otomatik aktarım yapmaz. İndirme başlatılması veya paylaşım API'sinin tamamlanması dosyanın harici konumda saklandığını doğrulamaz. StorageManager tahminleri origin genelindeki arşiv ve önbellekleri içerir; kalıcı depolama kullanıcı tarafından silinmeye veya cihaz sıfırlamasına karşı garanti değildir.
