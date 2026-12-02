# Claudevizit mimarisi

```mermaid
flowchart LR
  P["Statik Claudevizit PWA"] --> O["Yerel Tesseract OCR"]
  P --> I["IndexedDB / Dexie"]
  P -. "Doğrulanmış bağlantı varsa" .-> A["Claude Artifact"]
  A -. "Belgelenmiş ve doğrulanmış yetenek varsa" .-> M["Claude görsel analizi"]
  A -. "Yalnızca kişisel, desteklenirse" .-> S["Personal Storage"]
  A --> R["Geçici oturum arşivi"]
  P <-->|"Kullanıcı onaylı fotoğrafsız JSON v1"| A
```

PWA ve Artifact aynı kart şemasını, telefon normalizasyonunu ve aktarım motorunu kullanır. PWA kendi servis çalışanını, OCR worker'ını ve tam yerel yedeğini korur. Artifact paketi ayrı derlenir, Pages hizmetine dağıtılmaz. Üretim backend'i, otomatik eşitleme veya silme yayılımı yoktur. Çakışma kararları aktarım yazılırken IndexedDB işlemi içinde yeniden denetlenir.

## P0 yerel yedekleme
Dexie v2 yalnızca `backupMeta` tablosunu ekler; mevcut kart tablosu ve v1 JSON sözleşmesi değişmez. Son başarılı indirme başlatma veya sistem paylaşımı sonrasında kayıt kimlikleri ve SHA-256 içerik özetleri saklanır. Güncel arşivle karşılaştırma, favori/etiket/fotoğraf dahil tüm yazma yollarını kapsar. Sayılar net değişikliklerdir; eklenip silinen veya eski haline döndürülen kayıtlar değişiklik sayılmaz. Hatırlatma tercihleri aynı yerel tabloda saklanır.

## P1 OCR
OCR önbelleği kilitli npm varlıklarından oluşturulan SHA-256 manifestiyle doğrulanır; geçersiz kaynaklar yeniden alınır. Hazırlık eşzamanlı çağrıları aynı işlemde birleşir. Tesseract worker aynı dil için yeniden kullanılır; iptal ve hata durumunda sonlandırılır. Tarama aşamaları gerçek görüntü işleme, kaynak hazırlığı, worker başlangıcı, tanıma ve ayrıştırma işlemlerini izler. Yerel performans ölçümleri ayrı localStorage anahtarında son 200 denemeyle sınırlıdır; P0 ve kartlar etkilenmez. Claude için erişilemeyen ölçümler üretilmez.

## P2 Contact Bridge
Geçici kişiler React oturum durumunda; dosya ayrıştırma Vite ES module worker'da. XLSX read-excel-file/universal dinamik yüklenir, worker ve bağımlılıkları Workbox precache kapsamındadır. VCF özgün blokları geçici tutulur. Arşiv aktarımı indeksli aday bulma ve tek Dexie transaction kullanır; mevcut modelde sadece isteğe bağlı importSource yeni alanı vardır. P0/P1 tabloları/ölçümleri değişmez.

## P3 My Business Card
Dexie v3 personalCards tablosu; profesyonel arşivden bağımsız. Tek publicContact projeksiyonu QR/PNG/VCF/metin/isimlendirmeyi besler. Kart Canvas ve QR üretimi cihazda, modül ve QR bağımlılığı dinamik yüklenir; Workbox precache kapsar. Tam yedekte isteğe bağlı personalCards alanı ve personal: parmak izleri, eski v1 ve Artifact DTO değişmeden.

## P4 Networking
Dexie v4 networking tablosu kind/cardId/eventId indeksleriyle şablon, görüşme, takip, etkinlik ve bağlantı satırlarını saklar. Kart ve etkinlik ilişkileri transaction içinde yazılır; kişi silme/gerçek birleştirme ilişkileri atomik temizler/taşır. UI dinamik yüklenir, P0 fingerprint grupları bağımsız hesaplanır. P4 tam yedekte isteğe bağlı, Artifact ve P2 aktarımında yoktur.

P5 extends Dexie with version 5's archiveTools table (trash snapshots, saved filters, ignored candidate snapshots). Active cards and associated networking rows are moved atomically when trashed; they are restored atomically. P5 merge and normalization plans verify snapshots before applying and retain bounded in-memory undo. Contact Health and filter functions are pure and shared with the Contact Bridge. Optional archiveTools backup data does not change the card or Artifact contracts.

P6: derived insights use active cards and networking, shared P5 group and health functions; no IndexedDB migration. Static multilingual guides are generated before Vite build, and app-shell navigation is limited to the root.

P7: vault-format wraps the existing full backup contract; vault-worker performs bounded ZIP processing and Web Crypto authenticated encryption. Settings and Contact Bridge use the same vault UI; restoration uses existing Dexie transactions. No database migration or Artifact contract changes.

P11: Shared claude-extraction.ts and transfer-contract.ts are independent of host APIs. PWA capability status is local URL/network information only. Artifact ports are injected, never discovered via undocumented globals. PWA writes use Dexie transaction and reject stale preview or trashed IDs. No SDK, network client or background synchronization added.

P12: contact parser now depends on the pure card contract instead of Dexie-backed cards service; serialized OCR worker ownership prevents overlap while previous calls unwind. Existing image pipeline remains the P13 compatibility boundary. See [modular expansion decisions](MODULAR-EXPANSION.md).

P13: shared image-decode.ts preserves OCR decode semantics; independent image-tools.ts handles bounded transforms and verified local Blob output. Lazy ImageTools screen has no database coupling and no network call; existing file-contract delivery is shared. See IMAGE-TOOLS.md.

P14: temporary document workspace consumes P13 validated images, P10 geometry and shared serial OCR provider with a separate document PSM. The ordered page contract in document-session.ts is the P15 boundary; no persistent DB schema change. See DOCUMENT-TOOLS.md.

P15: separate lazy pdf-lib writer and PDF.js legacy display/worker, local versioned optional assets; typed immutable page refs, bounded sequential render, in-memory tools and P14 inline export. No user PDF persistence, upload, script viewer or new schema. See PDF-ENGINE.md.

P16 adds independent privacy-engine.ts, normalized mask and overlay geometry, verified fresh PNG/raster PDF, scoped document metadata cleanup and two-image layout. Temporary component state, P13–P15 engines reused; no schema, upload or persistent signature. See PRIVACY-TOOLS.md.

P17 adds a lazy batch tool and typed sequential runner, independent of DB. Reuses P13 image transform, P14 OCR queue, P15 reader and P16 verified metadata/mark transforms, existing fflate ZIP. See BATCH-ENGINE.md. No background persistence or P18 presets.

P18 adds lazy workflow UI, strict v1 schema, P17 sequential runner adapter and Dexie v6 workflowTemplates only. Existing archives and backup contracts are unchanged; template transfer is separate. See WORKFLOW-ENGINE.md and WORKFLOW-SCHEMA.md.

P19 adds lazy educational material editor and native Duayen PDF bank exporter using existing P13/P14/P15 image/OCR/PDF services, P17 bounds/naming/fflate and P18 tools navigation. No new database tables or automatic upload.

## P20 product discovery

ToolCenter is a presentation-only catalog. Existing lazy utility modules remain independent; the catalog opens the existing allowlisted tool routes. Favorites and recents store only validated identifiers in localStorage, not settings, file names or file contents. Existing IndexedDB, backup, PWA identity and Artifact contract are unchanged. PDF preparation is an explicit action, using the existing PDF resource manifest/cache validation. The historical archive entry remains compatible; the brand button opens the task-oriented home.
