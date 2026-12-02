// Original synthetic demo, allocated only on demand and never persisted.
export async function demoImage(kind:'photo'|'text'|'card'='photo'):Promise<File>{
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=800
 try{
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,1200,800)
  if(kind==='photo'){
   const g=ctx.createLinearGradient(0,0,1200,800);g.addColorStop(0,'#174936');g.addColorStop(1,'#e5c88e');ctx.fillStyle=g;ctx.fillRect(0,0,1200,800)
   for(let i=0;i<28;i++){ctx.fillStyle=i%2?'#f8eacc':'#7eaa93';ctx.beginPath();ctx.arc(40+i*42,400+Math.sin(i)*180,45,0,Math.PI*2);ctx.fill()}
  }
  ctx.fillStyle=kind==='photo'?'#fff':'#122b21';ctx.font='bold 54px Arial';ctx.fillText(kind==='card'?'DENIZ ORNEK':kind==='text'?'Sample document / Örnek belge':'Original sample image',60,110)
  ctx.font='36px Arial'
  const lines=kind==='card'?['Example Studio','Designer','demo@example.test','+90 555 010 00 01']:kind==='text'?['This is synthetic test text.','All processing stays on this device.','Örnek metin — kişisel veri içermez.']:['Synthetic landscape','No personal information']
  lines.forEach((line,i)=>ctx.fillText(line,60,210+i*90))
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Demo encoding failed')),'image/png'))
  return new File([blob],'claudevizit-demo-'+kind+'.png',{type:'image/png'})
 }finally{canvas.width=canvas.height=0}
}
