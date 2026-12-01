import {describe,it,expect} from 'vitest'
import {editText,movePage,canAppend,combinedText,type DocumentPage} from '../src/services/document-session'
import {normalizePaperShadow} from '../src/services/document-filter'
import {fullQuad} from '../src/services/card-geometry'
const page=(id:string,edited:string):DocumentPage=>({id,source:new File(['x'],'a.png'),preview:new File(['x'],'a.png'),quad:fullQuad(),rotation:0,filter:'original',raw:'original',edited,status:'ready'})
describe('document session',()=>{
 it('normalizes nonuniform light paper conservatively',()=>{const w=240,h=100,pixels=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=120+Math.round(x*135/(w-1));pixels[i+3]=255}expect(normalizePaperShadow(pixels,w,h)).toBe(true);expect(pixels[0]).toBeGreaterThan(170);const uniform=new Uint8ClampedArray(w*h*4).fill(220);expect(normalizePaperShadow(uniform,w,h)).toBe(false)})
 it('keeps paragraph separators and raw strings',()=>{const value='a  b\nsecond\n\nthird';expect(editText(value,'spaces')).toBe('a b\nsecond\n\nthird');expect(editText(value,'join')).toBe('a  b second\n\nthird');expect(value).toBe('a  b\nsecond\n\nthird')})
 it('orders editable text without modifying source records',()=>{const pages=[page('a','first'),page('b','second')];expect(combinedText(movePage(pages,1,-1))).toBe('second\n\nfirst');expect(pages[0].raw).toBe('original');expect(pages[0].id).toBe('a')})
 it('bounds page count and aggregate bytes',()=>{expect(canAppend(Array.from({length:20},(_,i)=>page(String(i),'')),new File(['x'],'a.png'))).toBe(false);expect(canAppend([],new File(['x'],'a.png'))).toBe(true)})
})
