import {useEffect,useRef,useState} from 'react'
import {ArrowLeft} from 'lucide-react'
import type {Translate} from '../../i18n'
import {deliver} from '../../services/file-contract'

type Shape='circle'|'square'
type Format='image/webp'|'image/png'
type Props={t:Translate;onBack:()=>void}

export function AvatarOptimizer({t,onBack}:Props){
  const [source,setSource]=useState<HTMLImageElement>()
  const [shape,setShape]=useState<Shape>('circle')
  const [format,setFormat]=useState<Format>('image/webp')
  const [size,setSize]=useState(512)
  const [preview,setPreview]=useState<string>()
  const [blob,setBlob]=useState<Blob>()
  const [status,setStatus]=useState('')
  const canvasRef=useRef<HTMLCanvasElement>(null)

  useEffect(()=>{
    if(!source){setPreview(undefined);setBlob(undefined);return}
    const canvas=canvasRef.current
    if(!canvas)return
    const ctx=canvas.getContext('2d')
    if(!ctx)return
    canvas.width=size;canvas.height=size
    ctx.clearRect(0,0,size,size)
    const min=Math.min(source.naturalWidth,source.naturalHeight)
    const sx=(source.naturalWidth-min)/2,sy=(source.naturalHeight-min)/2
    if(shape==='circle'){
      ctx.save()
      ctx.beginPath()
      ctx.arc(size/2,size/2,size/2,0,Math.PI*2)
      ctx.closePath()
      ctx.clip()
      ctx.drawImage(source,sx,sy,min,min,0,0,size,size)
      ctx.restore()
    }else{
      ctx.drawImage(source,sx,sy,min,min,0,0,size,size)
    }
    const mime=format
    const quality=format==='image/webp'?0.86:0.92
    canvas.toBlob(b=>{
      if(!b){setStatus(t('Çıktı oluşturulamadı.','Could not build output.'));return}
      setBlob(b)
      setPreview(URL.createObjectURL(b))
      setStatus(`${Math.round(b.size/1024)} KB · ${size}×${size}`)
    },mime,quality)
  },[source,shape,format,size,t])

  useEffect(()=>()=>{if(preview?.startsWith('blob:'))URL.revokeObjectURL(preview)},[preview])

  function onFile(file:File){
    if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>12*1024*1024){
      setStatus(t('JPEG, PNG veya WebP seçin (en fazla 12 MB).','Choose JPEG, PNG or WebP (up to 12 MB).'))
      return
    }
    const url=URL.createObjectURL(file)
    const img=new Image()
    img.onload=()=>{URL.revokeObjectURL(url);setSource(img)}
    img.onerror=()=>{URL.revokeObjectURL(url);setStatus(t('Görsel okunamadı.','Could not read image.'))}
    img.src=url
  }

  async function download(){
    if(!blob)return
    const ext=format==='image/webp'?'webp':'png'
    try{
      await deliver(new File([blob],`claudevizit-avatar.${ext}`,{type:format}),false)
      setStatus(t('İndirme başladı.','Download started.'))
    }catch{setStatus(t('İndirme başarısız.','Download failed.'))}
  }

  return (
    <section className="id-tool-panel" aria-label={t('Profil optimize','Avatar optimizer')}>
      <header className="id-tool-head">
        <button type="button" className="id-icon-btn" onClick={onBack} aria-label={t('Geri','Back')}><ArrowLeft size={18}/></button>
        <h2>{t('Profil & Logo','Avatar & logo')}</h2>
      </header>
      <p>{t('Yerel 1:1 kırpma ve WebP/PNG boyut küçültme.','Local 1:1 crop and WebP/PNG size reduction.')}</p>
      <label className="button file-button">{t('Görsel seç','Choose image')}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)onFile(f)}}/></label>
      <div className="id-mode-toggle" role="group">
        <button type="button" className={shape==='circle'?'is-active':undefined} onClick={()=>setShape('circle')}>{t('Daire','Circle')}</button>
        <button type="button" className={shape==='square'?'is-active':undefined} onClick={()=>setShape('square')}>{t('Kare','Square')}</button>
      </div>
      <div className="id-mode-toggle" role="group">
        <button type="button" className={format==='image/webp'?'is-active':undefined} onClick={()=>setFormat('image/webp')}>WebP</button>
        <button type="button" className={format==='image/png'?'is-active':undefined} onClick={()=>setFormat('image/png')}>PNG</button>
      </div>
      <label>{t('Boyut','Size')}
        <select value={size} onChange={e=>setSize(Number(e.target.value))}>
          {[256,384,512,768,1024].map(n=><option key={n} value={n}>{n}px</option>)}
        </select>
      </label>
      <canvas ref={canvasRef} hidden/>
      {preview&&<img className={`id-avatar-preview ${shape}`} src={preview} alt=""/>}
      <button type="button" className="id-primary" disabled={!blob} onClick={()=>void download()}>{t('İndir','Download')}</button>
      {status&&<p className="id-status" role="status">{status}</p>}
    </section>
  )
}
