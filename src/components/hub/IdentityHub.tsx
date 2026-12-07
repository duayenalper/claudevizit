import {Camera,Mail,QrCode,ArrowLeftRight} from 'lucide-react'
import type {Translate} from '../../i18n'
import type {PersonalCard} from '../../services/my-card-contract'
import type {Card} from '../../services/cards'
import {ProfileStrip} from './ProfileStrip'
import {CollectedCards} from './CollectedCards'
import type {HubTool} from './hubTypes'

type Props={
  profile:PersonalCard|undefined
  ready:boolean
  archive:Card[]
  archiveReady:boolean
  t:Translate
  onChange:(next:PersonalCard)=>void
  onOpenTool:(id:HubTool)=>void
}

const actions: {id:HubTool;icon:typeof Camera;tr:string;en:string;hintTr:string;hintEn:string}[]=[
  {id:'scan',icon:Camera,tr:'Kart Tara',en:'Scan card',hintTr:'OCR / Claude',hintEn:'OCR / Claude'},
  {id:'qr',icon:QrCode,tr:'Akıllı QR',en:'Smart QR',hintTr:'Metin · URL · vCard',hintEn:'Text · URL · vCard'},
  {id:'signature',icon:Mail,tr:'E-posta imzası',en:'Email signature',hintTr:'Gmail · Outlook',hintEn:'Gmail · Outlook'},
  {id:'transfer',icon:ArrowLeftRight,tr:'İçe / Dışa aktar',en:'Import / Export',hintTr:'iPhone · Android',hintEn:'iPhone · Android'},
]

export function IdentityHub({profile,ready,archive,archiveReady,t,onChange,onOpenTool}:Props){
  return (
    <div className="id-hub">
      <ProfileStrip profile={profile} ready={ready} t={t} onChange={onChange}/>

      <section className="id-actions" aria-label={t('Araçlar','Tools')}>
        <header className="id-section-head">
          <div>
            <h2>{t('Hızlı araçlar','Quick tools')}</h2>
            <p>{t('Tek dokunuşla tara, QR, imza veya rehber aktar.','Scan, QR, signature or contact transfer in one tap.')}</p>
          </div>
        </header>
        <div className="id-action-grid">
          {actions.map(action=>{
            const Icon=action.icon
            return (
              <button key={action.id} type="button" className="id-action-tile" aria-label={t(action.tr,action.en)} onClick={()=>onOpenTool(action.id)}>
                <span className="id-tool-icon" aria-hidden="true"><Icon size={20} strokeWidth={1.75}/></span>
                <strong aria-hidden="true">{t(action.tr,action.en)}</strong>
                <span aria-hidden="true">{t(action.hintTr,action.hintEn)}</span>
              </button>
            )
          })}
        </div>
      </section>

      <CollectedCards cards={archive} ready={archiveReady} t={t} onOpenTransfer={()=>onOpenTool('transfer')}/>

      <p className="id-privacy id-hub-privacy">
        {t('Veriler cihazınızda kalır. Rehbere yazım VCF ile sizin onayınızladır; otomatik yükleme yok.','Data stays on this device. Contacts import uses VCF with your approval; no automatic upload.')}
      </p>
    </div>
  )
}
