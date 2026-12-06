export type CommandItem={id:string;tr:string;en:string;groupTr:string;groupEn:string;keywords:string}

const pageCommands:CommandItem[]=[
 {id:'home',tr:'Ana sayfa',en:'Home',groupTr:'Sayfa',groupEn:'Page',keywords:'home ana'},
 {id:'tools',tr:'Araçlar',en:'Tools',groupTr:'Sayfa',groupEn:'Page',keywords:'tools katalog'},
 {id:'archive',tr:'Arşiv',en:'Archive',groupTr:'Sayfa',groupEn:'Page',keywords:'archive kartvizitler'},
 {id:'favorites',tr:'Favoriler',en:'Favorites',groupTr:'Sayfa',groupEn:'Page',keywords:'favorites yıldız'},
 {id:'insights',tr:'İstatistikler',en:'Insights',groupTr:'Sayfa',groupEn:'Page',keywords:'insights istatistik'},
 {id:'networking',tr:'Takipler ve etkinlikler',en:'Follow-ups and events',groupTr:'Sayfa',groupEn:'Page',keywords:'networking takip etkinlik'},
 {id:'scan',tr:'Kartvizit tara',en:'Scan business card',groupTr:'Eylem',groupEn:'Action',keywords:'tara scan kamera'},
]

const toolCommands:CommandItem[]=[
 {id:'scan',tr:'Kartvizit tara',en:'Scan business card',groupTr:'Kartvizit ve kişiler',groupEn:'Cards and contacts',keywords:'qr'},
 {id:'archive',tr:'Kartvizitler',en:'Cards',groupTr:'Kartvizit ve kişiler',groupEn:'Cards and contacts',keywords:'excel csv vcf'},
 {id:'my-card',tr:'Kartvizitim',en:'My Card',groupTr:'Kartvizit ve kişiler',groupEn:'Cards and contacts',keywords:'digital qr'},
 {id:'bridge',tr:'Rehber',en:'Contacts',groupTr:'Kartvizit ve kişiler',groupEn:'Cards and contacts',keywords:'vcf'},
 {id:'settings',tr:'Ayarlar ve yedekleme',en:'Settings and backup',groupTr:'Kartvizit ve kişiler',groupEn:'Cards and contacts',keywords:'backup json vault kasa'},
 {id:'target',tr:'Hedef boyuta küçült',en:'Reduce to target size',groupTr:'Görsel araçları',groupEn:'Image tools',keywords:'500 kb 1 mb 2 mb fotoğraf küçült'},
 {id:'compress',tr:'Fotoğraf sıkıştır',en:'Compress photo',groupTr:'Görsel araçları',groupEn:'Image tools',keywords:'jpeg jpg png kalite quality'},
 {id:'resize',tr:'Fotoğraf boyutlandır',en:'Resize image',groupTr:'Görsel araçları',groupEn:'Image tools',keywords:'piksel çözünürlük pixels'},
 {id:'convert',tr:'Format değiştir',en:'Convert image',groupTr:'Görsel araçları',groupEn:'Image tools',keywords:'jpg png webp heic'},
 {id:'signature',tr:'Görsel imza ekle',en:'Add visual signature',groupTr:'Görsel araçları',groupEn:'Image tools',keywords:'imza'},
 {id:'watermark',tr:'Filigran ekle',en:'Add watermark',groupTr:'Görsel araçları',groupEn:'Image tools',keywords:'logo'},
 {id:'image-redact',tr:'Görselde hassas bilgileri gizle',en:'Redact image',groupTr:'Görsel araçları',groupEn:'Image tools',keywords:'karart'},
 {id:'photo-metadata',tr:'Fotoğraf bilgilerini incele',en:'Inspect photo metadata',groupTr:'Görsel araçları',groupEn:'Image tools',keywords:'exif gps'},
 {id:'clean-photo',tr:'Fotoğraf metadata temizle',en:'Clean photo metadata',groupTr:'Görsel araçları',groupEn:'Image tools',keywords:'exif gps'},
 {id:'pdf-create',tr:'Fotoğraflardan PDF oluştur',en:'Images to PDF',groupTr:'PDF araçları',groupEn:'PDF tools',keywords:'jpg pdf'},
 {id:'pdf-merge',tr:'PDF birleştir',en:'Merge PDF',groupTr:'PDF araçları',groupEn:'PDF tools',keywords:'combine'},
 {id:'pdf-split',tr:'PDF ayır',en:'Split PDF',groupTr:'PDF araçları',groupEn:'PDF tools',keywords:'sayfa extract'},
 {id:'pdf-edit',tr:'PDF sayfalarını düzenle',en:'Edit PDF pages',groupTr:'PDF araçları',groupEn:'PDF tools',keywords:'rotate reorder'},
 {id:'pdf-compress',tr:'PDF boyutunu küçült',en:'Reduce PDF size',groupTr:'PDF araçları',groupEn:'PDF tools',keywords:'compress raster'},
 {id:'pdf-render',tr:'PDF’i görsele dönüştür',en:'PDF to images',groupTr:'PDF araçları',groupEn:'PDF tools',keywords:'jpg png'},
 {id:'pdf-text',tr:'PDF’den metin çıkar',en:'Extract PDF text',groupTr:'PDF araçları',groupEn:'PDF tools',keywords:'txt'},
 {id:'pdf-redact',tr:'PDF’de hassas bilgileri gizle',en:'Redact PDF',groupTr:'PDF araçları',groupEn:'PDF tools',keywords:'karart'},
 {id:'pdf-metadata',tr:'PDF belge bilgilerini temizle',en:'Clean PDF metadata',groupTr:'PDF araçları',groupEn:'PDF tools',keywords:'metadata'},
 {id:'two-sided',tr:'Ön ve arka yüz PDF oluştur',en:'Two-sided document PDF',groupTr:'PDF araçları',groupEn:'PDF tools',keywords:'kimlik'},
 {id:'document',tr:'Belge tara',en:'Document scanner',groupTr:'Belge ve üretkenlik',groupEn:'Document & productivity',keywords:'kamera scan'},
 {id:'multi-document',tr:'Çok sayfalı belge tara',en:'Scan multiple pages',groupTr:'Belge ve üretkenlik',groupEn:'Document & productivity',keywords:'scan'},
 {id:'text-ocr',tr:'Görselden metin çıkar',en:'Extract text from image',groupTr:'Belge ve üretkenlik',groupEn:'Document & productivity',keywords:'ocr metin yazı'},
 {id:'prepare-document',tr:'Evrak hazırla',en:'Prepare document',groupTr:'Belge ve üretkenlik',groupEn:'Document & productivity',keywords:'başvuru'},
 {id:'education',tr:'Eğitim materyali hazırlama',en:'Educational material preparation',groupTr:'Belge ve üretkenlik',groupEn:'Document & productivity',keywords:'soru duayen pdf cevap eğitim'},
 {id:'batch-compress',tr:'Toplu fotoğraf sıkıştır',en:'Batch image compressor',groupTr:'Toplu işlemler',groupEn:'Batch operations',keywords:''},
 {id:'batch-target',tr:'Toplu hedef boyut',en:'Batch target size',groupTr:'Toplu işlemler',groupEn:'Batch operations',keywords:'500 kb'},
 {id:'batch-resize',tr:'Toplu boyutlandır',en:'Batch resize',groupTr:'Toplu işlemler',groupEn:'Batch operations',keywords:''},
 {id:'batch-convert',tr:'Toplu format dönüştür',en:'Batch converter',groupTr:'Toplu işlemler',groupEn:'Batch operations',keywords:'webp'},
 {id:'batch-clean',tr:'Toplu metadata temizle',en:'Batch metadata removal',groupTr:'Toplu işlemler',groupEn:'Batch operations',keywords:'exif'},
 {id:'batch-watermark',tr:'Toplu filigran',en:'Batch watermark',groupTr:'Toplu işlemler',groupEn:'Batch operations',keywords:''},
 {id:'batch-ocr',tr:'Toplu OCR',en:'Batch OCR',groupTr:'Toplu işlemler',groupEn:'Batch operations',keywords:'metin'},
 {id:'batch-pdf-text',tr:'Toplu PDF metin',en:'Batch PDF text',groupTr:'Toplu işlemler',groupEn:'Batch operations',keywords:''},
 {id:'batch-rename',tr:'Toplu isimlendir',en:'Batch rename',groupTr:'Toplu işlemler',groupEn:'Batch operations',keywords:''},
 {id:'batch-inspect',tr:'Toplu metadata incele',en:'Batch metadata inspection',groupTr:'Toplu işlemler',groupEn:'Batch operations',keywords:''},
 {id:'batch-pdf-clean',tr:'Toplu PDF metadata',en:'Batch PDF metadata',groupTr:'Toplu işlemler',groupEn:'Batch operations',keywords:''},
 {id:'workflow',tr:'İş Akışları',en:'Workflows',groupTr:'Hazır iş akışları',groupEn:'Ready-made workflows',keywords:'şablon preset'},
 {id:'workflow-web',tr:'Web sitesi görselleri',en:'Website images',groupTr:'Hazır iş akışları',groupEn:'Ready-made workflows',keywords:'webp'},
 {id:'workflow-commerce',tr:'E-ticaret ürün görselleri',en:'Product images',groupTr:'Hazır iş akışları',groupEn:'Ready-made workflows',keywords:''},
 {id:'workflow-privacy',tr:'Güvenli fotoğraf paylaşımı',en:'Private photo sharing',groupTr:'Hazır iş akışları',groupEn:'Ready-made workflows',keywords:''},
 {id:'workflow-application',tr:'Başvuru evrakı',en:'Application documents',groupTr:'Hazır iş akışları',groupEn:'Ready-made workflows',keywords:''},
 {id:'workflow-text',tr:'Belgeden metin çıkarma',en:'Document text extraction',groupTr:'Hazır iş akışları',groupEn:'Ready-made workflows',keywords:'ocr'},
 {id:'workflow-pdf-privacy',tr:'PDF metadata iş akışı',en:'PDF metadata workflow',groupTr:'Hazır iş akışları',groupEn:'Ready-made workflows',keywords:''},
]

export function normalizeCommand(s:string){
 return s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i')
}

export function buildCommandItems(extra:CommandItem[]=[]):CommandItem[]{
 const seen=new Set<string>()
 return [...pageCommands,...toolCommands,...extra].filter(item=>{
  if(seen.has(item.id))return false
  seen.add(item.id)
  return true
 })
}

export function filterCommands(items:CommandItem[],query:string){
 const words=normalizeCommand(query).split(/\s+/).filter(Boolean)
 if(!words.length)return items.slice(0,12)
 return items.filter(item=>words.every(word=>normalizeCommand([item.tr,item.en,item.groupTr,item.groupEn,item.keywords,item.id].join(' ')).includes(word))).slice(0,40)
}
