import {Camera,Contact,Image,Mail,QrCode} from 'lucide-react'
import type {Translate} from '../../i18n'

export type ToolId='scan'|'qr'|'signature'|'vcard'|'avatar'

const tools: {id:ToolId;icon:typeof Camera;tr:string;en:string;hintTr:string;hintEn:string}[]=[
  {id:'scan',icon:Camera,tr:'Kartvizit Tara',en:'Scan card',hintTr:'Yerel OCR + Claude',hintEn:'Local OCR + Claude'},
  {id:'qr',icon:QrCode,tr:'Akıllı QR',en:'Smart QR',hintTr:'Metin / URL / vCard',hintEn:'Text / URL / vCard'},
  {id:'signature',icon:Mail,tr:'E-posta imzası',en:'Email signature',hintTr:'Gmail / Outlook',hintEn:'Gmail / Outlook'},
  {id:'vcard',icon:Contact,tr:'vCard (.vcf)',en:'vCard (.vcf)',hintTr:'Oluştur & oku',hintEn:'Create & read'},
  {id:'avatar',icon:Image,tr:'Profil & Logo',en:'Avatar & logo',hintTr:'1:1 kırpma',hintEn:'1:1 crop'},
]

type Props={t:Translate;onOpen:(id:ToolId)=>void}

export function ToolsGrid({t,onOpen}:Props){
  return (
    <section className="id-tools" aria-label={t('Araçlar','Tools')}>
      <h1>{t('Araçlar','Tools')}</h1>
      <p className="id-tools-lead">{t('Kartvizit ekosistemini tamamlayan yerel mikro araçlar.','Local micro-tools that complete your card ecosystem.')}</p>
      <div className="id-tools-grid">
        {tools.map(tool=>{
          const Icon=tool.icon
          return (
            <button key={tool.id} type="button" className="id-tool-tile" onClick={()=>onOpen(tool.id)}>
              <span className="id-tool-icon" aria-hidden="true"><Icon size={22} strokeWidth={1.75}/></span>
              <strong>{t(tool.tr,tool.en)}</strong>
              <span>{t(tool.hintTr,tool.hintEn)}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
