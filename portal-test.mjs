import assert from 'node:assert/strict'
import {createHmac,randomUUID,randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {once} from 'node:events'
import server from './server.js'
import worker from './cloud/index.mjs'

const secret=randomBytes(32).toString('hex')
const config={ZINGME_ORIGIN:'https://portal.example',ZINGME_GAME_ID:'game-1',ZINGME_SSO_SECRET:secret}
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('./cloud/schema.sql',import.meta.url),'utf8'))
const env={...config,DB:{prepare(sql){
 const st=db.prepare(sql)
 return {bind(...args){return {first:async()=>st.get(...args),run:async()=>({meta:st.run(...args)})}}}
}}}
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
function launch(extra={},alg='HS256',key=secret){
 const t=Math.floor(Date.now()/1000)
 const body={iss:'zingme-gtk',gameId:'game-1',gameSlug:'uno',sub:'user-1',username:'tester',
  displayName:'Mai 🌟',avatarUrl:null,iat:t,exp:t+300,jti:randomUUID(),...extra}
 const input=encode({alg,typ:'JWT'})+'.'+encode(body)
 return input+'.'+createHmac('sha256',key).update(input).digest('base64url')
}
const extract=html=>JSON.parse(html.match(/const portalBoot=(.*)\n/)[1])
async function test(get,send){
 const guest=await get('/play')
 assert.equal(guest.status,200)
 assert.equal(extract(await guest.text()).user,null)
 const token=launch()
 const results=await Promise.all([get('/play?token='+token),get('/play?token='+token)])
 assert.deepEqual(results.map(x=>x.status).sort(),[200,401])
 const page=results.find(x=>x.ok)
 assert.match(page.headers.get('content-security-policy'),/frame-ancestors https:\/\/portal\.example$/)
 assert.match(page.headers.get('cache-control'),/no-store/)
 assert.equal(page.headers.get('referrer-policy'),'no-referrer')
 assert.equal(page.headers.get('x-frame-options'),null)
 const html=await page.text()
 assert(!html.includes(secret)&&!html.includes(token))
 const {user,origin}=extract(html)
 assert.equal(origin,config.ZINGME_ORIGIN)
 assert.equal(user.name,'Mai')
 const now=Math.floor(Date.now()/1000)
 for(const bad of ['','bad',token+'&token='+token,launch({gameId:'another'}),launch({iss:'other'}),
  launch({iat:now-400,exp:now-100}),launch({iat:now+90}),launch({exp:now+1000}),
  launch({},'none'),launch({},'HS256','wrong')]){
  assert.equal((await get('/play?token='+bad)).status,401)
 }
 const make={op:'create',name:'Spoofed',portalTicket:user.ticket}
 assert((await send({...make,portalTicket:token})).error)
 assert((await send({...make,portalTicket:user.ticket+'x'})).error)
 const created=await send(make)
 assert.deepEqual(created.who,['Mai'])
 assert(!JSON.stringify(created).includes(user.id))
 const resume={op:'resume',code:created.code,key:created.key}
 assert((await send(resume)).error)
 const other=extract(await (await get('/play?token='+launch({sub:'other'}))).text()).user
 assert((await send({...resume,portalTicket:other.ticket})).error)
 const same=extract(await (await get('/play?token='+launch())).text()).user
 assert.equal((await send({...resume,portalTicket:same.ticket})).me,0)
 const plain=await get('/')
 assert(!(await plain.text()).includes(user.ticket))
}
const clients=[]
try{
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const host='127.0.0.1:'+server.address().port
 const get=path=>fetch('http://'+host+path)
 Object.assign(process.env,config,{ZINGME_SSO_SECRET:''})
 assert.equal((await get('/play')).status,503)
 Object.assign(process.env,config)
 assert.equal((await get('/')).headers.get('x-frame-options'),'DENY')
 await test(get,async command=>{
  const socket=new WebSocket('ws://'+host+'/live')
  clients.push(socket)
  const signal=AbortSignal.timeout(4000)
  await once(socket,'open',{signal})
  const msg=once(socket,'message',{signal})
  socket.send(JSON.stringify(command))
  return JSON.parse((await msg)[0].data)
 })
 console.log('Portal HTTP + WebSocket OK')
 const call=(path,opts)=>worker.fetch(new Request('https://uno.example'+path,opts),env)
 await test(call,async command=>{
  const reply=await (await call('/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)})).json()
  return reply.packet||reply
 })
 console.log('Portal Worker + D1 OK')
 // Drive the last move with signed players against a local SQLite fixture.
 const command=async data=>(await call('/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).json()
 const users=await Promise.all(['An','Lan'].map(async displayName=>extract(await (await call('/play?token='+launch({sub:randomUUID(),displayName}))).text()).user))
 const hostSeat=(await command({op:'create',portalTicket:users[0].ticket})).packet
 const {code,key}=hostSeat
 await command({op:'join',code,portalTicket:users[1].ticket})
 const room=JSON.parse(db.prepare('SELECT data FROM rooms WHERE code=?').get(code).data)
 const {default:engine}=await import('./engine.js')
 const g=room.g=engine.deal(['An','Lan'],{mode:'grand'})
 g.hands[0]=[{n:1,c:g.color}]
 const put=()=>db.prepare('UPDATE rooms SET data=? WHERE code=?').run(JSON.stringify(room),code)
 put()
 const base={code,key,portalTicket:users[0].ticket}
 const play=async()=>{
  const rev=(await command({...base,op:'sync'})).packet.rev
  const finish=await command({...base,op:'move',i:0,rev})
  assert(finish.packet?.state.done,finish.error)
  await command({...base,op:'sync'})
 }
 await play()
 for(const week of [true,false]){
  const {board}=await command({op:'league',week,portalTicket:users[0].ticket})
  assert.deepEqual(board.map(p=>[p.me,p.pts,p.played,p.streak]),[[1,30,1,1],[0,5,1,0]])
  assert(!JSON.stringify(board).includes(users[0].id))
 }
 room.seats[1].bot=true;g.matchId=randomUUID();put()
 await play()
 assert.equal(db.prepare('SELECT COUNT(*) n FROM lantern_results').get().n,2)
 console.log('SSO league, weekly/monthly totals, sync idempotence and bot exclusion OK')
}finally{
 for(const ws of clients)ws.close()
 server.close()
 db.close()
}
