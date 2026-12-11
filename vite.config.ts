import { defineConfig } from 'vite'
import {resolve} from 'node:path'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
process.env.VITE_PUBLIC_URL ||= 'https://duayenalper.github.io/claudevizit/'
const base=process.env.VITE_DEPLOY_ROOT==='1'?'/':'/claudevizit/'
export default defineConfig({
  base,
  worker: {format:'es'},
  build: {rollupOptions:{input:{main:resolve('index.html'),cards:resolve('cards/index.html'),imagebatch:resolve('imagebatch/index.html'),docprep:resolve('docprep/index.html'),questionprep:resolve('questionprep/index.html')},output:{manualChunks(id){if(id.includes('/node_modules/pdf-lib/')||id.includes('/node_modules/@pdf-lib/'))return 'pdf-writer';if(id.includes('/node_modules/pdfjs-dist/'))return 'pdf-reader';if(id.includes('/node_modules/dexie/'))return 'storage';if(id.includes('/node_modules/zod/'))return 'validation';if(id.includes('/node_modules/libphonenumber-js/'))return 'phone'}}}},
  plugins: [react(), tailwind(), VitePWA({
    registerType: 'prompt',
    strategies: 'injectManifest', srcDir: 'src', filename: 'sw.ts',
    includeAssets: ['icons/apple.png','icons/logo.svg'],
    manifest: {
      // Keep the installed app identity when the project URL changes on the same origin.
      id: base==='/'?'/':'/kartvizit/', name: 'Duayen Tools', short_name: 'Duayen Tools', description: 'Local-first Productivity Suite — digital cards, images, PDFs and question banks.', lang: 'tr',
      start_url: base, scope: base, display: 'standalone',
      share_target:{action:base+'share-target/',method:'POST',enctype:'multipart/form-data',params:{title:'title',text:'text',url:'url',files:[{name:'files',accept:['image/jpeg','image/png','image/webp','image/heic','image/heif','.heic','.heif','text/vcard','text/x-vcard','text/csv','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/json','text/plain','.vcf','.csv','.xlsx','.json','.cvault','.txt']}]}},
      theme_color: '#fcfbfd', background_color: '#fcfbfd',
      icons: [
        {src:'icons/192.png', sizes:'192x192', type:'image/png'},
        {src:'icons/512.png', sizes:'512x512', type:'image/png'},
        {src:'icons/maskable.png', sizes:'512x512', type:'image/png', purpose:'maskable'},
      ],
    },
    injectManifest: { globPatterns: ['**/*.{js,css,html,png,webmanifest,txt,woff2}'], globIgnores: ['ocr/**','pdf-assets/**','**/pdf-writer-*.js','**/pdf-reader-*.js'] },
  })],
})
