import {validQuad,type Quad} from '../services/card-geometry'
import type {Translate} from '../i18n'
export function CardCorners({url,quad,t,change}:{url:string;quad:Quad;t:Translate;change:(q:Quad)=>void}){
 return <div className="screen-flow">
  <div className="corner-preview"><img src={url} alt={t('Özgün görsel ve önerilen köşeler','Original image and proposed corners')}/><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points={quad.map(p=>p.x*100+','+p.y*100).join(' ')} fill="#0d948822" stroke="#0d9488" strokeWidth=".6"/>{quad.map((p,i)=><circle key={i} cx={p.x*100} cy={p.y*100} r="1.8" fill="#0d9488" stroke="white" strokeWidth=".4"/>)}</svg></div>
  <div className="form-grid">{quad.map((p,i)=><fieldset key={i}><legend>{t('Köşe','Corner')} {i+1}</legend>{(['x','y'] as const).map(axis=><label key={axis}>{axis==='x'?t('Yatay','Horizontal'):t('Dikey','Vertical')} · {Math.round(p[axis]*100)}%<input type="range" min="0" max="100" value={Math.round(p[axis]*100)} onChange={e=>{const next=quad.map((v,k)=>k===i?{...v,[axis]:Number(e.target.value)/100}:v) as Quad;if(validQuad(next))change(next)}}/></label>)}</fieldset>)}</div>
 </div>
}
