/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import {receiveShare,listIncoming} from './services/incoming-share'
import { CacheFirst } from 'workbox-strategies'

declare const self: ServiceWorkerGlobalScope & {__WB_MANIFEST:Array<{url:string;revision:string|null}>}
const sharePath=new URL('share-target/',self.registration.scope).href
registerRoute(({request,url})=>request.method==='POST'&&url.href===sharePath,async({request})=>{
 const response=await receiveShare(request,self.registration.scope)
 const clients=await self.clients.matchAll({type:'window'})
 for(const client of clients)client.postMessage({type:'INCOMING_READY'})
 return response
},'POST')
precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()
const appShell=new URL('index.html',self.registration.scope).pathname
const ocrPath=new URL('ocr/',self.registration.scope).pathname
registerRoute(new NavigationRoute(createHandlerBoundToURL(appShell),{allowlist:[new RegExp("^"+appShell.replace(/index\.html$/,"")+"(?:index[.]html)?(?:\\?.*)?$")]}))
registerRoute(({url})=>url.origin===self.location.origin && url.pathname.startsWith(ocrPath),new CacheFirst({cacheName:'kartvizit-ocr-v1'}))
const pdfPath=new URL('pdf-assets/',self.registration.scope).pathname
const assetsPath=new URL('assets/',self.registration.scope).pathname
registerRoute(({url})=>url.origin===self.location.origin&&(url.pathname.startsWith(pdfPath)||(url.pathname.startsWith(assetsPath)&&/^pdf-(reader|writer)-[\w-]+\.js$/.test(url.pathname.slice(assetsPath.length)))),new CacheFirst({cacheName:'claudevizit-pdf-runtime-v1',matchOptions:{ignoreVary:true}}))
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING') void self.skipWaiting()})
self.addEventListener('activate',event=>event.waitUntil(Promise.all([self.clients.claim(),listIncoming().catch(()=>[])])))
