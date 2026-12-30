const ttl=30*60*1000
const fail=(error,fatal=false)=>{throw Object.assign(new Error(error),{publicError:true,fatal})}
const check=(ok,msg='Thao tác không hợp lệ.')=>{if(!ok)fail(msg)}
async function hash(password,salt){
 const enc=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:enc.encode(salt)},key,256)
 return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
const people=r=>r.seats.map(p=>p.name)
const online=(p,t)=>!p.bot&&t-p.time<20000
const all=r=>[...r.seats,...r.watchers]
function packet(r,p,now,initial){
 const me=r.seats.indexOf(p)
 return {...lobbyFields(r),cup:r.cup,listed:!!r.listed,watchable:r.watchable!==false,
  signals:me>=0?r.signals?.filter(x=>x.side===me%2):undefined,queued:r.queued||0,now,me,code:r.code,rev:r.rev,title:r.title,limit:r.limit,host:r.seats.findIndex(x=>x.id===r.host),round:r.round,
  key:initial?p.key:undefined,who:people(r),ready:r.seats.map(x=>x.ready),avatars:r.seats.map(x=>x.avatar),
  away:r.seats.map(x=>!x.bot&&!online(x,now)),bots:r.seats.map(x=>x.bot),audience:r.watchers.filter(x=>online(x,now)).length,
  state:r.g?view(r.g,me):null}
}
function prune(r,t){
 r.watchers=r.watchers.filter(p=>t-p.time<60000)
 if(!r.g)r.seats=r.seats.filter(p=>p.bot||t-p.time<60000)
 if(!r.seats.some(p=>p.id===r.host&&online(p,t))){
  const host=r.seats.find(p=>online(p,t))
  if(host){r.host=host.id;host.ready=true}
 }
 const status=r.seats.map(p=>p.id+online(p,t)).join()+r.host
 if(status!==r.status){r.status=status;r.rev++}
}
function advance(r,t){
 if(r.queued&&!r.g){
  const live=r.seats.filter(x=>x.bot||online(x,t))
  if(live.length!==r.seats.length){r.seats=live;r.rev++}
  if(live.length>=2&&(live.length===4||t-r.queued>=8000||live.some(x=>x.bot))){
   r.g=deal(people(r),r.tableRules||settings());r.round++;r.rev++;r.next=t+1050
  }
 }
 if(countdown(r,t,x=>online(x,t)))r.rev++
 if(!r.g||r.g.done)return
 if(botUno(r.g,people(r),i=>r.seats[i].bot,t)){r.rev++;r.next=t+1050}
 if(settleUno(r.g,people(r),t))r.rev++
 const p=r.seats[r.g.turn]
 if(expire(r.g,people(r))||(!online(p,t)&&t>=r.next&&autoMove(r.g,people(r)))){
  r.next=t+1050;r.rev++
 }
}
// Only completed games with separate signed portal seats can issue points.
// The SQLite trigger commits results atomically with the winning room revision.
function awards(r,t){
 const g=r.g
 if(!g?.done||g.rules.trial||g.teamTie||r.seats.some(x=>!x.portalId||x.bot)||new Set(r.seats.map(x=>x.portalId)).size!==r.seats.length)return []
 return r.seats.map(({portalId:account,name},i)=>{
  const won=Number(g.rules.mode==='teams'?i%2===g.finish[0]%2:i===g.finish[0])
  return {account,name,ended:t,won,points:won?30:5}
 })
}
async function league(db,identity,weekly){
 const now=new Date(),year=now.getUTCFullYear(),month=now.getUTCMonth()
 const start=weekly?Date.UTC(year,month,now.getUTCDate()-(now.getUTCDay()+6)%7):Date.UTC(year,month)
 const query=`WITH games AS (
 SELECT *,row_number() OVER(PARTITION BY account ORDER BY ended DESC,match) AS rn,
 sum(1-won) OVER(PARTITION BY account ORDER BY ended DESC,match) AS losses
 FROM lantern_results WHERE ended>=?
 ), totals AS (
 SELECT account,max(CASE WHEN rn=1 THEN nickname END) AS name,sum(points) AS pts,
 count(*) AS played,sum(won) AS wins,sum(losses=0) AS streak FROM games GROUP BY account
 ), board AS (
 SELECT *,rank() OVER(ORDER BY pts DESC,wins DESC) AS pos FROM totals
 )
 SELECT json_group_array(json_object('name',name,'pts',pts,'wins',wins,'played',played,
 'pos',pos,'streak',streak,'me',account=?)) AS data
 FROM (SELECT * FROM board WHERE pos<=50 OR account=? ORDER BY pos LIMIT 100)`
 const id=identity?.id||''
 const row=await db.prepare(query).bind(start,id,id).first()
 const reward=identity&&await db.prepare('SELECT 1 AS ok FROM lantern_results WHERE account=? AND won=1 AND ended>=? AND ended<? LIMIT 1')
  .bind(id,Date.UTC(year,month-1),Date.UTC(year,month)).first()
 return {board:JSON.parse(row.data),reward:!!reward,start}
}

async function roomAPI(db,m,addr,identity){
 if(identity&&m&&typeof m==='object')m.name=identity.name
 checkMessage(m,check)
 throttleEntry(addr,m.op,check)
 const {op,i}=m
 check(['signal','swapSeat','fill','create','join','watch','resume','sync','backRoom','start','move','leave','cancelStart','lock','manage','rules','transfer','ready','remove','bot','emoji','chat'].includes(op))
 if(addr)check(allowRequest('all/'+addr,160,1000),'Quá nhiều yêu cầu. Vui lòng chờ.')
 const quick=op==='create'&&m.quick===true
 const queueMode=m.queueMode==='grand'?'grand':'street'
 const watch=op==='watch'
 let creating=op==='create',joining=op==='join'||watch
 const opening=creating||joining||op==='resume'
 const pass=m.password??''
 check(typeof pass==='string'&&pass.length<=48)
 if(creating||joining)check(typeof m.name==='string'&&/^[-\p{L}\p{M}\d_ ]{1,16}$/u.test(m.name)&&m.name.trim(),'Nhập tên từ 1 đến 16 ký tự.')
 let code=creating?crypto.randomUUID().slice(0,6).toUpperCase():m.code
 check(typeof code==='string'&&/^[A-F0-9]{6}$/.test(code),'Cần mã phòng gồm 6 ký tự.')
 if(creating)await db.prepare('DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE expires <= ? ORDER BY expires LIMIT 100)').bind(Date.now()).run()
 // A guarded INSERT prevents simultaneous searches from opening separate empty tables.
 const pendingSQL=`SELECT code FROM rooms WHERE expires>? AND json_extract(data,'$.queued')>0
  AND coalesce(json_extract(data,'$.tableRules.mode'),'street')=? AND json_extract(data,'$.g') IS NULL AND json_array_length(data,'$.seats')<4
  AND json_extract(data,'$.seats[0].time')>? ORDER BY json_extract(data,'$.queued') LIMIT 1`
 let derived,salt
 for(let retry=0;retry<6;retry++){
  if(quick){
   const now=Date.now()
   const waiting=await db.prepare(pendingSQL).bind(now,queueMode,now-15000).first()
   joining=!!waiting;creating=!joining
   code=waiting?.code||crypto.randomUUID().slice(0,6).toUpperCase()
  }
  const row=creating?null:await db.prepare('SELECT version,data FROM rooms WHERE code=? AND expires>?').bind(code,Date.now()).first()
  const t=Date.now()
  if(quick&&joining&&!row)continue
  if(!creating&&!row)fail('Phòng đã đóng hoặc mã chưa đúng.',!joining)
  const r=row?JSON.parse(row.data):{code,seats:[],watchers:[],rev:0,round:0,chat:[],chatId:0,emojiId:0,icons:[],salt:crypto.randomUUID(),next:0}
  if(quick&&joining&&(!r.queued||r.g||r.seats.length>=4))continue
  if(!quick&&r.queued&&joining)fail('Bàn ghép nhanh chỉ nhận người qua hàng chờ.')
  let p,changed=creating,remove=false,error
  if(creating){
   r.listed=!quick&&!pass&&m.listed===true
   r.watchable=m.watchable!==false
   if(m.street===true)r.tableRules=settings({mode:'street'})
   r.title=m.title||'Đêm Hội An'
   check(typeof r.title==='string'&&r.title.length<=32)
   r.limit=Number.isInteger(m.limit)&&m.limit>=2&&m.limit<=10?m.limit:10
   if(quick){r.tableRules=settings({mode:queueMode});r.title=streetModes[queueMode];r.limit=4;r.queued=t;check(!pass)}
   r.secret=pass?await hash(pass,r.salt):null
  }
  if(watch)check(r.watchable!==false,'Chủ phòng đã tắt khán giả.')
  if(r.cup&&!watch&&joining)check(identity&&r.cupSeats.includes(identity.id)&&!r.seats.some(x=>x.portalId===identity.id),'Ghế dành cho người thi đấu.')
  if(creating||joining){
   if(joining&&(r.locked||r.starts))fail('Phòng đang khóa hoặc đang đếm ngược.')
   if(joining&&r.secret){
    if(!pass)fail('Hãy nhập mật khẩu phòng.')
    if(addr&&!retry)check(allowRequest('pw/'+code+'/'+addr,24,60000),'Hãy chờ một phút rồi thử lại.')
    if(salt!==r.salt){derived=await hash(pass,r.salt);salt=r.salt}
    check(derived===r.secret,'Sai mật khẩu phòng.')
   }
   prune(r,t)
   if(joining&&!r.cup&&!r.seats.some(x=>!x.bot))fail('Phòng đã đóng.')
   check(watch?r.watchers.length<12:!r.g&&r.seats.length<r.limit,'Bàn đã đầy hoặc đã bắt đầu. Bạn có thể xem trận.')
   if(quick&&identity)check(!r.seats.some(x=>x.portalId===identity.id),'Bạn đã ở hàng chờ.')
   if((quick||r.cup)&&people(r).includes(m.name))m.name='Khách '+crypto.randomUUID().slice(0,6)
   check(!all(r).some(x=>x.name===m.name),'Tên đã được dùng.')
   p={id:crypto.randomUUID(),portalId:identity?.id,name:m.name,key:crypto.randomUUID(),frame:[0,1,2,3].includes(m.frame)?m.frame:0,avatar:[0,1,2,3,4,5,6,7].includes(m.avatar)?m.avatar:0,ready:creating||quick||!!(r.cup&&!watch&&!r.seats.length),time:t,bot:false,watch}
   if(creating||r.cup&&!watch&&!r.seats.length)r.host=p.id
   ;(watch?r.watchers:r.seats).push(p)
   if(r.cup)r.seats.sort((a,b)=>r.cupSeats.indexOf(a.portalId)-r.cupSeats.indexOf(b.portalId))
   changed=true
  }else{
   p=all(r).find(x=>x.key&&x.key===m.key)
   if(!p||p.portalId!==identity?.id||(!r.g||p.watch)&&t-p.time>=60000)fail('Ghế không còn hiệu lực.',true)
   if(t-p.time>6500||op!=='sync'){p.time=t;changed=true}
  }
  const before=r.rev
  prune(r,t)
  advance(r,t)
  if(!opening&&op!=='sync'){
   if(r.cup)check(['cancelStart','ready','start','move','leave','emoji','chat','signal'].includes(op)&&!(op==='start'&&r.g&&!r.g.teamTie),'Giải áp dụng luật cố định.')
   if(r.cup&&op==='start')check(r.seats.length===r.limit,'Chưa đủ người trong cặp đấu.')
   const host=p.id===r.host
   const pos=r.seats.indexOf(p)
   if(op==='leave'){
    if(p.watch)r.watchers.splice(r.watchers.indexOf(p),1)
    else if(r.g){p.bot=true;p.time=0;p.key=null;p.ready=true}
    else {r.starts=0;r.seats.splice(pos,1)}
    prune(r,t)
    remove=!r.seats.some(x=>!x.bot)
   }else if(p.watch)fail('Khán giả chỉ có thể xem.')
   else if(op==='chat'||op==='emoji'){
    check(maySend(p,t),'Bạn gửi quá nhanh.')
    if(op==='chat'){
     check(typeof m.text==='string'&&m.text.trim()&&m.text.length<=160)
     r.chat.push({name:p.name,text:m.text.trim(),id:++r.chatId})
     r.chat=r.chat.slice(-30)
    }else{
     check(r.g&&Number.isInteger(i)&&i>=0&&i<60&&(![53,57].includes(i)||r.secret&&r.g.rules.mode==='friends'))
     if(i>=24&&i<45){
      const reply=p.reply
      const returning=reply&&reply.until>=t&&reply.from===m.target&&reply.i===i
      check(Number.isInteger(m.target)&&r.seats[m.target]&&m.target!==pos&&(returning||t-(p.thrown||0)>=3000),'Chờ 3 giây để ném tiếp.')
      p.thrown=t;delete p.reply
      if(!returning&&i<43)r.seats[m.target].reply={from:pos,i,until:t+2000}
     }
     r.icons.push({seat:pos,i,target:i>=24&&i<45?m.target:undefined,id:++r.emojiId,time:t})
     r.icons=r.icons.slice(-10)
    }
    p.sent=t
   }else if(m.rev!==r.rev&&!(op==='move'&&i===-3&&r.g?.uno&&unoWaiting(r.g,t)&&m.windowId===r.g.uno.id))error='Bàn vừa thay đổi. Hãy chọn lại.'
   else{
    if(op==='signal'){
     check(r.g&&!r.g.done&&r.g.rules.mode==='teams'&&typeof m.text==='string'&&m.text.trim()&&m.text.length<=90&&maySend(p,t),'Tín hiệu không hợp lệ hoặc quá nhanh.')
     r.signals=[...(r.signals||[]),{seat:pos,side:pos%2,text:m.text.trim(),at:t}].slice(-16)
     p.sent=t
    }else if(op==='swapSeat'){
     check(!r.g&&!r.starts&&host&&r.tableRules?.mode==='teams'&&Number.isInteger(i)&&i!==pos&&r.seats[i]&&r.seats.length===4)
     const partner=(pos+2)%4
     ;[r.seats[i],r.seats[partner]]=[r.seats[partner],r.seats[i]]
     r.seats.forEach(x=>x.ready=x.bot||x===p)
    }else if(r.queued&&!r.g){
     check(op==='fill'&&host&&r.seats.length===1&&t-r.queued>=15000,'Đang tìm đối thủ.')
     r.seats.push({id:crypto.randomUUID(),name:p.name==='Mai'?'An':'Mai',avatar:2,ready:true,bot:true})
     advance(r,t)
    }else if(!r.g&&await editTable(r,p,m,host,x=>online(x,t),check,async password=>{
     const salt=crypto.randomUUID()
     return {salt,secret:await hash(password,salt)}
    },()=>true,true)){
     // Changes are committed with the same version check as moves.
    }else if(op==='backRoom'){returnRoom(r,host,check)
    }else if(op==='start'){
     check(host&&r.seats.length>=2&&r.seats.every(x=>x.ready)&&(!r.g||r.g.done),'Chưa thể chia bài.')
     delete r.signals;r.g=deal(people(r),r.tableRules||m.rules,r.g);r.round++
    }else if(op==='move')check(r.g&&play(r.g,people(r),pos,i,m),'Lượt không hợp lệ.')
    else{
     check(!r.g)
     if(op==='ready'&&!host)p.ready=!p.ready
     else if(op==='bot'&&host&&r.seats.length<r.limit){
      let n=1;while(people(r).includes('Máy '+n))n++
      r.seats.push({id:crypto.randomUUID(),name:'Máy '+n,avatar:n%4,ready:true,bot:true})
     }else if(op==='remove'&&host&&Number.isInteger(i)&&r.seats[i]&&i!==pos)r.seats.splice(i,1)
     else fail('Thao tác không hợp lệ.')
    }
    r.rev++;r.next=t+1050;prune(r,t)
   }
  }
  if(changed||before!==r.rev){
   if(r.g?.done&&!r.stats)await finish15(db,r,t)
   if(!r.g?.done){delete r.awards;delete r.stats;delete r.rated;if(!r.g)delete r.signals}
   const write=quick&&creating?db.prepare('INSERT OR IGNORE INTO rooms(code,version,expires,data) SELECT ?,1,?,? WHERE NOT EXISTS ('+pendingSQL+')').bind(code,t+ttl,JSON.stringify(r),t,queueMode,t-15000):
    creating?db.prepare('INSERT OR IGNORE INTO rooms(code,version,expires,data) VALUES(?,1,?,?)').bind(code,t+ttl,JSON.stringify(r)):
    remove?db.prepare('DELETE FROM rooms WHERE code=? AND version=?').bind(code,row.version):
    db.prepare('UPDATE rooms SET version=version+1,data=?,expires=? WHERE code=? AND version=?').bind(JSON.stringify(r),t+ttl,code,row.version)
   const result=await write.run()
   if(!result.meta.changes){if(creating&&!quick)fail('Hãy tạo phòng lại.');continue}
  }
  if(op==='leave')return {left:true}
  const audience=r.watchers.filter(x=>online(x,t)).length
  if(m.compact===1&&op==='sync'&&m.rev===r.rev&&m.audience===audience&&m.chatId===r.chatId&&m.emojiId===r.emojiId)return {}
  const delta=m.compact===1&&!opening&&!p.watch&&Number.isInteger(m.chatId)&&m.chatId>=0&&m.chatId<r.chatId&&m.chatId>=r.chatId-r.chat.length
  return {packet:opening||m.rev!==r.rev?packet(r,p,t,opening):null,notice:error,
    newChat:delta?r.chat.filter(x=>x.id>m.chatId):undefined,
    audience,chat:!delta&&!p.watch&&(opening||m.chatId!==r.chatId)?r.chat:undefined,chatId:r.chatId,
    icons:opening?[]:r.icons.filter(x=>x.id>m.emojiId&&t-x.time<3000),emojiId:r.emojiId}
 }
 fail('Bàn đang bận, thử lại sau giây lát.')
}
const json=x=>Response.json(x,{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
function staticResponse(req,path){
 const root=path==='/'
 const file=assets[path]
 if(!root&&!file)return new Response('Not found',{status:404})
 const tag=root?pageTag:file.etag
 const headers={'ETag':tag,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
  'Cache-Control':(root||file.mutable)?'no-cache':'public,max-age=31536000,immutable',
  'Content-Type':root?'text/html; charset=utf-8':file.type}
 if(root)headers['Content-Security-Policy']="base-uri 'none'; object-src 'none'; form-action 'self'"
 if(req.headers.get('If-None-Match')?.split(',').some(t=>t.trim().replace(/^W\//,'')===tag.replace(/^W\//,'')))return new Response(null,{status:304,headers})
 if(req.method==='HEAD')return new Response(null,{headers})
 if(root)return new Response(page,{headers})
 const text=atob(file.base64),data=new Uint8Array(text.length)
 for(let n=0;n<data.length;n++)data[n]=text.charCodeAt(n)
 return new Response(data,{headers})
}
async function readCommand(request){
 const limit=request.headers.get('X-SD-Backup')==='1'?650000:4096
 check(request.headers.get('Sec-Fetch-Site')!=='cross-site','Yêu cầu khác trang.')
 check(request.headers.get('Content-Type')?.split(';')[0].trim()==='application/json'&&Number(request.headers.get('Content-Length'))<=limit&&request.body)
 const reader=request.body.getReader(),buffer=new Uint8Array(limit)
 let n=0
 while(true){
  const {value,done}=await reader.read()
  if(done)break
  if(n+value.length>buffer.length){reader.cancel().catch(()=>{});fail('Yêu cầu quá lớn.')}
  buffer.set(value,n);n+=value.length
 }
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,n)))}catch{fail('Dữ liệu không hợp lệ.')}
}
export default {async fetch(request,env){
 const url=new URL(request.url)
 if(url.pathname==='/play'&&request.method==='GET'){
  const {body,headers,status}=await portal.play(url,env,page,env.DB)
  return new Response(body,{status,headers})
 }
 if(url.pathname==='/health')return json({ok:!!env.DB})
 if(request.method==='GET'||request.method==='HEAD')return staticResponse(request,url.pathname)
 if(url.pathname!=='/game'||request.method!=='POST')return new Response('Not found',{status:404})
 try{
  const command=await readCommand(request)
  let identity
  try{identity=await portal.identity(command?.portalTicket,env)}
  catch{return json({fatal:true,error:'Phiên portal không hợp lệ. Hãy mở lại game từ portal.'})}
  const op=command?.op,t=Date.now(),ip=request.headers.get('CF-Connecting-IP')||'local'
  if(request.headers.get('X-SD-Backup')==='1')check(op==='syncProfile')
  if(['browse','cup','rank15','travel','syncProfile','stats15'].includes(op)){
   check(allowRequest('hub/'+ip,120,60000),'Vui lòng chờ.')
   const db=env.DB
   if(op==='browse')return json(await browse15(db,identity,t))
   if(op==='cup')return json(await cup15(db,identity,command,t))
   if(op==='rank15')return json(await rank15(db,identity,Number(command.team===true),t))
   if(op==='stats15')return json(await stats15(db,t))
   if(op==='travel')return json(await travel15(db,identity,t,command.claim===true))
   return json(await sync15(db,identity,command,t))
  }
  if(command?.op==='league'){throttleEntry(request.headers.get('CF-Connecting-IP'),'join',check);return json(await league(env.DB,identity,command.week===true))}
  return json(await roomAPI(env.DB,command,request.headers.get('CF-Connecting-IP'),identity))
 }catch(e){if(!e.publicError)console.error(e.message);return json({error:e.publicError?e.message:'Lỗi đồng bộ phòng. Vui lòng thử lại.',fatal:!!e.fatal})}
}}
