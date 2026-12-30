function showPing(ms){
 const el=$('#ping')
 el.textContent=(ms<160?'Tốt':ms<400?'Vừa':'Chậm')+' · '+ms+' ms'
 el.style.color=ms<160?'#9af2ce':ms<400?'#ffdf97':'#ffa29c'
}
async function inviteURL(){
 const code=session.code
 if(gtkMount)return location.origin+gtkMount+'/play?room='+code
 let base=location.origin
 if(['localhost','127.0.0.1'].includes(location.hostname)){
  const ips=await (await fetch('/lan')).json()
  if(!ips.length)throw Error()
  base='http://'+ips[0]+':'+location.port
 }
 return base+'/?room='+code
}
async function copyInvite(link){
 let text=session.code
 if(link)try{text=await inviteURL()}catch{$('#copyNote').textContent='Chưa tìm được IP mạng nội bộ. Hãy gửi mã phòng.';return}
 try{await navigator.clipboard.writeText(text);$('#copyNote').textContent='Đã sao chép '+text}
 catch{prompt('Sao chép để mời bạn',text)}
}
function qrMatrix(url){
 const qr=new InviteQR(0,0)
 qr.addData(url);qr.make()
 return qr.modules
}
async function showInvite(){
 const current=session.code
 try{
  const url=await inviteURL()
  if(current!==session?.code||state)return
  const matrix=qrMatrix(url),size=matrix.length+8
  const canvas=$('#qrCanvas')
  canvas.width=canvas.height=size*8
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle='#0b1730'
  matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)ctx.fillRect((x+4)*8,(y+4)*8,8,8)}))
  $('#qrTitle').textContent='Vào phòng '+current
  $('#qrLink').textContent=url
  $('#qrDialog').showModal()
 }catch{$('#copyNote').textContent='Chưa tạo được QR. Hãy gửi mã phòng.'}
}
function manageRoom(){
 $('#newTitle').value=roster.title
 $('#passAction').value='keep'
 $('#newPass').hidden=true
 $('#newPass').value=''
 $('#editRoom').showModal()
}
function submitRoom(e){
 e.preventDefault()
 const title=$('#newTitle').value.trim(),mode=$('#passAction').value
 const password=mode==='change'?$('#newPass').value:''
 if(!title||mode==='change'&&!password.trim())return alert('Vui lòng nhập tên phòng và mật khẩu mới nếu đã chọn đổi.')
 $('#editRoom').close()
 requestGame('manage',null,{title,mode,password})
}
function openTableRules(){
 const rules=roster.tableRules||settings()
 for(const [key,value] of Object.entries(rules)){
  const el=$(key==='seconds'?'#hostTime':'#host'+key[0].toUpperCase()+key.slice(1))
  if(!el)continue
  if(typeof value==='boolean')el.checked=value
  else el.value=value
 }
 $('#rulesEditor').showModal()
}
function tableSummary(o){
 return [streetModes[o.mode]+(o.trial?' · 4 lá thử nghiệm':'')+(o.friendly?' · Có thể đánh đồng đội':'')+(o.expansion?' + Đại Hội':''),o.duel?'Đảo chiều thưởng lượt 1–1':'Luật chuẩn',o.rounds+' ván',o.seconds?o.seconds+' giây/lượt':'Không giới hạn giờ','BOT '+({easy:'dễ',normal:'thường',hard:'khó'})[o.level],o.rank?'Xếp hạng':'Thắng nhanh',o.multi?'Đánh nhóm':'Đánh đơn','Chỉ chốt bằng lá số',o.call?'Báo một lá':'Không báo bài',o.stack?'Cộng dồn':'Không cộng dồn',o.instant?'Được đánh lá vừa bốc':'Bốc xong qua lượt'].join(' · ')
}
function closeLobbyDialogs(){
 for(const id of ['editRoom','rulesEditor','qrDialog'])$('#'+id).close()
}
function lobby(data){
 const host=data.me===data.host&&!data.queued,wait=!!data.starts
 $('#queueInfo').hidden=!data.queued
 $('.invitePanel').hidden=!!data.queued
 if(wait)closeLobbyDialogs()
 if(!host){$('#editRoom').close();$('#rulesEditor').close()}
 $('#lobbyName').textContent=data.title
 $('#accessInfo').textContent=(data.locked?'Đã khóa':'Đang mở')+' · '+(data.protectedRoom?'Có mật khẩu':'Không mật khẩu')
 $('#seatHint').textContent=wait?'':data.me<0?'Bạn đang xem. Ván đấu sẽ hiện khi chủ phòng chia bài.':who.length===1?'Mời bạn bằng mã phòng hoặc thêm máy để bắt đầu.':host?'Sẵn sàng · '+data.ready.filter((v,i)=>v&&!data.away[i]).length+'/'+who.length:data.ready[data.me]?'Đã sẵn sàng. Đợi chủ phòng chia bài.':'Bấm Sẵn sàng khi bạn muốn bắt đầu.'
 $('#seatInfo').textContent='Người chơi '+who.length+'/'+data.limit
 $('#tableInfo').textContent=tableSummary(data.tableRules||settings())
 $('#roster').innerHTML=who.map((w,i)=>{
  const bot=data.bots[i],away=data.away[i],owner=i===data.host
  const label=bot?'BOT':away?'Mất mạng':owner?'Chủ phòng':data.ready[i]?'✓ Sẵn sàng':'Chờ xác nhận'
  const actions=!data.cup&&host&&!owner&&!wait?(!bot&&!away?'<button onclick="handover('+i+')">Trao quyền</button>':'')+'<button onclick="requestGame(\'remove\','+i+')">Gỡ</button>':''
  return '<article>'+portrait(data.avatars[i],data.frames?.[i])+'<div class=seatText><b>'+w+(i===data.me?' (Bạn)':'')+'</b><span class="'+(away||!data.ready[i]?'notReady':'')+'">'+label+'</span></div>'+actions+'</article>'
 }).join('')
 $('#hostOps').hidden=!host||wait
 $('#lockBtn').textContent=data.locked?'Mở khóa':'Khóa phòng'
 $('#addBot').hidden=!host||wait||who.length>=data.limit
 $('#begin').hidden=data.me<0||!!data.queued
 if(typeof seats15==='function')seats15(data,host,wait)
 const ok=(!data.cup||who.length===data.limit)&&(data.tableRules?.mode!=='teams'||who.length===4)&&who.length>=2&&data.ready.every(Boolean)&&!data.away.some(Boolean)
 $('#begin').disabled=wait?!host:host&&!ok
 $('#begin').textContent=wait?(host?'Hủy đếm ngược':'Đang chuẩn bị…'):host?(who.length<2?'Chờ thêm người':ok?'Chia bài':'Chờ xác nhận'):data.ready[data.me]?'Hủy sẵn sàng':'Sẵn sàng'
 $('#countIn').hidden=!wait
 if(data.queued)$('#seatHint').textContent='Tự chia khi đủ 4 ghế hoặc sau 8 giây nếu có từ 2 người.'
 updateStart()
}
function handover(i){
 if(confirm('Trao quyền chủ phòng cho '+who[i]+'? Bạn sẽ cần bấm Sẵn sàng.'))requestGame('transfer',i)
}
function updateStart(){
 if(!session||state||!roster?.starts)return
 const time=Math.max(0,Math.ceil((roster.starts-Date.now()-offset)/1000))
 $('#countIn').textContent=time?'Chia bài sau '+time+' giây':'Đang chia bài…'
}
setInterval(updateStart,150)
function lobbyAction(){requestGame(session.me!==hostIndex?'ready':roster.starts?'cancelStart':'start')}
