import {useState} from 'react'
import {ArrowLeft} from 'lucide-react'
import type {Translate} from '../../i18n'
import type {PersonalCard} from '../../services/my-card-contract'
import {publicVcf,personalFilename,publicName,publicContact} from '../../services/my-card-contract'
import {cardsToVcf,readContactFile} from '../../utils/vcard'
import {emptyFields,fieldsToVcf,type ScanFields} from '../../utils/claudeScanner'
import {deliver} from '../../services/file-contract'
import type {Card} from '../../services/card-contract'

type Props={t:Translate;onBack:()=>void;profile?:PersonalCard}

export function VCardTool({t,onBack,profile}:Props){
  const [fields,setFields]=useState<ScanFields>(()=>{
    if(!profile)return emptyFields()
    const c=publicContact(profile)
    return {
      fullName:publicName(c),
      jobTitle:c.jobTitle,
      company:c.company,
      phone:c.phoneNumbers[0]?.number||'',
      email:c.emailAddresses[0]||'',
      website:c.websites[0]||'',
      address:'',
    }
  })
  const [read,setRead]=useState<Card[]>([])
  const [status,setStatus]=useState('')

  async function downloadMine(){
    try{
      if(profile)await deliver(new File([publicVcf(profile)],personalFilename(profile,'.vcf'),{type:'text/vcard'}),false)
      else await deliver(new File([fieldsToVcf(fields)],'claudevizit-contact.vcf',{type:'text/vcard'}),false)
      setStatus(t('VCF indirildi.','VCF downloaded.'))
    }catch{setStatus(t('İndirme başarısız.','Download failed.'))}
  }

  async function onFile(file:File){
    try{
      const cards=await readContactFile(file)
      setRead(cards)
      if(cards[0]){
        const c=cards[0]
        setFields({
          fullName:c.fullName||[c.firstName,c.lastName].filter(Boolean).join(' '),
          jobTitle:c.jobTitle,
          company:c.company,
          phone:c.phoneNumbers[0]?.number||'',
          email:c.emailAddresses[0]||'',
          website:c.websites[0]||'',
          address:c.addresses[0]?[c.addresses[0].street,c.addresses[0].city,c.addresses[0].country].filter(Boolean).join(', '):'',
        })
      }
      setStatus(t('Dosya okundu.','File read.'))
    }catch{setStatus(t('VCF/JSON okunamadı.','Could not read VCF/JSON.'))}
  }

  return (
    <section className="id-tool-panel" aria-label={t('vCard aracı','vCard tool')}>
      <header className="id-tool-head">
        <button type="button" className="id-icon-btn" onClick={onBack} aria-label={t('Geri','Back')}><ArrowLeft size={18}/></button>
        <h2>{t('vCard (.vcf)','vCard (.vcf)')}</h2>
      </header>
      <p>{t('Kişi kartı oluşturun veya mevcut .vcf dosyasını görüntüleyin.','Create a contact card or view an existing .vcf file.')}</p>
      <div className="id-scan-fields">
        {([
          ['fullName',t('Ad','Name')],
          ['jobTitle',t('Ünvan','Title')],
          ['company',t('Şirket','Company')],
          ['phone',t('Telefon','Phone')],
          ['email',t('E-posta','Email')],
          ['website',t('Web','Web')],
          ['address',t('Adres','Address')],
        ] as const).map(([key,label])=>(
          <label key={key}>{label}<input value={fields[key]} onChange={e=>setFields({...fields,[key]:e.target.value})}/></label>
        ))}
      </div>
      <div className="actions">
        <button type="button" className="id-primary" onClick={()=>void downloadMine()}>{t('VCF indir','Download VCF')}</button>
        <label className="button file-button">{t('VCF aç','Open VCF')}<input type="file" accept=".vcf,text/vcard,text/x-vcard,application/json,.json" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void onFile(f)}}/></label>
        {read.length>1&&<button type="button" onClick={()=>void deliver(cardsToVcf(read),false).then(()=>setStatus(t('Toplu VCF indirildi.','Batch VCF downloaded.'))).catch(()=>setStatus(t('İndirme başarısız.','Download failed.')))}>{t('Toplu VCF','Batch VCF')}</button>}
      </div>
      {read.length>0&&(
        <ul className="id-vcard-list">
          {read.map(c=><li key={c.id}><strong>{c.fullName||[c.firstName,c.lastName].filter(Boolean).join(' ')||t('İsimsiz','Unnamed')}</strong><span>{[c.company,...c.emailAddresses.slice(0,1)].filter(Boolean).join(' · ')}</span></li>)}
        </ul>
      )}
      {status&&<p className="id-status" role="status">{status}</p>}
    </section>
  )
}
