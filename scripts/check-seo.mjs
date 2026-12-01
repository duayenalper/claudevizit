import {readFile,stat} from 'node:fs/promises'
import assert from 'node:assert/strict'
const base='https://duayenalper.github.io/claudevizit/'
const sitemap=await readFile('dist/sitemap.xml','utf8')
const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
assert.equal(urls.length,41);assert.equal(new Set(urls).size,41)
const descriptions=new Set()
for(const url of urls){
 assert.ok(url.startsWith(base))
 const file='dist/'+url.slice(base.length)+'index.html',html=await readFile(file,'utf8')
 assert.ok(html.includes('rel="canonical" href="'+url+'"'))
 if(url===base)continue
 const description=html.match(/name="description" content="([^"]+)"/)?.[1]
 assert.ok(description&&!descriptions.has(description));descriptions.add(description)
 const alternates=[...html.matchAll(/hreflang="(tr|en)" href="([^"]+)"/g)]
 assert.equal(alternates.length,2)
 for(const [,lang,other] of alternates){assert.ok(urls.includes(other));const page=await readFile('dist/'+other.slice(base.length)+'index.html','utf8');assert.ok(page.includes('lang="'+lang+'"'));assert.ok(page.includes('href="'+url+'"'))}
 const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1]??'null')
 assert.equal(schema['@type'],'WebApplication');assert.equal(schema.url,base)
 for(const [,path] of html.matchAll(/(?:href|src)="\/claudevizit\/([^"?#]*)(?:\?[^"]*)?"/g)){const local='dist/'+path;assert.ok((await stat(path.endsWith('/')||!path?local+'index.html':local)).isFile())}
 const image=html.match(/property="og:image" content="([^"]+)"/)?.[1];assert.ok(image?.startsWith(base));assert.ok((await stat('dist/'+image.slice(base.length))).isFile())
}
assert.ok((await readFile('dist/robots.txt','utf8')).includes(base+'sitemap.xml'))
console.log('SEO: 41 canonical URLs, 40 unique descriptions, reciprocal languages and internal links verified')
