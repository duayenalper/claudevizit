import {checkImage,imageFormat,openImage} from './image-decode'
export type ImageMime='image/jpeg'|'image/png'|'image/webp'
export type Size={width:number;height:number}
export type Resize={mode:'original'}|{mode:'percent'|'long';value:number}|{mode:'dimensions';width:number;height:number;keepRatio:boolean}
export type ImageOptions={mime:ImageMime;resize:Resize;quality:number;background:string;rotation:0|90|180|270;crop?:{x:number;y:number;width:number;height:number};targetBytes?:number;allowResize?:boolean}
export const limits={pixels:16_000_000,edge:8192,attempts:18,inputBytes:25*1024*1024}
export const extension=(mime:ImageMime)=>mime==='image/jpeg'?'jpg':mime.split('/')[1]
export const formatBytes=(bytes:number)=>bytes>=1_000_000?(bytes/1_000_000).toFixed(2)+' MB':(bytes/1000).toFixed(1)+' KB'
export function dimensions(source:Size,resize:Resize):Size{
 let {width,height}=source
 if(resize.mode==='percent'||resize.mode==='long'){if(!Number.isFinite(resize.value)||resize.value<=0||(resize.mode==='long'&&resize.value>limits.edge))throw new Error('dimensions');const scale=resize.mode==='percent'?resize.value/100:Math.min(1,resize.value/Math.max(width,height));width*=scale;height*=scale}
 if(resize.mode==='dimensions'){if(!Number.isFinite(resize.width)||!Number.isFinite(resize.height)||resize.width<1||resize.height<1||Math.max(resize.width,resize.height)>limits.edge)throw new Error('dimensions');const scale=Math.min(resize.width/width,resize.height/height);width=resize.keepRatio?width*scale:resize.width;height=resize.keepRatio?height*scale:resize.height}
 width=Math.round(width);height=Math.round(height)
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||Math.max(width,height)>limits.edge||width*height>limits.pixels)throw new Error('dimensions')
 return {width,height}
}
export const targetMet=(bytes:number,target?:number)=>target===undefined?undefined:bytes<=target
const ascii=(b:Uint8Array,i:number,n:number)=>String.fromCharCode(...b.slice(i,i+n))
// Walk container chunk headers, not arbitrary pixel bytes. Reject animations rather than silently selecting a frame.
export function animated(bytes:Uint8Array,format:string){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 if(format==='png'){for(let i=8;i+12<=bytes.length;){const n=v.getUint32(i);if(ascii(bytes,i+4,4)==='acTL')return true;if(n>bytes.length-i-12)break;i+=12+n}}
 if(format==='webp'){for(let i=12;i+8<=bytes.length;){const n=v.getUint32(i+4,true),type=ascii(bytes,i,4);if(type==='ANIM'||type==='ANMF'||(type==='VP8X'&&n>=1&&!!(bytes[i+8]&2)))return true;if(n>bytes.length-i-8)break;i+=8+n+(n%2)}}
 if(format==='heif')return /msf1|hevc|hevx/.test(ascii(bytes,8,56))
 return false
}
async function loadImage(file:File,signal?:AbortSignal){
 const start=performance.now();checkImage(file);signal?.throwIfAborted()
 const header=new Uint8Array(await file.slice(0,64).arrayBuffer())
 const format=imageFormat(header)
 if(format!=='jpeg'&&animated(new Uint8Array(await file.arrayBuffer()),format))throw new Error('animation')
 // PNG dimensions are available before decoder allocation; other formats retain the shared post-decode cap.
 if(format==='png'&&header.length>=24){const view=new DataView(header.buffer);if(view.getUint32(16)*view.getUint32(20)>48_000_000)throw new Error('pixels')}
 signal?.throwIfAborted()
 const image=await openImage(file)
 try{signal?.throwIfAborted();return {image,info:{format,width:image.width,height:image.height,bytes:file.size,decodeMs:performance.now()-start}}}
 catch(e){if('close' in image)image.close();throw e}
}
export async function inspectImage(file:File,signal?:AbortSignal){
 const {image,info}=await loadImage(file,signal)
 try{return info}finally{if('close' in image)image.close()}
}
const encode=(canvas:HTMLCanvasElement,mime:ImageMime,quality:number)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob&&blob.type===mime?resolve(blob):reject(new Error('encoder')),mime,mime==='image/png'?undefined:quality))
export type ImageResult={file:File;width:number;height:number;attempts:number;quality:number;targetMet?:boolean;elapsedMs:number}
export async function transformImage(file:File,options:ImageOptions,signal?:AbortSignal):Promise<ImageResult>{
 const start=performance.now();signal?.throwIfAborted()
 if(!['image/jpeg','image/png','image/webp'].includes(options.mime)||!Number.isFinite(options.quality)||options.quality<0.05||options.quality>1||!/^#[a-f\d]{6}$/i.test(options.background)||![0,90,180,270].includes(options.rotation))throw new Error('options')
 if(options.targetBytes!==undefined&&(!Number.isSafeInteger(options.targetBytes)||options.targetBytes<1||options.targetBytes>25_000_000))throw new Error('target')
 const {image:source,info}=await loadImage(file,signal),canvas=document.createElement('canvas')
 let attempts=0,best:{blob:Blob;size:Size;quality:number}|undefined
 try{
 const crop=options.crop??{x:0,y:0,width:info.width,height:info.height}
 if(Object.values(crop).some(x=>!Number.isFinite(x))||crop.x<0||crop.y<0||crop.width<1||crop.height<1||crop.x+crop.width>info.width||crop.y+crop.height>info.height)throw new Error('dimensions')
 const swap=options.rotation%180!==0
 const oriented=swap?{width:crop.height,height:crop.width}:crop
 let size:Size
 if(options.resize.mode==='original'&&options.targetBytes&&options.allowResize&&(oriented.width*oriented.height>limits.pixels||Math.max(oriented.width,oriented.height)>limits.edge)){
  const scale=Math.min(Math.sqrt(limits.pixels/(oriented.width*oriented.height)),limits.edge/Math.max(oriented.width,oriented.height))*.999
  size=dimensions(oriented,{mode:'percent',value:scale*100})
 }else size=dimensions(oriented,options.resize)
  for(let round=0;round<(options.targetBytes&&options.allowResize?3:1);round++){
   signal?.throwIfAborted();canvas.width=size.width;canvas.height=size.height
   const ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas')
   if(options.mime==='image/jpeg'){ctx.fillStyle=options.background;ctx.fillRect(0,0,size.width,size.height)}
   ctx.translate(size.width/2,size.height/2);ctx.rotate(options.rotation*Math.PI/180)
   const w=swap?size.height:size.width,h=swap?size.width:size.height
   ctx.drawImage(source,crop.x,crop.y,crop.width,crop.height,-w/2,-h/2,w,h)
   const qualities=options.targetBytes&&options.mime!=='image/png'?[options.quality,0.8,0.6,0.4,0.2,0.05].filter((q,i,a)=>q<=options.quality&&a.indexOf(q)===i).sort((a,b)=>b-a):[options.quality]
   for(const quality of qualities){
    signal?.throwIfAborted();const blob=await encode(canvas,options.mime,quality);attempts++;signal?.throwIfAborted()
    if(!best||blob.size<best.blob.size)best={blob,size:{...size},quality}
    if(!options.targetBytes||blob.size<=options.targetBytes){best={blob,size:{...size},quality};break}
   }
   if(!options.targetBytes||best!.blob.size<=options.targetBytes||!options.allowResize)break
   const scale=Math.max(.1,Math.min(.8,Math.sqrt(options.targetBytes/best!.blob.size)*.9))
   size={width:Math.max(1,Math.floor(size.width*scale)),height:Math.max(1,Math.floor(size.height*scale))}
  }
  if(!best)throw new Error('encoder')
  if(imageFormat(new Uint8Array(await best.blob.slice(0,64).arrayBuffer()))!==extension(options.mime).replace('jpg','jpeg'))throw new Error('encoder')
  signal?.throwIfAborted()
  const stem=file.name.replace(/\.[^.]*$/,'')||'image'
  const result=new File([best.blob],stem+'-'+best.size.width+'x'+best.size.height+'.'+extension(options.mime),{type:options.mime})
  return {file:result,...best.size,attempts,quality:best.quality,targetMet:targetMet(result.size,options.targetBytes),elapsedMs:performance.now()-start}
 }finally{canvas.width=canvas.height=0;if('close' in source)source.close()}
}
