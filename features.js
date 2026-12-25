let avatar=0,sortMode='',bundle=[]
let netMode='join'
function togglePets(open=$('#avatars').hidden){
 $('#avatars').hidden=!open
 $('#petChoice').setAttribute?.('aria-expanded',String(open))
}
function setNetMode(mode){
 if((mode==='create')!==(netMode==='create'))$('#roomPass').value=''
 netMode=mode
 for(const [id,key] of [['joining','join'],['creating','create'],['watching','watch']]){
  $('#'+id).setAttribute?.('aria-pressed',String(mode===key))
 }
 $('#createOptions').hidden=mode!=='create'
 $('#joinOptions').hidden=mode==='create'
 $('#watchNote').hidden=mode!=='watch'
 $('#restoreSeat').hidden=mode!=='join'
 $('#restoreSeat').open=false
 $('#warn').textContent=''
 $('#passLabel').textContent=mode==='create'?'Mật khẩu (tùy chọn)':'Mật khẩu (nếu có)'
 $('#roomPass').placeholder=mode==='create'?'Để trống nếu không cần mật khẩu':'Mật khẩu phòng'
 $('#netAction').textContent={join:'Tham gia',create:'Mở phòng',watch:'Vào xem'}[mode]
 togglePets(false)
}
function pickAvatar(i){
 avatar=i
 $('#petChoice').innerHTML=portrait(i,player.frame)+'<span>✎</span>'
 togglePets(false)
 $('#avatars').innerHTML=petNames.map((n,k)=>'<button aria-label="'+n+'" class="'+(i===k?'on':'')+'" onclick="pickAvatar('+k+')">'+portrait(k,player.frame)+'</button>').join('')
}
function loadPrefs(){
 applyPlayer()
 setNetMode('join')
}
function sortCards(mode){sortMode=sortMode===mode?'':mode;render()}
function sortedHand(s){
 const arr=s.hand.map((a,i)=>({a,i}))
 const value=a=>typeof a.n==='number'?a.n:10+Object.keys(skills).indexOf(a.n)
 if(sortMode==='ready')return arr.sort((a,b)=>Number(legal(s,b.a,b.i))-Number(legal(s,a.a,a.i)))
 if(sortMode)arr.sort(({a},{a:b})=>sortMode==='color'?a.c-b.c||value(a)-value(b):value(a)-value(b)||a.c-b.c)
 return arr
}
function groupDialog(){
 const a=state.hand[bundle[0]]
 $('#choice h1').textContent='Chọn các lá số '+a.n
 const buttons=state.hand.map((c,i)=>c.n!==a.n?'':'<button style="--c:'+colors[c.c]+'" class="'+(bundle.includes(i)?'on':'')+'" onclick="toggleGroup('+i+')" '+(bundle[0]===i?'disabled':'')+'>'+marks[c.c]+' '+names[c.c]+'</button>').join('')
 const last=state.hand[bundle.at(-1)]
 $('#options').innerHTML='<div id=groupPicks>'+buttons+'</div><p>Màu tiếp theo · '+names[last.c]+'</p>'+
 (state.rules.call&&state.hand.length-bundle.length===1?'<button onclick="announceGroup()">'+(announced?'✓ Đã báo':'⚑ Báo một lá')+'</button>':'')+
 '<button class=gold onclick="sendGroup()">Đánh '+bundle.length+' lá</button>'
 if(!selection.open)selection.showModal()
}
function announceGroup(){announced=!announced;groupDialog()}
function toggleGroup(i){
 if(i===bundle[0])return
 if(bundle.includes(i))bundle=bundle.filter(k=>k!==i)
 else bundle.push(i)
 groupDialog()
}
function sendGroup(){move(bundle[0],{group:bundle.slice(1)})}
function reportRows(title,html){
 $('#report h1').textContent=title
 $('#rows').innerHTML=html
 $('#report').showModal()
}
function openLog(){
 if(state.trail?.length){
  reportRows('Ba lượt gần nhất','<div id="trail"></div>')
  for(const msg of state.trail){
   const line=document.createElement('p');line.textContent=msg;$('#trail').append(line)
  }
  return
 }
 reportRows('Lá vừa đánh',state.recent.map(c=>'<div class=line>'+who[c.p]+'<b style="padding:5px 10px;color:white;border-radius:9px;background:'+colors[c.c]+'">'+marks[c.c]+' '+(skills[c.n]||c.n)+'</b></div>').join('')||'Chưa ai đánh bài.')
}
function rankTable(s){
 if(s.rules.mode==='teams'&&s.done){
  const win=s.finish[0]%2
  const journal=s.journal||[]
  const tally=who.map((w,p)=>journal.filter(a=>a.p===p&&a.kind==='play').length)
  const contribution=p=>tally[p]+2*(s.counters?.[p]||0)+2*(s.catches?.[p]||0)+(s.counts[p]===0?4:0)
  return [win,1-win].map((side,index)=>{
   const pair=[side,side+2]
   const best=pair.reduce((a,b)=>contribution(b)>contribution(a)?b:a)
   return '<div class="duo15"><strong>'+(s.teamTie?'Hòa':index?'🥈':'🥇')+' Đội '+(side?'B':'A')+' · '+s.scores[side]+' điểm</strong>'+
    pair.map(p=>'<div>'+who[p]+(p===best&&tally[p]?' ⭐':'')+' · '+s.counts[p]+' lá · '+tally[p]+' lượt đánh · '+(s.counters?.[p]||0)+' phản đòn</div>').join('')+'</div>'
  }).join('')+'<small>⭐ Đóng góp đội · Đánh +1, phản đòn hoặc bắt UNO +2, hết bài +4</small>'
 }
 const order=who.map((_,i)=>i).sort((a,b)=>s.scores[b]-s.scores[a]||(s.done?roundRank(s,a)-roundRank(s,b):0))
 return '<div class="standing labels"><span>Tổng hạng</span><span>Hạng ván</span><span>Còn lại</span><span>Điểm</span></div>'+order.map(i=>{
  const place=1+order.findIndex(k=>s.scores[k]===s.scores[i])
  const rank=s.done?'#'+roundRank(s,i):'—'
  return '<div class="standing '+(s.me===i?'mine':'')+'"><span>#'+place+' · '+who[i]+'</span><span>'+rank+'</span><span>'+s.counts[i]+' lá</span><b>'+s.scores[i]+'</b></div>'
 }).join('')
}
function standings(){reportRows('Bảng điểm',rankTable(state))}
let pingStart
function pingRoom(){
 if(session&&socket?.readyState===1){
  pingStart=Date.now()
  socket.send(JSON.stringify({op:'ping'}))
 }
}
setInterval(pingRoom,5000)
function recoverSeat(){
 const code=$('#code').value.trim().toUpperCase(),key=$('#seatKey').value.trim()
 if(!/^[A-F0-9]{6}$/.test(code)||key.length!==36)return showError('Cần mã phòng 6 ký tự và mã ghế riêng.')
 connect({op:'resume',code,key})
}
function saveKey(){
 if(!session||session.me<0)return
 prompt('Phòng '+session.code+' · Lưu riêng mã ghế này để khôi phục. Ai có mã có thể chơi thay bạn. Không gửi cùng link mời.',session.key)
}
