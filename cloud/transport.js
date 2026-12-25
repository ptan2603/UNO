function connect(first){
 clearTimeout(retryId)
 if(socket)socket.close()
 const channel=socket={readyState:1,send,close,wake}
 let closed=false,busy=false,timerId,chatId=0,emojiId=0,lastAudience=0,lastPing=0,active=false
 const queue=[]
 function wake(){
  if(!closed&&!busy&&!document.hidden)cycle()
 }
 document.addEventListener('visibilitychange',wake)
 window.addEventListener('online',wake)
 window.addEventListener('pageshow',wake)
 function close(){document.removeEventListener('visibilitychange',wake);window.removeEventListener('online',wake);window.removeEventListener('pageshow',wake);closed=true;clearTimeout(timerId);channel.readyState=3}
 function send(text){
  const cmd=JSON.parse(text)
  if(cmd.op==='ping')return
  if(closed)return
  if(cmd.op==='leave'){
   // Release the seat independently of an outstanding sync or a reconnect.
   const body=JSON.stringify({...session,op:'leave',portalTicket:portalUser?.ticket})
   fetch(gtkMount+'/game',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true})
    .then(res=>res.json()).then(data=>{if(!data.left)throw Error()})
    .catch(()=>{if(!session&&!state)showError('Đã thoát trên thiết bị. Chưa xác nhận được việc trả ghế.')})
   goHome()
   return
  }
  else if(attempt||queue.length>=5){
   if(cmd.op==='move')pending=false
   showError('Đợi kết nối ổn định rồi thử lại.');return
  }
  queue.push(cmd)
  if(!busy)cycle()
 }
 async function cycle(){
  if(closed||busy||socket!==channel)return
  clearTimeout(timerId)
  busy=true
  // Coalesce wakeups and keep manual moves ahead of polling.
  const cmd=queue.shift()||{op:'sync',rev:revision}
  const t=Date.now()
  try{
   const res=await fetch('/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...session,...cmd,portalTicket:portalUser?.ticket,chatId,emojiId,compact:1,audience:lastAudience}),signal:AbortSignal.timeout(9000)})
   if(!res.ok)throw Error('HTTP')
   const data=await res.json()
   if(closed||socket!==channel)return
   if(data.left){goHome();return}
   if(data.error){
    if(data.fatal&&session)goHome()
    if(!active)close()
    showError(data.error)
    return
   }
   active=true
   if(attempt){attempt=0;linkStatus(false);$('#status').textContent='';if(roster)roomLabel(roster)}
   if(t-lastPing>4000){showPing(Date.now()-t);lastPing=t}
   if(data.chatId===undefined&&!data.packet)return
   if(data.newChat)data.chat=[...chatLines,...data.newChat].slice(-30)
   if(data.chat)chatLines=data.chat
   if(data.packet){
    if(data.chat)data.packet.chat=data.chat
    applyPacket(data.packet)
    offset-=Math.round((Date.now()-t)/2)
    lastAudience=data.audience
   }else if(data.chat)updateChat(data.chat)
   chatId=data.chatId;emojiId=data.emojiId
   if(data.audience!==lastAudience&&roster){lastAudience=roster.audience=data.audience;roomLabel(roster)}
   for(const icon of data.icons||[])bubble(icon.seat,icon.i,icon.target)
   if(data.notice)showError(data.notice)
  }catch{
   if(closed||socket!==channel)return
   if(!session){close();showError('Không thể kết nối. Thử lại sau.');return}
   if(cmd.op==='leave'||queue.some(c=>c.op==='leave')){goHome();return}
   queue.length=0;pending=false
   attempt++;linkStatus(true)
   if(!active)queue.unshift(first)
  }finally{
   if(cmd.op==='move')pending=false
   busy=false
   if(!closed)timerId=setTimeout(cycle,queue.length&&!attempt?0:attempt?Math.min(6000,700*2**Math.min(4,attempt-1))+Math.random()*250:document.hidden?4000:roster?.starts?300:state&&!state.done?state.uno&&state.uno.until>Date.now()+offset?220:state.counts.includes(2)?320:900:1600)
  }
 }
 send(JSON.stringify(first))
}
