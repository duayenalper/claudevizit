import jsQR from 'jsqr'
import {checkImage} from './images'
export function decodePixels(data:Uint8ClampedArray,width:number,height:number){return jsQR(data,width,height,{inversionAttempts:'attemptBoth'})?.data}
export function decodeFrame(image:CanvasImageSource,width:number,height:number,max=1280){
 const scale=Math.min(1,max/Math.max(width,height)),canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale))
 try{const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);return decodePixels(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height)}
 finally{canvas.width=canvas.height=0}
}
export async function decodeQrFile(file:File){
 checkImage(file)
 if(!/\.(jpeg|jpg|png|webp)$/i.test(file.name)&&!/^image\/(jpeg|png|webp)$/.test(file.type))throw new Error('format')
 const url=URL.createObjectURL(file)
 try{const image=new Image();await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('image'));image.src=url})
 if(image.naturalWidth*image.naturalHeight>48_000_000)throw new Error('size')
 return decodeFrame(image,image.naturalWidth,image.naturalHeight,1800)??decodeFrame(image,image.naturalWidth,image.naturalHeight,1000)
 }finally{URL.revokeObjectURL(url)}
}
