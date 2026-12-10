import type {Translate} from '../../i18n'

/** Keep each contact value separately editable and accessible. An empty first input is only a UI placeholder. */
export function ContactValues({label,values,onChange,t,limit=100,maxLength=1500,type='text',disabled=false}:{label:string;values:string[];onChange:(values:string[],sourceIndices:number[])=>void;t:Translate;limit?:number;maxLength?:number;type?:'text'|'tel'|'email';disabled?:boolean}){
 const rows=values.length?values:['']
 return <div className="id-value-list">
  {rows.map((value,i)=><div className="id-value-row" key={i}>
   <label>{i===0?label:label+' '+(i+1)}<input type={type} maxLength={maxLength} disabled={disabled} value={value} onChange={e=>onChange(rows.map((v,j)=>j===i?e.target.value:v),rows.map((_,j)=>values.length?j:-1))}/></label>
   {rows.length>1&&<button type="button" className="id-icon-btn" disabled={disabled} aria-label={t('Kaldır','Remove')+' '+label+' '+(i+1)} onClick={()=>onChange(rows.filter((_,j)=>j!==i),rows.map((_,j)=>j).filter(j=>j!==i))}>×</button>}
  </div>)}
  {rows.length<limit&&<button type="button" className="id-secondary id-add-value" disabled={disabled||rows.some(v=>!v.trim())} onClick={()=>onChange([...rows,''],[...rows.map((_,i)=>i),-1])}>+ {t(label+' ekle','Add '+label.toLowerCase())}</button>}
 </div>
}
