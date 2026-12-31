import fs from 'node:fs'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {gzipSync} from 'node:zlib'
import app from './index.mjs'
import guard from '../guard.js'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
const env={DB:{prepare(sql){const st=db.prepare(sql);return {bind(...args){return {first:async()=>st.get(...args),run:async()=>({meta:st.run(...args)})}}}}}}
const req=(path,opts={})=>app.fetch(new Request('https://example.org'+path,opts),env)
const post=async (data,headers={})=>(await req('/game',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)})).json()
const html=await req('/')
const source=await html.text()
assert(source.includes('<title>Sắc Đèn • Tết Đoàn Viên</title>'))
let bytes=gzipSync(source).length
const files=[...new Set(source.match(/\/art\/[a-z0-9]+\.(?:webp|woff|mp3)/g))]
// Scenery, fallback portraits, animated heads and costumes, font and Tết soundtrack.
assert.equal(files.length,11)
for(const url of ['/',...files]){
 const a=await req(url)
 const tag=a.headers.get('etag')
 assert(tag)
 assert.equal((await req(url,{headers:{'If-None-Match':tag}})).status,304)
 if(url!=='/'){
  assert.match(a.headers.get('cache-control'),/immutable/)
  const buf=Buffer.from(await a.arrayBuffer())
  if(url.endsWith('.mp3'))assert.equal(a.headers.get('content-type'),'audio/mpeg')
  else assert.equal(buf.toString('ascii',0,4),url.endsWith('.woff')?'wOFF':'RIFF')
  bytes+=buf.length
 }
}
console.log({rawHTML:Buffer.byteLength(source),gzipHTML:gzipSync(source).length,assets:files.length,totalWithGzip:bytes})
for(const cmd of [null,{},[],{op:'unknown'},{op:'join',name:'A'.repeat(5000)}])assert((await post(cmd)).error)
assert((await post({op:'create',name:'Test'},{'Sec-Fetch-Site':'cross-site'})).error)
for(let i=0;i<3;i++)assert(guard.allowRequest('test',3,1000,0))
assert(!guard.allowRequest('test',3,1000,999))
assert(guard.allowRequest('test',3,1000,1000))
const host=(await post({op:'create',name:'An'})).packet
const {code,key}=host
const peer=(await post({op:'join',name:'Bình',code})).packet
const compact={code,key,rev:peer.rev,compact:1,chatId:0,emojiId:0,audience:0}
const idle=await post({...compact,op:'sync'})
assert.deepEqual(idle,{})
console.log('sync bytes',{ordinary:JSON.stringify(await post({...compact,compact:0,op:'sync'})).length,compact:JSON.stringify(idle).length})
for(const op of ['remove','transfer','rules','lock','bot','manage','start'])assert((await post({...compact,op,key:peer.key,i:0})).error)
await post({...compact,op:'chat',text:'Xin chào'})
assert((await post({...compact,op:'chat',text:'Xin chào'})).error)
const chat=await post({...compact,op:'sync',key:peer.key})
assert.equal(chat.newChat.length,1)
assert(!chat.chat)
const spec=(await post({op:'watch',code,name:'Khách'})).packet
const observer=await post({...compact,key:spec.key,op:'sync'})
assert(!observer.chat&&!observer.newChat)
assert((await post({...compact,op:'ready',key:spec.key})).error)
db.prepare('UPDATE rooms SET expires=0 WHERE code=?').run(code)
assert((await post({...compact,op:'resume'})).fatal)
const rooms=await Promise.all(Array.from({length:25},async(_,i)=>{
 const h=(await post({op:'create',name:'Chủ '+i})).packet
 const guest=(await post({op:'join',code:h.code,name:'Khách '+i})).packet
 assert.equal(guest.who[0],'Chủ '+i)
 const update=(await post({op:'ready',code:h.code,key:guest.key,rev:guest.rev})).packet
 assert(update.ready[1])
 const result=await post({op:'sync',key:h.key,code:h.code})
 assert.deepEqual(result.packet.who,['Chủ '+i,'Khách '+i])
 return h
}))
assert.equal(db.prepare('SELECT COUNT(*) n FROM rooms').get().n,25)
assert((await post({op:'sync',key:rooms[0].key,code:rooms[1].code})).fatal)
console.log('Cache, roles, chat, rate limits, expiry and 25 independent rooms OK')
const manifest=await (await req('/manifest.webmanifest')).json()
assert.equal(manifest.display,'standalone')
for(const icon of manifest.icons){
 const data=Buffer.from(await (await req(icon.src)).arrayBuffer())
 assert.equal(data.readUInt32BE(16)+'x'+data.readUInt32BE(20),icon.sizes)
}
const sw=await req('/sw.js')
assert.match(sw.headers.get('content-type'),/javascript/)
const swCode=await sw.text()
new Function(swCode)
assert(!swCode.includes('/game')&&files.every(f=>swCode.includes(f)))
