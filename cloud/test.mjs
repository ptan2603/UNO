import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import app from './index.mjs'
import lib from '../engine.js'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
const env={DB:{prepare(sql){const q=db.prepare(sql);return {bind(...args){return {first:async()=>q.get(...args),run:async()=>({meta:q.run(...args)})}}}}}}
const call=async data=>(await app.fetch(new Request('https://example.org/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}),env)).json()
const first=await call({op:'create',name:'P0',avatar:6,frame:2,password:'abc'})
assert(first.packet,first.error)
const {code,key}=first.packet
const seats=[key]
const send=(n,op,extra={})=>call({op,code,key:seats[n],...extra})
assert((await call({op:'join',name:'A',code,password:'no'})).error)
for(let i=1;i<10;i++){
 const j=await call({op:'join',name:'P'+i,avatar:(6+i)%10,code,password:'abc'})
 seats.push(j.packet.key)
 assert.equal(j.packet.avatars[0],6);assert.equal(j.packet.frames[0],2)
 assert((await send(i,'ready',{rev:j.packet.rev})).packet.ready[i])
}
const {packet:lobby}=await send(0,'sync')
assert.deepEqual(lobby.avatars,[6,7,8,9,0,1,2,3,4,5])
const countdown=await send(0,'start',{rev:lobby.rev,rules:{seconds:0,rank:true,multi:true}})
assert(countdown.packet.starts&&!countdown.packet.state)
await new Promise(r=>setTimeout(r,3050))
const start=await send(0,'sync')
assert(start.packet.state)
const spec=await call({op:'watch',name:'Khách',code,password:'abc'})
assert.equal(spec.packet.state.hand.length,0)
assert(!(await send(0,'sync')).packet.state.hands)
await send(1,'chat',{text:'Xin chào'})
assert.equal((await send(0,'sync')).chat[0].text,'Xin chào')
assert((await send(1,'move',{rev:start.packet.rev,i:0})).error)
let d=start.packet
for(let i=0;i<700&&!d.state.done;i++){
 const u=d.state.uno,racing=u&&!u.called
 const n=racing?u.p:d.state.turn
 const current=(await send(n,'sync')).packet
 const move={rev:current.rev,...(racing?{i:-3,windowId:u.id}:lib.strategy(current.state))}
 const results=await Promise.all([send(n,'move',move),send(n,'move',move)])
 assert.equal(results.filter(r=>r.notice).length,1)
 d=results[0].packet
}
assert(d.state.done)
assert.deepEqual((await send(0,'resume')).packet.state.scores,d.state.scores)
assert((await send(1,'backRoom',{rev:d.rev})).error)
const returned=(await send(0,'backRoom',{rev:d.rev})).packet
assert(!returned.state&&returned.code===code&&returned.who.length===10&&returned.ready[0]&&!returned.ready[1])
console.log('Cloud OK: private room, 10 seats, spectator, chat, concurrent moves, finish, resume')

// Concurrent queue entries must agree on a single table and keep hands private.
const search=name=>call({op:'create',quick:true,name})
const matches=await Promise.all(['A','B','C','D'].map(search))
const table=matches[0].packet.code
assert(matches.every(x=>x.packet?.code===table))
assert.equal(new Set(matches.map(x=>x.packet.key)).size,4)
const syncSeat=async(packet,op='sync')=>call({op,rev:op==="fill"?packet.rev:undefined,code:packet.code,key:packet.key})
for(const {packet} of matches){
 const snap=(await syncSeat(packet)).packet
 assert.equal(snap.state.hand.length,7)
 assert(!snap.state.hands)
}
const alone=(await search('E')).packet
assert.notEqual(alone.code,table)
const grandQueue=(await call({op:'create',quick:true,queueMode:'grand',name:'Lan'})).packet
assert.notEqual(grandQueue.code,alone.code)
assert.equal(grandQueue.tableRules.mode,'grand')
assert.equal((await call({op:'create',quick:true,queueMode:'grand',name:'An'})).packet.code,grandQueue.code)
const firstPlayer=matches[0].packet
const quip=i=>call({op:'emoji',i,code:table,key:firstPlayer.key})
assert((await quip(53)).error)
assert((await quip(57)).error)
assert(!(await quip(54)).error)
assert((await syncSeat(alone,'fill')).error)
assert((await call({op:'join',code:alone.code,name:'F'})).error)
db.prepare("UPDATE rooms SET data=json_set(data,'$.queued',?) WHERE code=?").run(Date.now()-16000,alone.code)
assert.deepEqual((await syncSeat(alone,'fill')).packet.bots,[false,true])
assert((await syncSeat(alone,'leave')).left)
console.log('Quick match, isolation, opt-in bot, exit OK')
const street=await call({op:'create',street:true,name:'Test Street'})
assert.equal(street.packet.tableRules.mode,'street')
const pair=await call({op:'join',name:'Player B',code:street.packet.code})
const command=(p,op,extra={})=>call({op,emojiId:0,code:p.code,key:p.key,rev:p.rev,...extra})
assert((await command(pair.packet,'ready')).packet.ready[1])
const room={...(await syncSeat(street.packet)).packet,key:street.packet.key}
assert((await command(room,'start')).packet.starts)
await new Promise(resolve=>setTimeout(resolve,3100))
const host={...(await syncSeat(room)).packet,key:street.packet.key}
assert.equal(host.state.left,105)
assert(host.state.rules.free)
assert((await command(host,'emoji',{i:24,target:0})).error)
const egg=await command(host,'emoji',{i:24,target:1})
assert.equal(egg.icons.at(-1).target,1)
assert((await command(host,'emoji',{i:24,target:1})).error)
assert((await command(host,'move',{i:-1})).packet)
console.log('Street private room, free draw and targeted reaction OK')
