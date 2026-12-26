// Kỳ Đấu · menus are optional for offline players and isolated by profile.
if(typeof window!=='undefined'&&document.createElement&&document.documentElement){
 const dlg=$('#duel15'),panel=$('#panel15'),row=$('footer'),key=profileScope+'sd.duel'
 const lines=[['Anh Ba','Ủa, sao hồi nãy còn một lá mà?'],['Chị Đại','Ván này để chị lo!'],['Cu Tí','Đồng đội ơi, cứu tôi với!'],['Ông Chú','Thôi xong, tình anh em đến đây là hết!'],['O Hội An','Răng mà chơi ác rứa?'],['Đại Ca','Quà quê gửi chú sáu lá!'],['Bình luận viên','Một pha phản công quá đẹp mắt!']]
 lines.push(['Anh Ba','Mẹ nó, bài gì đen thế!'],['Chị Đại','Bốc đi, bốc nữa đi!'],['Cu Tí','Cay chưa, cay chưa?'],['O Hội An','Đời không như là mơ!'],['Đại Ca','Tao nhớ mặt mày rồi đấy!'],['Ông Chú','Ủa alo, chơi vậy ai chơi lại?'],['Bình luận viên','Thôi xong, toang thật rồi!'])
 const private16=()=>!session||roster?.protectedRoom&&state?.rules.mode==='friends'
 const permitted=i=>![7,11].includes(i)||private16()
 const recordings=/*VOICE15*/[]
 let cfg={},playing,latest,reply,signalAt=0
 try{cfg=JSON.parse(localStorage.getItem(key))||{}}catch{}
 function save(){try{localStorage.setItem(key,JSON.stringify(cfg))}catch{}}
 function el(parent,tag,label,cls=''){
  const x=document.createElement(tag);x.className=cls;x.textContent=label;parent.append(x);return x
 }
 function button(parent,label,fn,cls=''){
  const x=el(parent,'button',label,cls)
  x.type='button'
  x.onclick=async()=>{
   if(x.disabled)return
   x.disabled=true
   try{await fn()}catch(e){note(e.message||'Thử lại sau.')}finally{x.disabled=false}
  }
  return x
 }
 const btn=(label,fn,cls)=>button(panel,label,fn,cls)
 function page(title,back=hub15){
  panel.replaceChildren();$('#heading15').textContent=title
  if(back)btn('‹ Quay lại',back,'sub15')
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
 }
 const text=t=>el(panel,'p',t)
 function note(t){
  if(!dlg.open){$('#status').textContent=t;return}
  panel.querySelector('.notice15')?.remove()
  const n=el(panel,'p',t,'notice15');n.setAttribute('role','status');panel.prepend(n);dlg.scrollTop=0
 }
 async function api(op,data={}){
  if(!gtkMount)throw Error('Tính năng này dùng trên ZingMe GTK.')
  const response=await fetch(gtkMount+'/game',{method:'POST',headers:{'Content-Type':'application/json',...(op==='syncProfile'?{'X-SD-Backup':'1'}:{})},
   body:JSON.stringify({...data,op,portalTicket:portalUser?.ticket}),signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw Error('Chưa kết nối được máy chủ.')
  const r=await response.json()
  if(r.error)throw Error(r.error)
  return r
 }
 function visit(code,watch=false){
  dlg.close();openNet();setNetMode(watch?'watch':'join');$('#code').value=code
 }
 window.progress16=()=>{
  page('Thành tích & phần thưởng',null)
  text('Điểm kỹ năng thay đổi theo đối thủ. Điểm tích lũy ghi nhận các trận hợp lệ trong tuần và tháng.')
  const links=el(panel,'div','','grid15')
  for(const [name,action] of [['Đấu hạng đơn',()=>ranking(false)],['Đấu hạng 2v2',()=>ranking(true)],['Vé Hoa Đăng',pass],['Nhiệm vụ',()=>{dlg.close();openQuests()}],['Điểm & nhật ký',()=>{dlg.close();open14()}],['Đồng bộ',sync]])button(links,name,action)
 }
 window.hub15=()=>{
  page('Hội An Kỳ Đấu',null)
  text(portalUser?'Chào '+portalUser.name+' · ZingMe GTK':'Đăng nhập ZingMe để tích điểm và đồng bộ.')
  const grid=el(panel,'div','','grid15')
  for(const [icon,name,fn] of [['🏮','Sảnh công khai',browse],['🏆','Hội An Cup',cups],['🥇','Đấu hạng',()=>ranking(false)],['🎁','Vé Hoa Đăng',pass],['☁','Đồng bộ',sync],['📊','Cân bằng',analytics],['🎙','Giọng nhân vật',voices],['🌙','Cảnh & thao tác',custom]]){
   button(grid,icon+'\n'+name,fn)
  }
 }
 async function browse(){
  page('Sảnh Phố Hội')
  btn('Làm mới',browse)
  btn('Tạo phòng',()=>{dlg.close();openNet();setNetMode('create')},'gold')
  btn('Ghép Phố Đèn',()=>{dlg.close();quickMatch()})
  btn('Ghép Đại chiến',()=>{dlg.close();quickMatch('grand')})
  const list=el(panel,'div','Đang tìm bàn…')
  let {rooms,invites}=await api('browse')
  if(!list.isConnected)return
  list.replaceChildren()
  for(const i of invites)button(list,'✉ '+i.name+' mời bạn · '+i.code,()=>visit(i.code))
  const search=el(list,'input','');search.placeholder='Tên hoặc mã phòng'
  const mode=el(list,'select','');mode.append(new Option('Mọi chế độ',''))
  for(const [id,name] of Object.entries(streetModes))mode.append(new Option(name,id))
  const free=el(list,'label','Chỉ phòng còn ghế '),check=el(free,'input','');check.type='checkbox'
  const entries=el(list,'div','')
  search.oninput=mode.onchange=check.onchange=()=>{
   entries.replaceChildren()
   for(const r of rooms){
    const full=r.playing||r.size>=r.limit
    if((check.checked&&full)||(mode.value&&r.mode!==mode.value)||!(r.name+r.code).toLowerCase().includes(search.value.trim().toLowerCase()))continue
    const entry=el(entries,'article','','line15')
    el(entry,'strong',r.name+' · '+r.size+'/'+r.limit)
    el(entry,'p',(streetModes[r.mode]||'Phố Đèn')+' · '+(r.playing?'Đang thi đấu':r.code))
    if(!full)button(entry,'Vào bàn',()=>visit(r.code),'gold')
    if(r.watch)button(entry,'Xem',()=>visit(r.code,true))
   }
   if(!entries.children.length)entries.textContent='Chưa có phòng phù hợp. Thử tạo bàn hoặc ghép nhanh.'
  }
  const count=el(list,'p','')
  const update=()=>{search.oninput();count.textContent=rooms.length+' bàn công khai · Tự cập nhật sau 10 giây'}
  update()
  const poll=async()=>{
   if(!dlg.open||!list.isConnected)return
   try{
    if(!document.hidden&&!entries.contains(document.activeElement)){
     rooms=(await api('browse')).rooms;update()
    }
   }catch{count.textContent='Đang nối lại sảnh…'}
   if(list.isConnected&&dlg.open)setTimeout(poll,10000)
  }
  setTimeout(poll,10000)
 }
 async function friends(){
  page('Mời bạn ZingMe',null)
  const code=session.code
  const {friends}=await fetch('/api/friends').then(r=>r.json())
  text('Lời mời xuất hiện trong Sảnh Phố Hội của bạn bè trong 5 phút.')
  if(!friends?.length)text('Chưa có bạn đang kết nối. Bạn có thể chia sẻ mã '+code+'.')
  for(const {user} of friends||[])btn('Mời '+user.displayName,async()=>{
   const r=await fetch(gtkMount+'/invite?room='+code+'&friend='+encodeURIComponent(user.id),{method:'POST'}).then(r=>r.json())
   note(r.ok?'Đã gửi lời mời.':r.error)
  })
 }
 window.seats15=(d,host,wait)=>{
  $('#extras15')?.remove()
  const box=el($('#hall .invitePanel'),'div','','grid15');box.id='extras15'
  if(gtkMount&&portalUser&&d.me>=0&&!d.cup)button(box,'✉ Mời bạn GTK',friends)
  if(d.tableRules?.mode==='teams'){
   document.querySelectorAll('#roster article').forEach((a,k)=>{
    el(a,'strong',k%2?'B':'A')
    if(gtkMount&&host&&!wait&&!d.cup&&who.length===4&&k%2!==d.me%2)
     button(a,'Cùng đội',()=>requestGame('swapSeat',k))
   })
  }
  if(d.cup){$('#hostOps').hidden=true;$('#addBot').hidden=true}
  if(d.listed)$('#accessInfo').textContent+=' · Công khai'
 }
 async function cups(){
  page('Hội An Cup')
  btn('Làm mới',cups)
  btn('Tổ chức giải',()=>{
   page('Tạo giải',cups)
   const size=el(panel,'select','')
   for(const n of [8,16,32])size.append(new Option(n+' người',n))
   const team=el(el(panel,'label','Đồng đội 2v2 '),'input','');team.type='checkbox'
   const weekend=el(el(panel,'label','Hẹn thứ Bảy tới '),'input','');weekend.type='checkbox'
   text('Mỗi tài khoản mở một giải trong 7 ngày. Đăng ký theo thứ tự, hai người liên tiếp cùng đội. Vòng mới mở khi đủ kết quả vòng trước.')
   btn('Xác nhận mở giải',()=>cup({action:'create',size:+size.value,team:team.checked,weekend:weekend.checked}),'gold')
  })
  const box=el(panel,'div','')
  const result=await api('cup',{action:'list'})
  if(!result.cups.length)box.textContent='Chưa có giải đang mở.'
  for(const c of result.cups)button(box,c.title+' · '+c.n+'/'+c.size+(c.team?' · 2v2':' · 1v1'),()=>cup({id:c.id}))
 }
 async function cup(args){
  const c=await api('cup',args)
  page(c.title+' · '+c.id,cups)
  const refresh=()=>cup({id:c.id})
  btn('Cập nhật nhánh đấu',refresh)
  if(!c.mine&&c.registered.length<c.size)btn('Đăng ký thi đấu',()=>cup({action:'register',id:c.id}),'gold')
  text((c.team?'Đội 2v2':'Đấu đơn')+' · '+c.registered.length+'/'+c.size+' · '+new Date(c.start).toLocaleString('vi-VN'))
  if(c.champion)el(panel,'h3','🏆 Nhà vô địch · '+c.champion)
  text(c.registered.join(' · '))
  c.rounds.forEach((round,i)=>{
   el(panel,'h3',round.length===1?'Chung kết':'Vòng '+(i+1))
   for(const match of round){
    const entry=el(panel,'article','','line15')
    el(entry,'strong',match.names.join(' ⚔ '))
    if(match.winner!=null)el(entry,'p','🏅 '+match.names[match.winner])
    else button(entry,match.mine?'Vào thi đấu':'Xem khi bàn mở',async()=>{
     if(match.mine)await api('cup',{action:'table',id:c.id,code:match.code})
     visit(match.code,!match.mine)
    })
   }
  })
 }
 async function ranking(team){
  const data=await api('rank15',{team})
  page('Đấu hạng · '+data.season)
  btn('Đơn',()=>ranking(false),team?'':'gold');btn('2v2',()=>ranking(true),team?'gold':'')
  text('Khởi điểm 1.000 · 5 ván phân hạng. Chỉ tính 3 ván đầu với cùng đối thủ trong 24 giờ. Phòng thử nghiệm và bàn có máy không tính hạng.')
  if(data.history.length)text('Gần nhất · '+data.history.map(n=>n>0?'+'+n:n).join(' · '))
  for(const p of data.board)el(panel,'article','#'+p.pos+'  '+p.name+' · '+p.rating+(p.games<5?' · '+p.games+'/5':' · '+p.games+' ván'),p.me?'mine14 line15':'line15')
  if(!data.board.length)text('Mùa này chưa có kết quả.')
 }
 async function analytics(){
  const {summary:s,usage}=await api('stats15')
  page('Bảy ngày qua')
  text(s.games+' ván online · Trung bình '+(s.seconds||0)+' giây · '+(s.forced||0)+'% lượt buộc bốc')
  text('Tỷ lệ lượt dùng kỹ năng thuộc về người thắng, không phải xác suất thắng khi đánh lá đó.')
  for(const a of usage)text(skills[a.skill]+' · '+a.plays+' lần · '+Math.round(100*a.wins/a.plays)+'%')
 }
 async function pass(){
  const p=await api('travel')
  page('Vé Hoa Đăng · Miễn phí')
  text('Cấp '+p.level+'/50 · '+p.games+' trận hợp lệ · '+p.wins+' thắng. Mỗi ván +1, thắng thêm 1. Làm mới hằng tháng.')
  const bar=el(panel,'progress','');bar.max=50;bar.value=p.level
  const milestones=[[1,'100 xu'],[5,'Biểu cảm đèn lồng'],[10,'Lưng bài Hoa Đăng'],[15,'Pháo hoa hội'],[20,'Khung Hội An'],[25,'Giọng bình luận'],[30,'Bài Kim Long'],[40,'Bàn Phố Cổ'],[50,'Huyền Thoại Phố Hội']]
  for(const [n,title] of milestones)el(panel,'article',(p.level>=n?'✓ ':'🔒 ')+n+' · '+title,'line15')
  if(p.frame)text('🏅 Khung mùa trước đã mở.')
  btn('Trang bị phần thưởng đã mở',async()=>{
   const result=await api('travel',{claim:true})
   refreshFestival()
   festival.coins+=result.credit||0;festival.pass15=result.level;festival.frame15=result.frame
   if(result.level>=50)festival.title='Huyền Thoại Phố Hội'
   saveFestival();apply();note('Đã trang bị · +'+(result.credit||0)+' xu')
  })
 }
 const slots=['sd.checkpoint.1','sd.look','sd.avatar','sd.results.v1','sd.festival.1','sd.grand','sd.duel','sd.narration.1','sd.coach','sd.assistCall','sd.haptic','sd.pace','sd.noThrows']
 function snapshot(){
  const data={}
  for(const slot of slots)data[slot]=localStorage.getItem(profileScope+slot)
  data.audio=localStorage.getItem(audioKey)
  return JSON.stringify(data)
 }
 const revisionKey=key+'.revision',autoKey=key+'.auto'
 try{sessionStorage.setItem(revisionKey,localStorage.getItem(revisionKey)||'0')}catch{}
 let lastSaved
 function autoSave16(s){
  if(!gtkMount||!portalUser||s.me<0||lastSaved===s.matchId)return
  lastSaved=s.matchId
  try{
   if(localStorage.getItem(autoKey)!=='1')return
   const revision=Number(sessionStorage.getItem(revisionKey)??localStorage.getItem(revisionKey))
   const status=el($('#scoreBox'),'p','Đang đồng bộ…')
   api('syncProfile',{revision,data:snapshot()}).then(res=>{
    rememberRevision(res.revision)
    status.textContent='✓ Đã sao lưu lên ZingMe'
   }).catch(e=>status.textContent='Chưa đồng bộ · '+e.message)
  }catch{}
 }
 function rememberRevision(n){
  localStorage.setItem(revisionKey,n)
  sessionStorage.setItem(revisionKey,n)
 }
 async function sync(){
  const r=await api('syncProfile')
  page('Đồng bộ tài khoản')
  text(r.saved?'Bản trên máy chủ · '+new Date(r.saved).toLocaleString('vi-VN'):'Chưa có bản sao. Dùng Lưu để chuyển dữ liệu cũ từ máy này.')
  text('Gồm ván lưu tay, XP, xu, nhiệm vụ, trang trí, lịch sử, cài đặt và luật yêu thích. Tải về thay thế dữ liệu trên máy này. Điểm xếp hạng được tính riêng trên máy chủ.')
  const enabled=localStorage.getItem(autoKey)==='1'
  btn(enabled?'Tắt tự lưu cuối ván':'Bật tự lưu cuối ván',async()=>{
   if(enabled)localStorage.removeItem(autoKey)
   else{
    if(r.revision&&Number(localStorage.getItem(revisionKey))!==r.revision)return note('Hãy tải bản mới hoặc lưu thủ công trước khi bật.')
    rememberRevision(r.revision);localStorage.setItem(autoKey,'1')
   }
   await sync()
  })
  btn('Lưu lên ZingMe',async()=>{
   if(r.saved&&!await ask('Thay thế bản sao trên máy chủ bằng dữ liệu thiết bị này?'))return
   const res=await api('syncProfile',{revision:r.revision,data:snapshot()})
   rememberRevision(res.revision)
   await sync();note('Đã lưu bản '+res.revision)
  },'gold')
  const previous=localStorage.getItem(profileScope+'previous15')
  for(const [label,source] of [['Tải về thiết bị',r.snapshot],['Khôi phục dữ liệu trước khi tải',previous]])if(source)btn(label,async()=>{
   if(!await ask('Sao lưu cục bộ rồi thay thế tiến trình trên thiết bị và tải lại game?'))return
   const backup=JSON.parse(source)
   localStorage.setItem(profileScope+'previous15',snapshot())
   for(const slot of [...slots,'audio']){
    const value=backup[slot],k=slot==='audio'?audioKey:profileScope+slot
    if(typeof value==='string')localStorage.setItem(k,value)
    else if(value===null)localStorage.removeItem(k)
   }
   if(source===r.snapshot)rememberRevision(r.revision);else localStorage.removeItem(autoKey)
   location.reload()
  })
 }
 function ask(message){
  return new Promise(resolve=>{
   const box=el(dlg,'dialog','')
   el(box,'p',message)
   button(box,'Hủy',()=>box.close())
   button(box,'Xác nhận',()=>box.close('yes'),'gold')
   box.onclose=()=>{resolve(box.returnValue==='yes');box.remove()}
   box.showModal()
  })
 }
 const urls=[]
 function speak(i){
  playing?.pause()
  if(cfg.silent||isQuiet())return
  const synth=window.speechSynthesis
  const voice=synth?.getVoices().find(v=>/^vi([-_]|$)/i.test(v.lang)&&v.localService)
  if(voice&&i>=7&&!cfg.studio){
   const line=new SpeechSynthesisUtterance(lines[i][1])
   line.voice=voice;line.lang=voice.lang;line.volume=+$('#voiceLevel').value/100
   synth.cancel();synth.speak(line);return
  }
  urls[i]??=URL.createObjectURL(new Blob([Uint8Array.from(atob(recordings[i]),c=>c.charCodeAt(0))],{type:'audio/mpeg'}))
  playing=new Audio(urls[i]);playing.volume=+$('#voiceLevel').value/100
  playing.play().catch(()=>{})
 }
 window.cast15=(i,seat,pop)=>{if(lines[i]&&permitted(i)){pop(seat,lines[i][1]);speak(i)}}
 let lastVoice=0,lastLine=-1
 window.context16=(s,a,pop,style)=>{
  if(cfg.silent||Date.now()-lastVoice<5500)return false
  const wild=style==='wild'&&private16()
  const pool=a.kind==='draw'&&a.amount>=4?(wild?[7,10,11,12,13]:[10,12,13]):
   a.kind==='play'&&s.debt>=4?(style==='tease'||wild?[8,9,6]:[6,8]):[]
  const choices=pool.filter(i=>i!==lastLine)
  if(!choices.length)return false
  lastVoice=Date.now();lastLine=choices[Math.floor(Math.random()*choices.length)]
  cast15(lastLine,a.actor,pop);return true
 }
 window.quips15=(box,add,send)=>{
  if(festival.pass15>=5)add(box,'🏮',()=>send(52))
  for(const i of [7,8,9,10,11,12,13,0,1,2,3,4,5,6]){
   if(permitted(i))add(box,'🎙 '+lines[i][0]+' · '+lines[i][1],()=>send(i<7?45+i:46+i))
  }
 }
 function toggle(parent,prop,label){
  const b=button(parent,'',()=>{cfg[prop]=!cfg[prop];update();save();apply()})
  function update(){b.textContent=label+(cfg[prop]?' · Bật':' · Tắt');b.setAttribute('aria-pressed',!!cfg[prop])}
  update()
 }
 function voices(){
  page('Giọng nhân vật')
  toggle(panel,'silent','Tắt giọng nhân vật')
  toggle(panel,'studio','Ưu tiên giọng thu sẵn')
  text('Bảy câu mới ưu tiên giọng Việt cục bộ nếu có. Hai câu mạnh chỉ gửi khi đấu máy hoặc phòng Bạn thân có mật khẩu.')
  text('Chạm để nghe thử. Trong ván, chọn Nói để gửi kèm phụ đề. Âm lượng theo mục Giọng nói.')
  lines.forEach(([n,l],i)=>btn('▶ '+n+' · '+l,()=>speak(i),'line15'))
 }
 const pin=a=>a.c+':'+a.n
 let pinned=new Set()
 window.pin15=a=>{
  if(pinned.has(pin(a)))pinned.delete(pin(a));else pinned.add(pin(a))
  marks(state)
 }
 function marks(s){
  sortedHand(s).forEach(({a},k)=>row.children[k]?.classList.toggle('pin15',pinned.has(pin(a))))
 }
 window.confirm15=i=>{
  const s=state
  if(!cfg.confirm&&!pinned.has(pin(s.hand[i])))return false
  page('Xác nhận đánh',null)
  text((skills[s.hand[i].n]||s.hand[i].n)+' · '+(names[s.hand[i].c]||'Tự do'))
  btn('Giữ lại',()=>dlg.close())
  btn('Đánh lá này',()=>{
   dlg.close()
   if(state!==s)return
   commitCard15(i)
  },'gold')
  return true
 }
 window.hand15=parent=>{
  const group=el(parent,'div','','hand15')
  const label=el(group,'label','')
  const slider=el(group,'input','')
  slider.type='range';slider.min=80;slider.max=140;slider.step=10;slider.value=cfg.zoom||100
  slider.oninput=()=>{label.textContent='Cỡ bài · '+slider.value+'%';cfg.zoom=+slider.value;save();apply()}
  slider.oninput()
  toggle(group,'compact','Một tay')
  toggle(group,'pin','Giữ để ghim loại lá')
  toggle(group,'confirm','Hỏi trước khi đánh')
 }
 function custom(){
  page('Cảnh & thao tác')
  for(const [i,n] of ['Tĩnh','Nhẹ','Lung linh'].entries())btn(n,()=>{cfg.quality=i;save();apply();custom()},(cfg.quality??1)===i?'gold':'')
  hand15(panel)
 }
 const air=el(document.body,'div','','air15')
 function apply(){
  if(cfg.silent){playing?.pause();window.speechSynthesis?.cancel()}
  window.zoom15=(cfg.zoom||100)/100;window.pinMode15=cfg.pin
  window.sizeHand15?.()
  const body=document.body.classList
  body.toggle('compact15',!!cfg.compact)
  for(const n of [10,20,30,40])body.toggle('reward'+n,festival.pass15>=n||n===20&&!!festival.frame15)
  const q=allowMotion()?cfg.quality??1:0
  window.graphics15=q?'normal':'low'
  document.body.classList.toggle('light16',q<2)
  if(+air.dataset.q===q)return
  air.dataset.q=q;air.replaceChildren()
  if(q)for(let i=0;i<(q===2?14:4);i++){
   const b=el(air,'span',i===0?'⛵':i%3?'🏮':'🌸')
   b.style.left=(i*31%97)+'%';b.style.animationDelay=(-i*2)+'s'
  }
 }
 const shields=new Set()
 window.toy15=(seat,to,i)=>{
  if(i===44){shields.add(seat);$('#status').textContent='☂ '+who[seat]+' mở ô';return true}
  if(i===43){shields.delete(to);reply?.remove();return false}
  if(shields.delete(to)){$('#status').textContent='☂ Đã đỡ!';return true}
  if(to===state.me){
   reply?.remove()
   const current=state.matchId
   const b=reply=button(document.body,'↩ Ném trả',()=>{
    b.remove()
    if(!state||state.done||state.matchId!==current)return
    if(session)requestGame('emoji',i,{target:seat})
    else partyEvent(state.me,i,seat)
   },'reply15 gold')
   setTimeout(()=>b.remove(),2000)
  }
  return false
 }
 function team(){
  page('Chỉ đồng đội',null)
  const chat=el(panel,'div','');chat.id='private15'
  const input=el(panel,'input','');input.placeholder='Nhắn riêng đội';input.maxLength=90
  const send=text=>{if(text.trim()){requestGame('signal',null,{text});dlg.close()}}
  btn('Gửi',()=>send(input.value),'gold')
  for(const word of ['Cần đỏ','Cần xanh lá','Cần vàng','Cần xanh dương','Giữ +4'])btn(word,()=>send(word))
  signals15(roster)
 }
 window.signals15=d=>{
  const chat=$('#private15')
  if(chat){chat.replaceChildren();for(const a of d.signals||[])el(chat,'p',d.who[a.seat]+' · '+a.text)}
  const last=d.signals?.at(-1)
  if(last&&last.at>signalAt){
   signalAt=last.at
   if(last.seat!==d.me){
    const tip=el(document.body,'button','🤝 '+last.text,'reply15')
    tip.onclick=()=>{tip.remove();team()}
    setTimeout(()=>tip.remove(),4000)
   }
  }
 }
 function range(){
  const rect=row.getBoundingClientRect()
  const shown=Array.from(row.children).map((b,i)=>{
   const r=b.getBoundingClientRect()
   return r.left>=rect.left-1&&r.right<=rect.right+1?i+1:0
  }).filter(Boolean)
  $('#handTips').textContent=cfg.pin?'Giữ để ghim · Chạm để đánh':'Giữ để xem · Kéo lên bàn để đánh'
  if(shown.length&&row.scrollWidth>row.clientWidth+2)$('#handTips').textContent=shown[0]+'–'+shown.at(-1)+' / '+row.children.length+' lá · Vuốt ngang'
 }
 let pendingRange=0
 function scheduleRange(){if(!pendingRange)pendingRange=requestAnimationFrame(()=>{pendingRange=0;range()})}
 row.addEventListener('scroll',scheduleRange,{passive:true})
 document.addEventListener('visibilitychange',()=>{air.hidden=document.hidden;if(document.hidden)playing?.pause()})
 window.render15=s=>{
  if(s.done)autoSave16(s)
  marks(s);scheduleRange()
  const enabled=session&&gtkMount&&s.rules.mode==='teams'&&s.me>=0&&!s.done
  if(enabled&&!$('#team15'))button($('#reactions'),'🤝 Đội',team).id='team15'
  if(!enabled)$('#team15')?.remove()
  if(s.done){
   if(roster?.cup&&!s.teamTie)$('#again').hidden=true
   if(s.changes&&s.me>=0)el($('#scoreBox'),'p','Điểm hạng · '+(s.changes[s.me]>0?'+':'')+s.changes[s.me])
  }
  const a=s.lastAction
  if(!a){pinned.clear();shields.clear();reply?.remove();latest=null;return}
  const stamp=JSON.stringify([s.matchId,s.remainingTurns,a,s.counts])
  if(stamp===latest)return
  latest=stamp
  if(s.done&&festival.pass15>=25)speak(6)
  if(!allowMotion()||cfg.quality===0||a.kind!=='play')return
  const n=s.topCard.n
  const icon=({'+6':'🌊','+?':'🌈','∞':'🧶','∩':'🧲','◉?':'🔮','彡':'🪭','❄':'❄️','+4':'🐉'})[n]
  if(!icon&&!(festival.pass15>=15&&s.done))return
  const dest=$('#seat'+(a.target??s.turn))?.getBoundingClientRect()
  if(!dest)return
  const fx=el(document.body,'div',icon||'🎆','flash15')
  fx.animate([{left:'50%',top:'50%',scale:.6},{left:dest.x+dest.width/2+'px',top:dest.y+'px',scale:1.5,opacity:0}],650).finished.then(()=>fx.remove())
 }
 $('#preferences')?.addEventListener('close',apply)
 apply()
}
