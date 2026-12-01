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
export async function openImage(file:File){
 checkImage(file);const format=imageFormat(new Uint8Array(await file.slice(0,64).arrayBuffer()))
 let image:ImageBitmap|HTMLImageElement
 try{image=await decodeImage(file)}catch{throw new Error(format==='heif'?'heic-unavailable':'image')}
 if(!image.width||!image.height||image.width*image.height>48_000_000){if('close' in image)image.close();throw new Error('pixels')}
 return image
}
export async function decodeImage(file:File):Promise<ImageBitmap|HTMLImageElement> {
  try{return await createImageBitmap(file,{imageOrientation:'from-image'})}
  catch {
    const url=URL.createObjectURL(file)
    try {const image=new Image();await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('Image decoding failed'));image.src=url});return image}
    finally{URL.revokeObjectURL(url)}
  }
}
