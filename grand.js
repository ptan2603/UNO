// Đại Hội Đèn Lồng · only public round events are kept for playback.
if(typeof window!=='undefined'&&document.createElement&&document.documentElement){
 const dialog=$('#grand14'),body=$('#body14'),hand=$('footer'),filter=$('#smart14')
 // Non-modal so a draw, a defensive move or an UNO call stays one tap away.
 const tools=$('#tools'),panel=$('#toolPanel'),toggleTools=$('#toolToggle')
 function setTools(open,restore=false){
  panel.hidden=!open
  toggleTools.setAttribute('aria-expanded',String(open))
  if(restore)toggleTools.focus({preventScroll:true})
 }
 toggleTools.onclick=()=>setTools(panel.hidden)
 panel.addEventListener('click',e=>{
  if(e.target.closest('button'))setTools(false,true)
 },true)
 function dismissTools(e){
  if(!panel.hidden&&!tools.contains(e.target))setTools(false)
 }
 document.addEventListener('pointerdown',dismissTools,true)
 document.addEventListener('focusin',dismissTools)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!panel.hidden){e.preventDefault();setTools(false,true)}
 })
 function node(parent,tag,text){
  const el=document.createElement(tag)
  el.textContent=text;parent.append(el);return el
 }
 function btn(text,fn,parent=body){
  const el=node(parent,'button',text);el.onclick=fn;return el
 }
 function show(title){
  $('#head14').textContent=title;body.replaceChildren()
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
 }
 const preferences14=profileScope+'sd.grand'
 let prefs={}
 try{prefs=JSON.parse(localStorage.getItem(preferences14))||{}}catch{}
 function save(){try{localStorage.setItem(preferences14,JSON.stringify(prefs));return true}catch{return false}}
 window.preset14=(prefix,write)=>{
  if(write){
   prefs.rules=preferences(prefix)
   alert(save()?'Đã lưu luật trên thiết bị.':'Không thể lưu luật.');return
  }
  if(!prefs.rules)return alert('Bạn chưa lưu bộ luật nào.')
  for(const [key,value] of Object.entries(prefs.rules)){
   if(prefix==='local'&&key==='level'){
    const radio=Array.from(document.querySelectorAll('#setup input[name=difficulty]')).find(x=>x.value===value)
    if(radio)radio.checked=true
    continue
   }
   const el=$('#'+prefix+(key==='seconds'?'Time':key[0].toUpperCase()+key.slice(1)))
   if(el){if(typeof value==='boolean')el.checked=value;else el.value=value}
  }
 }
 function toggles(){
  for(const [key,name] of [['double','Xếp hai hàng khi nhiều bài'],['preview','Xem trước khi đánh kỹ năng'],['marks','Ký hiệu màu Đ / N / L / C'],['buzz','Rung khi bị tấn công']]){
   const b=btn((prefs[key]?'✓ ':'○ ')+name,()=>{prefs[key]=!prefs[key];save();options14();render()})
   b.className='switch14'
  }
 }
 window.options14=()=>{
  show('Tay bài')
  toggles()
  if(window.hand15)hand15(body)
  btn('Lịch sử',()=>{dialog.close();openLog()})
  btn('Điểm',()=>{dialog.close();standings()})
  node(body,'p','Giữ lá để đọc kỹ năng. Bấm Đánh được để xếp lá hợp lệ lên đầu. Vuốt ngang hoặc dùng mũi tên để xem cả tay bài.')
 }
 let previewState
 window.preview14=i=>{
  const s=state,a=s.hand[i]
  if(!skills[a.n]||!prefs.preview)return false
  previewState=s
  show(names[a.c]+' · '+skills[a.n])
  const box=node(body,'div','');box.innerHTML=face(a)
  node(body,'p',effect16(s,a));node(body,'p',descriptions[a.n])
  btn('Đánh lá này',()=>{dialog.close();if(state===s)selectCard(i)}).className='gold'
  btn('Quay lại',()=>dialog.close())
  return true
 }
 dialog.addEventListener('close',()=>{previewState=null})
 function exchange(s){
  previewState=s
  show('Chọn 2 lá để đổi')
  const chosen=new Set(),grid=node(body,'div','')
  grid.className='pair14'
  const submit=btn('Đổi một lần',()=>{
   dialog.close()
   if(state===s)move(-4,{pair:[...chosen]})
  })
  submit.disabled=true
  s.hand.forEach((a,i)=>{
   const b=btn(names[a.c]+' '+(skills[a.n]||a.n),()=>{
    if(chosen.has(i))chosen.delete(i)
    else if(chosen.size<2)chosen.add(i)
    b.classList.toggle('on',chosen.has(i));submit.disabled=chosen.size!==2
   },grid)
  })
 }
 function pageHand(direction){
  const stride=parseFloat(hand.style.getPropertyValue('--cw'))+parseFloat(hand.style.getPropertyValue('--gap'))
  if(!stride)return
  const columns=Math.max(1,Math.round((hand.clientWidth-3)/stride))
  const left=direction===Infinity?hand.scrollWidth:direction===-Infinity?0:hand.scrollLeft+direction*columns*stride
  hand.scrollTo({left,behavior:allowMotion()?'smooth':'instant'})
 }
 $('#handRail .west').onclick=()=>pageHand(-1)
 $('#handRail .east').onclick=()=>pageHand(1)
 hand.addEventListener('keydown',e=>{
  const delta={ArrowLeft:-1,ArrowRight:1,Home:-Infinity,End:Infinity}[e.key]
  if(delta){e.preventDefault();pageHand(delta)}
 })
 filter.onclick=()=>sortCards('ready')
 window.addEventListener('resize',()=>{
  hand.classList.toggle('two14',!!prefs.double&&hand.childElementCount>7&&innerHeight>=620)
  window.sizeHand15?.()
 })
 let lastDraw='',lastHit=''
 function reaction(s,active){
  const bar=$('#actions')
  if(s.done)return
  if(luckyReady(s)&&active)btn('Đổi 2 lá',()=>exchange(s),bar)
  const hints=[]
  if(s.thread)hints.push('Tơ Hồng · '+s.thread.pair.map(k=>who[k]).join(' ↔ ')+' · '+s.thread.remaining+' lượt')
  if(s.firework)hints.push('🧨 '+s.firework+' lượt')
  if(s.dark)hints.push('Tắt đèn · '+s.dark)
  if(s.rules.mode==='teams')who.forEach((_,i)=>{
   const tag=$('#seat'+i+' .tag')
   if(tag)tag.dataset.team=i%2?'B':'A'
  })
  if(s.debt){
   const hunt=Number.isInteger(s.hunt),cap=hunt?Math.min(huntCap(s.rules),attackLimit(s)):attackLimit(s)
   const chain=(s.chain||[]).slice(-3).map(a=>who[a.p]+' '+a.n).join(' → ')
   hints.push(chain+' → '+who[s.turn]+(hunt?' · đến '+names[s.hunt]+', tối đa '+cap+' lá':Number.isFinite(cap)?' · trần '+cap:''))
   if(active){
    const actions=new Map()
    s.hand.forEach((a,i)=>{if(legal(s,a,i)&&!actions.has(a.n))actions.set(a.n,i)})
    if(actions.size)btn(actions.size===1?effect16(s,s.hand[actions.values().next().value]):actions.size+' cách đỡ',()=>{
     if(actions.size===1){selectCard(actions.values().next().value);return}
     previewState=s;show('Phản công')
     node(body,'p',hints.join(' · '))
     for(const [n,i] of actions)btn(skills[n]+' · '+effect16(s,s.hand[i]),()=>{
      dialog.close();if(state===s)selectCard(i)
     })
    },bar)
    btn(Number.isInteger(s.hunt)?'Bốc tới '+names[s.hunt]:'Bốc '+s.debt,()=>move(-1),bar)
   }
  }
  if(active&&!hints.length){
   prefs.seen??=[]
   const skill=s.hand.find((a,i)=>skills[a.n]&&legal(s,a,i)&&!prefs.seen.includes(a.n))
   if(skill){
    prefs.seen.push(skill.n);save()
    const b=btn('ⓘ '+skills[skill.n],()=>{
     previewState=s
     show(skills[skill.n]);node(body,'p',descriptions[skill.n])
     btn('Đã hiểu',()=>dialog.close())
    },bar)
    b.title=descriptions[skill.n]
   }
  }
  if(hints.length){
   const log=$('#log');log.textContent=hints.join(' · ');log.title=log.textContent
  }
 }
 window.render14=(s,active)=>{
  if(previewState&&previewState!==s)dialog.close()
  if(s.me>=0&&s.rules.mode==='lucky'&&!s.lucky?.[s.me]&&s.dry?.[s.me]&&active&&s.dry[s.me]<3)
   $('#log').textContent+=' · May mắn '+s.dry[s.me]+'/3'
  if(!panel.hidden&&(s.done||$('#actions .unoRace')))setTools(false)
  for(const [button,mode] of [[$('#sortColor'),'color'],[$('#sortNumber'),'number']]){
   button.hidden=s.me<0
   button.setAttribute('aria-pressed',String(sortMode===mode))
  }
  const valid=s.hand.filter((a,i)=>legal(s,a,i)).length
  filter.hidden=s.me<0||!active||!valid||!!s.debt||s.done
  filter.setAttribute('aria-pressed',String(sortMode==='ready'))
  filter.textContent=(sortMode==='ready'?'Thứ tự gốc':'Đánh được '+valid)
  filter.title=sortMode==='ready'?'Khôi phục thứ tự gốc':'Xếp các lá đánh được lên đầu tay bài'
  hand.classList.toggle('two14',!!prefs.double&&s.hand.length>7&&innerHeight>=620)
  hand.classList.toggle('marks14',!!prefs.marks)
  sortedHand(s).forEach(({a},k)=>{if(hand.children[k])hand.children[k].dataset.mark=marks[a.c]})
  const key=s.matchId+'-'+s.left+'-'+s.hand.length+'-'+s.drawn
  requestAnimationFrame(()=>{
   if(state!==s)return
   if(s.drawn>=0&&lastDraw!==key){
    hand.children[sortedHand(s).findIndex(x=>x.i===s.drawn)]?.scrollIntoView({inline:'center',block:'nearest'})
    lastDraw=key
   }
   window.refreshRange?.()
  })
  if(active&&s.debt&&prefs.buzz&&key!==lastHit){lastHit=key;navigator.vibrate?.(60)}
  who.forEach((_,k)=>$('#seat'+k)?.classList.toggle('danger14',s.counts[k]===1&&!s.done))
  reaction(s,active)
  if(s.done){
   if(s.rules.mode==='teams')$('#message h2').textContent=s.teamTie?'Hai đội hòa nhau':'Đội '+(s.finish[0]%2?'B':'A')+' thắng!'
   const again=$('#again')
   if(s.stage>=s.rules.rounds)again.textContent=session?'Chơi lại cùng nhóm':s.teamTie?'Đấu lại':(s.rules.mode==='teams'?s.finish[0]%2===s.me%2:s.finish[0]===s.me)?'Chơi tiếp':'Phục thù'
   const rec=readBook().rows.find(row=>row.match===s.matchId)
   if(rec)btn('Xem lại & chia sẻ',()=>detail(rec),$('#actions'))
  }
 }
 const tiers=['Đèn Giấy','Đèn Tre','Đèn Lụa','Đèn Ngọc','Đèn Vàng','Đèn Hoàng Gia','Huyền Thoại Phố Hội']
 async function ladder(week=false){
  show(week?'Bảng tuần':'Mùa tháng')
  btn('‹ Đại Hội',open14);btn(week?'Xem tháng':'Xem tuần',()=>ladder(!week))
  node(body,'p','Ván online toàn bộ ghế là tài khoản ZingMe khác nhau, không có máy. Thắng +30, còn lại +5. Mỗi 100 điểm lên một bậc. Tuần và tháng tính theo UTC.')
  const wrap=node(body,'div','Đang tải…')
  try{
   const data=await fetch(gtkMount+'/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'league',week,portalTicket:portalUser?.ticket})}).then(r=>r.json())
   if(!data.board)throw Error()
   wrap.textContent=data.board.length?'':'Chưa có điểm trong kỳ này.'
   prefs.reward=data.reward;save();applyTheme()
   if(data.reward){node(wrap,'p','🏅 Đã mở khung Nguyệt Quế từ mùa trước.')}
   const search=node(wrap,'input','')
   search.placeholder='Tìm bạn trên bảng'
   const list=node(wrap,'div','')
   search.oninput=()=>{
    list.replaceChildren()
    for(const p of data.board){
     if(!p.me&&!p.name.toLowerCase().includes(search.value.toLowerCase()))continue
     const line=node(list,'p','#'+p.pos+' · '+p.name+' · '+p.pts+' điểm · '+tiers[Math.min(6,Math.floor(p.pts/100))]+' · '+p.wins+'/'+p.played+' thắng · chuỗi '+p.streak)
     if(p.me)line.className='mine14'
    }
   }
   search.oninput()
  }catch{wrap.textContent='Bảng hạng cần kết nối máy chủ ZingMe.'}
 }
 window.open14=()=>{
  show('Đại Hội Đèn Lồng')
  btn('🏆 Bảng mùa',()=>ladder());btn('Bảng tuần',()=>ladder(true))
  btn('Nhiệm vụ tuần',()=>{dialog.close();openQuests()})
  const rows=readBook().rows
  node(body,'h3','Thống kê gần đây')
  const counts=new Map(),usage=new Map()
  for(const r of rows){
   const mode=streetModes[r.rules]||'Khác'
   const c=counts.get(mode)||[0,0]
   c[0]+=Number(r.rank===1);c[1]++;counts.set(mode,c)
   for(const n of r.skills||[])usage.set(n,(usage.get(n)||0)+1)
  }
  for(const [mode,[w,n]] of counts)node(body,'p',mode+' · '+w+'/'+n+' thắng ('+Math.round(100*w/n)+'%)')
  node(body,'p',[...usage].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([n,c])=>skills[n]+' ×'+c).join(' · '))
  node(body,'h3','Nhật ký · 20 ván gần nhất')
  if(!rows.length)node(body,'p','Hoàn thành ván đầu tiên để xem lại.')
  for(const r of rows.slice(0,20)){
   const b=btn(new Date(r.time).toLocaleString('vi-VN')+' · '+(streetModes[r.rules]||r.mode)+' · Hạng '+r.rank,()=>detail(r))
   b.disabled=!r.history?.length
  }
 }
 function detail(r){
  show('Hạng '+r.rank+' · '+(streetModes[r.rules]||r.mode))
  btn('‹ Nhật ký',open14)
  const events=r.history
  if(!events?.length)return
  const high=Math.max(...events.map(a=>a.debt))
  node(body,'p','Kết ván · '+events.at(-1).msg)
  node(body,'p','Nhiều nhất '+r.high+' lá · '+r.blocks+' phản đòn · Chuỗi phạt lớn nhất '+high)
  const line=node(body,'p',''),slider=node(body,'input','')
  slider.type='range';slider.min=0;slider.max=events.length-1;slider.value=slider.max
  slider.oninput=()=>{
   const a=events[slider.value]
   line.textContent='Lượt '+(+slider.value+1)+'/'+events.length+' · '+a.msg+'\n'+a.counts.map((n,k)=>r.players[k]+' '+n).join(' · ')
  }
  slider.oninput()
  for(const d of [-1,1])btn(d===1?'Sau ›':'‹ Trước',()=>{slider.value=+slider.value+d;slider.oninput()})
  btn('Tải ảnh thành tích',()=>{
   const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=560
   const ctx=canvas.getContext('2d'),bg=ctx.createLinearGradient(0,0,1000,560)
   bg.addColorStop(0,'#061832');bg.addColorStop(1,'#00635b');ctx.fillStyle=bg;ctx.fillRect(0,0,1000,560)
   ctx.strokeStyle='#ffca71';ctx.lineWidth=4;ctx.strokeRect(25,25,950,510)
   ctx.textAlign='center';ctx.fillStyle='#ffdc91'
   for(const [text,y,size] of [['SẮC ĐÈN  ·  ĐẠI HỘI ĐÈN LỒNG',110,38],['Hạng '+r.rank,260,106],[r.players[r.me]+' · '+r.size+' người',355,48],[r.skills.length+' kỹ năng  ✦  '+r.blocks+' lần phản đòn',445,34]]){
    ctx.font='bold '+size+'px sans-serif';ctx.fillText(text,500,y,900)
   }
   const a=document.createElement('a');a.download='sac-den.png';a.href=canvas.toDataURL();a.click()
  })
 }
 window.week14=(line,rows)=>{
  const week=Math.floor((Date.now()/86400000+3)/7)
  const games=rows.filter(r=>Math.floor((r.time/86400000+3)/7)===week)
  if(festival.week!==week){festival.week=week;festival.weekClaims=[]}
  const goals=[
   ['Thắng sau khi cầm hơn 15 lá',r=>r.rank===1&&r.high>15,1],
   ['Phản đòn',r=>r.blocks,3],['Bắt UNO',r=>r.caught,1],
   ['Thắng không đổi màu',r=>r.rank===1&&r.noWild,1],['Chơi cùng bạn',r=>r.friends,5],
   ['Thắng bằng kỹ năng',r=>r.rank===1&&r.lastSkill,1],['Lật kèo trước người còn 1 lá',r=>r.rank===1&&r.comeback,1]]
  goals.forEach(([name,test,target],i)=>{
   const n=games.reduce((v,r)=>v+Number(test(r)||0),0),done=festival.weekClaims.includes(i)
   line('Tuần · '+name+' '+Math.min(n,target)+'/'+target,done?'Đã nhận':'+60 xu',done||n<target,()=>{
    festival.weekClaims.push(i);festival.coins+=60
    festival.badges??=[]
    if(!festival.badges.includes(name))festival.badges.push(name)
   })
  })
 }
 const themes=[['Gốc','',''],['Mùa Hoa Giấy','🌸','#ff9fc4'],['Long Vương','🐉','#ffc34d'],['Ngân Hà','🌌','#bca7ff'],['Biển Đêm','🌊','#63e7ff'],['Lễ Hội Ma','🎃','#ff954b'],['Kim Cương','💎','#d3fbff'],['Mèo Thần Tài','🐱','#ffda71'],['Cyber Hội An','⚡','#54ffb7']]
 function applyTheme(){
  const [,icon,color]=themes[festival.theme14]||themes[0]
  document.body.dataset.bundle=festival.theme14||0
  document.body.classList.toggle('theme14',!!icon)
  document.body.classList.toggle('laurel14',!!prefs.reward)
  document.body.style.setProperty('--icon14',JSON.stringify(icon))
  document.body.style.setProperty('--ink14',color)
 }
 window.themes14=(list,button)=>{
  const box=node(list,'div','');node(box,'strong','Bộ sưu tập Đại Hội')
  themes.forEach(([name,icon],i)=>{
   const id='bundle'+i,price=i<2||festival.owned.includes(id)?0:120
   const b=button(box,icon+' '+name+(price?' · 120 xu':''),()=>{
    if(price){festival.coins-=price;festival.owned.push(id)}
    festival.theme14=i;saveFestival();applyTheme();market()
   })
   b.disabled=price>festival.coins;b.classList.toggle('on',(festival.theme14||0)===i)
  })
  if(festival.badges?.length)node(box,'p','🏅 '+festival.badges.join(' · '))
 }
 applyTheme()
}
