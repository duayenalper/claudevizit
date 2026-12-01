// Coordinates are normalized to the EXIF-oriented source image, not the viewport.
export type Point={x:number;y:number}
export type Quad=[Point,Point,Point,Point]
export const fullQuad=():Quad=>[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}]
const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)
export const quadArea=(q:Quad)=>Math.abs(q.reduce((n,p,i)=>n+p.x*q[(i+1)%4].y-p.y*q[(i+1)%4].x,0))/2
export function validQuad(q:Quad){return q.length===4&&q.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)&&quadArea(q)>.015&&q.every((p,i)=>cross(p,q[(i+1)%4],q[(i+2)%4])>.0005)}
const distance=(a:Point,b:Point,w:number,h:number)=>Math.hypot((a.x-b.x)*w,(a.y-b.y)*h)
export function outputDimensions(q:Quad,w:number,h:number,max=1900){
 if(!validQuad(q)||w<1||h<1)throw new Error('geometry')
 const width=Math.max(distance(q[0],q[1],w,h),distance(q[3],q[2],w,h)),height=Math.max(distance(q[0],q[3],w,h),distance(q[1],q[2],w,h))
 if(Math.max(width/height,height/width)>8)throw new Error('geometry')
 const scale=Math.min(1,max/Math.max(width,height))
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))}
}
// Projective transform from unit-square output to four normalized source corners.
export function projective(q:Quad){
 if(!validQuad(q))throw new Error('geometry')
 const [a,b,c,d]=q,dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y
 const det=dx1*dy2-dx2*dy1
 if(Math.abs(det)<1e-9)throw new Error('geometry')
 const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det
 if([1,1+g,1+h,1+g+h].some(v=>v<=.05))throw new Error('geometry')
 const A=b.x-a.x+g*b.x,B=d.x-a.x+h*d.x,D=b.y-a.y+g*b.y,E=d.y-a.y+h*d.y
 return (u:number,v:number):Point=>{const den=1+g*u+h*v;return{x:(A*u+B*v+a.x)/den,y:(D*u+E*v+a.y)/den}}
}
export function warpPixels(src:Uint8ClampedArray,w:number,h:number,q:Quad,max=1900){
 const size=outputDimensions(q,w,h,max),map=projective(q),data=new Uint8ClampedArray(size.width*size.height*4)
 for(let y=0;y<size.height;y++)for(let x=0;x<size.width;x++){
  const p=map(x/Math.max(1,size.width-1),y/Math.max(1,size.height-1)),sx=Math.max(0,Math.min(w-1,p.x*(w-1))),sy=Math.max(0,Math.min(h-1,p.y*(h-1))),ix=Math.floor(sx),iy=Math.floor(sy),u=sx-ix,v=sy-iy
  const a=(iy*w+ix)*4,b=(iy*w+Math.min(w-1,ix+1))*4,c=(Math.min(h-1,iy+1)*w+ix)*4,d=(Math.min(h-1,iy+1)*w+Math.min(w-1,ix+1))*4,o=(y*size.width+x)*4
  for(let k=0;k<3;k++)data[o+k]=(src[a+k]*(1-u)+src[b+k]*u)*(1-v)+(src[c+k]*(1-u)+src[d+k]*u)*v
  data[o+3]=255
 }
 return {...size,data}
}
export function grayscale(data:Uint8ClampedArray){const gray=new Uint8Array(data.length/4);for(let i=0;i<gray.length;i++)gray[i]=Math.round(data[i*4]*.299+data[i*4+1]*.587+data[i*4+2]*.114);return gray}
function otsu(gray:Uint8Array){const hist=new Uint32Array(256);let sum=0;for(const g of gray){hist[g]++;sum+=g}let left=0,weight=0,best=0,threshold=128;for(let t=0;t<255;t++){weight+=hist[t];left+=t*hist[t];if(!weight||weight===gray.length)continue;const diff=left/weight-(sum-left)/(gray.length-weight),score=weight*(gray.length-weight)*diff*diff;if(score>best){best=score;threshold=t}}return threshold}
// Conservative segmentation: two polarities, large connected components, reject border-touching and
// ambiguous candidates. The result is a suggestion, never an automatic destructive crop.
export function detectCard(gray:Uint8Array,w:number,h:number):Quad|undefined{
 if(w<16||h<16||w*h!==gray.length||w*h>200000)return
 const threshold=otsu(gray),candidates:{quad:Quad;score:number}[]=[]
 for(const bright of [true,false]){
  const seen=new Uint8Array(gray.length),queue=new Int32Array(gray.length)
  const matches=(i:number)=>bright?gray[i]>threshold:gray[i]<=threshold
  for(let start=0;start<gray.length;start++){
   if(seen[start]||!matches(start))continue
   let head=0,tail=1,border=false,minSum=Infinity,maxSum=-Infinity,minDiff=Infinity,maxDiff=-Infinity
   queue[0]=start;seen[start]=1
   let tl:Point={x:0,y:0},tr=tl,br=tl,bl=tl
   while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w),sum=x+y,diff=x-y,p={x:x/(w-1),y:y/(h-1)}
    if(x<=1||x>=w-2||y<=1||y>=h-2)border=true
    if(sum<minSum){minSum=sum;tl=p}if(sum>maxSum){maxSum=sum;br=p}if(diff>maxDiff){maxDiff=diff;tr=p}if(diff<minDiff){minDiff=diff;bl=p}
    for(const n of [x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1])if(n>=0&&!seen[n]&&matches(n)){seen[n]=1;queue[tail++]=n}
   }
   if(border||tail<gray.length*.07||tail>gray.length*.92)continue
   const q:Quad=[tl,tr,br,bl];if(!validQuad(q))continue
   const area=quadArea(q),fill=tail/gray.length/area
   if(area<.08||area>.92||fill<.68||fill>1.15)continue
   try{outputDimensions(q,w,h)}catch{continue}
   const cx=q.reduce((n,p)=>n+p.x,0)/4,cy=q.reduce((n,p)=>n+p.y,0)/4
   const padded=q.map(p=>({x:Math.max(0,Math.min(1,cx+(p.x-cx)*1.025)),y:Math.max(0,Math.min(1,cy+(p.y-cy)*1.025))})) as Quad
   if(validQuad(padded))candidates.push({quad:padded,score:area*Math.min(fill,1)})
  }
 }
 candidates.sort((a,b)=>b.score-a.score)
 if(candidates.length>1&&candidates[1].score>candidates[0].score*.68)return
 return candidates[0]?.quad
}
