import {useEffect,useState} from 'react'
import {ArrowLeft} from 'lucide-react'
import type {Translate} from '../../i18n'
import {deliver} from '../../services/file-contract'
import {fieldsToVcf,type ScanFields} from '../../utils/claudeScanner'
import type {PersonalCard} from '../../services/my-card-contract'
import {publicVcf} from '../../services/my-card-contract'

type Kind='text'|'url'|'vcard'
type Props={t:Translate;onBack:()=>void;profile?:PersonalCard}

async function buildQr(content:string,fg:string,bg:string,logo?:string){
  if(!content.trim())throw new Error('empty')
  if(new TextEncoder().encode(content).length>1200)throw new Error('capacity')
  const {default:QR}=await import('qrcode')
  const matrix=QR.create(content,{errorCorrectionLevel:logo?'H':'M'}).modules
  const scale=10
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=(matrix.size+8)*scale
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle=fg
  for(let y=0;y<matrix.size;y++)for(let x=0;x<matrix.size;x++)if(matrix.get(y,x))ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale)
  if(logo){
    const img=await new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=logo})
    const size=canvas.width*0.22
    const x=(canvas.width-size)/2,y=(canvas.height-size)/2
    ctx.fillStyle=bg;ctx.fillRect(x-4,y-4,size+8,size+8)
    ctx.drawImage(img,x,y,size,size)
  }
  return canvas
}

function canvasSvg(canvas:HTMLCanvasElement,fg:string,bg:string){
  // Raster fallback wrapped as SVG image for download convenience.
  const href=canvas.toDataURL('image/png')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}"><rect width="100%" height="100%" fill="${bg}"/><image href="${href}" width="${canvas.width}" height="${canvas.height}"/></svg>`
}

export function QrGenerator({t,onBack,profile}:Props){
  const [kind,setKind]=useState<Kind>('url')
  const [text,setText]=useState('https://')
  const [fg,setFg]=useState('#111827')
  const [bg,setBg]=useState('#ffffff')
  const [preview,setPreview]=useState<string>()
  const [canvas,setCanvas]=useState<HTMLCanvasElement>()
  const [logo,setLogo]=useState<string>()
  const [status,setStatus]=useState('')

  const vcardSeed:ScanFields={
    fullName:profile?.contact.fullName||[profile?.contact.firstName,profile?.contact.lastName].filter(Boolean).join(' ')||'',
    jobTitle:profile?.contact.jobTitle||'',
    company:profile?.contact.company||'',
    phone:profile?.contact.phoneNumbers[0]?.number||'',
    email:profile?.contact.emailAddresses[0]||'',
    website:profile?.contact.websites[0]||'',
    address:'',
  }

  useEffect(()=>{
    let active=true
    const content=kind==='vcard'?(profile?publicVcf(profile):fieldsToVcf(vcardSeed)):text
    void buildQr(content,fg,bg,logo).then(c=>{
      if(!active)return
      setCanvas(c)
      setPreview(c.toDataURL('image/png'))
      setStatus('')
    }).catch(err=>{
      if(!active)return
      setCanvas(undefined);setPreview(undefined)
      setStatus(err instanceof Error&&err.message==='capacity'?t('İçerik QR için çok uzun.','Content too long for QR.'):t('QR oluşturulamadı.','Could not build QR.'))
    })
    return()=>{active=false}
  },[kind,text,fg,bg,logo,profile])

  async function download(type:'png'|'svg'){
    if(!canvas)return
    try{
      if(type==='png'){
        const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('png')),'image/png'))
        await deliver(new File([blob],'claudevizit-qr.png',{type:'image/png'}),false)
      }else{
        await deliver(new File([canvasSvg(canvas,fg,bg)],'claudevizit-qr.svg',{type:'image/svg+xml'}),false)
      }
      setStatus(t('İndirme başladı.','Download started.'))
    }catch{setStatus(t('İndirme başarısız.','Download failed.'))}
  }

  return (
    <section className="id-tool-panel" aria-label={t('QR üretici','QR generator')}>
      <header className="id-tool-head">
        <button type="button" className="id-icon-btn" onClick={onBack} aria-label={t('Geri','Back')}><ArrowLeft size={18}/></button>
        <h2>{t('Akıllı QR','Smart QR')}</h2>
      </header>
      <div className="id-mode-toggle" role="group">
        {(['url','text','vcard'] as const).map(k=>(
          <button key={k} type="button" className={kind===k?'is-active':undefined} onClick={()=>{setKind(k);if(k==='url')setText('https://');if(k==='text')setText('');if(k==='vcard')setText('')}}>
            {k==='url'?'URL':k==='text'?t('Metin','Text'):'vCard'}
          </button>
        ))}
      </div>
      {kind!=='vcard'&&<label>{kind==='url'?'URL':t('Metin','Text')}<textarea rows={4} value={text} onChange={e=>setText(e.target.value)}/></label>}
      {kind==='vcard'&&<p>{t('Kartvizitinizden vCard QR üretilir.','Builds a vCard QR from your card.')}</p>}
      <div className="id-qr-colors">
        <label>{t('Ön plan','Foreground')}<input type="color" value={fg} onChange={e=>setFg(e.target.value)}/></label>
        <label>{t('Arka plan','Background')}<input type="color" value={bg} onChange={e=>setBg(e.target.value)}/></label>
        <label>{t('Logo (isteğe bağlı)','Logo (optional)')}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(!f)return;const r=new FileReader();r.onload=()=>setLogo(String(r.result));r.readAsDataURL(f)}}/></label>
      </div>
      {preview?<img className="id-qr-preview" src={preview} alt="QR"/>:null}
      <div className="actions">
        <button type="button" disabled={!canvas} onClick={()=>void download('png')}>PNG</button>
        <button type="button" disabled={!canvas} onClick={()=>void download('svg')}>SVG</button>
      </div>
      {status&&<p className="id-status" role="status">{status}</p>}
    </section>
  )
}
