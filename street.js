// Phố Đèn. Server time governs UNO and the seat owning the reaction.
if(typeof window!=='undefined'&&document.documentElement&&document.createElement){
 const party=$('#party'),shop=$('#streetShop')
 const muted=new Set(),phrases=['Chào anh em!','Hay đấy!','Cười chết mất','Chơi tiếp không?','Quá đỉnh!','Nể thật!','Non quá!','Gà thế!','Tuổi gì!','Khóc đi cưng!','Đỡ được không?','Lại đây bố cân!','Tha mình đi!','Đừng cộng nữa!','Cứu tui!','Xin đường sống!','Hết cứu rồi','Mình vô tội!']
 const props=['🥚','🍅','🩴','💣','🧊','🌹','🍺','🐔','💩','🧨','🧋','🎆','🐸','🥧','🪣','🐝','🐟','🧻','👑','🪭','☂️']
 const lines={'+2':'Nhận quà này!','+4':'Tặng bạn bốn lá!','+6':'Đại tiệc bắt đầu!','+?':'Bốc tới sáng luôn!','↩':'Trả lại nhé!','◉':'Soi gương nào!','⬡':'Không dễ thế đâu!','☾':'Quay xe!','⊘':'Ngồi im nhé!','×':'Im lặng nào!','◎':'Chính là bạn!','✉':'Lì xì nè!','⟳':'Đổi chỗ nào!','❄':'Đứng hình!','✹':'Mở hội!'}
 const skinNames=['Hội An','Men ngọc','Dạ quang','Mực tàu','Phượng vàng','Mai vàng']
 const cosmetics=[
  ['skin',skinNames,[0,0,0,60,90,0]],['halo',['Viền gốc','Trăng hoa','Lửa ngọc'],[0,30,60]],
  ['scene',['Bàn gốc','Đêm tím','Lam sương'],[0,40,60]],['trail',['Tung nhẹ','Sao rơi','Hoa đào'],[0,30,50]],
  ['voice',['Tự nhiên','Sóc nâu','Trầm ấm'],[0,40,40]],['win',['Hoa đăng','Mưa vàng'],[0,50]],
  ['pack',['Vui vẻ','Chọc ghẹo'],[0,30]]]
 let target,throwTime=0,previousKey='',windowTimer
 const conversation=createTableChat(muted)
 function button(parent,name,action){
  const b=document.createElement('button')
  b.textContent=name;b.onclick=action;parent.append(b);return b
 }
 $('#quip').value=festival.quip||'off'
 $('#quip').onchange=()=>{festival.quip=$('#quip').value;saveFestival();window.sacVoice.stop('quip')}
 function privateParty(){return session&&roster?.protectedRoom&&state?.rules.mode==='friends'}
 function say(text,seat){
  if(!muted.has(seat)&&$('#quip').value!=='off')window.sacVoice.play(text,'quip')
 }
 // Only replace the original face when migrating the old default set.
 if(festival.skin==null||(migratedLook&&festival.skin===0)){festival.skin=player.back===4?5:0;saveFestival()}
 window.applyCardSet=i=>{
  festival.skin=i===4?5:0
  festival.scene=0
  festival.roseOn=festival.moonOn=false
  saveFestival()
  refreshFestival()
  applyStyle()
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
  if(!muted.has(seat))showReaction(seat,text)
 }
 function projectile(from,to,item){
  const a=point($('#seat'+from+' .portrait')),b=point($('#seat'+to+' .portrait'))
  if(!a||!b)return
  if(!allowMotion()){pop(to,item);return}
  if(window.graphics15==='low')return pop(to,item)
  const fx=document.createElement('span')
  fx.className='toss';fx.textContent=item
  // Fly under the actors rather than across their faces.
  const arena=$('#arena'),origin=arena.getBoundingClientRect()
  arena.append(fx)
  const path=(x,y,r)=>({transform:'translate('+(x-origin.left)+'px,'+(y-origin.top)+'px) rotate('+r+'deg)'})
  fx.animate([path(...a,0),path((a[0]+b[0])/2,(a[1]+b[1])/2-70,180),path(...b,360)],{duration:480,easing:'ease-in'}).onfinish=()=>{
   fx.remove()
   if(!state)return
   pop(to,item+([' 💥',' ✨',' 🌸'][festival.trail||0]))
   $('#seat'+to+' .portrait')?.animate([{scale:1},{scale:1.07,rotate:'-6deg',filter:'brightness(1.6)'},{scale:1}],380)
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
 window.liveChat=conversation.update
 window.streetClose=()=>{
  conversation.reset()
  $('#reactionRail')?.replaceChildren()
  clearInterval(windowTimer);muted.clear();party.close();previousKey=''
 }
 function unoBar(s){
  clearInterval(windowTimer)
  const u=s.uno
  document.querySelectorAll('.race16').forEach(x=>x.classList.remove('race16'))
  if(s.done||!unoWaiting(s,Date.now()+offset))return
  const mine=u.p===s.me
  const ring=$('#seat'+u.p+' .portrait')
  ring?.classList.add('race16')
  const canAct=s.counts[s.me]&&(mine||s.rules.catchUno)
  const b=canAct?button($('#actions'),'UNO!',()=>{
   if(state!==s||!unoWaiting(s,Date.now()+offset))return
   if(session)return requestGame('move',-3,{windowId:u.id})
   if(play(game,who,s.me,-3,{windowId:u.id}))afterMove(s.me)
  }):null
  if(b){b.className='unoRace';b.dataset.intent=mine?'call':'catch'}
  const tick=()=>{
   const now=Date.now()+offset
   if(s!==state||now>=u.until){
    clearInterval(windowTimer);ring?.classList.remove('race16');b?.remove()
    if(s===state){
     if(!session&&settleUno(game,who))return afterMove(game.turn)
     render();if(!session)queueBot()
    }
    return
   }
   const left=(Math.ceil((u.until-now)/100)/10).toFixed(1)
   const ratio=Math.min(100,(u.until-now)*100/unoWindowMs)+'%'
   ring?.style.setProperty('--time16',ratio)
   if(b){
    b.style.setProperty('--time14',ratio)
    b.textContent=(mine?'Hô UNO!':'Bắt UNO!')+' · '+left+'s'
   }
   if(!session&&botUno(game,who,i=>i!==0,now))afterMove(game.lastAction.actor)
  }
  windowTimer=setInterval(tick,60);tick()
 }
 window.streetRender=s=>{
  conversation.render(s)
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
   if(style==='wild'&&privateParty()){
    const clip=[null,7,8][Math.floor(Math.random()*3)]
    if(clip!==null&&!muted.has(a.actor))return window.cast15(clip,a.actor,pop)
    line='Đù má, lại cộng nữa à!'
   }
   else if(style==='tease')line=['Ủa, tưởng thắng rồi mà?','Ván này để anh lo!','Trời ơi, lại bốc nữa!','Trả lại hết cho ông đấy!','Răng mà bốc nhiều rứa?','Đỡ được không?'][Math.floor(Math.random()*6)]
  }
  if(line&&style!=='off'&&!muted.has(a.actor)){pop(a.actor,line);setTimeout(()=>{if(s===state)say(line,a.actor)},100)}
 }
}
