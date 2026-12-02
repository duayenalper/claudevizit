import {test,expect} from '@playwright/test'
import {PDFDocument,StandardFonts} from 'pdf-lib'
import {readFile,writeFile} from 'node:fs/promises'
import {unzipSync,strFromU8} from 'fflate'
test('P19 synthetic PDF to bank performance',async({page})=>{
 test.setTimeout(300000);const results=[]
 for(const count of [5,10,25,50]){
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);for(let i=0;i<count;i++)doc.addPage([300,200]).drawText('Synthetic question '+(i+1),{font,x:20,y:100,size:22});const bytes=Buffer.from(await doc.save())
 await page.goto('/claudevizit/?tool=education&lang=en');const start=performance.now();await page.getByLabel('Choose sources').setInputFiles({name:'synthetic.pdf',mimeType:'application/pdf',buffer:bytes});await expect(page.getByRole('button',{name:/synthetic.pdf/})).toBeVisible();const openMs=performance.now()-start
 await page.getByLabel('Page range').fill('all');const render=performance.now();await page.getByRole('button',{name:'Add selected full pages as questions'}).click();await expect(page.locator('.batch-list li')).toHaveCount(count,{timeout:180000});const renderMs=performance.now()-render
 await page.getByLabel('Material title').fill('Synthetic '+count);const pack=performance.now();await page.getByRole('button',{name:'Create Duayen PDF ZIP'}).click();await expect(page.getByRole('button',{name:'Download',exact:true})).toBeVisible();const packageMs=performance.now()-pack;const ev=page.waitForEvent('download');await page.getByRole('button',{name:'Download',exact:true}).click();const output=await readFile((await(await ev).path())!),zip=unzipSync(output);expect(JSON.parse(strFromU8(zip['manifest.json'])).questions).toHaveLength(count);results.push({count,inputBytes:bytes.length,outputBytes:output.length,openMs,renderMs,packageMs})
 }
 await writeFile(process.env.P19_BENCHMARK_OUTPUT??'education-benchmark.json',JSON.stringify(results,null,2))
})
