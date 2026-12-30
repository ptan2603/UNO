const assert=require('node:assert/strict')
const server=require('./server')
const {strategy}=require('./engine')
const clients=[]
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function wait(fn,ms=6500){
 const end=Date.now()+ms
 while(!fn()){
  if(Date.now()>end)throw Error('Timeout '+fn.toString())
  await delay(10)
 }
}
async function open(msg){
 const w=new WebSocket('ws://127.0.0.1:'+server.address().port+'/live')
 clients.push(w)
 w.onmessage=e=>{
  const d=JSON.parse(e.data)
  if(d.event){w.event=d;return}
  if(d.error)w.err=d.error
  else if(d.left)w.left=true
  else w.d={...w.d,...d}
 }
 w.sendOp=(op,params={})=>w.send(JSON.stringify({rev:w.d?.rev,op,...params}))
 await wait(()=>w.readyState===1)
 w.send(JSON.stringify(msg))
 await wait(()=>w.d||w.err)
 return w
}
async function test(){
 const base='http://127.0.0.1:'+server.address().port
 assert.equal(await (await fetch(base+'/health')).text(),'OK')
 assert((await (await fetch(base)).text()).includes('id=chatPane'))
 const owner=await open({op:'create',name:'Vy',avatar:7,frame:3,password:'abc',limit:2,title:'Nhà'})
 const protectedCode=owner.d.code
 assert.equal(owner.d.avatars[0],7);assert.equal(owner.d.frames[0],3)
 assert((await open({op:'join',name:'Kim',code:protectedCode,password:'x'})).err)
 await delay(400)
 const extra=await open({op:'join',name:'Kim',avatar:9,code:protectedCode,password:'abc'})
 await wait(()=>owner.d.who.length===2)
 assert.deepEqual(owner.d.avatars,[7,9])
 assert((await open({op:'join',name:'Chi',code:protectedCode,password:'abc'})).err)
 extra.sendOp('lock');await wait(()=>extra.err);extra.err=null
 owner.sendOp('lock');await wait(()=>owner.d.locked)
 assert((await open({op:'watch',name:'Chi',code:protectedCode,password:'abc'})).err)
 owner.sendOp('lock');await wait(()=>!extra.d.locked)
 owner.sendOp('transfer',{i:1});await wait(()=>extra.d.host===1)
 extra.sendOp('transfer',{i:0});await wait(()=>owner.d.host===0)
 owner.sendOp('manage',{mode:'change',title:'Tên mới',password:'xyz'});await wait(()=>owner.d.title==='Tên mới')
 owner.sendOp('manage',{mode:'change',title:'Nhà',password:'abc'});await wait(()=>owner.d.title==='Nhà')
 owner.sendOp('remove',{i:1})
 await wait(()=>extra.err&&owner.d.who.length===1)
 owner.sendOp('bot')
 await wait(()=>owner.d.bots[1])
 owner.sendOp('start',{rules:{seconds:0,rank:true,multi:true}})
 await wait(()=>owner.d.starts);owner.sendOp('cancelStart');await wait(()=>!owner.d.starts);owner.sendOp('start',{rules:{seconds:0,rank:true,multi:true}})
 await wait(()=>owner.d.state)
 const oldRev=owner.d.rev
 const viewer=await open({op:'watch',name:'Nhi',code:protectedCode,password:'abc'})
 await wait(()=>owner.event?.event==='audience')
 assert.equal(owner.d.rev,oldRev)
 assert.equal(viewer.d.me,-1)
 assert.deepEqual(viewer.d.state.hand,[])
 assert(!viewer.d.state.hands&&!viewer.d.state.deck&&!viewer.d.secret)
 viewer.sendOp('move',{i:0})
 await wait(()=>viewer.err)
 console.log('Private room, seat limit, kick and watch-only checks OK')
 let a=await open({op:'create',name:'An'})
 const code=a.d.code,key=a.d.key
 a.sendOp('bot');await wait(()=>a.d.bots[1])
 a.sendOp('remove',{i:1});await wait(()=>a.d.who.length===1)
 const group=[a]
 for(let i=1;i<10;i++){
  const c=await open({op:'join',name:'P'+i,code})
  group.push(c)
  c.sendOp('ready');await wait(()=>c.d.ready[i])
 }
 assert((await open({op:'join',name:'Extra',code})).err)
 await wait(()=>a.d.ready[9])
 const b=group[1]
 b.sendOp('start');await wait(()=>b.err);b.err=null
 a.sendOp('start',{rules:{seconds:0}})
 await wait(()=>group.every(c=>c.d.state))
 assert.equal(new Set(group.map(c=>c.d.key)).size,10)
 for(const c of group){
  assert(!c.d.state.hands&&!c.d.state.deck&&!c.d.keys)
  assert.equal(c.d.state.hand.length,7)
 }
 a.sendOp('chat',{text:'Xin chào!'})
 await wait(()=>b.event?.item?.text==='Xin chào!')
 assert(!b.event.state&&!b.event.key)
 b.sendOp('emoji',{i:2})
 await wait(()=>a.event?.event==='emoji'&&a.event.i===2)
 b.sendOp('move',{i:0});await wait(()=>b.err)
 const before=a.d.state.hand
 a.close();await wait(()=>b.d.away[0])
 assert((await open({op:'resume',code,key:'bad'})).err)
 a=group[0]=await open({op:'resume',code,key})
 assert.deepEqual(a.d.state.hand,before)
 assert.equal(a.d.chat[0].text,'Xin chào!')
 console.log('10 players, ready, private hands, chat, emoji, resume OK')
 for(let i=0;i<1000&&!a.d.state.done;i++){
  const u=a.d.state.uno,racing=u&&!u.called
  const c=group[racing?u.p:a.d.state.turn],rev=a.d.rev
  await wait(()=>c.d.rev===rev)
  c.sendOp('move',racing?{i:-3,windowId:u.id}:strategy(c.d.state))
  await wait(()=>a.d.rev>rev)
 }
 assert(a.d.state.done)
 a.sendOp('start',{rules:{seconds:0}})
 await wait(()=>b.d.round===2)
 a.close()
 await wait(()=>b.d.host===1,24000)
 await wait(()=>b.d.state.turn!==0)
 a=await open({op:'resume',code,key})
 assert.equal(a.d.me,0)
 assert.equal(a.d.host,1)
 b.sendOp('leave')
 await wait(()=>a.d.bots[1]&&a.d.host===0)
 console.log('Full match, replay, disconnect grace, takeover, return and host change OK')
}
server.listen(0,'127.0.0.1',()=>test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 clients.forEach(w=>w.close());server.close()
}))
