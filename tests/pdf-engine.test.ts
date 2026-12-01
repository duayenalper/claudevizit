import {describe,it,expect} from 'vitest'
import {PDFDocument,degrees,StandardFonts} from 'pdf-lib'
import {copyPdfPages,parsePages,placement,validatePdf,type PageRef,type PdfSource} from '../src/services/pdf-engine'
const signal=new AbortController().signal
async function fixture(){const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);for(const [w,h,angle] of [[595,842,0],[612,792,90],[420,595,0]]){const p=doc.addPage([w,h]);p.setRotation(degrees(angle));p.drawText('Synthetic '+w,{font,x:20,y:40})}return new File([new Uint8Array(await doc.save())],'fixture.pdf',{type:'application/pdf'})}
describe('P15 PDF engine',()=>{
 it('parses ordered one-based selections, rejects overlap and invalid bounds',()=>{expect(parsePages('3, 1-2',3)).toEqual([2,0,1]);expect(parsePages('odd',5)).toEqual([0,2,4]);expect(parsePages('even',5)).toEqual([1,3]);for(const x of ['','0','-1','1-4','3-1','1,1','1-2,2','1.5'])expect(()=>parsePages(x,3)).toThrow()})
 it('fits without stretching and honors margins',()=>{const p=placement(1920,1080,{size:'A4',orientation:'portrait',margin:20,quality:.8});expect(p.height).toBeGreaterThan(p.width);expect(p.drawWidth/p.drawHeight).toBeCloseTo(1920/1080);expect(p.x).toBeGreaterThanOrEqual(20);expect(p.y).toBeGreaterThanOrEqual(20)})
 it('rejects non-PDF and cancelled inputs',async()=>{await expect(validatePdf(new File(['not a pdf'],'a.pdf'))).rejects.toThrow();const c=new AbortController();c.abort();await expect(validatePdf(await fixture(),c.signal)).rejects.toThrow()})
 it('copies pages preserving sizes, order, rotation, duplicates and source',async()=>{const file=await fixture(),original=await file.arrayBuffer(),source:PdfSource={file,count:3};const refs:PageRef[]=[{source,index:2,rotation:90,id:'a'},{source,index:1,rotation:90,id:'b'},{source,index:2,rotation:0,id:'c'}];const output=await copyPdfPages(refs,signal);const doc=await PDFDocument.load(await output.arrayBuffer());expect(doc.getPageCount()).toBe(3);expect(doc.getPages().map(p=>[p.getWidth(),p.getHeight(),p.getRotation().angle])).toEqual([[420,595,90],[612,792,180],[420,595,0]]);expect(await file.arrayBuffer()).toEqual(original)})
 it('does not return an empty output',async()=>{await expect(copyPdfPages([],signal)).rejects.toThrow()})
})
it('explicit page copy drops interactive form annotations without changing the source',async()=>{
 const src=await PDFDocument.create(),p=src.addPage([400,500]),form=src.getForm(),field=form.createTextField('synthetic');field.setText('Example');field.addToPage(p,{x:20,y:20,width:160,height:40})
 const file=new File([new Uint8Array(await src.save())],'form.pdf',{type:'application/pdf'}),source={file,count:1}
 const out=await copyPdfPages([{source,index:0,rotation:0,id:'form'}],signal),reopened=await PDFDocument.load(await out.arrayBuffer())
 expect(reopened.getPageCount()).toBe(1);expect(reopened.getForm().getFields()).toHaveLength(0)
 expect((await PDFDocument.load(await file.arrayBuffer())).getForm().getFields()).toHaveLength(1)
})
it('rejects a selection exceeding the 100-page contract',async()=>{const source={file:await fixture(),count:3};await expect(copyPdfPages(Array.from({length:101},(_,i)=>({source,index:0,rotation:0,id:String(i)})),signal)).rejects.toThrow('pdf-pages')})
