// One conversation and one draft follow the player from the lobby to the table.
function createTableChat(muted){
 const pane=$('#chatPane'),box=$('#streetSocial'),feed=$('#feed'),input=$('#liveText')
 const toggle=$('#chatToggle'),latest=$('#latest16'),send=box.querySelector('form button')
 const wide=matchMedia('(min-width:1050px) and (min-height:640px)')
 let location='',collapsed=true,unread=0,lastId=0,previous=[],stick=true
 function label(){
  const expanded=!box.hidden
  const text=expanded?'Ẩn chat':unread?'Chat ('+unread+')':'Chat'
  if(toggle.textContent!==text)toggle.textContent=text
  toggle.setAttribute('aria-expanded',String(expanded))
  toggle.classList.toggle('hasUnread',unread>0)
  latest.hidden=expanded?stick||!unread:true
  if(!latest.hidden)latest.textContent='↓ '+unread+' tin mới'
 }
 function toEnd(){
  feed.scrollTop=feed.scrollHeight
  stick=true;unread=0;label()
 }
 feed.onscroll=()=>{
  if(box.hidden)return
  stick=feed.scrollHeight-feed.scrollTop-feed.clientHeight<18
  if(stick)unread=0
  label()
 }
 latest.onclick=toEnd
 function layout(){
  const docked=location==='table'&&wide.matches
  const open=!!location&&!collapsed
  const wasHidden=box.hidden
  box.hidden=!open
  pane.hidden=!open||location!=='lobby'
  document.body.classList.toggle('atTable',open&&docked)
  document.body.classList.toggle('chatOverlay',open&&!docked)
  if(open&&location==='table'){
   if(!docked)fitPanel()
   else box.parentElement.style.setProperty('--tableBottom',$('#arena').offsetTop+$('#arena').offsetHeight+'px')
  }
  if(wasHidden&&open)toEnd()
  else label()
 }
 function close(){
  collapsed=true;input.blur();layout()
 }
 window.toggleFeed=()=>{
  if(!location)return
  if(!collapsed){close();toggle.focus({preventScroll:true});return}
  collapsed=false;layout()
  input.focus({preventScroll:true})
  if(location==='table'&&!wide.matches)input.scrollIntoView({block:'nearest'})
 }
 wide.addEventListener?.('change',()=>{
  if(location!=='table')return
  collapsed=!wide.matches;layout()
 })
 document.addEventListener('keydown',e=>{
  if(!box.hidden&&!e.isComposing&&e.key==='Escape'&&!$('dialog[open]')){
   close();toggle.focus({preventScroll:true})
  }
 })
 document.addEventListener('pointerdown',e=>{
  if(document.body.classList.contains('chatOverlay')&&!box.contains(e.target)&&!toggle.contains(e.target))close()
 })
 function fitPanel(){
  // Keep room chat below the table, even as the keyboard reduces available height.
  const v=window.visualViewport
  const available=(v?.height||innerHeight)+(v?.offsetTop||0)-box.getBoundingClientRect().top
  box.style.setProperty('--space',Math.round(available-12)+'px')
 }
 const resize=()=>{
  const v=window.visualViewport
  if(!box.hidden&&location==='table'&&!wide.matches){
   fitPanel()
   if(document.activeElement===input)input.scrollIntoView({block:'nearest'})
  }
  if(!v)return
  box.style.setProperty('--available',Math.floor(v.height)+'px')
  box.style.setProperty('--keyboard',Math.max(0,innerHeight-v.height-v.offsetTop)+'px')
 }
 window.visualViewport?.addEventListener('resize',resize)
 resize()
 function entry(m){
  const row=document.createElement('div'),name=document.createElement('b'),body=document.createElement('span')
  row.className='chatLine'
  name.textContent=m.name
  body.textContent=m.text
  row.append(name,body)
  return row
 }
 // Cloud messages have incrementing IDs. Local sockets also support older snapshots.
 function update(chat){
  if(!session||session.me<0)return
  const next=state&&!state.done?'table':'lobby'
  if(next!==location){
   location=next
   collapsed=next!=='table'||!wide.matches
   if(next==='table')$('#message').after(box)
   else pane.append(box)
   layout()
  }
  const remaining=new Map(previous.map(m=>[m.id??m,m]))
  const messages=chat.slice(-30)
  let additions=0,mine=false
  const pinned=stick,anchor=feed.firstElementChild&&[...feed.children].find(r=>r.offsetTop+r.offsetHeight>feed.scrollTop)
  const offset=anchor?anchor.offsetTop-feed.scrollTop:0
  let cursor=feed.firstElementChild
  for(const m of messages){
   const seat=who.indexOf(m.name)
   if(muted.has(seat))continue
   const fresh=m.id!=null?m.id>lastId:!remaining.has(m)
   if(fresh&&seat===session.me)mine=true
   else if(fresh)additions++
   let row=cursor
   while(row&&!(m.id!=null?row.dataset.mid===String(m.id):row.message===m))row=row.nextElementSibling
   if(!row){
    row=entry(m);row.message=m
    if(m.id!=null)row.dataset.mid=m.id
    feed.insertBefore(row,cursor)
   }else{
    while(cursor!==row){const old=cursor;cursor=cursor.nextElementSibling;old.remove()}
   }
   if(row.dataset.seat!==String(seat))row.dataset.seat=seat
   row.classList.toggle('mine',seat===session.me)
   cursor=row.nextElementSibling
  }
  while(cursor){const old=cursor;cursor=cursor.nextElementSibling;old.remove()}
  lastId=Math.max(lastId,messages.at(-1)?.id||0)
  previous=messages
  if(!box.hidden&&(pinned||mine))toEnd()
  else{
   if(!box.hidden&&anchor?.isConnected)feed.scrollTop=anchor.offsetTop-offset
   unread=Math.min(30,unread+additions);label()
  }
 }
 function render(s){
  if(!session||s.me<0)return
  if((s.done?'lobby':'table')!==location)update(chatLines)
  if(!collapsed&&location==='table'&&!wide.matches&&unoWaiting(s,Date.now()+offset))close()
 }
 input.oninput=()=>{send.disabled=!input.value.trim()}
 input.oninput()
 window.streetSend=()=>{
  const text=input.value.trim()
  if(!text||!session||session.me<0)return
  if(socket?.readyState!==1){$('#status').textContent='Kết nối đang gián đoạn.';return}
  requestGame('chat',null,{text})
  input.value='';input.oninput()
  if(!wide.matches)input.blur()
  else input.focus({preventScroll:true})
 }
 function reset(){
  location='';unread=lastId=0;previous=[];stick=true
  input.value='';input.oninput();feed.replaceChildren();close()
 }
 return {update,render,reset}
}
