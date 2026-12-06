import {useEffect,useMemo,useState} from 'react'
import {Download} from 'lucide-react'
import {accents,newPersonal,personalFilename,publicVcf,type PersonalCard} from '../services/my-card-contract'
import {canvasFile,qrCanvas} from '../services/my-card-render'
import {deliver} from '../services/file-contract'

type T=(tr:string,en:string)=>string
const palette=[accents[6]??'#4340b4',accents[0],accents[3]] as const
export const QUICK_CARD_DRAFT_KEY='claudevizit-quick-card-draft'

export function draftFromQuick(input:{name:string;role:string;contact:string;accent:string}):PersonalCard{
  const name=input.name.trim()
  const role=input.role.trim()
  const contact=input.contact.trim()
  const parts=name.split(/\s+/).filter(Boolean)
  const firstName=parts[0]??''
  const lastName=parts.slice(1).join(' ')
  const company=role.includes('·')?role.split('·').slice(1).join('·').trim():role
  const jobTitle=role.includes('·')?role.split('·')[0]!.trim():role
  const email=/@/.test(contact)?[contact]:[]
  const phone=!/@/.test(contact)&&contact?[contact]:[]
  const base=newPersonal()
  return {
    ...base,
    label:name||'Kartvizitim',
    accent:/^#[0-9a-fA-F]{6}$/.test(input.accent)?input.accent:accents[0],
    template:'modern',
    contact:{
      ...base.contact,
      firstName,
      lastName,
      fullName:name,
      company,
      jobTitle,
      emailAddresses:email,
      phoneNumbers:phone.map(number=>({number,kind:'mobile' as const})),
    },
    phones:phone.map(()=>true),
    emails:email.map(()=>true),
  }
}

export function QuickCardWidget({t,onCustomize}:{t:T;onCustomize:(draft:PersonalCard)=>void}){
  const [name,setName]=useState('')
  const [role,setRole]=useState('')
  const [contact,setContact]=useState('')
  const [accent,setAccent]=useState<string>(palette[0])
  const [qrUrl,setQrUrl]=useState('')
  const [busy,setBusy]=useState(false)
  const [status,setStatus]=useState('')
  const draft=useMemo(()=>draftFromQuick({name,role,contact,accent}),[name,role,contact,accent])
  const previewName=name.trim()||t('Ad Soyad','Full name')
  const previewRole=role.trim()||t('Unvan / Şirket','Title / Company')
  const previewContact=contact.trim()||t('Telefon veya e-posta','Phone or email')
  useEffect(()=>{
    let alive=true
    const timer=setTimeout(()=>{
      void (async()=>{
        if(!name.trim()&&!contact.trim()){if(alive)setQrUrl('');return}
        try{
          const canvas=await qrCanvas(draft)
          const url=canvas.toDataURL('image/png')
          if(alive)setQrUrl(url)
        }catch{if(alive)setQrUrl('')}
      })()
    },160)
    return()=>{alive=false;clearTimeout(timer)}
  },[draft,name,contact])
  async function download(kind:'vcf'|'qr'){
    setBusy(true);setStatus('')
    try{
      if(kind==='vcf'){
        if(!name.trim()&&!contact.trim())throw new Error('empty')
        await deliver(new File([publicVcf(draft)],personalFilename(draft,'.vcf'),{type:'text/vcard'}),false)
      }else{
        const canvas=await qrCanvas(draft)
        await deliver(await canvasFile(canvas,personalFilename(draft,'-qr.png')),false)
      }
      setStatus(t('İndirme başlatıldı.','Download started.'))
    }catch{setStatus(t('Önce ad veya iletişim girin.','Enter a name or contact first.'))}
    finally{setBusy(false)}
  }
  return <section className="quick-card-widget" aria-label={t('Hızlı kartvizit','Quick business card')}>
    <div className="quick-card-fields">
      <label>{t('Ad Soyad','Full name')}<input value={name} onChange={e=>setName(e.target.value)} maxLength={120} autoComplete="name" placeholder={t('Örn. Deniz Örnek','e.g. Ada Example')}/></label>
      <label>{t('Unvan / Şirket','Title / Company')}<input value={role} onChange={e=>setRole(e.target.value)} maxLength={160} placeholder={t('Tasarımcı · Example Studio','Designer · Example Studio')}/></label>
      <label>{t('Telefon veya e-posta','Phone or email')}<input value={contact} onChange={e=>setContact(e.target.value)} maxLength={120} inputMode="email" placeholder="+90… / demo@example.test"/></label>
    </div>
    <div className="quick-card-preview" style={{['--quick-accent' as string]:accent}}>
      <article className="quick-card-face">
        <strong>{previewName}</strong>
        <span>{previewRole}</span>
        <span>{previewContact}</span>
      </article>
      <div className="quick-card-qr">{qrUrl?<img src={qrUrl} alt={t('Canlı QR önizleme','Live QR preview')}/>:<span>{t('Yazmaya başlayın','Start typing')}</span>}</div>
    </div>
    <div className="quick-card-colors" role="group" aria-label={t('Kart rengi','Card color')}>
      {palette.map(color=><button key={color} type="button" aria-label={color} aria-pressed={accent===color} style={{background:color}} onClick={()=>setAccent(color)}/>)}
    </div>
    <div className="quick-card-actions">
      <button type="button" className="soft" disabled={busy} onClick={()=>void download('vcf')}><Download/>{t('VCF / QR İndir','Download VCF / QR')}</button>
      <button type="button" className="plain" disabled={busy} onClick={()=>void download('qr')}>{t('Yalnız QR','QR only')}</button>
      <button type="button" className="primary" onClick={()=>onCustomize(draft)}>{t('Tümünü Özelleştir →','Customize all →')}</button>
    </div>
    {status&&<p role="status">{status}</p>}
  </section>
}
