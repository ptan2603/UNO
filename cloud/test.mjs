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
for(let i=1;i<8;i++){
 const j=await call({op:'join',name:'P'+i,code,password:'abc'})
 seats.push(j.packet.key)
 assert.equal(j.packet.avatars[0],6);assert.equal(j.packet.frames[0],2)
 assert((await send(i,'ready',{rev:j.packet.rev})).packet.ready[i])
}
const {packet:lobby}=await send(0,'sync')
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
 const n=d.state.turn
 const current=(await send(n,'sync')).packet
 const move={rev:current.rev,...lib.strategy(current.state)}
 const results=await Promise.all([send(n,'move',move),send(n,'move',move)])
 assert.equal(results.filter(r=>r.notice).length,1)
 d=results[0].packet
}
assert(d.state.done)
assert.deepEqual((await send(0,'resume')).packet.state.scores,d.state.scores)
console.log('Cloud OK: private room, 8 seats, spectator, chat, concurrent moves, finish, resume')
