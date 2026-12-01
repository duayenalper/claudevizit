import {grayscale} from './card-geometry'
export type ImageProfile='auto'|'original'|'contrast'|'small'|'dark'
export function enhancePixels(data:Uint8ClampedArray,w:number,h:number,profile:ImageProfile,threshold:boolean){
 if(profile==='original'&&!threshold)return
 const gray=grayscale(data),hist=new Uint32Array(256)
 // Ignore the outer 4% after a suggested crop when estimating contrast; padding/table
 // pixels should not dominate the range of the actual card. Never remove pixels.
 const marginX=w>=50?Math.floor(w*.04):0,marginY=h>=50?Math.floor(h*.04):0
 let samples=0
 for(let y=marginY;y<h-marginY;y++)for(let x=marginX;x<w-marginX;x++){hist[gray[y*w+x]]++;samples++}
 const quantile=(ratio:number)=>{let count=0;for(let i=0;i<256;i++){count+=hist[i];if(count>=samples*ratio)return i}return 255}
 const low=quantile(.01),high=quantile(.99),median=quantile(.5)
 // The default matches the existing mild grayscale pipeline on ordinary photos.
 const stretch=profile==='contrast'||profile==='dark'
 const invert=profile==='dark'||(profile==='contrast'&&median<100)
 const span=Math.max(32,high-low)
 for(let i=0;i<gray.length;i++){
  const y=Math.floor(i/w),v=y>0&&y<h-1?(gray[i]*6+gray[i-w]+gray[i+w])/8:gray[i]
  let value=stretch?Math.max(0,Math.min(255,(v-low)*255/span)):128+(v-128)*1.1
  if(invert)value=255-value
  if(threshold)value=value>155?255:0
  data[i*4]=data[i*4+1]=data[i*4+2]=value
 }
}
