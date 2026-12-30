function allowMotion(){
 return !prefs.reduce&&typeof matchMedia==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches
}
function screenLabel(){
 const b=$('#fullscreen')
 b.hidden=!document.fullscreenEnabled
 b.textContent=document.fullscreenElement?'⛶ Thu nhỏ':'⛶ Toàn màn hình'
}
async function toggleScreen(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{showError('Trình duyệt chưa cho phép toàn màn hình.')}
}
document.addEventListener?.('fullscreenchange',screenLabel)
screenLabel()
let lastAlert=''
function timeAlert(s,sec){
 if(sec<1||sec>5||s.me!==s.turn||s.done||document.hidden)return
 const key=[round,s.deadline,s.turn,sec].join('/')
 if(lastAlert===key)return
 lastAlert=key
 tone(sec===1?988:660,0,.085)
}
function handWarning(s){
 const danger=who.filter((_,i)=>s.counts[i]===1)
 const warning=$('#lastCard')
 warning.hidden=s.done||!danger.length
 warning.textContent=warning.hidden?'':'⚑ Còn 1 lá · '+danger.join(', ')
}
function roundResult(s){
 const win=s.finish[0],personal=s.me>=0
 const title=s.rules.mode==='teams'?(s.teamTie?'Hòa đội':'Đội '+(win%2?'B':'A')+' thắng!'):personal?(win===s.me?'Bạn thắng ván này!':'Bạn về hạng '+roundRank(s,s.me)):who[win]+' thắng ván này!'
 const final=s.stage===s.rules.rounds
 const leaders=who.filter((_,i)=>s.scores[i]===Math.max(...s.scores))
 const sub=final&&s.stage>1?'Dẫn đầu chung cuộc · '+leaders.join(', '):s.rules.mode==='teams'?(s.teamTie?'Hai đội bằng số lá':who[win]+' & '+who[(win+2)%4]):'Nhất ván · '+who[win]
 return '<div class="outcome '+(personal&&roundRank(s,s.me)>1?'runner':'champ')+'"><small>VÁN '+s.stage+' / '+s.rules.rounds+'</small><h3>'+title+'</h3><div>'+sub+'</div></div>'+rankTable(s)
}
function roundRank(s,i){
 if(s.rules.mode==='teams')return s.teamTie||s.finish[0]%2===i%2?1:4
 return 1+(s.rules.rank?s.finish.indexOf(i):s.finish.findIndex(k=>s.counts[k]===s.counts[i]))
}
function skillAccent(s,n,actor,target){
 const accents={'☾':[523,392,330],'✦':[523,659,988],'⊘':[294,196],'+2':[247,247,330],'◈':[440,554,659],'⬡':[784,988],'↩':[494,330,494],'⇄':[330,660,330,660]}
 ;(accents[n]||[480,720]).forEach((hz,j)=>tone(hz,j*.075))
 if(!allowMotion())return
 if(n==='⇄'&&Number.isInteger(target)){
  const a=point($('#seat'+actor)),b=point($('#seat'+target))
  for(let i=0;i<3;i++){fly(a,b,i*145);fly(b,a,100+i*145)}
 }
 if(n==='✦')$('#seat'+actor+' .tag')?.animate?.([{scale:1},{scale:1.25,color:'#ffdf85'},{scale:1}],550)
 if(n==='↩'||n==='☾'){
  const d=$('#direction')
  d?.animate?.([{rotate:'0deg',scale:1},{scale:1.7,offset:.55},{rotate:s.dir*360+'deg',scale:1}],660)
 }
}
