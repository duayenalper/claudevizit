import { useState } from 'react'
import type { Translate } from '../i18n'
import { clearMetrics,metricsEnabled,readMetrics,setMetricsEnabled,summarize } from '../services/scan-metrics'
import { deliver } from '../services/file-contract'
export function ScanPerformance({t}:{t:Translate}){
  const [rows,setRows]=useState(readMetrics)
  const [enabled,setEnabled]=useState(metricsEnabled)
  const [message,setMessage]=useState('')
  const s=summarize(rows.filter(r=>r.engine==='tesseract'))
  const format=(v:number|undefined,scale=1,suffix='')=>v===undefined?'—':(v*scale).toFixed(1)+suffix
  return <div className="panel screen-flow">
    <h2>{t('Tarama performansı','Scan performance')}</h2>
    <p>{t('Yerel Tesseract ölçümleri (son 200 deneme). OCR güveni gerçek doğruluk değildir. Claude ölçülmez.','Local Tesseract measurements (last 200 attempts). OCR confidence is not actual accuracy. Claude is not measured.')}</p>
    <p>{t('Deneme / tamamlanan / başarısız / iptal','Attempts / completed / failed / cancelled')}: {s.attempts} / {s.completed} / {s.failed} / {s.cancelled}</p>
    <p>{t('Tamamlama oranı','Completion rate')}: {format(s.rate,100,'%')}</p>
    <p>{t('Ortalama / medyan süre','Mean / median duration')}: {format(s.mean,.001,' s')} / {format(s.median,.001,' s')}</p>
    <p>{t('Ortalama OCR güveni','Mean OCR confidence')}: {format(s.confidence,1,'%')} · {t('Ortalama düzeltilen alan','Mean corrected fields')}: {format(s.corrections)} · {t('İnceleme gerekli','Review required')}: {format(s.review,100,'%')}</p>
    <label className="check"><input type="checkbox" checked={enabled} onChange={e=>{try{setMetricsEnabled(e.target.checked);setEnabled(e.target.checked)}catch{setMessage(t('Tercih kaydedilemedi.','Preference could not be saved.'))}}}/>{t('Yerel ölçüm topla','Collect local measurements')}</label>
    <div className="actions"><button onClick={()=>{try{clearMetrics();setRows([]);setMessage(t('Ölçümler temizlendi.','Measurements cleared.'))}catch{setMessage(t('Ölçümler temizlenemedi.','Could not clear measurements.'))}}}>{t('Ölçümleri temizle','Clear measurements')}</button><button onClick={()=>void deliver(new File([JSON.stringify({version:1,measurements:rows})],'claudevizit-ocr-metrics.json',{type:'application/json'})).catch(()=>setMessage(t('İndirme başarısız.','Download failed.')))}>{t('Teknik JSON indir','Download technical JSON')}</button></div>
    {message&&<p role="status">{message}</p>}
  </div>
}
