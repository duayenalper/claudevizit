import 'fake-indexeddb/auto'
import {describe,it,expect} from 'vitest'
import {detectCard,fullQuad,validQuad,projective,warpPixels,outputDimensions,type Quad} from '../src/services/card-geometry'
import {enhancePixels} from '../src/services/image-profiles'
import {imageFormat,checkImage} from '../src/services/images'
import {BusinessCardParser} from '../src/services/parser'
const w=180,h=120
function rectangular(bg:number,fg:number,second=false){const pixels=new Uint8Array(w*h).fill(bg);for(let y=25;y<95;y++)for(let x=25;x<155;x++){if(second&&x>80&&x<100)continue;pixels[y*w+x]=fg}return pixels}
describe('P10 card geometry',()=>{
 it.each([[35,235],[235,35]])('detects both polarities %i %i',(bg,fg)=>{const q=detectCard(rectangular(bg,fg),w,h)!;expect(validQuad(q)).toBe(true);expect(q[0].x).toBeCloseTo(25/179,1);expect(q[2].y).toBeCloseTo(94/119,1)})
 it('rejects uniform and ambiguous or clipped cards',()=>{expect(detectCard(new Uint8Array(w*h).fill(100),w,h)).toBeUndefined();expect(detectCard(rectangular(10,240,true),w,h)).toBeUndefined();const p=rectangular(5,255);for(let x=25;x<155;x++)for(let y=0;y<25;y++)p[y*w+x]=255;expect(detectCard(p,w,h)).toBeUndefined()})
 it('validates projective quadrilateral and corners',()=>{const q:Quad=[{x:.1,y:.2},{x:.9,y:.1},{x:.8,y:.9},{x:.2,y:.8}];const m=projective(q);expect(m(0,0)).toEqual(q[0]);expect(m(1,1).x).toBeCloseTo(q[2].x,8);expect(m(1,1).y).toBeCloseTo(q[2].y,8);expect(outputDimensions(q,4000,2000,1900).width).toBeLessThanOrEqual(1900);expect(validQuad([q[0],q[2],q[1],q[3]])).toBe(false)})
 it('identity warp preserves pixel positions and bounds output',()=>{const source=new Uint8ClampedArray(4*3*4);for(let i=0;i<12;i++){source[i*4]=i*10;source[i*4+3]=255}const warped=warpPixels(source,4,3,fullQuad());expect(warped.data).toEqual(source);expect(warped.width).toBe(4);expect(warped.height).toBe(3)})
})
describe('P10 image profiles and types',()=>{
 it('original unchanged and stretch increases contrast',()=>{const d=new Uint8ClampedArray(20*20*4);for(let i=0;i<400;i++){d.fill(i<200?160:190,i*4,i*4+3);d[i*4+3]=255}const original=d.slice();enhancePixels(d,20,20,'original',false);expect(d).toEqual(original);enhancePixels(d,20,20,'contrast',false);expect(d[0]).toBeLessThan(20);expect(d.at(-4)).toBeGreaterThan(220)})
 it('dark profile inverts and preserves alpha',()=>{const d=new Uint8ClampedArray([10,10,10,255,240,240,240,255]);enhancePixels(d,2,1,'dark',false);expect(d[0]).toBeGreaterThan(d[4]);expect(d[3]).toBe(255)})
 it('checks real format signatures, rejects corrupt headers and size',()=>{expect(imageFormat(new Uint8Array([255,216,255]))).toBe('jpeg');expect(imageFormat(new Uint8Array([137,80,78,71]))).toBe('png');expect(imageFormat(new TextEncoder().encode('RIFF1234WEBP'))).toBe('webp');expect(imageFormat(new TextEncoder().encode('0000ftypmif1heic'))).toBe('heif');expect(()=>imageFormat(new TextEncoder().encode('not image'))).toThrow();expect(()=>checkImage(new File([],'empty.png'))).toThrow('size')})
})
it('P10 parser preserves mixed labelled channels and extension without guessing',()=>{
 const parser=new BusinessCardParser(),text='Ad Soyad: Çağrı Işık\nŞirket: Example Technology\nTitle: Head of Sales\nT: +12025550142 ext 123 | E: a@example.test\nW: www.example.com\nM: +442079460958'
 const c=parser.parse({text,confidence:90,lines:[]});expect(c).toMatchObject({fullName:'Çağrı Işık',company:'Example Technology',jobTitle:'Head of Sales',emailAddresses:['a@example.test'],websites:['www.example.com']});expect(c.phoneNumbers).toEqual([{number:'+12025550142 ext 123',kind:'work'},{number:'+442079460958',kind:'mobile'}]);expect(c.rawOcrText).toBe(text)
})

it('P10 detects a trapezoid with bounded corner error and preserves portrait geometry',()=>{
 const pixels=new Uint8Array(w*h).fill(40)
 for(let y=20;y<=100;y++){const f=(y-20)/80,left=Math.round(24+f*16),right=Math.round(155-f*15);for(let x=left;x<=right;x++)pixels[y*w+x]=230}
 const q=detectCard(pixels,w,h)!;expect(validQuad(q)).toBe(true)
 const expected=[[24/179,20/119],[155/179,20/119],[140/179,100/119],[40/179,100/119]]
 const error=q.map((p,i)=>Math.hypot(p.x-expected[i][0],p.y-expected[i][1]))
 expect(Math.max(...error)).toBeLessThan(.04)
 const dims=outputDimensions(fullQuad(),700,1250,1900);expect(dims.height).toBeGreaterThan(dims.width)
 process.stdout.write('P10 trapezoid max normalized error '+Math.max(...error).toFixed(4)+'\n')
})
