# Kartvizit Artifact prototipi

`npm run build:artifact` tek dosyalık HTML üretir. Varsayılan giriş gerçek sağlayıcı bağlamaz: görünür sohbet-JSON alternatifi ve geçici arşiv kullanır. TypeScript adaptörleri yalnızca doğrulanmış Claude host yetenekleriyle bağlamak içindir. Yerel uygulama bir Claude hesabının veya Personal Storage'ın doğrulandığına dair kanıt değildir.

[Paket ve kurulum](../docs/ARTIFACT-DEPLOYMENT.md) · [Entegrasyon sözleşmesi](../docs/CLAUDE-INTEGRATION.md)

P11 ortak çıkarım şeması ve prompt PWA ile aynıdır. Geçici oturum yerel testte doğrulanır; özel depolama ve görsel portları gerçek Claude host desteği kanıtlanana kadar bağlanmaz. Not ve etiketler JSON dışa aktarımında varsayılan hariç tutulur.

`hosted/kartvizit.html` is an archival snapshot of a previous private-host experiment (commit 0b4d2ca), not a release artifact. It references experimental host globals; do not deploy or use it as evidence of current supported APIs. Use the generated `work-artifact/kartvizit-artifact.html` instead. No experimental host global is called by the current PWA or standalone build.
