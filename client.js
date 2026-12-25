let game,state,who,timer,session=null,revision=-1,pending=false
const net=$('#net'),hall=$('#hall'),desk=$('#desk'),room=$('#room'),warn=$('#warn')
function newTable(){
 if(session&&!confirm('Rời phòng? Ghế của bạn sẽ được giữ nhưng bạn sẽ không thể tiếp tục ván này nếu vào bàn mới.'))return
 $('#editLocal').open=false
 $('#setup').showModal()
}
function openNet(){
 if(location.protocol!=='file:'&&navigator.onLine===false){alert('Cần kết nối mạng để vào phòng. Bạn vẫn có thể đấu với máy.');return}
 if(session){alert('Bạn đang ở phòng '+session.code);return}
 setNetMode('join');$('#roomPass').value='';$('#seatKey').value=''
 const offline=location.protocol==='file:'
 $('#formNet').hidden=offline
 warn.textContent=offline?'Hãy chạy server.js trong bộ mã nguồn và mở địa chỉ máy chủ để tạo phòng.':''
 applyPlayer()
 net.showModal()
}
let announced=false,offset=0
const selection=$('#choice')
function chosenBotOption(name){
 return $('#setup input[name='+name+']:checked').value
}
function preferences(prefix){
 const input=k=>$('#'+prefix+k)
 return {balance:input('Balance')?.value,trial:!!input('Trial')?.checked,friendly:!!input('Friendly')?.checked,expansion:!!input('Expansion')?.checked,mode:input('Mode').value,free:input('Free').checked,catchUno:input('CatchUno').checked,numberEnd:input('NumberEnd').checked,noWild:input('NoWild').checked,strict:input('Strict').checked,duel:input("Duel").checked,rank:input('Rank').checked,multi:input('Multi').checked,level:prefix==='local'?chosenBotOption('difficulty'):input('Level').value,rounds:+input('Rounds').value,seconds:+input('Time').value,stack:input('Stack').checked,instant:input('Instant').checked,call:input('Call').checked}
}
function goHome(){
 if(typeof streetClose==='function')streetClose()
 $('#leaveDialog').close()
 $('#leaveTable').textContent='Trang chủ'
 if(typeof lanternHome==="function")lanternHome()
 clearFlight()
 applyPlayer()
 closeLobbyDialogs()
 disconnect()
 clearTimeout(timer)
 state=null;session=null;previous=null;seen=[];revision=-1
 try{sessionStorage.removeItem(seatStorageKey)}catch{}
 room.hidden=hall.hidden=desk.hidden=true
 $('#home').hidden=false
 if(net.open)net.close()
 selection.close()
 $('#report').close()
 $('#chatLog').textContent=''
 $('#chatToggle').textContent='Chat'
 $('#status').textContent=''
}
function exitNow(){
 $('#leaveDialog').close()
 if(session)requestGame('leave')
 else goHome()
}
function homePage(){
 if(!session&&(!state||state.done))return goHome()
 const online=!!session
 $('#exitTitle').textContent=$('#confirmExit').textContent=online?'Rời phòng':'Rời ván'
 $('#exitNote').textContent=!online?'Chỉ tiến độ đã lưu được giữ lại.':
  state&&!state.done&&session.me>=0?'Máy sẽ thay bạn. Bạn sẽ không thể trở lại ghế này.':
  session.me===hostIndex&&roster?.bots.some((b,i)=>!b&&i!==hostIndex)?'Quyền chủ phòng sẽ chuyển sang người khác.':'Trở về trang chủ Sắc Đèn?'
 $('#leaveDialog').showModal()
}
function start(carry=false){
 $('#home').hidden=true
 previous=null;round++

 clearTimeout(timer)
 session=null
 offset=0
 try{sessionStorage.removeItem(seatStorageKey)}catch{}
 room.hidden=hall.hidden=true
 desk.hidden=false
 $('#status').textContent=''
 who=carry?who:soloNames($('#localMode').value==='teams'?3:+chosenBotOption('opponents'))
 game=deal(who,preferences('local'),carry?game:null)
 if(typeof beginStats==='function')beginStats()
 state=view(game,0)
 announced=false
 render()
}
function replay(){if(session)requestGame('start');else start(true)}
function toggleCall(){announced=!announced;render()}
// Cache only elements whose children are owned by the renderer.
const lastMarkup=new WeakMap()
function paint(selector,make,key){
 const el=$(selector)
 if(lastMarkup.get(el)===key)return
 el.innerHTML=make()
 lastMarkup.set(el,key)
}
function render(){
 const s=state
 if(!s)return
 seats(s)
 const active=!s.done&&s.me===s.turn&&!unoWaiting(s,Date.now()+offset)
 const can=(a,i)=>legal(s,a,i)
 const playable=s.hand.some(can)
 const draw=active&&s.drawn<0&&(s.rules.free||s.debt>0||!playable)
 const hunt=Number.isInteger(s.hunt)?'Đến '+names[s.hunt]+' · tối đa '+Math.min(huntCap(s.rules),attackLimit(s)):''
 $('#arena').style?.setProperty?.('--turn-color',colors[s.color])
 $('#tone').textContent=names[s.color]
 $('#tone').style.background=colors[s.color]
 paint('section',()=>'<label><button class="card back '+(draw?'target':'')+'" onclick="move(-1)" '+(draw?'':'disabled')+'>'+backDesign()+'</button>'+(hunt|| (s.debt?'Bốc phạt +'+s.debt:'Bốc bài · '+s.left))+'</label><label>'+face(s.topCard)+'Chồng đánh</label>',[s.topCard.c,s.topCard.n,draw,s.left,s.debt,hunt].join('|'))
 const hint=hunt?'Đỡ hoặc bốc '+hunt:s.debt?'Chống đỡ hoặc bốc '+s.debt+' lá':s.drawn>=0?'Đánh lá vừa bốc hoặc giữ lại':!playable?'Bốc một lá':draw?'Đánh hoặc bốc':'Bấm lá sáng để đánh'
 $('#message h2').textContent=s.done?(s.finish[0]===s.me?'Bạn thắng!':who[s.finish[0]]+' thắng!'):(s.dir===1?'↻ ':'↺ ')+(s.bonus?'Lượt thưởng · ':'Lượt của ')+who[s.turn]+(active?' — '+hint:'…')
 $('#log').textContent=s.msg+(s.debt?' → '+who[s.turn]+' đỡ hoặc bốc '+(hunt||s.debt):'')
 if(unoWaiting(s,Date.now()+offset))$('#message h2').textContent='Chờ '+who[s.uno.p]+' hô UNO!'
 if(s.remainingTurns<=10&&!s.done)$('#log').textContent='Còn '+s.remainingTurns+' lượt · '+$('#log').textContent
 if(s.frozen===s.me&&active)$('#log').textContent='❄ Khóa kỹ năng · '+$('#log').textContent
 if(active&&playable&&$('#coach').checked){
  const pick=strategy(s).i
  if(pick>=0)$('#log').textContent+=' · Gợi ý '+(skills[s.hand[pick].n]||s.hand[pick].n)+marks[s.hand[pick].c]
 }
 $('#again').hidden=!s.done||!!session&&session.me!==hostIndex
 const canLeaveOne=s.rules.multi&&s.drawn<0&&s.hand.length>2&&s.hand.some((a,i)=>
  typeof a.n==='number'&&can(a,i)&&s.hand.filter(b=>b.n===a.n).length>=s.hand.length-1)
 const canSwapOne=s.hand.length>1&&s.hand.some((a,i)=>a.n==='⇄'&&can(a,i))&&s.counts.some((n,p)=>p!==s.me&&n===1)
 const mayCall=s.hand.some((a,i)=>['✉','✿'].includes(a.n)&&s.hand.length===3&&can(a,i))||s.hand.some((a,i)=>['⟳','↻','✧'].includes(a.n)&&can(a,i)&&s.counts.includes(1))||s.hand.length===2&&s.hand.some((a,i)=>a.n!=="⇄"&&can(a,i))||canLeaveOne||canSwapOne
 $('#actions').innerHTML=(active&&(s.silent!==s.me||s.hand.some((a,i)=>a.n==='⬡'&&can(a,i)))&&s.rules.call&&mayCall?'<button class="'+(announced?'on':'gold')+'" onclick="toggleCall()">'+(announced?'✓ Đã báo một lá':(s.hand.length>2&&canSwapOne?'Báo trước khi đổi':'Hô UNO!'))+'</button>':'')+(active&&s.drawn>=0?'<button onclick="move(-2)">Giữ lá vừa bốc</button>':'')
 $('#tools').hidden=false
 $('#tools button:first-child').hidden=$('#tools button:nth-child(2)').hidden=s.done||s.me<0
 $('#tools button:first-child').className=sortMode==='color'?'on':''
 $('#tools button:nth-child(2)').className=sortMode==='number'?'on':''
 if(s.done)recordRound(s)
 $('#scoreBox').hidden=!s.done
 handWarning(s)
 $('#scoreBox').innerHTML=s.done?roundResult(s):''
 $('#again').textContent=s.stage<s.rules.rounds?'Ván tiếp theo':'Chơi lại'
 $('#reactions').hidden=s.me<0||s.done
 paint('footer',()=>sortedHand(s).map(({a,i})=>face(a,active&&can(a,i)?'selectCard('+i+')':'')).join(''),JSON.stringify([s.hand,sortMode,active,active&&s.color,active&&s.topCard.n,s.debt,s.drawn,s.counts,s.frozen,s.lastSilence,s.dark,s.mirrored,s.redirected,s.deckSize]))
 $('#info').textContent=['Ván '+s.stage+'/'+s.rules.rounds,s.rules.rank?'Xếp hạng':'Thắng nhanh',s.rules.multi?'Đánh nhóm':'Đánh đơn',s.rules.call?'Báo một lá':'Tắt báo bài',s.rules.stack?'Cộng dồn':'Không cộng dồn',s.rules.instant?'Được đánh lá vừa bốc':'Bốc xong qua lượt'].join('  ·  ')
 if(s.done){
  const result=who.map((w,i)=>w+' · '+s.counts[i]).join('　')
  $('#log').textContent=(s.sunset?'Hết lượt · ':'')+'Bài còn lại　'+result
 }
 updateClock()
 effects(s)
 if(typeof streetRender==='function')streetRender(s)
 if(typeof updateFestival==='function')updateFestival(s)
 if(typeof lanternRender==='function')lanternRender(s)
 if(typeof render14==='function')render14(s,active)
 if(typeof render15==='function')render15(s,active)
 if(typeof polish16==='function')polish16(s,active)
}
function selectCard(i){
 if(typeof confirm15==="function"&&confirm15(i))return
 return commitCard15(i)
}
function commitCard15(i){
 sourcePoint=point(document.querySelectorAll?.('footer .card')[sortedHand(state).findIndex(c=>c.i===i)])
 const n=state.hand[i].n
 if(n==='◉?'){
  $('#choice h1').textContent='Tiên Tri · Chọn lá trên cùng'
  $('#options').innerHTML=(state.forecast||[]).map((a,k)=>face(a,'move('+i+',{peek:'+k+'})')).join('')
  selection.showModal();return
 }
 if(state.rules.multi&&state.drawn<0&&typeof n==='number'&&state.hand.filter(a=>a.n===n).length>1){
  bundle=[i];groupDialog();return
 }
 const color=['◈','+?'].includes(n)
 if(!color&&(!pickTarget(n)||n==='×'&&(!state.rules.catchUno||!state.rules.call)||n==='⇄'&&state.hand.length===1))return move(i)
 $('#choice h1').textContent=color?'Chọn màu':skills[n]+' · Chọn người'
 $('#options').innerHTML=(color?names:who).map((label,k)=>!color&&(allyBlocked(state.rules,state.me,k,n)||k===state.me||!state.counts[k]||n==='×'&&(state.counts[k]!==2||state.lastSilence===k))?'':'<button style="background:'+(color?colors[k]:'#285061')+';color:white" onclick="move('+i+',{'+(color?'color':'target')+':'+k+'})">'+(color?label:(state.rules.mode==='teams'?(k%2===state.me%2?'🤝 Cùng đội · ':'🎯 Đối thủ · '):'')+label+' · '+state.counts[k]+' lá'+(n==='⇄'?' · Bạn nhận '+state.counts[k]+', trả '+(state.hand.length-1):''))+'</button>').join('')
 selection.showModal()
}
function move(i,o={}){
 selection.close()
 const leavesOne=i>=0&&(state.hand[i]?.n==='⇄'&&state.hand.length>1?state.counts[o.target]===1:state.hand.length-(o.group?.length||0)===2)
 o.call=(leavesOne||['✉','✿','⟳','↻','✧'].includes(state.hand[i]?.n))&&(announced||!session&&!state.rules.rank&&$('#assistCall').checked)
 if(session)return requestGame('move',i,o)
 const p=game.turn
 if(expire(game,who)||play(game,who,p,i,o))afterMove(p)
}
function afterMove(p){
 if(typeof countMove==='function')countMove()
 clearTimeout(timer)
 announced=false
 selection.close()
 state=view(game,0)
 render()
 queueBot()
}
function queueBot(){
 if(!game.done&&!unoWaiting(game)&&game.turn)timer=setTimeout(()=>{
  const prev=game.turn
  autoMove(game,who)
  afterMove(prev)
 },typeof botDelay==="function"?botDelay():800)
}
function updateClock(){
 $('#clock').classList?.remove('urgent')
 if(!state||state.done||!state.deadline){$('#clock').textContent=state?.done?'':'∞';return}
 const ring=$('.live .portrait')
 if(ring)ring.style.setProperty?.('--progress',Math.min(100,Math.max(0,(state.deadline-Date.now()-offset)/(state.rules.seconds*10)))+'%')
 const sec=Math.max(0,Math.ceil((state.deadline-Date.now()-offset)/1000))
 if(sec<=5)$('#clock').classList?.add('urgent')
 timeAlert(state,sec)
 if($('#clock').textContent!=='◷ '+sec+' s')$('#clock').textContent='◷ '+sec+' s'
 $('#clock').style.color=sec<=5?'#ff947e':'#ffdf9e'
}
setInterval(()=>{
 if(!session&&state&&settleUno(game,who)){afterMove(game.turn);return}
 if(!state||state.done||!state.deadline)return
 if(!session&&(net.open||$('#setup').open))return
 if(!document.hidden)updateClock()
 if(!session){
  const p=game.turn
  if(expire(game,who))afterMove(p)
 }
},150)
let chatLines=[]
let socket=null,retryId,attempt=0,hostIndex=0,roster=null
function linkStatus(lost){
 $('#linkState').hidden=!lost
 if(lost){
  $('#linkText').textContent='Đang nối lại'+(session?' · Bàn '+session.code:'')+' · Lần '+Math.max(1,attempt)
  $('#ping').hidden=true
 }else if(session)$('#ping').hidden=false
}
function retryNow(){
 if(!session||$('#linkState').hidden)return
 if(socket?.wake){socket.wake();return}
 if(socket?.readyState===0)return
 connect({op:'resume',...session})
}
function disconnect(){
 linkStatus(false)
 pending=false
 clearTimeout(retryId)
 const prev=socket;socket=null;prev?.close()
 $('#saveSeat').hidden=true
 $('#ping').hidden=true
 $('#chatToggle').hidden=true
 $('#chatPane').hidden=true
 roster=null
 chatLines=[]
 attempt=0
}
function showError(msg){(net.open?warn:session&&!state?$('#copyNote'):$('#status')).textContent=msg}
function connect(first){
 clearTimeout(retryId)
 if(socket)socket.close()
 const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/live')
 const timeout=setTimeout(()=>{if(ws.readyState!==1)ws.close()},8500)
 ws.onopen=()=>{
  clearTimeout(timeout)
  if(socket===ws)ws.send(JSON.stringify({...first,portalTicket:portalUser?.ticket}))
 }
 ws.onmessage=e=>{
  if(socket!==ws)return
  const d=JSON.parse(e.data)
  if(d.event==='emoji'){bubble(d.seat,d.i,d.target);return}
  if(d.event==='chat'){
   chatLines.push(d.item)
   if(chatLines.length>30)chatLines.shift()
   updateChat(chatLines)
   return
  }
  if(d.event==='audience'){
   if(roster){roster.audience=d.audience;roomLabel(roster)}
   return
  }
  if(d.pong){showPing(Date.now()-pingStart);return}
  if(d.error){
   pending=false
   if(d.fatal&&session)goHome()
   showError(d.error)
   return
  }
  if(d.left){goHome();return}
  attempt=0;linkStatus(false)
  applyPacket(d)
 }
 ws.onclose=()=>{
  clearTimeout(timeout)
  if(socket!==ws)return
  socket=null
  if(!session){if(net.open&&!warn.textContent)showError('Chưa kết nối được máy chủ. Hãy thử lại.');return}
  pending=false;linkStatus(true)
  retryId=setTimeout(()=>{if(session)connect({op:'resume',...session})},Math.min(6000,500*2**Math.min(4,attempt++)+Math.random()*250))
 }
}
function requestGame(op,i,extra={}){
 if(['create','join','watch'].includes(op)){
  warn.textContent=''
  connect({op,listed:!!$('#listed15')?.checked,watchable:!!$('#watch15')?.checked,street:true,avatar,frame:player.frame,title:$('#roomTitle').value.trim(),limit:+$('#limit').value,password:$('#roomPass').value,name:$('#nickname').value.trim(),code:$('#code').value.trim().toUpperCase()})
  return
 }
 if(socket?.readyState!==1){
  if(op==='leave')goHome()
  else showError('Kết nối đang gián đoạn.')
  return
 }
 if(op==='move'&&pending)return
 if(op==='move')pending=true
 socket.send(JSON.stringify({op,rev:revision,i,...extra,rules:op==='rules'?preferences('host'):op==='start'?roster?.tableRules:undefined}))
}
function roomLabel(d){
 if(!d.state)$('#hallLabel').textContent='PHÒNG CHỜ'+(d.audience?' · '+d.audience+' ĐANG XEM':'')
 room.textContent='● '+d.title+' · '+d.code+' · '+who.length+'/'+d.limit+(d.me<0?' · Khán giả':d.me===hostIndex?' · Chủ phòng':'')+(d.audience?' · '+d.audience+' xem':'')
}
function applyPacket(d){
 $('#leaveTable').textContent='Rời phòng'
 pending=false
 offset=d.now-Date.now()
 if(d.me>=0&&d.chat){chatLines=d.chat;updateChat(chatLines)}
 if(session&&revision===d.rev&&!d.key)return
 $('#home').hidden=true
 $('#status').textContent=''
 clearTimeout(timer)
 if(!session){
  $('#copyNote').textContent='Gửi mật khẩu riêng cho bạn bè nếu có.'
  if(d.me>=0||net.open){
   player.name=d.me>=0?d.who[d.me]:$('#nickname').value.trim()
   player.icon=d.me>=0?d.avatars[d.me]:avatar
   rememberPlayer()
  }
  $('#roomPass').value=''
  $('#seatKey').value=''
 }
 round=d.round
 const persist=d.key||session?.me!==d.me
 session={code:d.code,key:d.key||session?.key,me:d.me}
 if(persist)try{sessionStorage.setItem(seatStorageKey,JSON.stringify(session))}catch{}
 revision=d.rev;who=d.who;hostIndex=d.host;roster=d
 if(typeof signals15==="function")signals15(d)
 const sameTurn=state&&d.state&&state.turn===d.state.turn&&state.deadline===d.state.deadline&&state.me===d.state.me&&state.msg===d.state.msg&&state.left===d.state.left&&JSON.stringify(state.hand)===JSON.stringify(d.state.hand)&&!d.state.done
 state=d.state
 if(!sameTurn){
  announced=false
  selection.close()
 }
 $('#hostSettings').hidden=session.me!==hostIndex
 if(net.open)net.close()
 room.hidden=false
 roomLabel(d)
 $('#saveSeat').hidden=d.me<0
 $('#ping').hidden=false
 $('#chatToggle').hidden=d.me<0
 if(d.key){
  $('#copyNote').textContent=d.protectedRoom?'Gửi mật khẩu riêng cho bạn bè.':''
  pingRoom()
 }
 hall.hidden=!!state
 desk.hidden=!state
 $('#invite').textContent=d.code
 if(!state)lobby(d);else closeLobbyDialogs()
 render()
}
function updateChat(chat){
 $('#chatToggle').hidden=false
 if(typeof liveChat==='function')liveChat(chat)
 const log=$('#chatLog')
 const text=chat.map(c=>c.name+' › '+c.text).join('\n')
 if(text!==log.textContent){
  if($('#chatPane').hidden&&(!state||$('#streetSocial').hidden))$('#chatToggle').textContent='Chat •'
  log.textContent=text
  log.scrollTop=log.scrollHeight
 }
}
function chatPanel(){
 if(session&&state&&!state.done&&typeof toggleFeed==='function')return toggleFeed()
 const pane=$('#chatPane')
 pane.hidden=!pane.hidden
 $('#chatToggle').textContent='Chat'
 if(!pane.hidden){$('#chatInput').focus();$('#chatLog').scrollTop=$('#chatLog').scrollHeight}
}
function submitChat(){
 const input=$('#chatInput')
 if(input.value.trim()){requestGame('chat',null,{text:input.value});input.value=''}
}
net.addEventListener?.('close',()=>{if(!session)disconnect()})
intro()
loadPrefs()
if(portalBoot&&window.parent!==window){
 window.parent.postMessage({channel:'zingme-gtk-sdk',id:'uno_'+crypto.randomUUID(),type:'READY',payload:{}},gtkMount?location.origin:portalBoot.origin)
}
if(location.protocol!=='file:'&&navigator.onLine!==false){
 const inviteCode=new URLSearchParams(location.search).get('room')
 try{session=JSON.parse(sessionStorage.getItem(seatStorageKey))}catch{}
 if(inviteCode&&/^[0-9A-F]{6}$/.test(inviteCode)&&inviteCode!==session?.code){
  session=null;$('#code').value=inviteCode;openNet()
 }else if(session){
  $('#home').hidden=true;room.hidden=false;room.textContent='Kết nối lại…'
  connect({op:'resume',...session})
 }
}
