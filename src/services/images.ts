import {detectCard,grayscale,warpPixels,type Quad} from './card-geometry'
import {enhancePixels,type ImageProfile} from './image-profiles'
export interface Crop {left:number;top:number;right:number;bottom:number}
export const noCrop:Crop={left:0,top:0,right:0,bottom:0}
export function checkImage(file:File) {
  if (!/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name) && !/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) throw new Error('format')
  if (!file.size || file.size>25*1024*1024) throw new Error('size')
}
export function imageFormat(bytes:Uint8Array){
 const ascii=(start:number,end:number)=>String.fromCharCode(...bytes.slice(start,end))
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'jpeg'
 if(bytes[0]===137&&ascii(1,4)==='PNG')return 'png'
 if(ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP')return 'webp'
 if(ascii(4,8)==='ftyp'&&/heic|heif|heix|hevc|hevx|mif1|msf1/.test(ascii(8,64)))return 'heif'
 throw new Error('format')
}
async function openImage(file:File){
 checkImage(file);const format=imageFormat(new Uint8Array(await file.slice(0,64).arrayBuffer()))
 let image:ImageBitmap|HTMLImageElement
 try{image=await decodeImage(file)}catch{throw new Error(format==='heif'?'heic-unavailable':'image')}
 if(!image.width||!image.height||image.width*image.height>48_000_000){if('close' in image)image.close();throw new Error('pixels')}
 return image
}
function raster(image:CanvasImageSource,w:number,h:number,limit:number){
 const canvas=document.createElement('canvas'),scale=Math.min(1,limit/Math.max(w,h))
 canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
 const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height)
 return canvas
}
export async function suggestCard(file:File){
 const image=await openImage(file)
 let canvas:HTMLCanvasElement|undefined
 try{canvas=raster(image,image.width,image.height,360);const ctx=canvas.getContext('2d')!;return detectCard(grayscale(ctx.getImageData(0,0,canvas.width,canvas.height).data),canvas.width,canvas.height)}
 finally{if(canvas)canvas.width=canvas.height=0;if('close' in image)image.close()}
}
export type ImageOptions={quad?:Quad;profile?:ImageProfile}
export async function processImage(file:File, rotation:number, crop:Crop, threshold:boolean, enhance:boolean,options:ImageOptions={}) {
  const image=await openImage(file)
  let sourceCanvas:HTMLCanvasElement|undefined,rectified:HTMLCanvasElement|undefined
  const profile=options.profile??'auto',max=enhance?(profile==='small'?2400:1900):1350
  try {
    let source:CanvasImageSource=image,sw=image.width*(1-(crop.left+crop.right)/100),sh=image.height*(1-(crop.top+crop.bottom)/100),sx=image.width*crop.left/100,sy=image.height*crop.top/100
    if(options.quad){
      sourceCanvas=raster(image,image.width,image.height,2400)
      const warped=warpPixels(sourceCanvas.getContext('2d')!.getImageData(0,0,sourceCanvas.width,sourceCanvas.height).data,sourceCanvas.width,sourceCanvas.height,options.quad,max)
      rectified=document.createElement('canvas');rectified.width=warped.width;rectified.height=warped.height
      const ctx=rectified.getContext('2d')!;ctx.putImageData(new ImageData(warped.data,warped.width,warped.height),0,0)
      source=rectified;sw=warped.width;sh=warped.height;sx=sy=0
    }
    if(sw<=0||sh<=0)throw new Error('geometry')
    const scale=Math.min(1,max/Math.max(sw,sh)),sideways=rotation%180!==0,canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round((sideways?sh:sw)*scale));canvas.height=Math.max(1,Math.round((sideways?sw:sh)*scale))
    const ctx=canvas.getContext('2d',{willReadFrequently:enhance})!
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(rotation*Math.PI/180)
    ctx.drawImage(source,sx,sy,sw,sh,-sw*scale/2,-sh*scale/2,sw*scale,sh*scale)
    if (enhance) {const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);enhancePixels(pixels.data,canvas.width,canvas.height,profile,threshold);ctx.putImageData(pixels,0,0)}
    return canvas
  } finally {if(sourceCanvas)sourceCanvas.width=sourceCanvas.height=0;if(rectified)rectified.width=rectified.height=0;if('close' in image)image.close()}
}
export const png=(canvas:HTMLCanvasElement)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Canvas encoding failed')),'image/png'))
async function decodeImage(file:File):Promise<ImageBitmap|HTMLImageElement> {
  try{return await createImageBitmap(file,{imageOrientation:'from-image'})}
  catch {
    const url=URL.createObjectURL(file)
    try {const image=new Image();await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('Image decoding failed'));image.src=url});return image}
    finally{URL.revokeObjectURL(url)}
  }
}
