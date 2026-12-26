// Phố Đèn. Server time governs UNO and the seat owning the reaction.
if(typeof window!=='undefined'&&document.documentElement&&document.createElement){
 const social=$('#streetSocial'),feed=$('#feed'),party=$('#party'),shop=$('#streetShop')
 const muted=new Set(),phrases=['Chào anh em!','Hay đấy!','Cười chết mất','Chơi tiếp không?','Quá đỉnh!','Nể thật!','Non quá!','Gà thế!','Tuổi gì!','Khóc đi cưng!','Đỡ được không?','Lại đây bố cân!','Tha mình đi!','Đừng cộng nữa!','Cứu tui!','Xin đường sống!','Hết cứu rồi','Mình vô tội!']
 const props=['🥚','🍅','🩴','💣','🧊','🌹','🍺','🐔','💩','🧨','🧋','🎆','🐸','🥧','🪣','🐝','🐟','🧻','👑','🪭','☂️']
 const lines={'+2':'Nhận quà này!','+4':'Tặng bạn bốn lá!','+6':'Đại tiệc bắt đầu!','+?':'Bốc tới sáng luôn!','↩':'Trả lại nhé!','◉':'Soi gương nào!','⬡':'Không dễ thế đâu!','☾':'Quay xe!','⊘':'Ngồi im nhé!','×':'Im lặng nào!','◎':'Chính là bạn!','✉':'Lì xì nè!','⟳':'Đổi chỗ nào!','❄':'Đứng hình!','✹':'Mở hội!'}
 const skinNames=['Hội An','Men ngọc','Dạ quang','Mực tàu','Phượng vàng']
 const cosmetics=[
  ['skin',skinNames,[0,0,0,60,90]],['halo',['Viền gốc','Trăng hoa','Lửa ngọc'],[0,30,60]],
  ['scene',['Bàn gốc','Đêm tím','Lam sương'],[0,40,60]],['trail',['Tung nhẹ','Sao rơi','Hoa đào'],[0,30,50]],
  ['voice',['Tự nhiên','Sóc nâu','Trầm ấm'],[0,40,40]],['win',['Hoa đăng','Mưa vàng'],[0,50]],
  ['pack',['Vui vẻ','Chọc ghẹo'],[0,30]]]
 const speech=window.speechSynthesis
 let collapsed=false,target,throwTime=0,previousKey='',windowTimer,feedTimer,lastChat=''
 function button(parent,name,action){
  const b=document.createElement('button')
  b.textContent=name;b.onclick=action;parent.append(b);return b
 }
 function chooseVoice(){
  const select=$('#dialect')
  select.replaceChildren(new Option('Tự động',''))
  for(const v of speech?.getVoices().filter(v=>/^vi([-_]|$)/i.test(v.lang))||[])select.add(new Option(v.name,v.name))
  select.value=festival.dialect||''
 }
 chooseVoice()
 speech?.addEventListener('voiceschanged',chooseVoice)
 $('#quip').value=festival.quip||'off'
 $('#quip').onchange=()=>{festival.quip=$('#quip').value;saveFestival();speech?.cancel()}
 $('#dialect').onchange=()=>{festival.dialect=$('#dialect').value;saveFestival()}
 function privateParty(){return session&&roster?.protectedRoom&&state?.rules.mode==='friends'}
 function say(text,seat){
  if(!speech||!text||muted.has(seat)||$('#quip').value==='off'||isQuiet())return
  const voices=speech.getVoices().filter(v=>/^vi([-_]|$)/i.test(v.lang))
  if(!voices.length)return
  const line=new SpeechSynthesisUtterance(text)
  line.voice=voices.find(v=>v.name===$('#dialect').value)||voices[0]
  line.lang='vi-VN';line.volume=+$('#voiceLevel').value/100
  line.pitch=[1,1.5,.72][festival.voice||0]
  speech.cancel();speech.speak(line)
 }
 function applyStyle(){
  for(const [key] of cosmetics)document.body.dataset[key]=festival[key]||0
 }
 applyStyle()
 window.market=()=>{
  refreshFestival();applyStyle()
  const list=$('#wares')
  list.replaceChildren()
  const summary=document.createElement('p')
  summary.textContent=festival.coins+' xu · Trang trí lưu trên trình duyệt'
  list.append(summary)
  festival.owned??=[]
  cosmetics.forEach(([key,items,prices],k)=>{
   const row=document.createElement('div')
   const label=document.createElement('strong')
   label.textContent=['Mặt bài','Khung của bạn','Bàn chơi','Vệt ném','Giọng nói','Chiến thắng','Chat nhanh'][k]
   row.append(label)
   if(!k){
    const preview=document.createElement('div')
    preview.id='samples'
    preview.innerHTML=[{c:0,n:8},{c:1,n:'+4'},{c:2,n:'↩'},{c:3,n:'☾'}].map(a=>face(a)).join('')
    row.append(preview)
   }
   items.forEach((name,i)=>{
    const id=key+i,cost=festival.owned.includes(id)?0:prices[i],active=(festival[key]||0)===i
    const b=button(row,(active?'✓ ':'')+name+(cost?' · '+cost+' xu':''),()=>{
     if(cost){if(festival.coins<cost)return;festival.coins-=cost;festival.owned.push(id)}
     festival[key]=i;saveFestival();market();if(key==='skin')shop.scrollTop=0
    })
    b.disabled=cost>festival.coins;b.classList.toggle('on',active)
   })
   list.append(row)
  })
  window.themes14?.(list,button,applyStyle)
  const book=readBook().totals.all
  const titles=[['Khách phố',true],['Vua Lật Kèo',book?.wins>=3],['Cảnh Sát UNO',festival.caught],['Thánh Ném Trứng',festival.eggs>=5],['Bậc Thầy Phản Đòn',readBook().rows.some(r=>r.counter)]]
  const label=document.createElement('strong');label.textContent='Danh hiệu · hiện trên ghế của bạn';list.append(label)
  titles.forEach(([name,ok])=>button(list,(ok?'':'🔒 ')+name,()=>{festival.title=name;saveFestival();market()}).disabled=!ok)
  button(list,'Nhận xu · Nhiệm vụ',()=>{shop.close();openQuests()})
  if(!shop.open){shop.showModal();shop.scrollTop=0}
 }
 function pop(seat,text){
  const el=$('#seat'+seat)
  if(!el||muted.has(seat))return
  el.querySelector('.quip')?.remove()
  const b=document.createElement('span')
  b.className='quip';b.textContent=text;el.append(b)
  const rect=b.getBoundingClientRect()
  b.style.marginLeft=(Math.max(0,6-rect.left)-Math.max(0,rect.right-innerWidth+6))+'px'
  setTimeout(()=>b.remove(),3000)
 }
 function projectile(from,to,item){
  const a=point($('#seat'+from+' .portrait')),b=point($('#seat'+to+' .portrait'))
  if(!a||!b)return
  if(!allowMotion()){pop(to,item);return}
  if(window.graphics15==='low')return pop(to,item)
  const fx=document.createElement('span')
  fx.className='toss';fx.textContent=item
  document.body.append(fx)
  const path=(x,y,r)=>({transform:'translate('+x+'px,'+y+'px) rotate('+r+'deg)'})
  fx.animate([path(...a,0),path((a[0]+b[0])/2,(a[1]+b[1])/2-70,180),path(...b,360)],{duration:480,easing:'ease-in'}).onfinish=()=>{
   fx.remove()
   if(!state)return
   pop(to,item+([' 💥',' ✨',' 🌸'][festival.trail||0]))
   $('#seat'+to+' .portrait')?.animate([{scale:1},{scale:1.22,rotate:'-12deg',filter:'brightness(1.6)'},{scale:1}],380)
  }
 }
 window.partyEvent=(seat,i,to)=>{
  if(!state||state.done||muted.has(seat))return
  if(i===52)return pop(seat,"🏮")
  if(i>=45)return window.cast15?.(i>=53?i-46:i-45,seat,pop)
  if(i<24){pop(seat,phrases[i-6]);say(phrases[i-6],seat);return}
  if($('#noThrows').checked||i===32&&!privateParty())return
  if(window.toy15?.(seat,to,i,props[i-24]))return
  if(i===24&&seat===state.me){festival.eggs=(festival.eggs||0)+1;saveFestival()}
  projectile(seat,to,props[i-24])
 }
 function sendEvent(i){
  if(i>=24&&i<45){
   if(Date.now()-throwTime<3000){$('#partyName').textContent='Chờ 3 giây để ném tiếp';return}
   throwTime=Date.now()
  }
  party.close()
  if(session)requestGame('emoji',i,{target})
  else partyEvent(state.me,i,target)
 }
 window.partyMenu=(throwing=false,seat)=>{
  if(!state||state.done||state.me<0)return
  const box=$('#partyList')
  box.replaceChildren()
  target=seat
  $('#partyName').textContent=!throwing?'Nói nhanh':seat==null?'Chọn người':who[seat]
  if(!throwing){
   window.quips15?.(box,button,sendEvent)
   phrases.forEach((text,i)=>{if(i<6||i>=12||festival.pack||state.rules.mode==='friends')button(box,text,()=>sendEvent(i+6))})
  }else if(seat==null){
   who.forEach((name,k)=>{if(k!==state.me)button(box,name,()=>partyMenu(true,k))})
  }else{
   props.forEach((item,i)=>{if(i!==8||privateParty())button(box,item,()=>sendEvent(24+i)).disabled=$('#noThrows').checked})
   button(box,muted.has(seat)?'Bật lại tương tác':'Ẩn tin và tắt tiếng',()=>{
    if(muted.has(seat))muted.delete(seat);else muted.add(seat)
    liveChat(chatLines);party.close()
   })
  }
  if(!party.open)party.showModal()
 }
 window.liveChat=chat=>{
  if(!state||!session||state.me<0)return
  const visible=chat.filter(c=>!muted.has(who.indexOf(c.name)))
  const key=JSON.stringify(visible)
  if(key===lastChat)return
  lastChat=key
  const atEnd=feed.scrollHeight-feed.scrollTop-feed.clientHeight<14
  const first=feed.firstElementChild,top=feed.scrollTop
  const removed=first&&visible[0]&&first.dataset.mid!==String(visible[0].id)?first.offsetHeight:0
  feed.replaceChildren()
  visible.slice(-30).forEach(c=>{
   const row=document.createElement('div'),name=document.createElement('b')
   row.dataset.mid=c.id;name.textContent=c.name+'  ';row.append(name,document.createTextNode(c.text));feed.append(row)
  })
  feed.scrollTop=atEnd?feed.scrollHeight:Math.max(0,top-removed)
  let latest=$('#latest16')
  if(!latest){
   latest=button(social,'↓ Tin mới',()=>{feed.scrollTop=feed.scrollHeight;latest.hidden=true})
   latest.id='latest16'
   feed.onscroll=()=>{if(feed.scrollHeight-feed.scrollTop-feed.clientHeight<12)latest.hidden=true}
  }
  latest.hidden=atEnd
  feed.classList.remove('faded')
  clearTimeout(feedTimer);feedTimer=setTimeout(()=>feed.classList.add('faded'),5000)
  const last=visible.at(-1)
  if(last)pop(who.indexOf(last.name),last.text.slice(0,46))
 }
 window.streetSend=()=>{
  const input=$('#liveText')
  if(input.value.trim())requestGame('chat',null,{text:input.value})
  input.value='';input.blur()
 }
 window.toggleFeed=()=>{
  collapsed=!collapsed
  social.hidden=collapsed
  document.body.classList.toggle('atTable',!collapsed)
  $('#chatToggle').textContent=collapsed?'Mở chat':'Ẩn chat'
 }
 window.streetClose=()=>{
  collapsed=false
  clearInterval(windowTimer);muted.clear();party.close();social.hidden=true
  document.body.classList.remove('atTable');lastChat=previousKey=''
 }
 function reportUno(id,actor){
  if(session)return requestGame('move',-3,{windowId:id})
  if(play(game,who,actor,-3,{windowId:id}))afterMove(actor)
 }
 function unoBar(s){
  clearInterval(windowTimer)
  const u=s.uno
  document.querySelectorAll('.race16').forEach(x=>x.classList.remove('race16'))
  if(!u||s.done||u.until<=Date.now()+offset)return
  const mine=u.p===s.me,wait=!u.called
  if(!wait&&!s.rules.strict&&s.rules.mode!=='custom'){
   const el=$('#seat'+u.p+' .tag')
   if(el){el.dataset.safe='✓ Đã hô';setTimeout(()=>{delete el.dataset.safe},Math.max(0,u.until-Date.now()-offset))}
   return
  }
  if(!wait&&(mine||!s.counts[s.me]))return
  const ring=$('#seat'+u.p+' .portrait')
  if(wait)ring?.classList.add('race16')
  const bar=$('#actions')
  const b=button(bar,'UNO!',()=>reportUno(u.id,s.me))
  b.className='unoRace'
  const tick=()=>{
   const now=Date.now()+offset
   if(s!==state||now>=u.until){
    clearInterval(windowTimer);ring?.classList.remove('race16');b.remove()
    if(s===state&&wait){if(!session&&settleUno(game,who))return afterMove(game.turn);render();if(!session)queueBot()}
    return
   }
   const left=((u.until-now)/1000).toFixed(1)
   const ratio=Math.min(100,Math.max(0,(u.until-now)/((2000+(s.networkGrace||0))/100)))+'%'
   b.style.setProperty('--time14',ratio);ring?.style.setProperty('--time16',ratio)
   b.disabled=now<(mine?u.unlock:u.catchAt)||!s.counts[s.me]
   b.textContent=(mine?(b.disabled?'🤐 Cấm Khẩu':'Hô UNO!'):u.called?'Đã hô · +1 nếu bắt':'Bắt UNO!')+' · '+left+'s'
   if(!session&&wait&&u.until-now<380){
    if(!mine||s.rules.level!=='easy')reportUno(u.id,mine?s.counts.findIndex((n,k)=>k>0&&n):u.p)
   }
  }
  windowTimer=setInterval(tick,75);tick()
 }
 window.streetRender=s=>{
  const online=!!session&&!s.done&&s.me>=0
  if(online){
   $('#chatPane').hidden=true
   $('#chatToggle').textContent=collapsed?'Mở chat':'Ẩn chat'
  }else if(session)$('#chatToggle').textContent='Chat'
  social.hidden=!online||collapsed
  document.body.classList.toggle('atTable',online&&!collapsed)
  if(online)liveChat(chatLines)
  if(s.done)party.close()
  who.forEach((_,k)=>{
   const el=$('#seat'+k)
   if(!el)return
   el.classList.toggle('myBadge',k===s.me)
   if(k===s.me){el.dataset.title=festival.title||'';return}
   const portrait=el.querySelector('.portrait')
   if(!portrait)return
   portrait.onclick=()=>partyMenu(true,k)
   portrait.style.pointerEvents='auto';portrait.style.cursor='pointer'
  })
  unoBar(s)
  const key=JSON.stringify([s.matchId,s.msg,s.counts,s.left,s.turn,s.recent])
  if(previousKey===key)return
  previousKey=key
  const a=s.lastAction
  if(s.done&&!s.teamTie&&roundRank(s,s.me)===1)say('Cảm ơn mọi người đã nhường!',s.me)
  if(s.done||!a)return
  if(a.kind==='uno'&&s.catches?.[s.me]){festival.caught=true;saveFestival()}
  const n=s.topCard.n
  if(a.kind==='play'){
   const fx={'◇':'🪞','↻':'🌀','⌛':'🧨','✧':'🎭','✿':'🎁','◐':'🌑','+2':'💫','⬡':'🛡','☾':'🔄','⊘':'⛓','+4':'🐉','+6':'⚡','+?':'🌈','×':'🤐','❄':'🧊','◎':'🎯','✉':'🧧','◉':'🪞','↩':'↩','✹':'🧨','⟳':'🌀'}[n]
   if(fx&&!['+6','+4','+?','❄'].includes(n))projectile(a.actor,a.target??s.turn,fx)
  }
  let line=a.kind==='uno'?s.msg:a.kind==='play'?(s.uno?.called?'UNO!':lines[n]||'Đánh '+(skills[n]||n)):''
  const style=$('#quip').value
  if(style!=='off'&&!muted.has(a.actor)&&window.context16?.(s,a,pop,style))return
  if(line&&a.kind==='play'&&Math.random()<.35){
   if(style==='wild'&&privateParty())line=['Đù má, lại cộng nữa à!','Mẹ nó, bài gì đen thế!','Bốc đi, bốc nữa đi!'][Math.floor(Math.random()*3)]
   else if(style==='tease')line=['Ủa, tưởng thắng rồi mà?','Ván này để anh lo!','Trời ơi, lại bốc nữa!','Trả lại hết cho ông đấy!','Răng mà bốc nhiều rứa?','Đỡ được không?'][Math.floor(Math.random()*6)]
  }
  if(line&&style!=='off'&&!muted.has(a.actor)){pop(a.actor,line);setTimeout(()=>{if(s===state)say(line,a.actor)},100)}
 }
}
