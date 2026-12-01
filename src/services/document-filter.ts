import {grayscale} from './card-geometry'
// Estimate paper illumination from bright pixels in a bounded coarse grid.
// Only apply when light paper has clearly nonuniform illumination; otherwise preserve pixels.
export function normalizePaperShadow(data:Uint8ClampedArray,w:number,h:number){
 const gray=grayscale(data),cols=Math.max(2,Math.min(12,Math.ceil(w/180))),rows=Math.max(2,Math.min(12,Math.ceil(h/180))),background=new Float32Array(cols*rows)
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const hist=new Uint32Array(256);let count=0
  for(let py=Math.floor(y*h/rows);py<Math.floor((y+1)*h/rows);py+=3)for(let px=Math.floor(x*w/cols);px<Math.floor((x+1)*w/cols);px+=3){hist[gray[py*w+px]]++;count++}
  let n=0;for(let v=255;v>=0;v--){n+=hist[v];if(n>=Math.max(1,count*.15)){background[y*cols+x]=v;break}}
 }
 const min=Math.min(...background),max=Math.max(...background)
 if(min<70||max<200||max-min<40)return false
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const gx=Math.max(0,Math.min(cols-1,(x+.5)*cols/w-.5)),gy=Math.max(0,Math.min(rows-1,(y+.5)*rows/h-.5)),ix=Math.floor(gx),iy=Math.floor(gy),u=gx-ix,v=gy-iy
  const a=background[iy*cols+ix],b=background[iy*cols+Math.min(cols-1,ix+1)],c=background[Math.min(rows-1,iy+1)*cols+ix],d=background[Math.min(rows-1,iy+1)*cols+Math.min(cols-1,ix+1)]
  const paper=(a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v
  const i=(y*w+x)*4,value=Math.min(255,gray[y*w+x]*255/Math.max(70,paper))
  data[i]=data[i+1]=data[i+2]=value
 }
 return true
}
