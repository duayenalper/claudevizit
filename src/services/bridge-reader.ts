import { bridgeLimits,parseCsv,parseVcf,type ParsedContacts,type Sheet } from './contact-bridge'
export type BridgeInput={format:'vcf';parsed:ParsedContacts}|{format:'csv'|'xlsx';sheets:Sheet[]}
export function checkBridgeFile(file:File){
  if(!file.size||file.size>bridgeLimits.bytes)throw new Error('file-size')
  const extension=file.name.split('.').at(-1)?.toLowerCase()
  if(extension!=='vcf'&&extension!=='csv'&&extension!=='xlsx')throw new Error('file-format')
  return extension
}
// Reject unsupported ZIP64/multi-disk/encrypted files and cap declared expanded data.
export function checkWorkbookZip(buffer:ArrayBuffer){
  const view=new DataView(buffer),end=buffer.byteLength
  let pos=end-22
  while(pos>=Math.max(0,end-65557)&&view.getUint32(pos,true)!==0x06054b50)pos--
  if(pos<0||pos<end-65557||view.getUint32(pos,true)!==0x06054b50)throw new Error('invalid-xlsx')
  if(view.getUint16(pos+4,true)||view.getUint16(pos+6,true))throw new Error('invalid-xlsx')
  const count=view.getUint16(pos+10,true),offset=view.getUint32(pos+16,true)
  if(count>2000||offset>pos)throw new Error('xlsx-limit')
  let expanded=0,p=offset
  for(let i=0;i<count;i++){
    if(p+46>pos||view.getUint32(p,true)!==0x02014b50)throw new Error('invalid-xlsx')
    if(view.getUint16(p+8,true)&1)throw new Error('invalid-xlsx')
    expanded+=view.getUint32(p+24,true)
    if(expanded>100*1024*1024)throw new Error('xlsx-limit')
    p+=46+view.getUint16(p+28,true)+view.getUint16(p+30,true)+view.getUint16(p+32,true)
  }
  if(p>pos)throw new Error('invalid-xlsx')
}
export async function readBridgeFile(file:File):Promise<BridgeInput>{
  const format=checkBridgeFile(file)
  const bytes=await file.arrayBuffer()
  if(format==='xlsx'){
    checkWorkbookZip(bytes)
    const {default:read}=await import('read-excel-file/universal')
    let numeric=false
    const workbook=await read(bytes,{parseNumber:value=>{numeric=true;return value},trim:false})
    let total=0
    const sheets=workbook.map(sheet=>{
      const rows=sheet.data.map(row=>row.map(value=>value instanceof Date?value.toISOString():String(value??''))).filter(row=>row.some(v=>v.trim()))
      total+=rows.length
      if(total>bridgeLimits.records+1||rows.some(row=>row.length>bridgeLimits.columns||row.some(v=>v.length>bridgeLimits.field)))throw new Error('record-limit')
      return {name:sheet.sheet,rows,warnings:numeric?['numeric-cell']:[]}
    })
    return {format,sheets}
  }
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  return format==='vcf'?{format,parsed:parseVcf(text)}:{format,sheets:[{name:file.name,rows:parseCsv(text),warnings:[]}]}
}
