# QuestionPrep

Dördüncü bağımsız ürün, PDF üzerinde doğrulanmış soru bankası hazırlamak için tasarlanmıştır. PDF ve OCR cihazda çalışır; hesap veya sunucu gerekmez.

## Akış

1. PDF aç veya örnek testi dene. Metin katmanı ve isteğe bağlı OCR ile soru bölgelerini ve basılı cevap anahtarını öner.
2. Sayfayı seç, yakınlaştır, soru bölgesini çiz veya mevcut bölgeyi değiştir. Bir soruya başka sayfalardan da ek bölge eklenebilir. Numarayı, bölümünü, seçenek sayısını ve cevabı düzenle.
3. Basılı cevap anahtarını otomatik oku veya elle yapıştır; belirsiz, eksik ya da yanlış eşleşmeleri elle düzelt. Sistem soruları çözmez ve doğru cevabı tahmin etmez.
4. Her sorunun kırpılmış görselini ve doğru cevabını kontrol edip onayla. Düzenlemeler ilgili onayı kaldırır.
5. Test önizlemesinde seçenekleri deneyip doğrulanmış DuayenPDF ZIP paketini indir. DuayenPDF'de Hazır banka üzerinden aç.

Algılama her PDF'de kusursuz değildir: numaralandırma, karmaşık sayfa düzeni ve OCR kalitesi sonucu etkiler. Bölge ekleme/değiştirme ve manuel cevap girişi bu nedenle birinci sınıf işlevlerdir. Oturum geçicidir; ayrılmadan önce ZIP indir. Sınırlar: 50 MiB giriş/paket, 100 sayfa, 100 soru, soru başına 8 görüntü parçası.

## Alıcı sözleşmesi ve doğrulama

DuayenPDF Study referansı: `duayenalper/duayenpdf-study@2036cefbe0ced6314b1314f0dd9b600069f5bef5`. Soru düzeni ve cevap anahtarı kuralları bu sürümden uyarlanmıştır. Alıcı deposuna değişiklik yapılmamıştır.

Çıktı native ZIP v1: manifest.json, PNG soru görüntüleri (tek veya çok parçalı), bölüm/soru numarası, isteğe bağlı kaynak numarası/testi, A–D/A–E seçenekleri ve açıkça doğrulanmış cevap. Paket yeniden açılarak manifest ve PNG içerikleri doğrulanır.

10 Aralık 2026 yerel kabul:
- 226 birim testi başarılı.
- Masaüstü ve mobil Chromium: 36 ürün/eğitim/QuestionPrep tarayıcı testi başarılı. Metin PDF, taranmış PDF ve cevap anahtarı OCR, çizim, düzeltme, iki parçalı soru, onay iptali, ZIP ve 320×568/390×844/1440×900 hub kontrolü.
- Canlı https://pdf.duayenalper.com/ üzerinde temiz tarayıcı oturumlarında iki gerçek sentetik ZIP içe aktarıldı: otomatik 3 soruluk bankanın ilk sorusu doğru, ikinci sorusu yanlış olarak değerlendirildi; manuel tek soruluk bankanın iki PNG parçası eşleşti ve doğru cevap puanlaması gerçekleşti.
- Fiziksel mobil cihaz testi yapılmadı. Bu doğrulama mevcut alıcı sürümünün native sözleşmesi içindir, bilinmeyen PDF düzenlerinde otomatik algılama garantisi değildir.

Tekrar üretmek için üretim derlemesinden sonra:
```sh
QUESTIONPREP_EXPORT_DIR=/tmp/questionprep-acceptance npm run e2e -- tests/questionprep.spec.ts
QUESTIONPREP_EXPORT_DIR=/tmp/questionprep-acceptance node scripts/questionprep-duayen-check.mjs
```
