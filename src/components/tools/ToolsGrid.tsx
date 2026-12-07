import {Mail,QrCode} from 'lucide-react'
import type {Translate} from '../../i18n'

export type ToolId='scan'|'qr'|'signature'

const tools: {id:Exclude<ToolId,'scan'>;icon:typeof QrCode;tr:string;en:string;hintTr:string;hintEn:string}[]=[
  {id:'qr',icon:QrCode,tr:'Akıllı QR',en:'Smart QR',hintTr:'Metin / URL / vCard',hintEn:'Text / URL / vCard'},
  {id:'signature',icon:Mail,tr:'E-posta imzası',en:'Email signature',hintTr:'Gmail / Outlook',hintEn:'Gmail / Outlook'},
]

type Props={t:Translate;onOpen:(id:ToolId)=>void}

export function ToolsGrid({t,onOpen}:Props){
  return (
    <section className="id-tools" aria-label={t('Araçlar','Tools')}>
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
