'use strict'
const http=require('node:http'),crypto=require('node:crypto'),fs=require('node:fs')
const portal=require('./portal')
const {WebSocketServer}=require('ws')
const {unoWaiting,botUno,settleUno,settings,deal,play,view,expire,autoMove}=require('./engine')
const {returnRoom,lobbyFields,editTable,countdown}=require('./lobby-core')
const scrypt=require('node:util').promisify(crypto.scrypt)
const {pack,digest}=require('./network')
const {checkMessage,throttleEntry,maySend}=require('./guard')
const {page:html,assets}=pack(fs.readFileSync(__dirname+'/Sac-Den-2.0.0.html','utf8'))
for(const a of Object.values(assets)){a.data=Buffer.from(a.base64,'base64');delete a.base64}
const raw=Buffer.from(html),gz=require('node:zlib').gzipSync(raw)
function serve(req,res,body,type,tag,cache){
 res.setHeader('Cache-Control',cache)
 res.setHeader('Content-Type',type)
 res.setHeader('ETag',tag)
 if(req.headers['if-none-match']===tag){res.writeHead(304);return res.end()}
 res.setHeader('Content-Length',body.length)
 res.end(req.method==='HEAD'?undefined:body)
}
const htmlTag='"'+digest(raw)+'"',gzipTag='"'+digest(gz)+'"'

const rooms=new Map(),grace=20000
function interfaces(){
 try{return Object.values(require('node:os').networkInterfaces()).flat().filter(a=>!a.internal&&a.family==='IPv4').map(a=>a.address)}
 catch{return []}
}
const server=http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'")
 if(req.method==='GET'||req.method==='HEAD'){
  const route=req.url.split('?')[0]
  if(route==='/play' && req.method==='GET'){
   res.removeHeader('X-Frame-Options')
   return portal.play(new URL('https://game.invalid'+req.url),process.env,html)
    .then(({status,headers,body})=>{res.writeHead(status,headers);res.end(body)})
    .catch(()=>{res.writeHead(503);res.end('Portal unavailable')})
  }
  const art=assets[route]
  if(art)return serve(req,res,art.data,art.type,art.etag,art.mutable?'no-cache':'public,max-age=31536000,immutable')
  if(route==='/'){
   const compressed=/(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding']||'')
   res.setHeader('Vary','Accept-Encoding')
   if(compressed)res.setHeader('Content-Encoding','gzip')
   return serve(req,res,compressed?gz:raw,'text/html;charset=utf-8',compressed?gzipTag:htmlTag,'no-cache')
  }
 }
 if(req.url==='/health')return res.end('OK')
 if(req.url==='/lan'&&/^(localhost|127[.]0[.]0[.]1)(:|$)/.test(req.headers.host||''))return res.end(JSON.stringify(interfaces()))
 res.writeHead(404);res.end()
})
const hub=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false})
server.on('upgrade',(req,socket,head)=>{
 socket.on('error',()=>socket.destroy())
 const origin=req.headers.origin
 if(req.url!=='/live'||hub.clients.size>=1500||
   (origin&&![`http://${req.headers.host}`,`https://${req.headers.host}`].includes(origin)))return socket.destroy()
 hub.handleUpgrade(req,socket,head,ws=>hub.emit('connection',ws,req))
})
function send(ws,data){
 if(!ws||ws.readyState!==1)return
 if(ws.bufferedAmount>256000)return ws.terminate()
 ws.send(JSON.stringify(data))
}
function snapshot(r,p,initial=false){
 const me=r.seats.indexOf(p)
 return {...lobbyFields(r),me,limit:r.limit,title:r.title,audience:r.watchers.filter(w=>w.ws).length,host:r.seats.indexOf(r.host),who:r.seats.map(x=>x.name),ready:r.seats.map(x=>x.ready),
  bots:r.seats.map(x=>x.bot),away:r.seats.map(x=>!x.bot&&!x.ws),
  chat:initial?(p.watch?[]:r.chat):undefined,round:r.round,now:Date.now(),key:initial?p.key:undefined,code:r.code,rev:r.rev,state:r.g?view(r.g,me):null}
}
function broadcast(r,newcomer=null){
 r.rev++
 for(const p of [...r.seats,...r.watchers])if(p.ws)send(p.ws,snapshot(r,p,p===newcomer))
}
function presence(r,newcomer){
 const audience=r.watchers.filter(x=>x.ws).length
 for(const p of [...r.seats,...r.watchers])if(p.ws)send(p.ws,p===newcomer?snapshot(r,p,true):{event:'audience',audience})
}
function names(r){return r.seats.map(x=>x.name)}
function attach(ws,r,p){
 const old=p.ws
 p.ws=ws;p.lost=0;p.sub=false;ws.player=p;ws.room=r
 if(old&&old!==ws){send(old,{error:'Ghế đã mở trên tab khác.',fatal:true});old.close()}
 r.last=Date.now()
}
function transfer(r){
 if(!r.seats.includes(r.host)||r.host.bot||r.host.sub){
  r.host=r.seats.find(x=>x.ws)||r.seats.find(x=>!x.bot)
  if(r.host)r.host.ready=true
 }
}
function closeRoom(r){
 rooms.delete(r.code)
 for(const w of r.watchers)if(w.ws){send(w.ws,{fatal:true,error:'Phòng đã đóng.'});w.ws.close()}
}
function leave(r,p){
 if(p.ws){p.ws.room=p.ws.player=null;p.ws=null}
 if(p.watch){r.watchers=r.watchers.filter(x=>x!==p);return}
 if(r.g){
  p.bot=true;p.key=null;p.ready=true;p.sub=false
 }else {r.starts=0;r.seats.splice(r.seats.indexOf(p),1)}
 transfer(r)
 if(!r.seats.some(x=>!x.bot))closeRoom(r)
}
function tick(r){
 const now=Date.now()
 if(r.watchers.length)r.watchers=r.watchers.filter(x=>x.ws||now-x.lost<60000)
 let changed=false
 for(const p of [...r.seats]){
  if(!p.bot&&!p.ws&&!p.sub&&now-p.lost>=grace){
   if(!r.g)leave(r,p)
   else p.sub=true
   changed=true
  }
 }
 if(!rooms.has(r.code))return
 transfer(r)
 if(!r.seats.some(x=>x.ws)){
  if(now-r.last>30*60000)closeRoom(r)
  return
 }
 if(countdown(r,now,x=>x.ws))changed=true
 if(r.g&&!r.g.done){
  if(botUno(r.g,names(r),i=>r.seats[i].bot||r.seats[i].sub,now)){
   r.nextBot=now+1050;changed=true
  }
  if(settleUno(r.g,names(r),now))changed=true
  const p=r.seats[r.g.turn]
  if((r.g.deadline&&now>=r.g.deadline&&expire(r.g,names(r)))||((p.bot||p.sub)&&now>=r.nextBot&&autoMove(r.g,names(r)))){
   r.nextBot=now+1050;changed=true
  }
 }
 if(changed)broadcast(r)
}
function ensure(ok,text='Thao tác không hợp lệ.'){if(!ok)throw Error(text)}
let pendingHashes=0
async function derive(password,salt){
 ensure(pendingHashes<8,'Máy chủ bận, hãy thử lại sau vài giây.')
 pendingHashes++
 try{return await scrypt(password,salt,32)}finally{pendingHashes--}
}
async function handle(ws,m){
 checkMessage(m,ensure)
 const {op,i,rev}=m
 if(ws.portalExpiry && ws.portalExpiry<=Date.now()){
  send(ws,{fatal:true,error:'Phiên portal đã hết hạn. Hãy mở lại game từ portal.'})
  return ws.close()
 }
 if(op==='ping'){send(ws,{pong:true});return}
 if(!ws.player){
  throttleEntry(ws.clientAddress,op,ensure)
  let identity
  try{identity=await portal.identity(m.portalTicket,process.env)}
  catch{return send(ws,{error:'Phiên portal không hợp lệ. Hãy mở lại game từ portal.',fatal:true})}
  if(ws.readyState!==1)return
  if(identity){
   m.name=identity.name
   ws.portalExpiry=identity.exp*1000
  }
  let r=rooms.get(m.code)
  if(op==='resume'){
   const p=r&&[...r.seats,...r.watchers].find(x=>x.key&&x.key===m.key)
   if(!p||p.portalId!==identity?.id)return send(ws,{error:'Phiên đã hết hạn.',fatal:true})
   attach(ws,r,p);transfer(r);if(p.watch)presence(r,p);else broadcast(r,p);return
  }
  ensure(['create','join','watch'].includes(op))
  const password=m.password??''
  ensure(typeof password==='string'&&password.length<=48,'Mật khẩu tối đa 48 ký tự.')
  ensure(typeof m.name==='string'&&/^[-\p{L}\p{M}\d_ ]{1,16}$/u.test(m.name)&&m.name.trim(),'Nhập tên từ 1 đến 16 ký tự.')
  if(op==='create'){
   ensure(rooms.size<500,'Máy chủ đã đầy.')
   let code
   do{code=crypto.randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code))
   const title=m.title||'Đêm Hội An'
   ensure(typeof title==='string'&&title.length<=32,'Tên phòng tối đa 32 ký tự.')
   const limit=Number.isInteger(m.limit)&&m.limit>=2&&m.limit<=10?m.limit:10
   const salt=crypto.randomBytes(16)
   const secret=password?await derive(password,salt):null
   if(ws.readyState!==1)return
   ensure(!rooms.has(code)&&rooms.size<500,'Hãy thử tạo lại phòng.')
   r={tableRules:m.street===true?settings({mode:"street"}):undefined,code,title,limit,salt,secret,watchers:[],seats:[],rev:0,round:0,chat:[]}
   rooms.set(code,r)
  }
  const watch=op==='watch'
  ensure(r&&(watch?r.watchers.length<12:!r.g&&r.seats.length<r.limit),'Phòng không tồn tại, đã đầy hoặc đã bắt đầu.')
  ensure(!r.locked&&!r.starts,'Phòng đang khóa hoặc đang đếm ngược.')
  if(r.secret&&op!=='create'){
   const prior=r.secret
   ensure(Date.now()-(r.lastTry||0)>350,'Đợi một chút rồi thử lại.')
   r.lastTry=Date.now()
   const hash=await derive(password,r.salt)
   if(ws.readyState!==1)return
   ensure(!r.locked&&!r.starts&&prior===r.secret&&crypto.timingSafeEqual(r.secret,hash),'Sai mật khẩu phòng.')
   ensure(rooms.get(r.code)===r&&(watch?r.watchers.length<12:!r.g&&r.seats.length<r.limit),'Phòng đã thay đổi.')
   r.lastTry=0
  }
  ensure(![...r.seats,...r.watchers].some(x=>x.name===m.name),'Tên đã được dùng.')
  const p={watch,portalId:identity?.id,frame:[0,1,2,3].includes(m.frame)?m.frame:0,avatar:Number.isInteger(m.avatar)&&m.avatar>=0&&m.avatar<10?m.avatar:0,name:m.name,key:crypto.randomUUID(),ready:!r.seats.length,bot:false}
  if(!r.seats.length)r.host=p
  if(watch)r.watchers.push(p);else r.seats.push(p)
  attach(ws,r,p);if(watch)presence(r,p);else broadcast(r,p);return
 }
 const r=ws.room,p=ws.player
 ensure(p.ws===ws)
 const host=r.host===p
 if(op==='leave'){leave(r,p);send(ws,{left:true});if(p.watch)presence(r);else broadcast(r);return}
 ensure(!p.watch,'Khán giả chỉ có thể xem.')
 if(op==='chat'||op==='emoji'){
  ensure(maySend(p,Date.now()),'Bạn gửi quá nhanh.')
  if(op==='chat'){
   ensure(typeof m.text==='string'&&m.text.trim()&&m.text.length<=160)
   r.chat.push({id:(r.chat.at(-1)?.id||0)+1,name:p.name,text:m.text.trim()})
   if(r.chat.length>30)r.chat.shift()
   const message={event:'chat',item:r.chat.at(-1)}
   for(const seat of r.seats)if(seat.ws)send(seat.ws,message)
  }else{
   ensure(r.g&&Number.isInteger(i)&&i>=0&&i<60&&(![53,57].includes(i)||r.secret&&r.g.rules.mode==='friends'))
   if(i>=24&&i<45){
    ensure(Number.isInteger(m.target)&&r.seats[m.target]&&r.seats[m.target]!==p&&Date.now()-(p.thrown||0)>=3000)
    p.thrown=Date.now()
   }
   const message={event:'emoji',target:i>=24&&i<45?m.target:undefined,seat:r.seats.indexOf(p),i}
   for(const seat of [...r.seats,...r.watchers])if(seat.ws)send(seat.ws,message)
  }
  p.sent=Date.now();return
 }
 tick(r)
 ensure(rev===r.rev||op==='move'&&i===-3&&r.g&&unoWaiting(r.g)&&m.windowId===r.g.uno.id,'Bàn đã thay đổi. Hãy chọn lại.')
 if(!r.g&&await editTable(r,p,m,host,x=>x.ws,ensure,async pass=>{
  const salt=crypto.randomBytes(16)
  return {salt,secret:await derive(pass,salt)}
 },()=>r.rev===rev&&p.ws===ws&&r.host===p&&rooms.get(r.code)===r,false)){
  broadcast(r);return
 }
 if(op==='backRoom'){returnRoom(r,host,ensure)}else if(op==='start'){
  ensure(host&&r.seats.length>=2&&r.seats.every(x=>x.ready)&&( !r.g||r.g.done),'Chưa thể chia bài.')
  r.g=deal(names(r),r.tableRules||m.rules,r.g);r.round++
 }else if(op==='move'){
  ensure(r.g&&play(r.g,names(r),r.seats.indexOf(p),i,m),'Lượt không hợp lệ.')
 }else{
  ensure(!r.g)
  if(op==='ready'&&!host)p.ready=!p.ready
  else if(op==='bot'&&host&&r.seats.length<r.limit){
   let n=1
   while(names(r).includes('Máy '+n))n++
   r.seats.push({name:'Máy '+n,bot:true,ready:true})
  }else if(op==='remove'&&host&&Number.isInteger(i)&&r.seats[i]&&r.seats[i]!==p){
   const guest=r.seats[i]
   send(guest.ws,{fatal:true,error:'Chủ phòng đã mời bạn ra khỏi bàn.'})
   leave(r,guest)
  }else ensure(false)
 }
 r.nextBot=Date.now()+1050;broadcast(r)
}
hub.on('connection',(ws,req)=>{
 ws.clientAddress=req.socket.remoteAddress
 ws.alive=true;ws.born=Date.now()
 ws.on('pong',()=>ws.alive=true)
 ws.on('error',()=>ws.terminate())
 let count=0,last=0
 ws.on('message',async(buf,binary)=>{
  if(Date.now()-last>=1000){last=Date.now();count=0}
  if(binary||++count>20)return ws.close(1008)
  if(ws.busy)return send(ws,{error:'Đang xử lý yêu cầu trước.'})
  ws.busy=true
  try{await handle(ws,JSON.parse(buf.toString()))}
  catch(e){send(ws,{error:e instanceof SyntaxError?'Dữ liệu không hợp lệ.':e.message});if(ws.player?.ws===ws)send(ws,snapshot(ws.room,ws.player))}
  finally{ws.busy=false}
 })
 ws.on('close',()=>{
  const r=ws.room,p=ws.player
  if(!p||p.ws!==ws)return
  p.ws=null;p.lost=Date.now()
  if(p.watch){presence(r);return}
  r.starts=0;r.last=p.lost
  broadcast(r)
 })
})
const ticks=setInterval(()=>{for(const r of rooms.values())tick(r)},150)
const heartbeat=setInterval(()=>{
 for(const ws of hub.clients){
  if(!ws.alive||(!ws.player&&Date.now()-ws.born>30000)){ws.terminate();continue}
  ws.alive=false;ws.ping()
 }
},10000)
ticks.unref();heartbeat.unref()
server.on('close',()=>{clearInterval(ticks);clearInterval(heartbeat)})
if(require.main===module)server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>{
 console.log('http://localhost:'+server.address().port)
 for(const ip of interfaces())console.log('http://'+ip+':'+server.address().port)
})
module.exports=server
