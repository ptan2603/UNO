const {settings,deal,assignHeroes}=require('./engine')
function returnRoom(r,host,guard){
 guard(host&&r.g?.done&&!r.cup&&!r.queued,'Chỉ chủ phòng thường được về phòng sau khi ván kết thúc.')
 r.g=null
 r.starts=0
 r.seats.forEach(p=>{p.ready=!!p.bot||p===r.host||p.id===r.host})
}
function lobbyFields(r){
 return {avatars:assignHeroes(r.seats),frames:r.seats.map(x=>x.frame||0),locked:!!r.locked,protectedRoom:!!r.secret,starts:r.starts||0,tableRules:r.tableRules||settings()}
}
function countdown(r,t,connected){
 if(!r.starts)return false
 if(r.seats.length!==r.expected||!r.seats.every(p=>p.ready&&(p.bot||connected(p)))){
  r.starts=0;return true
 }
 if(t<r.starts)return false
 r.starts=0
 r.g=deal(r.seats.map(x=>x.name),r.tableRules);r.round++
 r.next=r.nextBot=t+1050
 return true
}
async function editTable(r,p,m,admin,connected,guard,makeHash,stillValid,cloud){
 const {op,i}=m
 guard(!r.starts||op==='cancelStart','Bàn đang đếm ngược.')
 if(!['cancelStart','manage','transfer','lock','rules','start'].includes(op))return false
 guard(admin,'Chỉ chủ phòng được thực hiện.')
 if(op==='cancelStart'){
  guard(r.starts);r.starts=0
 }else if(op==='start'){
  guard(r.seats.length>=2&&r.seats.every(x=>x.ready&&(x.bot||connected(x))),'Cần ít nhất hai ghế và mọi người sẵn sàng.')
  r.tableRules=r.tableRules||settings(m.rules)
  guard(r.tableRules.mode!=='teams'||r.seats.length===4,'Đồng đội cần đủ 4 ghế.')
  r.expected=r.seats.length;r.starts=Date.now()+3000
 }else if(op==='rules'){
  const next=settings(m.rules)
  if(JSON.stringify(next)!==JSON.stringify(r.tableRules||settings())){
   r.tableRules=next
   for(const x of r.seats)x.ready=x.bot||x===p
  }
 }else if(op==='transfer'){
  const x=r.seats[i]
  guard(Number.isInteger(i)&&x&&x!==p&&!x.bot&&connected(x),'Chọn người chơi đang kết nối.')
  r.host=cloud?x.id:x;x.ready=true;p.ready=false
 }else if(op==='lock'){
  r.locked=!r.locked
 }else{
  guard(typeof m.title==='string'&&m.title.trim()&&m.title.length<=32,'Tên phòng từ 1 đến 32 ký tự.')
  guard(['keep','change','clear'].includes(m.mode))
  if(m.mode==='change'){
   guard(typeof m.password==='string'&&m.password.trim()&&m.password.length<=48,'Nhập mật khẩu mới.')
   const next=await makeHash(m.password)
   guard(stillValid(),'Bàn vừa thay đổi. Hãy thử lại.')
   r.salt=next.salt;r.secret=next.secret
  }else if(m.mode==='clear')r.secret=null
  r.title=m.title.trim()
 }
 return true
}
module.exports={returnRoom,lobbyFields,editTable,countdown}
