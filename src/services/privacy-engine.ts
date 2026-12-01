import {checkImage,imageFormat,openImage} from './image-decode'
import {animated,inspectImage,transformImage,limits} from './image-tools'
import {pdfLimits,eachPdfPage,extractPdfText,inspectPdf,pageRefs,renderPage,validatePdf,verifyOutput,type PageRef} from './pdf-engine'
export type Rect={x:number;y:number;width:number;height:number}
export type ImageMetadata={format:string;exif:boolean;iptc:boolean;xmp:boolean;status:'read'|'unsupported'|'unreadable';fields:Record<string,string>;gps:'found'|'not-found'|'unknown'}
const ascii=(b:Uint8Array,start:number,end:number)=>new TextDecoder('latin1').decode(b.subarray(start,end))
export function scanMetadata(bytes:Uint8Array):ImageMetadata{
 const format=imageFormat(bytes),out:ImageMetadata={format,exif:false,iptc:false,xmp:false,status:'read',fields:{},gps:'not-found'}
 let tiff:Uint8Array|undefined
 try{
  if(format==='jpeg'){
   let i=2
   while(i<bytes.length){
    if(bytes[i++]!==255)throw Error('marker')
    while(bytes[i]===255)i++
    const marker=bytes[i++];if(marker===0xda||marker===0xd9)break
    if(marker===1||(marker>=0xd0&&marker<=0xd7))continue
    if(i+2>bytes.length)throw Error('length')
    const length=bytes[i]*256+bytes[i+1],end=i+length;if(length<2||end>bytes.length)throw Error('length')
    const data=bytes.subarray(i+2,end)
    if(marker===0xe1&&ascii(data,0,6)==='Exif\0\0'){if(tiff)out.status='unreadable';out.exif=true;tiff=data.subarray(6)}
    if(marker===0xe1&&ascii(data,0,64).includes('xap/1.0/'))out.xmp=true
    if(marker===0xed)out.iptc=true
    if(marker===0xe1&&!ascii(data,0,6).startsWith('Exif')&&!ascii(data,0,64).includes('xap/1.0/'))out.status='unreadable'
    i=end
   }
  }else if(format==='png'||format==='webp'){
   const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
   for(let i=format==='png'?8:12;i+8<=bytes.length;){
    const n=view.getUint32(i+(format==='png'?0:4),format==='webp'),kind=ascii(bytes,i+(format==='png'?4:0),i+(format==='png'?8:4)),start=i+8
    if(n>bytes.length-start)throw Error('chunk')
    if(kind==='eXIf'||kind==='EXIF'){if(tiff)out.status='unreadable';out.exif=true;tiff=bytes.subarray(start,start+n);if(ascii(tiff,0,6)==='Exif\0\0')tiff=tiff.subarray(6)}
    if(kind==='iTXt'||kind==='tEXt'||kind==='zTXt'){if(ascii(bytes,start,Math.min(start+n,start+100)).includes('XML:com.adobe.xmp'))out.xmp=true;else out.status='unreadable'}
    if(kind==='XMP ')out.xmp=true
    i=start+n+(format==='png'?4:n%2)
   }
  }else{out.status='unsupported';out.gps='unknown';return out}
  if(tiff){
   const v=new DataView(tiff.buffer,tiff.byteOffset,tiff.byteLength),little=ascii(tiff,0,2)==='II'
   if(!little&&ascii(tiff,0,2)!=='MM'||v.getUint16(2,little)!==42)throw Error('tiff')
   const u16=(p:number)=>v.getUint16(p,little),u32=(p:number)=>v.getUint32(p,little)
   const tags:Record<number,string>={271:'Make',272:'Model',274:'Orientation',305:'Software',306:'DateTime',36867:'DateTimeOriginal'}
   const read=(offset:number,gps=false)=>{const count=u16(offset);if(count>1024)throw Error('ifd');const found:Record<number,string>={}
    for(let k=0;k<count;k++){const p=offset+2+k*12,tag=u16(p),type=u16(p+2),n=u32(p+4),size=({1:1,2:1,3:2,4:4,5:8} as Record<number,number>)[type]??0
     if(!size||n>100000)continue
     const pos=size*n<=4?p+8:u32(p+8);if(pos+size*n>tiff!.length)throw Error('bounds')
     if(!gps&&tag===34853){out.gps='found';const coords=read(u32(p+8),true);for(const [id,name] of [[1,'Latitude ref'],[2,'Latitude'],[3,'Longitude ref'],[4,'Longitude']] as const)if(coords[id])out.fields[name]=coords[id]}
     else if(!gps&&tag===34665){read(u32(p+8),false)}
     else if(gps||tags[tag]){let value='';if(type===2)value=ascii(tiff!,pos,pos+n).replace(/\0+$/,'');else if(type===3)value=String(u16(pos));else if(type===5)value=Array.from({length:Math.min(n,3)},(_,j)=>u32(pos+j*8)/u32(pos+j*8+4)).join(', ');if(gps)found[tag]=value;else out.fields[tags[tag]]=value}
    }return found
   }
   // Bounded IFD graph: prevent cyclic pointers and excessive recursion.
   const visited=new Set<number>();const safeRead=read
   // Root EXIF traversal is handled by bounded data and the outer catch; reject cycles in a preflight.
   const walk=(off:number,depth:number)=>{if(depth>4||visited.has(off))throw Error('cycle');visited.add(off);const n=u16(off);if(n>1024)throw Error('ifd');for(let j=0;j<n;j++){const p=off+2+j*12;if([34853,34665].includes(u16(p)))walk(u32(p+8),depth+1)}}
   walk(u32(4),0);safeRead(u32(4))
  }
  if(out.xmp||out.iptc||out.status!=='read')if(out.gps!=='found')out.gps='unknown'
 }catch{out.status='unreadable';if(out.gps!=='found')out.gps='unknown'}
 return out
}
// Fresh canvas PNG output may contain generated technical color/resolution chunks, but not private text or EXIF chunks.
export function verifyCleanPng(bytes:Uint8Array){
 if(bytes.length<20||![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))throw Error('png signature')
 const allowed=new Set(['IHDR','PLTE','IDAT','IEND','tRNS','sRGB','gAMA','cHRM','iCCP','pHYs','cICP','sBIT','bKGD']),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 let i=8,ended=false
 while(i+12<=bytes.length){const n=view.getUint32(i),kind=ascii(bytes,i+4,i+8);if(!allowed.has(kind)||n>bytes.length-i-12)throw Error('metadata verification');i+=12+n;if(kind==='IEND'){if(n!==0||i!==bytes.length)throw Error('png trailing bytes');ended=true;break}}
 if(!ended)throw Error('png structure')
}
// Strip only header APP1 from a transient JPEG decode input so native orientation cannot apply twice.
function jpegHeader(bytes:Uint8Array){
 const parts:Uint8Array[]=[bytes.subarray(0,2)];let i=2,width=0,height=0
 while(i<bytes.length){
  const start=i;if(bytes[i++]!==255)throw Error('jpeg marker');while(bytes[i]===255)i++
  const marker=bytes[i++];if(marker===0xda||marker===0xd9){parts.push(bytes.subarray(start));break}
  if(marker===1||(marker>=0xd0&&marker<=0xd7)){parts.push(bytes.subarray(start,i));continue}
  const n=bytes[i]*256+bytes[i+1],end=i+n;if(n<2||end>bytes.length)throw Error('jpeg length')
  if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)&&n>=8){height=bytes[i+3]*256+bytes[i+4];width=bytes[i+5]*256+bytes[i+6]}
  if(marker!==0xe1)parts.push(bytes.subarray(start,end));i=end
 }
 return {parts,width,height}
}
function orientationOf(bytes:Uint8Array){const meta=scanMetadata(bytes),value=Number(meta.fields.Orientation);return meta.status==='read'&&Number.isInteger(value)&&value>=1&&value<=8?value:0}
export async function inspectMetadata(file:File,signal?:AbortSignal){checkImage(file);signal?.throwIfAborted();const bytes=new Uint8Array(await file.arrayBuffer()),metadata=scanMetadata(bytes),image=await inspectImage(file,signal);let width=image.width,height=image.height;if(metadata.format==='jpeg'&&orientationOf(bytes)){const raw=jpegHeader(bytes);if(raw.width&&raw.height){const swap=orientationOf(bytes)>=5;width=swap?raw.height:raw.width;height=swap?raw.width:raw.height}}return {...metadata,width,height,bytes:file.size}}
export function pixelRect(rect:Rect,w:number,h:number){
 if(!Object.values(rect).every(Number.isFinite)||rect.x<0||rect.y<0||rect.width<=0||rect.height<=0||rect.x+rect.width>1.00000001||rect.y+rect.height>1.00000001)throw Error('rectangle')
 const x=Math.floor(rect.x*w),y=Math.floor(rect.y*h);return {x,y,width:Math.min(w,Math.ceil((rect.x+rect.width)*w))-x,height:Math.min(h,Math.ceil((rect.y+rect.height)*h))-y}
}
export type Mark={rect:Rect;color:string}
export type Overlay={text?:string;image?:File;rect:Rect;color:string;opacity:number;rotation:number}
async function safeCanvas(file:File,signal?:AbortSignal){
 checkImage(file);signal?.throwIfAborted();const format=imageFormat(new Uint8Array(await file.slice(0,64).arrayBuffer()));if(format!=='jpeg'&&animated(new Uint8Array(await file.arrayBuffer()),format))throw Error('animation');let input=file,orientation=0
 if(format==='jpeg'){const bytes=new Uint8Array(await file.arrayBuffer());orientation=orientationOf(bytes);if(orientation){const raw=jpegHeader(bytes);input=new File(raw.parts.map(p=>new Uint8Array(p)),file.name,{type:'image/jpeg'})}}
 const img=await openImage(input),c=document.createElement('canvas')
 try{signal?.throwIfAborted();if(img.width*img.height>limits.pixels||Math.max(img.width,img.height)>limits.edge)throw Error('pixels');const w=img.width,h=img.height,swap=orientation>=5;c.width=swap?h:w;c.height=swap?w:h;const ctx=c.getContext('2d')!
 const matrices:Record<number,[number,number,number,number,number,number]>={2:[-1,0,0,1,w,0],3:[-1,0,0,-1,w,h],4:[1,0,0,-1,0,h],5:[0,1,1,0,0,0],6:[0,1,-1,0,h,0],7:[0,-1,-1,0,h,w],8:[0,-1,1,0,0,w]}
 if(matrices[orientation])ctx.setTransform(...matrices[orientation]);ctx.drawImage(img,0,0);ctx.resetTransform();return c}
 catch(e){c.width=c.height=0;throw e}finally{if('close' in img)img.close()}
}
async function pngFile(c:HTMLCanvasElement,name:string,signal?:AbortSignal){
 const blob=await new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('encoder')),'image/png'));signal?.throwIfAborted()
 const encoded=new Uint8Array(await blob.arrayBuffer()),view=new DataView(encoded.buffer),parts:Uint8Array[]=[encoded.subarray(0,8)],allowed=new Set(['IHDR','PLTE','IDAT','IEND','tRNS','sRGB','gAMA','cHRM','iCCP','pHYs','cICP','sBIT','bKGD'])
 let ended=false
 for(let i=8;i+12<=encoded.length;){const n=view.getUint32(i),kind=ascii(encoded,i+4,i+8),end=i+12+n;if(end>encoded.length)throw Error('png structure');if(allowed.has(kind))parts.push(encoded.subarray(i,end));else if(kind[0]===kind[0].toUpperCase())throw Error('png critical chunk');i=end;if(kind==='IEND'){if(i!==encoded.length)throw Error('png trailing bytes');ended=true;break}}
 if(!ended)throw Error('png structure')
 const file=new File(parts.map(p=>new Uint8Array(p)),name,{type:'image/png'}),bytes=new Uint8Array(await file.arrayBuffer());verifyCleanPng(bytes);const meta=scanMetadata(bytes)
 if(meta.format!=='png'||meta.exif||meta.xmp||meta.iptc||meta.status!=='read')throw Error('metadata verification')
 return file
}
export async function privacyPreview(file:File,signal?:AbortSignal,max=1000){
 const source=await safeCanvas(file,signal),target=document.createElement('canvas')
 try{const scale=Math.min(1,max/Math.max(source.width,source.height));target.width=Math.max(1,Math.round(source.width*scale));target.height=Math.max(1,Math.round(source.height*scale));target.getContext('2d')!.drawImage(source,0,0,target.width,target.height);return await pngFile(target,'preview.png',signal)}finally{source.width=source.height=target.width=target.height=0}
}
export async function cleanImage(file:File,signal?:AbortSignal){const c=await safeCanvas(file,signal);try{return await pngFile(c,'clean-image.png',signal)}finally{c.width=c.height=0}}
export async function markImage(file:File,marks:Mark[],overlay?:Overlay,signal?:AbortSignal){
 const c=await safeCanvas(file,signal),ctx=c.getContext('2d')!
 try{
  if(marks.length>32||marks.reduce((n,m)=>{const r=pixelRect(m.rect,c.width,c.height);return n+r.width*r.height},0)>64_000_000)throw Error('mask limit');for(const mark of marks){signal?.throwIfAborted();if(!/^#[a-f\d]{6}$/i.test(mark.color))throw Error('color');const r=pixelRect(mark.rect,c.width,c.height);ctx.fillStyle=mark.color;ctx.fillRect(r.x,r.y,r.width,r.height)}
  if(overlay){const r=pixelRect(overlay.rect,c.width,c.height);if(!/^#[a-f\d]{6}$/i.test(overlay.color)||!Number.isFinite(overlay.opacity)||overlay.opacity<0||overlay.opacity>1||!Number.isFinite(overlay.rotation))throw Error('overlay')
   ctx.save();ctx.globalAlpha=overlay.opacity;ctx.translate(r.x+r.width/2,r.y+r.height/2);ctx.rotate(overlay.rotation*Math.PI/180)
   if(overlay.image){const image=await openImage(overlay.image);try{const scale=Math.min(r.width/image.width,r.height/image.height);ctx.drawImage(image,-image.width*scale/2,-image.height*scale/2,image.width*scale,image.height*scale)}finally{if('close' in image)image.close()}}
   else {ctx.fillStyle=overlay.color;ctx.font=Math.max(10,Math.floor(r.height*.65))+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText((overlay.text??'').slice(0,200),0,0,r.width)}ctx.restore()
  }
  const output=await pngFile(c,'marked-image.png',signal)
  if(marks.length&&!overlay){const checked=await safeCanvas(output,signal);try{const pixels=checked.getContext('2d')!.getImageData(0,0,checked.width,checked.height).data,covered=new Uint8Array(checked.width*checked.height)
   for(const mark of [...marks].reverse()){signal?.throwIfAborted();const r=pixelRect(mark.rect,checked.width,checked.height),rgb=[1,3,5].map(i=>parseInt(mark.color.slice(i,i+2),16));for(let y=r.y;y<r.y+r.height;y++)for(let x=r.x;x<r.x+r.width;x++){const pos=y*checked.width+x;if(covered[pos])continue;covered[pos]=1;const p=pos*4;if(pixels[p]!==rgb[0]||pixels[p+1]!==rgb[1]||pixels[p+2]!==rgb[2]||pixels[p+3]!==255)throw Error('pixel verification')}}
  }finally{checked.width=checked.height=0}}
  return output
 }finally{c.width=c.height=0}
}
export async function rasterPrivacy(refs:PageRef[],marks:Record<number,Mark[]>,overlay?:Overlay,signal?:AbortSignal,progress?:(i:number,n:number)=>void,overlayPages?:number[]){
 const {PDFDocument}=await import('pdf-lib'),out=await PDFDocument.create({updateMetadata:false});let total=0
 await eachPdfPage(refs,signal,async(page,ref,i)=>{
  const rendered=await renderPage(page,ref.rotation,150,'image/png',1,signal),clean=await markImage(rendered.file,marks[ref.index]??[],overlayPages&&!overlayPages.includes(ref.index)?undefined:overlay,signal)
  total+=clean.size;if(total>pdfLimits.outputBytes)throw Error('output-size');const image=await out.embedPng(await clean.arrayBuffer()),target=out.addPage([rendered.pageWidth,rendered.pageHeight]);target.drawImage(image,{x:0,y:0,width:rendered.pageWidth,height:rendered.pageHeight});progress?.(i+1,refs.length)
 })
 const result=await verifyOutput(out,'raster-document.pdf',refs.length,signal),source=await inspectPdf(result,signal)
 if((await extractPdfText(pageRefs(source),signal)).some(t=>t.trim()))throw Error('unexpected text layer')
 return result
}
export async function pdfMetadata(file:File,clean=false,signal?:AbortSignal){
 await validatePdf(file,signal);const {PDFDocument,PDFName}=await import('pdf-lib'),doc=await PDFDocument.load(await file.arrayBuffer(),{updateMetadata:false,ignoreEncryption:false,throwOnInvalidObject:true})
 const details=()=>({title:doc.getTitle(),author:doc.getAuthor(),subject:doc.getSubject(),keywords:doc.getKeywords(),creator:doc.getCreator(),producer:doc.getProducer(),created:doc.getCreationDate()?.toISOString(),modified:doc.getModificationDate()?.toISOString(),xmp:doc.catalog.has(PDFName.of('Metadata'))})
 if(!clean)return {details:details()}
 // Remove document Info and catalog metadata, including their referenced objects. Other content is not sanitized.
 for(const ref of [doc.context.trailerInfo.Info,doc.catalog.get(PDFName.of('Metadata'))])if(ref&&'objectNumber' in ref)doc.context.delete(ref as import('pdf-lib').PDFRef)
 doc.context.trailerInfo.Info=undefined;doc.catalog.delete(PDFName.of('Metadata'))
 const result=await verifyOutput(doc,'metadata-cleaned.pdf',doc.getPageCount(),signal),reopened=await PDFDocument.load(await result.arrayBuffer(),{updateMetadata:false})
 if(reopened.context.trailerInfo.Info||reopened.catalog.has(PDFName.of('Metadata')))throw Error('metadata verification')
 return {details:{title:undefined,author:undefined,subject:undefined,keywords:undefined,creator:undefined,producer:undefined,created:undefined,modified:undefined,xmp:false},file:result}
}
export async function twoSidePdf(front:File,back:File,layout:'vertical'|'horizontal'|'separate',signal?:AbortSignal,maxWidthMm=0,maxHeightMm=0){
 if(!Number.isFinite(maxWidthMm)||!Number.isFinite(maxHeightMm)||maxWidthMm<0||maxWidthMm>210||maxHeightMm<0||maxHeightMm>297)throw Error('layout dimensions')
 const {PDFDocument}=await import('pdf-lib'),out=await PDFDocument.create({updateMetadata:false})
 const side=layout==='horizontal',separate=layout==='separate',w=595.28,h=841.89,margin=24,gap=18
 let page=out.addPage([w,h])
 for(const [i,file] of [front,back].entries()){
  const clean=await transformImage(file,{mime:'image/jpeg',quality:.92,background:'#ffffff',rotation:0,resize:{mode:'long',value:2400}},signal),image=await out.embedJpg(await clean.file.arrayBuffer())
  if(i&&separate)page=out.addPage([w,h])
  const boxW=side?(w-2*margin-gap)/2:w-2*margin,boxH=side||separate?h-2*margin:(h-2*margin-gap)/2
  const bx=margin+(side?i*(boxW+gap):0),by=margin+(!side&&!separate?(1-i)*(boxH+gap):0),scale=Math.min(boxW/image.width,boxH/image.height,maxWidthMm?maxWidthMm*72/25.4/image.width:Infinity,maxHeightMm?maxHeightMm*72/25.4/image.height:Infinity)
  page.drawImage(image,{x:bx+(boxW-image.width*scale)/2,y:by+(boxH-image.height*scale)/2,width:image.width*scale,height:image.height*scale})
 }
 return verifyOutput(out,'two-sided-copy.pdf',separate?2:1,signal)
}
