// Short-lived, bounded, in-process counters. Never persist addresses in a room.
const windows=new Map()
function allowRequest(bucket,limit,period,now=Date.now()){
 let slot=windows.get(bucket)
 if(!slot||now>=slot.end){
  if(windows.size>=4096){
   for(const [key,item] of windows)if(now>=item.end)windows.delete(key)
   if(windows.size>=4096)windows.delete(windows.keys().next().value)
  }
  windows.set(bucket,slot={count:0,end:now+period})
 }
 return ++slot.count<=limit
}
function checkMessage(m,guard){
 guard(m&&typeof m==='object'&&!Array.isArray(m)&&typeof m.op==='string','Yêu cầu không hợp lệ.')
 if(['create','watch','join'].includes(m.op)&&typeof m.name==='string')m.name=m.name.trim().normalize('NFC')
 if(m.op==='move'){
  guard(Number.isInteger(m.i)&&m.i>=-4&&m.i<142,'Lá bài không hợp lệ.')
  guard(m.group==null||Array.isArray(m.group)&&m.group.length<=7,'Nhóm bài không hợp lệ.')
 }
 if(m.op==='chat'&&typeof m.text==='string')m.text=m.text.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim()
}
function throttleEntry(addr,op,guard){
 if(!addr)return
 if(op==='create')guard(allowRequest('new/'+addr,20,60000),'Tạo phòng quá nhanh. Hãy thử lại sau một phút.')
 if(op==='join'||op==='watch'||op==='resume')guard(allowRequest('in/'+addr,60,60000),'Vào phòng quá nhanh. Hãy thử lại sau một phút.')
}
function maySend(p,now){
 if(now-(p.sent||0)<=450)return false
 if(!p.chatStart||now-p.chatStart>=10000){p.chatStart=now;p.chatCount=0}
 return ++p.chatCount<=10
}
module.exports={allowRequest,checkMessage,throttleEntry,maySend}
