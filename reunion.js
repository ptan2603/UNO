// Hội Ngộ uses the same account-scoped storage as the local score book.
const festivalKey=profileScope+'sd.festival.1'
let festival={},lastTurn,focusedTable
function saveFestival(){
 try{localStorage.setItem(festivalKey,JSON.stringify(festival))}
 catch{$('#quests').textContent='Chỉ lưu trong phiên'}
}
function refreshFestival(){
 const now=new Date(),day=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000
 try{festival=JSON.parse(localStorage.getItem(festivalKey))||festival}catch{}
 if(festival.day!==day){
  festival.streak=festival.day===day-1?festival.streak+1:1
  festival.day=day
  festival.coins=festival.coins||0
  festival.claims=[]
  if(festival.streak>=7)festival.moon=true
  saveFestival()
 }
 document.documentElement.classList.toggle('moonBack',!!festival.moonOn)
 document.documentElement.classList.toggle('roseBack',!!festival.roseOn)
 $('#quests').textContent='Nhiệm vụ · '+festival.coins+' xu'
}
function openQuests(){
 refreshFestival()
 const rows=readBook().rows.filter(r=>new Date(r.time).toDateString()===new Date().toDateString())
 const box=$('#missions')
 box.replaceChildren()
 const line=(title,label,disabled,apply)=>{
  const row=document.createElement('p'),btn=document.createElement('button')
  row.textContent=title
  btn.textContent=label;btn.disabled=disabled
  btn.onclick=()=>{apply();saveFestival();openQuests()}
  row.append(btn);box.append(row)
 }
 const goals=[['Chơi 3 ván',rows.length,3,50],['Thắng 2 ván',rows.filter(r=>r.rank===1).length,2,100],
  ['Phản đòn',rows.filter(r=>r.counter).length,1,30],['Chơi cùng người khác',rows.filter(r=>r.friends).length,1,80]]
 box.textContent=festival.coins+' xu · Làm mới lúc 0 giờ · Lưu trên trình duyệt'
 goals.forEach(([title,n,total,reward],i)=>{
  const claimed=festival.claims.includes(i)
  line(title+' · '+Math.min(total,n)+'/'+total,claimed?'Đã nhận':'+'+reward+' xu',claimed||n<total,()=>{
   festival.claims.push(i);festival.coins+=reward
  })
 })
 window.week14?.(line,readBook().rows)
 for(const [id,title] of [['rose','Lưng bài · Hồng đăng'],['moon','Lưng bài · Trăng ngọc']]){
  const on=festival[id+'On']
  line(title,festival[id]?on?'Tháo':'Trang bị':id==='moon'?festival.streak+'/7 ngày liên tiếp':'Mở · 100 xu',
   !festival[id]&&(id==='moon'||festival.coins<100),()=>{
    if(!festival[id]){festival.coins-=100;festival[id]=true}
    festival.roseOn=festival.moonOn=false
    festival[id+'On']=!on
   })
 }
 if(!$('#collection').open)$('#collection').showModal()
}
function quickMatch(queueMode='street'){
 if(session||!gtkMount)return
 $('#quick').disabled=true
 connect({op:'create',quick:true,queueMode,street:true,name:player.name||'Khách '+Math.floor(1000+Math.random()*9000),avatar:player.icon,frame:player.frame})
}
async function shareTable(){
 if(!navigator.share)return copyInvite(true)
 try{await navigator.share({title:'Sắc Đèn · Phố Đèn',url:await inviteURL()})}
 catch(e){if(e.name!=='AbortError')copyInvite(true)}
}
function updateFestival(s){
 if(typeof document.createElement!=='function')return
 const key=s.matchId+'-'+s.turn+'-'+s.deadline
 if(lastTurn!==key&&s.turn===s.me&&!s.done&&$('#haptic').checked&&allowMotion())navigator.vibrate?.(28)
 lastTurn=key
 if(s.done)refreshFestival()
}
if(typeof MutationObserver!=='undefined'&&document.documentElement){
 refreshFestival()
 $('#quick').hidden=!gtkMount
 for(const id of ['coach','assistCall','haptic','pace','noThrows']){
  const el=$('#'+id),key=profileScope+'sd.'+id
  try{
   if(id==='pace')el.value=localStorage.getItem(key)||'1'
   else el.checked=localStorage.getItem(key)==='1'
  }catch{}
  el.onchange=()=>{
   try{localStorage.setItem(key,id==='pace'?el.value:+el.checked)}catch{}
   if(state)render()
  }
 }
 document.addEventListener('animationstart',e=>{
  for(const a of e.target.getAnimations())if(a.effect?.getTiming().iterations===1)a.playbackRate=Number($('#pace').value)
 })
 const focus=()=>{
  const active=!desk.hidden||!hall.hidden||$('#setup').open||net.open||$('#duel15').open
  if(active===focusedTable)return
  focusedTable=active
  if(gtkMount&&parent!==window)parent.postMessage({type:'SAC_DEN_FOCUS',active},location.origin)
  window.scrollTo(0,0)
  if(!active){refreshFestival();$('#quick').disabled=false}
 }
 const observer=new MutationObserver(focus)
 for(const el of [desk,hall,$('#setup'),net,$('#duel15')])observer.observe(el,{attributes:true,attributeFilter:['hidden','open']})
 focus()
 setInterval(()=>{
  if(!session){if(socket?.readyState===3)$('#quick').disabled=false;return}
  if(state||!roster?.queued)return
  const seconds=Math.max(0,Math.floor((Date.now()+offset-roster.queued)/1000))
  $('#elapsed').textContent=who.length===1?'Tìm đối thủ · '+(seconds<15?'có thể thêm máy sau '+(15-seconds)+' giây':'đã chờ '+seconds+' giây'):'Chia bài sau '+Math.max(0,8-seconds)+' giây'
  $('#fillBot').hidden=who.length!==1||seconds<15
 },300)
}
if(typeof ResizeObserver!=='undefined'&&document.documentElement){
 const header=$('header')
 new ResizeObserver(()=>desk.style.setProperty('--headH',header.offsetHeight+'px')).observe(header)
}
