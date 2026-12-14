const { readFileSync, existsSync } = require('node:fs')
const vm = require('node:vm'), assert = require('node:assert/strict')
const scope = 'https://example.com/em-life/', handlers = {}, storage = new Map([['another-app-cache',new Map()],['em-life-v2',new Map()]])
const cache = (name) => {
 if(!storage.has(name)) storage.set(name,new Map())
 const bucket=storage.get(name)
 return {
  addAll: async rs => { for(const r of rs) {const p=new URL(r.url).pathname.replace('/em-life/',''); assert(existsSync('dist/'+p),p); bucket.set(r.url,readFileSync('dist/'+p));} },
  match: async r => bucket.get(typeof r==='string'?r:r.url),
 }
}
let online = false
const self={registration:{scope}, clients:{claim:async()=>{}}, skipWaiting:async()=>{}, addEventListener:(k,f)=>handlers[k]=f}
vm.runInNewContext(readFileSync('dist/sw.js','utf8'),{self,URL,Request,Response,caches:{open:async n=>cache(n),keys:async()=>[...storage.keys()],delete:async n=>storage.delete(n)},fetch:async()=>{if(!online) throw Error('offline'); return new Response('current server version')}})
const run=(kind, request)=>{let answer; handlers[kind]({request,waitUntil:x=>answer=x,respondWith:x=>answer=x});return answer}
;(async()=>{
 const {id}=JSON.parse(readFileSync('dist/version.json','utf8'));
 assert.equal(self.EM_LIFE_RELEASE.id,id)
 await run('install');await run('activate')
 assert(storage.has('another-app-cache'));assert(!storage.has('em-life-v2'))
 const doc=await run('fetch',{url:scope,method:'GET',mode:'navigate'})
 assert.match(doc.toString(),new RegExp(id))
 const links=[...doc.toString().matchAll(/(?:href|src)="(\.\/assets\/[^"]+)"/g)]
 assert.equal(links.length,2)
 for(const [,link] of links) assert(await run('fetch',{url:new URL(link,scope).href,method:'GET',mode:'cors'}))
 assert.equal(run('fetch',{url:scope+'version.json',method:'GET',mode:'cors'}),undefined)
 assert.equal(run('fetch',{url:'https://example.com/another-app/',method:'GET',mode:'navigate'}),undefined)
 online=true;assert.equal(await (await run('fetch',{url:scope,method:'GET',mode:'navigate'})).text(),'current server version')
 console.log('PASS: first-install offline shell / JS / CSS, network-first navigation, unrelated cache preserved, version bypass')
})().catch(e=>{console.error(e);process.exitCode=1})
