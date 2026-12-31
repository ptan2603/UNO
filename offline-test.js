const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {assets,page}=require('./network').pack(fs.readFileSync('Sac-Den-2.0.0.html','utf8'))
const handlers={},origin='https://example.org',stored=new Map()
const self={location:{origin},addEventListener(k,f){handlers[k]=f}}
const caches={
 async open(){return {async addAll(items){
  for(const {path} of items){assert(path==='/'||assets[path]);stored.set(path,path==='/'?page:assets[path])}
 }}},
 async match(key){return stored.get(key.url?new URL(key.url).pathname:key)}
}
vm.runInNewContext(Buffer.from(assets['/sw.js'].base64,'base64').toString(),{self,caches,URL,Request:class{constructor(path){this.path=path}},fetch:async()=>{throw Error('Offline')}})
function request(path,method='GET',mode='navigate'){
 let res
 handlers.fetch({request:{url:new URL(path,origin).href,method,mode},respondWith(p){res=p}})
 return res
}
async function test(){
 let done
 handlers.install({waitUntil(p){done=p}})
 await done
 assert.equal(await request('/?room=123ABC'),page)
 assert.equal(await request('/icon-192.png'),assets['/icon-192.png'])
 assert.equal(request('/game','POST'),undefined)
 assert.equal(request('/game'),undefined)
 assert.equal(request('https://other.example/'),undefined)
 assert.equal(stored.size,15)
 for(const path of Object.keys(assets).filter(p=>p.startsWith('/art/')))assert.equal(await request(path),assets[path])
 assert(![...stored.keys()].some(k=>k.includes('?')||k.includes('game')))
 console.log('Offline shell, scope and room exclusion OK')
}
test().catch(e=>{console.error(e);process.exitCode=1})
