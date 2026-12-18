import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const src=fs.readFileSync(new URL('transport.js',import.meta.url),'utf8')
const sent=[],events={},alerts=[],lines=[]
let task,fail=false,revision=1,chatId=0
const session={key:'demo',code:'ABCDEF',me:0}
const ctx={portalUser:null,AbortSignal,session,attempt:0,socket:null,revision,retryId:null,roster:null,state:null,offset:0,chatLines:[],pending:false,
 document:{addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]},
 window:{addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]},
 clearTimeout(){},setTimeout(f){task=f},linkStatus:x=>alerts.push(x),showError:()=>{},showPing(){},$:()=>({}),applyPacket(d){ctx.revision=d.rev},updateChat:c=>lines.push(c),
 async fetch(_,o){
  const cmd=JSON.parse(o.body)
  sent.push(cmd.op)
  if(fail){fail=false;throw Error('offline')}
  const data={chatId,emojiId:0,audience:0}
  if(cmd.op==='resume'||cmd.rev!==revision)data.packet={rev:revision}
  if(cmd.chatId!==chatId)data.newChat=[{id:chatId,text:'ok'}]
  return {ok:true,json:async()=>data}
 }}
vm.runInNewContext(src+"\nconnect({op:'resume'})",ctx)
const flush=()=>new Promise(r=>setImmediate(r))
await flush()
fail=true;revision++;ctx.socket.send(JSON.stringify({op:'move',rev:1}))
ctx.socket.send(JSON.stringify({op:'chat',text:'discard'}))
await flush()
assert.equal(ctx.attempt,1)
await events.online()
await flush()
assert.equal(ctx.revision,2)
assert.deepEqual(sent,['resume','move','sync'])
assert.deepEqual(alerts,[true,false])
chatId++;await task();chatId++;await task()
assert.equal(lines.at(-1).length,2)
ctx.socket.close()
assert.deepEqual(Object.keys(events),[])
console.log('Reconnect, no duplicate move, incremental chat, listener cleanup OK')
