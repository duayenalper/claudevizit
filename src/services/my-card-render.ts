import {publicContact,publicLines,publicName,publicVcf,type PersonalCard} from './my-card-contract'
export async function qrMatrix(p:PersonalCard){
  const content=publicVcf(p)
  if(!publicLines(p).length)throw new Error('empty')
  if(new TextEncoder().encode(content).length>1200)throw new Error('qr-capacity')
  const {default:QR}=await import('qrcode')
  return QR.create(content,{errorCorrectionLevel:'M'}).modules
}
export async function qrCanvas(p:PersonalCard){
  const matrix=await qrMatrix(p),scale=Math.max(6,Math.floor(800/(matrix.size+8)))
  const canvas=document.createElement('canvas');canvas.width=canvas.height=(matrix.size+8)*scale
  const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000'
  for(let y=0;y<matrix.size;y++)for(let x=0;x<matrix.size;x++)if(matrix.get(y,x))ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale)
  return canvas
}
function loadImage(url:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=url})}
export async function preparePersonalImage(file:File){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||!file.size||file.size>10*1024*1024)throw new Error('image')
  const url=URL.createObjectURL(file)
  try{const image=await loadImage(url);if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>40_000_000)throw new Error('image-size');let scale=Math.min(1,512/Math.max(image.naturalWidth,image.naturalHeight))
    const canvas=document.createElement('canvas')
    for(let attempt=0;attempt<5;attempt++){canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/png');if(data.length<=600_000)return data;scale*=.75}
    throw new Error('image-size')
  }finally{URL.revokeObjectURL(url)}
}
export async function cardCanvas(p:PersonalCard){
  const c=publicContact(p),name=publicName(c),lines=publicLines(p)
  if(lines.reduce((sum,line)=>sum+line.length,0)>12000)throw new Error('image-capacity')
  const canvas=document.createElement('canvas');canvas.width=1200
  const ctx=canvas.getContext('2d')!
  const wrapped:{text:string;font:string;lineHeight:number}[]=[]
  for(const [i,line] of lines.entries()){
    const font=i===0&&name?'bold 54px sans-serif':i<3?'38px sans-serif':'30px sans-serif'
    const lineHeight=i===0&&name?68:46;ctx.font=font
    for(const paragraph of line.split('\n')){
      let current=''
      for(const char of paragraph){if(ctx.measureText(current+char).width>1040&&current){wrapped.push({text:current,font,lineHeight});current=''}current+=char}
      if(current)wrapped.push({text:current,font,lineHeight})
    }
  }
  const imgs=await Promise.all([p.showPhoto?p.profileImage:undefined,p.showLogo?p.companyLogo:undefined].filter((v):v is string=>!!v).map(loadImage))
  const qr=p.showQr?await qrMatrix(p):undefined
  const top=imgs.length?230:95
  const height=Math.max(640,top+wrapped.reduce((n,l)=>n+l.lineHeight,0)+(qr?570:50))
  if(height>10000)throw new Error('image-capacity')
  canvas.height=height
  const dark=p.template==='dark';ctx.fillStyle=dark?'#101828':p.template==='corporate'?'#eef3f7':p.template==='modern'?'#f4f5f9':'#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle=p.accent;ctx.fillRect(0,0,canvas.width,p.template==='modern'?32:14)
  if(p.template==='corporate')ctx.fillRect(0,0,20,canvas.height)
  imgs.forEach((img,i)=>{const ratio=Math.min(150/img.width,150/img.height);ctx.drawImage(img,80+i*185,55,img.width*ratio,img.height*ratio)})
  let y=top
  ctx.fillStyle=dark?'#f8fafc':'#182230';ctx.textBaseline='top'
  for(const row of wrapped){ctx.font=row.font;ctx.fillText(row.text,80,y);y+=row.lineHeight}
  if(qr){const scale=Math.floor(520/(qr.size+8));const size=(qr.size+8)*scale;ctx.fillStyle='#fff';ctx.fillRect(80,y+24,size,size);ctx.fillStyle='#000';for(let r=0;r<qr.size;r++)for(let col=0;col<qr.size;col++)if(qr.get(r,col))ctx.fillRect(80+(col+4)*scale,y+24+(r+4)*scale,scale,scale)}
  return canvas
}
export async function canvasFile(canvas:HTMLCanvasElement,name:string){const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('png')),'image/png'));return new File([blob],name,{type:'image/png'})}
export async function urlQrCanvas(url:string){
 const {default:QR}=await import('qrcode')
 const matrix=QR.create(url,{errorCorrectionLevel:'M'}).modules,scale=12
 const canvas=document.createElement('canvas');canvas.width=canvas.height=(matrix.size+8)*scale
 const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000'
 for(let y=0;y<matrix.size;y++)for(let x=0;x<matrix.size;x++)if(matrix.get(y,x))ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale)
 return canvas
}
