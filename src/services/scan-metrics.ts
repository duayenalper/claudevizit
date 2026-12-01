import type { Card } from './card-contract'
export type ScanMetric={id:string;engine:'tesseract'|'claude';startedAt:number;totalMs:number;prepareMs?:number;imageMs?:number;geometryMs?:number;profile?:string;autoCrop?:boolean;ocrMs?:number;parseMs?:number;result:'completed'|'failed'|'cancelled';confidence?:number;lowConfidence?:number;detected?:number;review?:boolean;corrections?:number;saved?:boolean;error?:'image'|'resources'|'initialization'|'recognition'|'storage'}
const key='claudevizit-scan-metrics-v1'
const pref='claudevizit-scan-metrics-disabled'
export const metricLimit=200
export function metricsEnabled(){try{return localStorage.getItem(pref)!=='true'}catch{return false}}
export function setMetricsEnabled(enabled:boolean){localStorage.setItem(pref,String(!enabled))}
export function readMetrics():ScanMetric[]{try{const rows=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(rows)?rows:[]}catch{return []}}
export function clearMetrics(){localStorage.removeItem(key)}
export function recordMetric(metric:ScanMetric){
  if(!metricsEnabled())return
  try{
    const {id,engine,startedAt,totalMs,prepareMs,imageMs,geometryMs,profile,autoCrop,ocrMs,parseMs,result,confidence,lowConfidence,detected,review,corrections,saved,error}=metric
    const safe={id,engine,startedAt,totalMs,prepareMs,imageMs,geometryMs,profile,autoCrop,ocrMs,parseMs,result,confidence,lowConfidence,detected,review,corrections,saved,error}
    localStorage.setItem(key,JSON.stringify([...readMetrics().filter(row=>row.id!==id),safe].slice(-metricLimit)))
  }catch{/* Measurement must never block scanning */}
}
export function updateMetric(id:string,patch:Pick<ScanMetric,'saved'|'corrections'|'error'>){
  const row=readMetrics().find(r=>r.id===id)
  if(row)recordMetric({...row,...patch})
}
const fields=['fullName','firstName','lastName','company','department','jobTitle','phoneNumbers','emailAddresses','websites','socialLinks','addresses'] as const
export function correctionCount(before:Card,after:Card){return fields.filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k])).length}
export function detectedCount(card:Card){return fields.filter(k=>Array.isArray(card[k])?card[k].length>0:Boolean(card[k])).length}
const mean=(values:number[])=>values.length?values.reduce((a,b)=>a+b,0)/values.length:undefined
export function summarize(rows:ScanMetric[]){
  const completed=rows.filter(r=>r.result==='completed')
  const times=completed.map(r=>r.totalMs).sort((a,b)=>a-b)
  const mid=Math.floor(times.length/2)
  const values=(key:'confidence'|'corrections')=>completed.flatMap(r=>r[key]===undefined?[]:[r[key]!])
  return {attempts:rows.length,completed:completed.length,failed:rows.filter(r=>r.result==='failed').length,cancelled:rows.filter(r=>r.result==='cancelled').length,rate:rows.length?completed.length/rows.length:undefined,mean:mean(times),median:times.length?(times.length%2?times[mid]:(times[mid-1]+times[mid])/2):undefined,confidence:mean(values('confidence')),corrections:mean(values('corrections')),review:completed.length?completed.filter(r=>r.review).length/completed.length:undefined}
}
