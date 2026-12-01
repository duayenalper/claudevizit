import {cp,mkdir,readFile,readdir,writeFile,rm} from 'node:fs/promises'
const version=JSON.parse(await readFile('node_modules/pdfjs-dist/package.json','utf8')).version
const root='public/pdf-assets/'+version
await rm('public/pdf-assets',{recursive:true,force:true})
await mkdir(root,{recursive:true})
await cp('node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs',root+'/pdf.worker.min.mjs')
for(const folder of ['cmaps','standard_fonts','wasm','iccs'])await cp('node_modules/pdfjs-dist/'+folder,root+'/'+folder,{recursive:true})
const files=['pdf.worker.min.mjs']
for(const folder of ['cmaps','standard_fonts','wasm','iccs'])for(const name of await readdir(root+'/'+folder))files.push(folder+'/'+name)
await writeFile(root+'/manifest.json',JSON.stringify(files))
