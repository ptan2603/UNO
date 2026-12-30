const petNames=['Mèo','Thỏ','Gấu trúc','Cún','Cá chép','Cú đêm','Cáo','Gấu nâu']
const frameNames=['Vàng','Ngọc','Hồng','Tím']
const nicknameOK=s=>typeof s==='string'&&/^[-\p{L}\p{M}\d_ ]{1,16}$/u.test(s)&&s.trim().length>0
const player={name:'',icon:0,frame:0,table:0,back:0}
let draft,storeOK=true
try{
 const raw=JSON.parse(localStorage.getItem(profileScope+'sd.look')||'{}')
 for(const k of ['table','frame','back'])if([0,1,2,3].includes(raw?.[k]))player[k]=raw[k]
 const name=localStorage.getItem(profileScope+'sd.name'),icon=Number(localStorage.getItem(profileScope+'sd.avatar'))
 if(nicknameOK(name))player.name=name
 if(petNames[icon]&&Number.isInteger(icon))player.icon=icon
}catch{storeOK=false}
if(portalUser)player.name=portalUser.name
function rememberPlayer(){
 if(portalUser)player.name=portalUser.name
 try{
  localStorage.setItem(profileScope+'sd.look',JSON.stringify({table:player.table,frame:player.frame,back:player.back}))
  localStorage.setItem(profileScope+'sd.name',player.name)
  localStorage.setItem(profileScope+'sd.avatar',String(player.icon))
 }catch{storeOK=false}
 applyPlayer()
}
function applyPlayer(){
 if(document.body?.dataset){
  document.body.dataset.table=player.table
  document.body.dataset.back=player.back
 }
 $('#motifs').innerHTML=backDesign()+backDesign()
 $('#identity').innerHTML=portrait(player.icon,player.frame)+'<span>'+(player.name||'Hồ sơ')+(portalUser?'<small>ZingMe · Hồ sơ</small>':player.name?'<small>Hồ sơ · Thống kê</small>':'<small>Cá nhân hóa · Thống kê</small>')+'</span>'
 $('#nickname').value=player.name
 $('#nickname').readOnly=$('#alias').readOnly=!!portalUser
 pickAvatar(player.icon)
 $('#storageHint').hidden=storeOK
}
function openPlayer(tab='look'){
 draft={...player}
 $('#alias').value=player.name
 $('#aliasError').textContent=''
 $('#pastMode').value='all'
 choosePanel(tab)
 drawLooks()
 $('#profileDialog').showModal()
}
function choosePanel(tab){
 for(const id of ['look','style','stats']){
  $('#'+id+'Pane').hidden=id!==tab
  $('#'+id+'Tab').className=id===tab?'on':''
 }
 $('#lookSave').hidden=tab==='stats'
 if(tab==='stats')showPast()
}
function changeLook(k,i){
 draft[k]=i
 drawLooks()
}
function drawLooks(){
 $('#lookBadge').innerHTML=portrait(draft.icon,draft.frame)
 $('#avatarList').innerHTML=petNames.map((n,i)=>'<button title="'+n+'" aria-label="'+n+'" aria-pressed="'+(draft.icon===i)+'" onclick="changeLook(\'icon\','+i+')">'+portrait(i)+'</button>').join('')
 for(const [k,labels] of [['frame',frameNames],['table',['Ngọc bích','Biển đêm','Rượu vang','Thạch anh']],['back',['Trăng','Hoa sen','Mặt trời','Sao băng']]]){
  $('#'+k+'List').innerHTML=labels.map((n,i)=>'<button aria-pressed="'+(draft[k]===i)+'" onclick="changeLook(\''+k+'\','+i+')"><i class="swatch '+k+i+'"></i>'+n+'</button>').join('')
 }
 $('#tableSample').innerHTML='<div class="mat table'+draft.table+'"><div class="sampleCard back'+draft.back+'">'+backDesign(draft.back)+'</div>'+face({c:0,n:7})+'</div>'
}
function savePlayer(){
 const name=$('#alias').value.trim().normalize('NFC')
 if(name&&!nicknameOK(name)){
  choosePanel('look')
  $('#aliasError').textContent='Dùng tối đa 16 ký tự gồm chữ, số, khoảng trắng, gạch dưới hoặc gạch ngang.'
  $('#alias').focus()
  return
 }
 Object.assign(player,draft,{name})
 rememberPlayer()
 $('#profileDialog').close()
 if(!storeOK)$('#status').textContent='Chỉ lưu tạm trong phiên này vì trình duyệt đã chặn lưu dữ liệu.'
}
function soloNames(count=3){
 const name=player.name||'Bạn'
 return [name,...['Mai','An','Bảo','Linh','Hà','Khoa','Minh','Lan','Tâm','Vy'].filter(n=>n!==name).slice(0,count)]
}
const historyKey=profileScope+'sd.results.v1'
let memoryBook={rows:[],totals:{},seen:[]}
function readBook(){
 if(!storeOK)return memoryBook
 try{
  const book=JSON.parse(localStorage.getItem(historyKey))
  if(book&&Array.isArray(book.rows)&&Array.isArray(book.seen)&&book.totals){memoryBook=book;return book}
 }catch{storeOK=false}
 return memoryBook
}
function recordRound(s){
 if(!s.done||s.me<0||!s.matchId)return
 const book=readBook()
 if(book.seen.includes(s.matchId))return
 const mode=session?'online':'solo',rank=roundRank(s,s.me),points=who.length-rank
 const t=book.totals[mode]??={games:0,wins:0,points:0,best:0,run:0}
 t.games++;t.points+=points
 t.run=rank===1?t.run+1:0
 if(rank===1)t.wins++
 t.best=Math.max(t.run,t.best)
 const all=book.totals.all??={games:0,wins:0,points:0,best:0,run:0}
 all.games++;all.points+=points
 all.run=rank===1?all.run+1:0
 if(rank===1)all.wins++
 all.best=Math.max(all.run,all.best)
 const history=s.journal||[]
 const mine=history.filter(a=>a.p===s.me&&a.kind==='play')
 const high=Math.max(7,...history.map(a=>a.counts[s.me]))
 book.rows.unshift({match:s.matchId,rules:s.rules.mode,players:who.slice(),me:s.me,history,high,
  skills:mine.filter(x=>skills[x.n]).map(x=>x.n),noWild:!mine.some(x=>['◈','+?'].includes(x.n)),
  lastSkill:!!skills[mine.at(-1)?.n],blocks:s.counters?.[s.me]||0,caught:s.catches?.[s.me]||0,
  comeback:history.some(a=>a.counts.some((n,k)=>k!==s.me&&n===1)),counter:!!s.counters?.[s.me],friends:!!session&&roster?.bots?.filter(b=>!b).length>=2,mode,time:Date.now(),rank,points,size:who.length})
 if(book.rows[20])delete book.rows[20].history
 book.rows.length=Math.min(book.rows.length,100)
 book.seen.unshift(s.matchId)
 book.seen.length=Math.min(book.seen.length,2000)
 memoryBook=book
 try{localStorage.setItem(historyKey,JSON.stringify(book))}catch{storeOK=false}
}
function showPast(){
 const book=readBook(),mode=$('#pastMode').value,t=book.totals[mode]||{}
 const stats=[['Đã chơi',Number(t.games)||0],['Thắng',Number(t.wins)||0],['Tỉ lệ thắng',t.games?Math.round(t.wins*100/t.games)+'%':'—'],['Tổng điểm',Number(t.points)||0],['Chuỗi thắng dài nhất',Number(t.best)||0]]
 $('#statTiles').innerHTML=stats.map(([label,n])=>'<div><b>'+n+'</b>'+label+'</div>').join('')
 const rows=book.rows.filter(r=>mode==='all'||r.mode===mode)
 $('#pastRows').innerHTML=rows.map(r=>'<div class="pastRow '+(r.rank===1?'first':'')+'"><span>'+(r.mode==='solo'?'Với máy':'Trực tuyến')+' · '+Number(r.size)+' ghế<small>'+new Date(r.time).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short'})+'</small></span><b>Hạng '+Number(r.rank)+'</b><span>+'+Number(r.points)+' điểm</span></div>').join('')||'<p>Chưa có ván hoàn thành ở chế độ này.</p>'
 $('#storageHint').hidden=storeOK
}
