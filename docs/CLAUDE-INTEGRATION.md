# Claude entegrasyonu

[Artifact yetenekleri ve planlar](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) · [Paylaşım ve embed](https://support.claude.com/en/articles/9547008-share-artifacts) · [Claude hesabı kimlik bilgileri](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use)

Yeni Artifact'lar Free hesapta oluşturulabilir, ancak belgelerde Free için kalıcı depolama ve yeni Artifact bağlantısı paylaşımı yer almıyor. Belge, dışarıdan “Anyone with the link” ile gelen ziyaretçilere Claude kullanan bölümlerin çalışmayabileceğini de açıkça belirtiyor; Pro sahibi olmak, dış Free hesap için çalışan AI anlamına gelmez. Embed talimatı eski ve yayımlanmış chat Artifact'ları için belgelenmiş; yeni Artifact için kimlik, AI, dosya ve depolama zincirini doğrulamadan iframe kullanmayız.

`ClaudeImagePort` ve `PersonalPort` uygulamanın kendi tipleridir; Anthropic SDK veya global nesne iddiası değildir. Host bağlayıcısı ancak Claude'da sağlanan yöntem ve izinler doğrulanırsa eklenir. Görsel bağlayıcısı yoksa Artifact önizlemesi kullanıcıya gerçek Claude sohbetinde, kendi hesabıyla görseli işleterek yapılandırılmış sonucu yapıştırma yolu sunar. Sonuç ayrıştırılır ve kayıt için açık onay gerekir. Sahte model sonucu üretilmez. Shared Storage bağlayıcısı yoktur.

Herkese açık PWA’da **Tara → JSON aktarımı** dosya ve pano üzerinden iki yönlü çalışır. Özel Yapıt bağlantısı dağıtım paketine gömülmez.

## P11 — 1 Aralık 2026

Platform kaynakları (inceleme: 2026-12-01): [Artifact yetenekleri](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them), [paylaşım](https://support.claude.com/en/articles/9547008-share-artifacts), [sohbete görsel yükleme](https://support.claude.com/en/articles/8241126-upload-files-to-claude), [kota](https://support.claude.com/en/articles/9797557-usage-limit-best-practices). Belgeler Claude kullanan Artifact'ları, dosya girdilerini ve kişisel/paylaşılan depolama ayrımını tanımlar; bu, bağımsız HTML paketine bağlanabilecek doğrulanmış bir görsel API veya kişisel storage adaptörü kanıtı değildir. Plan, erişim ve kullanım limitleri değişebilir. Gerçek host'a giriş yapılmadı.

| Yetenek | Durum |
|---|---|
| Standalone HTML, dosya/pano JSON v1, düzenleme, açık onay | Yerel otomatik test |
| Claude sohbetinde elle görsel yükleme | Belgelenmiş; gerçek hesap testi bekliyor |
| Artifact AI görsel analizi | Adaptör arayüzü var; gerçek sağlayıcı bağlanmadı |
| Personal Storage | Enjekte edilen özel port ile test; gerçek izolasyon bekliyor |
| Shared Storage | Kullanılmaz |
| Host dosya yükleme/indirme, mobil, erişim ve kota | Gerçek host doğrulaması bekliyor |

PWA Tara → Claude ile Tara ekranında talimatı gösterip kopyalayın, Claude sohbetini (ya da kendi Artifact bağlantınızı) açık etkileşimle açın, yalnızca seçtiğiniz görselleri yükleyin. Claude cevabını JSON dosyası olarak seçin veya yapıştırın. Ortak çıkarım şeması **{ "cards": [ { "fullName": "Örnek", "uncertain": ["company"] } ] }** biçimini, kod bloğunu ve UTF-8 BOM'u kabul eder; 1 MiB / 20 taslak sınırı; v1 zarfında mevcut 50 MiB / 25.000 sınırı devam eder. Taslak kimliği ve zamanları yerelde atanır, belirsiz alanlar incelenir, OCR skoru yaratılmaz. V1 ve çıkarım zarfları birbirinden ayrıdır. Düzenle, dışarıda bırak, çakışma kararı ver, açıkça Arşive aktar. Claude kaynakları istatistikte ayrı sayılır. Yerel OCR'a dönüş her zaman kullanılabilir; PWA hiçbir görseli otomatik yollamaz.

JSON dışa aktarımında aktif kart seçimi; not ve etiketler varsayılan hariç, isteğe bağlı dahil. Arşiv dışa aktarım menüsünde Claude için fotoğrafsız JSON not/etiket içermez. Ham OCR, güven, fotoğraflar ve diğer uygulama tabloları taşınmaz. Sağlayıcıya kullanıcı kendi eliyle dosya veya metin gönderir. Kişisel depolama PWA veritabanı değildir; geçici oturum kapanınca kaybolur. Yazım başarılı ancak doğrulanamayan bir port işlemi başarı olarak gösterilmez. Çakışma yeniden hesaplanır; arşiv önizleme sonrası değişirse işlem tümüyle reddedilir. Çöp kutusundaki kimlikler yeniden etkinleştirilmez.

### Gerçek host ve fiziksel cihaz kabulü — bekliyor
Özel Artifact'ı yetkili test hesabında aç; sentetik tek/çift yüz ve çoklu kartla görsel desteği, JSON sonuç, düzenleme, dosya/pano v1 dönüşü, izin ve doğal kota davranışı, Personal Storage yazma/yeniden açma ve ikinci hesap izolasyonunu doğrula. Başarısızsa manuel sohbet yolunu doğrula. iPhone Safari/Android Chrome ve kurulu PWA: tarama seçimi, bağlantı, elle görsel yükleme, JSON kopyala/indir, geri dön, düzenle, çakışma/onay, yerel OCR offline, P7 yedekleme ve PWA güncellemesi. Gerçek model performansı ölçülmedi; P10 benchmark yerel referans olarak korunur.

The archived `artifact/hosted/kartvizit.html` snapshot (0b4d2ca) contains historical experimental host calls; it is not packaged or deployed by either current build. It is retained solely as historical evidence, not an endorsed integration. No undocumented runtime global is added to P11.

### P11 local measurement
P10 published main 4fee2f9 is the baseline. P11 repeated the unchanged P10 fixtures in Chromium: reference 48/49 (97.96%), challenge 40/48 (83.33%), identical to P10. Raw evidence: OCR-BENCHMARK-P11.json and OCR-CHALLENGE-P11.json. No Claude inference result or relative model accuracy is claimed. Main JS 471.05 → 478.89 kB; gzip 151.76 → 154.48 kB (+2.72 kB). Precache 1717.31 → 1725.47 KiB, 44 entries unchanged. Artifact JS 462.44 → 464.80 kB; gzip 135.46 → 136.00 kB. No dependencies added. Timing varies with environment; no causal speed improvement claim.

Final local release checks: npm ci, lint, strict TypeScript, 169 unit/integration tests (12 files), 80 desktop/mobile Chromium E2E, 2 OCR benchmark suites, PWA and Artifact builds, 13 canonical URLs and internal links passed. The initial new E2E test had a duplicate label selector; scoped to visible textbox and both targeted and full final runs passed. No physical phone or real Claude account used.
