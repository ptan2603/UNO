const descriptions={
 '∩':'Chuyển đòn sang một người khác, một lần mỗi chuỗi.',
 '彡':'Giảm một nửa số lá phạt, làm tròn lên, rồi chuyển cho người kế.',
 '◉?':'Chọn lá đặt trên cùng từ tối đa ba lá đầu chồng bốc. Chỉ bạn thấy các lá này.',
 '∞':'Liên kết bạn và mục tiêu trong một vòng. Chia một nửa lần bốc cộng dồn đầu tiên, tối đa bốn lá.',
 '◇':'Trả hình phạt về người tấn công gần nhất, chỉ một lần mỗi chuỗi.',
 '✿':'Tặng ngẫu nhiên một lá cho người khác. Cần ít nhất 3 lá kể cả lá này.',
 '↻':'Mỗi người chuyền cả tay bài theo chiều đang chơi.',
 '⌛':'Sau ba lần chuyển lượt, người nhận lượt bốc 4. Dùng Khiên trước khi nổ để gỡ.',
 '◐':'Trong một vòng chỉ đánh lá số. Có thể bốc nếu không đánh được.',
 '✧':'Sao chép lá trên cùng nếu là +2, +4, +6, Đảo chiều, Sao băng, Cấm lượt, Pháo Hội, Gió Hội, Tắt Đèn hoặc Pháo Hẹn Giờ.',
 '+4':'Không màu. Đánh lên mọi màu ở lượt thường, giữ nguyên màu bàn. Người kế tiếp bốc 4 lá nếu không đỡ hoặc cộng dồn theo luật phòng.',
 '+6':'Không màu. Đánh lên mọi màu ở lượt thường, giữ nguyên màu bàn. Người kế tiếp bốc 6 lá nếu không đỡ hoặc cộng dồn theo luật phòng.',
 '+?':'Chọn màu. Bốc đến khi gặp màu ấy, tối đa 8 lá. Khiên và Phản đòn vẫn dùng được.',
 '×':'Bỏ lượt người kế tiếp. Không khóa nút hô hoặc bắt UNO.',
 '◎':'Chọn đối thủ bốc ngay 2 lá.',
 '⟳':'Chuyển các tay bài còn chơi theo chiều hiện tại.',
 '✹':'Mỗi đối thủ còn chơi bốc 1 lá.',
 '❄':'Đối thủ được chọn không dùng kỹ năng trong lượt tiếp.',
 '◉':'Phản đòn phạt về phía ngược lại.',
 '✉':'Khi có ít nhất 3 lá, tặng lá cuối tay gốc cho người được chọn.',
 '☾':'Đảo hướng vòng chơi. Người vừa đi trước bạn sẽ đến lượt.',
 '✦':'Đánh được ở mọi lượt thường. Màu in trên lá trở thành màu hiện tại và bạn được đi thêm lượt.',
 '⊘':'Bỏ qua lượt của người kế tiếp.',
 '+2':'Người kế tiếp phải bốc 2 lá và mất lượt nếu không đỡ. Khi bật cộng dồn, đánh thêm +2 để chuyển cả số lá phạt cho người sau.',
 '◈':'Ở lượt thường, đánh lên bất kỳ màu nào rồi chọn màu mới cho bàn.',
 '⬡':'Khi bị phạt, đánh Khiên bất kỳ màu nào để xóa toàn bộ số lá phải bốc. Ở lượt thường cần khớp màu hoặc ký hiệu.',
 '↩':'Khi bị phạt, dùng bất kỳ màu nào để đảo chiều và chuyển phạt theo hướng mới. Ở lượt thường cần khớp màu hoặc ký hiệu.',
 '⇄':'Đổi toàn bộ bài còn lại với một người bạn chọn. Không thể dùng lá này để về đích.'
}
$('#skillGuide').innerHTML=Object.keys(skills).map((n,i)=>'<article style="--c:'+colors[neutralCard(n)?-1:i%4]+'">'+medal({n})+'<div><b>'+skills[n]+'</b>'+descriptions[n]+'</div></article>').join('')
const lessons=[
 ['Ghép màu hoặc số','Trên bàn là 7 đỏ. Chọn lá cùng màu hoặc cùng số.',7,[{c:1,n:4},{c:2,n:7},{c:0,n:5}],'Bạn có thể đánh 7 lam hoặc 5 đỏ.'],
 ['Bốc khi bí','Trên bàn là 5 đỏ. Nếu không ghép được lá nào, hãy bốc một lá.',5,[{c:1,n:3},{c:2,n:6}],'Nếu bàn cho phép, bạn có thể đánh ngay lá vừa bốc.'],
 ['Chặn Bão bài','Bạn đang bị phạt +2. Chọn lá có thể xóa phạt.', '+2',[{c:0,n:9},{c:1,n:'⬡'},{c:2,n:2}],'Khiên đỡ được cả chồng phạt dù khác màu.'],
 ['Báo một lá','Luật báo bài đang bật. Đánh lá 3 đỏ rồi hô UNO khi còn 1 lá. Trong ván thật, hai bên có 4 giây, ai bấm trước được tính.',9,[{c:0,n:3},{c:3,n:5}],'Bạn còn đúng một lá và đã báo đúng lúc. Quên báo có thể bị bắt và phạt 2 lá.']
]
let stepIndex=0,calledOnce=false,lessonDone=false
function learn(i=0){
 stepIndex=i;calledOnce=lessonDone=false
 const [title,tip,n,hand]=lessons[i]
 $('#lessonCount').textContent='HỌC CHƠI  ·  '+(i+1)+' / '+lessons.length
 $('#lessonTitle').textContent=title
 $('#lessonBody').innerHTML='<p>'+tip+'</p>'+face({c:0,n})+'<div class="demoHand">'+hand.map((card,k)=>face(card,'practice('+k+')')).join('')+'</div>'
 $('#lessonNote').textContent=''
 $('#lessonNav').innerHTML=i===1?'<button class=gold onclick="practice(-1)">Bốc một lá</button>':''
 if(!$('#tutorial').open)$('#tutorial').showModal()
 $('#tutorial').scrollTop=0
}
function practice(k){
 if(lessonDone)return
 const i=stepIndex,[,,n,hand,answer]=lessons[i],note=$('#lessonNote')
 const g={drawn:-1,color:0,topCard:{c:0,n},debt:i===2?2:0,rules:{stack:true}}
 if(i===3&&calledOnce){
  if(k!==-2)return
 }else{
  if(!(k===-1?i===1&&!hand.some((a,j)=>legal(g,a,j)):legal(g,hand[k],k))){
   note.textContent=['Thử tìm màu đỏ hoặc số 7.','Không có lá hợp lệ. Hãy bốc bài.','Tìm biểu tượng Khiên ⬡.','Hãy chọn lá màu đỏ.'][i];return
  }
  if(i===3){
   calledOnce=true
   $('#lessonBody').innerHTML='<p>Bạn còn 1 lá.</p>'+face(hand[1])
   $('#lessonNav').innerHTML='<button class=gold onclick="practice(-2)">Hô UNO!</button>'
   return
  }
 }
 lessonDone=true
 note.textContent='✓ '+answer
 $('#lessonBody').innerHTML=i===3?face(hand[1]):k===-1?'<p>Bạn vừa bốc được 5 ngọc.</p>'+face({c:1,n:5}):face(hand[k])+'<p>Đã đánh '+(skills[hand[k].n]||hand[k].n)+' · '+names[hand[k].c]+'</p>'
 $('#lessonNav').innerHTML=i<lessons.length-1?'<button class=gold onclick="learn('+(i+1)+')">Tiếp theo →</button>':'<button onclick="learn()">Tập lại</button><button class=gold onclick="finishLesson()">Đấu với máy</button>'
 $('#lessonNav button').focus?.()
}
function finishLesson(){$('#tutorial').close();newTable()}
let installEvent
async function installApp(){
 if(installEvent){
  const ev=installEvent;installEvent=null
  try{await ev.prompt();await ev.userChoice;return}catch{}
 }
 $('#installHelp').showModal()
}
if(typeof window!=='undefined'&&window.addEventListener){
 const hideSplash=()=>$('#splash')?.remove()
 if(session||location.search)hideSplash()
 else{
  window.addEventListener('load',hideSplash,{once:true})
  setTimeout(hideSplash,2500)
 }
 if(!gtkMount&&location.protocol!=='file:'&&window.isSecureContext){
  $('#installGame').hidden=window.matchMedia('(display-mode: standalone)').matches||!!navigator.standalone
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e})
  window.addEventListener('appinstalled',()=>{$('#installGame').hidden=true;installEvent=null})
  const status=$('#offlineInfo')
  status.textContent='Chơi trong phòng cần kết nối mạng. Bạn cũng có thể tải bản HTML để chơi ngoại tuyến.'
  if('serviceWorker' in navigator){
   navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
    status.textContent='Đã lưu game trên trình duyệt này. Bạn có thể đấu với máy khi mất mạng. Phòng trực tuyến cần kết nối mạng.'
   }).catch(()=>{})
  }
 }
}

function openSkills(){
 const list=$('#bookList')
 if(!list.children.length){
  const keys=Object.keys(skills)
  Array.from($('#skillGuide').children).forEach((entry,i)=>{
   const item=entry.cloneNode(true)
   item.querySelector('b').textContent=skills[keys[i]]+'  ·  '+keys[i]
   list.append(item)
  })
 }
 $('#lookup').value=''
 filterSkills()
 $('#cardBook').showModal()
 $('#cardBook').scrollTop=0
}
function filterSkills(){
 const plain=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
 const query=plain($('#lookup').value.trim())
 const items=$('#bookList').children
 let found=0
 for(const item of items){
  item.hidden=!plain(item.textContent).includes(query)
  if(!item.hidden)found++
 }
 $('#found').textContent=found?found+' / '+items.length:'Không tìm thấy thẻ'
}
document.addEventListener?.('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,select,textarea,[contenteditable],dialog')||document.querySelector('dialog[open]')||desk.hidden)return
 const key=e.key.toLowerCase()
 const target=key==='u'?'#actions .unoRace[data-intent="call"]':key==='b'?'#actions .unoRace[data-intent="catch"]':null
 if(target)$(target)?.click()
})
