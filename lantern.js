// Browser extensions. The simulation and online server share the same rule engine.
const checkpointKey=profileScope+'sd.checkpoint.1'
function readCheckpoint(storageKey=checkpointKey){
 try{
  const data=JSON.parse(localStorage.getItem(storageKey))
  if(!data)return null
  const {game:g,who:w}=data
  const card=a=>a&&[0,1,2,3].includes(a.c)&&(Number.isInteger(a.n)&&a.n>=1&&a.n<=9||typeof a.n==='string'&&Object.hasOwn(skills,a.n))
  const seat=i=>Number.isInteger(i)&&i>=0&&i<w.length
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  if(!Array.isArray(w)||w.length<2||w.length>8||!w.every(nicknameOK)||g.done||
   typeof g.matchId!=='string'||!/^[-a-z0-9]{1,64}$/i.test(g.matchId)||
   !Array.isArray(g.hands)||g.hands.length!==w.length||!g.hands.every(Array.isArray)||
   !Array.isArray(g.deck)||!Array.isArray(g.discard)||!seat(g.turn)||!g.hands[g.turn].length||
   ![1,-1].includes(g.dir)||![0,1,2,3].includes(g.color)||!natural(g.debt)||g.debt>104||
   !Array.isArray(g.scores)||g.scores.length!==w.length||!g.scores.every(natural)||
   !g.finish.every(seat)||!g.recent.every(c=>card(c)&&seat(c.p))||
   !natural(g.stage)||!g.stage||g.stage>settings(g.rules).rounds||
   !Number.isInteger(g.drawn)||g.drawn< -1||g.drawn>=g.hands[g.turn].length||
   ![data.remaining,data.elapsed,data.played,data.casts].every(natural))return null
  const cards=[g.topCard,...g.hands.flat(),...g.deck,...g.discard]
  if(cards.length!==(g.rules.trial?4:0)+(g.rules.expansion?6:0)+(g.rules.mode==='chaos'?132:g.rules.mode&&g.rules.mode!=='classic'?120:104)||!cards.every(card))return null
  g.rules=settings(g.rules)
  delete g.lastAction
  return data
 }catch{return null}
}
if(typeof window!=="undefined"&&document.addEventListener){
 const autoKey16=checkpointKey+'.auto'
 let autoStamp=''
 const save=$('#saveRound'),resume=$('#resumeRound'),tempo=$('#tempo'),toast=$('#notice')
 let began,played,casts,last,noticeTimer,flashTimer
 const optionsKey=profileScope+'sd.narration.1'
 const speech=window.speechSynthesis,on=$('#voiceOn'),volume=$('#voiceLevel'),info=$('#voiceInfo')
 try{
  const cfg=JSON.parse(localStorage.getItem(optionsKey))
  if(cfg){
   on.checked=cfg.on===true
   volume.value=cfg.volume
   if([450,850,1500].includes(+cfg.tempo))tempo.value=cfg.tempo
  }
 }catch{}
 function remember(){
  try{localStorage.setItem(optionsKey,JSON.stringify({on:on.checked,volume:volume.value,tempo:tempo.value}))}catch{}
 }
 function notify(msg){
  toast.textContent=msg
  toast.hidden=false
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>toast.hidden=true,2300)
 }
 function vietnamese(){
  const voice=speech?.getVoices().find(v=>/^vi([-_]|$)/i.test(v.lang))
  info.textContent=voice?'Giọng thiết bị · '+voice.name:'Chưa có giọng tiếng Việt trên thiết bị. Vẫn hiển thị thông báo chữ.'
  return voice
 }
 function speak(text,preview=false){
  if(isQuiet()){if(preview)info.textContent='Hãy bật âm thanh để nghe thử.';return}
  if(!preview&&!on.checked)return
  const voice=vietnamese()
  if(!voice)return
  speech.cancel()
  const line=new SpeechSynthesisUtterance(text)
  line.voice=voice
  line.lang='vi-VN'
  line.volume=Number(volume.value)/100
  line.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))info.textContent='Thiết bị chưa phát được giọng đọc.'}
  speech.speak(line)
 }
 vietnamese()
 speech?.addEventListener('voiceschanged',vietnamese)
 on.onchange=()=>{remember();if(on.checked)speak('Đến lượt bạn');else speech?.cancel()}
 volume.onchange=tempo.onchange=remember
 $('#voiceTry').onclick=()=>speak('Bão bài. Bạn cần đỡ hai lá.',true)
 $('#muteOption').addEventListener('change',()=>{if(prefs.mute)speech?.cancel()})
 window.botDelay=()=>Number(tempo.value)
 window.duelNow=()=>{
  if($('#localMode').value==='teams')$('#localMode').value='street'
  $('#setup input[name=opponents][value="1"]').checked=true
  $('#localRounds').value='1'
  start()
 }
 window.beginStats=()=>{began=Date.now();played=casts=0}
 window.countMove=()=>{
  const a=game.lastAction
  if(a?.actor===0&&a.kind==='play'){
   played+=a.amount
   if(skills[game.topCard.n])casts++
  }
 }
 function journey(){
  const b=readBook(),tot=b.totals.all
  const today=new Date().toDateString()
  const daily=b.rows.filter(r=>new Date(r.time).toDateString()===today).length
  const xp=10*(tot?.games||0)+20*(tot?.wins||0)
  return 'Cấp '+(1+Math.floor(xp/100))+' · '+xp+' XP　'+(daily>=3?'✓ Hoàn thành 3 ván hôm nay':'Hôm nay '+daily+'/3 ván')
 }
 window.lanternHome=()=>{
  const data=readCheckpoint(),auto=readCheckpoint(autoKey16)
  if(document.createElement&&resume.parentNode){
   const b=$('#auto16')||document.createElement('button')
   b.id='auto16';b.textContent='Khôi phục ván gần nhất';b.hidden=!auto
   b.onclick=()=>resumeRoundNow(true)
   if(!b.parentNode)resume.parentNode.append(b)
  }
  save.hidden=true
  resume.hidden=!data
  if(data)resume.textContent='Tiếp tục · '+data.who.length+' người'
  $('#journey').textContent=journey()
  last=null
  $('#skillFlash').hidden=true
  speech?.cancel()
 }
 window.saveRoundNow=(overwrite=false)=>{
  if(session||!state||state.done)return
  if(expire(game,who)){afterMove(0);return notify('Đã hết lượt. Hãy lưu lại ở lượt mới.')}
  const old=readCheckpoint()
  if(old&&old.game.matchId!==game.matchId&&!overwrite){
   const match=game.matchId,box=document.createElement('dialog')
   box.innerHTML='<p>Thay ván đã lưu bằng ván này?</p><form method="dialog"><button>Hủy</button> <button class="gold" value="save">Thay thế</button></form>'
   document.body.append(box)
   box.onclose=()=>{box.remove();if(box.returnValue==='save'&&game?.matchId===match)saveRoundNow(true)}
   box.showModal();return
  }
  const now=Date.now()
  try{
   localStorage.setItem(checkpointKey,JSON.stringify({game,who,announced,savedAt:now,remaining:Math.max(0,game.deadline-now),elapsed:Math.max(0,now-began),played,casts}))
   notify('✓ Đã lưu ván trên trình duyệt này')
  }catch{notify('Không thể lưu. Kiểm tra bộ nhớ trình duyệt.')}
 }
 window.resumeRoundNow=(auto=false)=>{
  const data=readCheckpoint(auto?autoKey16:checkpointKey)
  if(!data||session||state)return notify('Không mở được ván đã lưu.')
  clearTimeout(timer)
  game=data.game
  if(game.uno){
   const elapsed=Math.max(0,Date.now()-(data.savedAt||Date.now()))
   for(const key of ['until','unlock','catchAt'])game.uno[key]+=elapsed
  }
  who=data.who
  announced=data.announced===true
  began=Date.now()-data.elapsed
  played=data.played
  casts=data.casts
  previous=null
  round++
  offset=0
  game.deadline=game.rules.seconds?Date.now()+Math.min(data.remaining,game.rules.seconds*1000):0
  state=view(game,0)
  $('#home').hidden=true
  desk.hidden=false
  render()
  queueBot()
 }
 function results(s){
  const podium=document.createElement('div')
  podium.id='podium'
  for(const i of s.finish.filter(i=>roundRank(s,i)<=3)){
   const place=document.createElement('b')
   place.textContent=['🥇','🥈','🥉'][roundRank(s,i)-1]+' '+who[i]
   podium.append(place)
  }
  const detail=document.createElement('p')
  let stats=[]
  if(!session){
   if(readCheckpoint()?.game.matchId===s.matchId)try{localStorage.removeItem(checkpointKey)}catch{}
   stats=[Math.floor((Date.now()-began)/1000)+' giây',played+' lá',casts+' kỹ năng']
   if(casts>=3)stats.push('✦ Bậc thầy kỹ năng')
  }
  if(s.me>=0){
   if(!s.teamTie&&roundRank(s,s.me)===1)stats.push('🏆 Nhất bàn')
   if(readBook().totals.all?.run>=3)stats.push('🔥 Chuỗi thắng')
   stats.push(journey())
  }
  detail.textContent=stats.join(' · ')
  $('#scoreBox').prepend(podium,detail)
 }
 window.lanternRender=s=>{
  save.hidden=!!session||s.done
  $('#handTips').hidden=s.done||s.me<0
  desk.classList.toggle('myTurn',!s.done&&s.me===s.turn)
  const key=JSON.stringify([s.matchId,s.turn,s.done,s.msg,s.left,s.recent,s.counts,s.drawn])
  if(!session&&game&&s.done){
   try{if(readCheckpoint(autoKey16)?.game.matchId===s.matchId)localStorage.removeItem(autoKey16)}catch{}
  }else if(!session&&game&&s.me===s.turn&&!s.uno&&!s.done&&key!==autoStamp){
   const now=Date.now()
   try{
    localStorage.setItem(autoKey16,JSON.stringify({game,who,announced,savedAt:now,remaining:Math.max(0,game.deadline-now),elapsed:Math.max(0,now-began),played,casts}))
    autoStamp=key
   }catch{}
  }
  if(s.done)results(s)
  if(key===last)return
  last=key
  const skill=s.lastAction?.kind==='play'&&skills[s.topCard.n]
  const debt=Number.isInteger(s.hunt)?'Truy Sắc '+names[s.hunt]:s.debt?'Đỡ '+s.debt+' lá':''
  const mine=s.turn===s.me
  const prompt=mine&&$('#actions button[onclick="toggleCall()"]')&&!announced
  const line=s.done?(mine?'Bạn thắng ván này':who[s.turn]+' thắng ván này'):
   [skill,mine?'Lượt bạn':'',debt,prompt?'Nhớ báo một lá':''].filter(Boolean).join('. ')
  if(line)speak(line)
 }
 const hand=$('footer'),peek=$('#peek')
 let gesture,blockClick=false
 function resetGesture(){
  clearTimeout(gesture?.hold)
  gesture=null
  peek.hidden=true
  desk.classList.remove('dropping')
 }
 hand.addEventListener('pointerdown',e=>{
  resetGesture()
  blockClick=false
  const b=e.target.closest('.card')
  if(!b||!e.isPrimary||e.button!==0)return
  const {a,i}=sortedHand(state)[Array.from(hand.children).indexOf(b)]
  const g=gesture={x:e.clientX,y:e.clientY,b,i,state}
  hand.setPointerCapture(e.pointerId)
  g.hold=setTimeout(()=>{
   blockClick=true
   if(window.pinMode15){window.pin15(a);return}
   peek.textContent=(typeof effect16==='function'&&legal(state,a,i)&&state.turn===state.me?effect16(state,a)+' · ':'')+names[a.c]+' · '+(skills[a.n]||a.n)+' — '+(descriptions[a.n]||'Đánh cùng màu hoặc cùng số.')
   peek.style.borderColor=colors[a.c]
   peek.hidden=false
  },380)
 })
 hand.addEventListener('pointermove',e=>{
  if(!gesture)return
  const g=gesture
  if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>10){
   clearTimeout(g.hold)
   blockClick=true
   peek.hidden=true
   g.drag=!g.b.disabled&&g.y-e.clientY>34
   desk.classList.toggle('dropping',g.drag)
  }
 })
 hand.addEventListener('pointerup',e=>{
  const g=gesture
  resetGesture()
  if(!g||g.state!==state||!g.b.isConnected||g.b.disabled||selection.open)return
  const rect=$('#arena').getBoundingClientRect()
  const drop=g.drag&&e.clientY>=rect.top&&e.clientY<=rect.bottom&&e.clientX>=rect.left&&e.clientX<=rect.right
  if(!blockClick||drop){blockClick=true;if(!drop&&window.preview14?.(g.i))return;selectCard(g.i)}
 })
 hand.addEventListener('pointercancel',resetGesture)
 hand.addEventListener('click',e=>{if(blockClick&&e.detail){e.preventDefault();e.stopPropagation()}},true)
 hand.addEventListener('contextmenu',e=>e.preventDefault())
 lanternHome()
}
if(typeof ResizeObserver!=='undefined'){
 const row=$('footer')
 function sizeHand(){
  const n=row.childElementCount
  if(!n||!row.clientWidth)return
  const preferred=Math.min(96,Math.max(48,Math.floor(innerHeight*.094*(window.zoom15||1))))
  // Leave room for the fan only when every card fits at its preferred size.
  const room=row.clientWidth-12
  const compact=n*preferred+(n-1)*7>room
  const gap=compact?4:7
  const fit=Math.floor((room-(n-1)*gap)/n)
  const width=Math.min(preferred,Math.max(window.zoom15>1?preferred:n<=7?44:60,fit))
  Array.from(row.children).forEach((card,i)=>{
   const t=n<2||compact?0:(2*i/(n-1)-1)
   card.style.rotate=(3*t)+'deg'
   card.style.top=(6*t*t)+'px'
  })
  row.classList.toggle('crowded',width<60)
  row.style.setProperty('--cw',width+'px')
  row.style.setProperty('--gap',gap+'px')
 }
 window.sizeHand15=sizeHand
 new ResizeObserver(sizeHand).observe(row)
 new MutationObserver(sizeHand).observe(row,{childList:true})
}
