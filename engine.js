function shuffle(a){
 const rng=globalThis.crypto
 const words=rng?.getRandomValues?new Uint32Array(Math.max(1,a.length)):null
 let at=0
 function index(n){
  if(!words)return Math.floor(Math.random()*n)
  let v
  do{
   if(!at){rng.getRandomValues(words);at=words.length}
   v=words[--at]
  }while(v>=4294967296-4294967296%n)
  return v%n
 }
 for(let i=a.length-1;i>0;i--){
  const j=index(i+1)
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
const skills={'☾':'Đảo chiều','✦':'Sao băng','⊘':'Cấm lượt','+2':'Bão bài','◈':'Đổi màu','⬡':'Khiên','↩':'Phản đòn','⇄':'Hoán đổi'}
function settings(o={}){
 return {duel:o?.duel===true,multi:o?.multi===true,rank:o?.rank===true,rounds:[1,3,5].includes(o?.rounds)?o.rounds:1,level:['easy','hard'].includes(o?.level)?o.level:'normal',seconds:[0,15,30].includes(o?.seconds)?o.seconds:15,stack:o?.stack!==false,call:o?.call!==false,instant:o?.instant!==false}
}
function resetTime(g){g.deadline=g.rules.seconds?Date.now()+1000*g.rules.seconds:0}
function deal(players,opts,last){
 const carry=last?.done&&last.stage<last.rules.rounds
 if(carry)opts=last.rules
 const deck=shuffle(Array.from({length:104},(_,i)=>({c:i%4,n:i<72?1+Math.floor(i/4)%9:Object.keys(skills)[Math.floor((i-72)/4)]})))
 const topCard=deck.splice(deck.findIndex(a=>typeof a.n==='number'),1)[0]
 const g={matchId:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2),stage:carry?last.stage+1:1,scores:carry?[...last.scores]:players.map(()=>0),finish:[],recent:[],deck,topCard,color:topCard.c,hands:players.map(()=>deck.splice(0,7)),discard:[],turn:0,dir:1,bonus:false,done:false,msg:'Ván mới · Mỗi người nhận 7 lá.',rules:settings(opts),debt:0,drawn:-1}
 resetTime(g)
 return g
}
function legal(g,a,i){
 if(!a||g.done||g.drawn>=0&&i!==g.drawn)return false
 if(g.debt)return a.n==='⬡'||a.n==='↩'||(g.rules.stack&&a.n==='+2')
 return a.c===g.color||a.n===g.topCard.n||a.n==='✦'||a.n==='◈'
}
function drawCards(g,h,n){
 let k=0
 while(k<n){
  if(!g.deck.length)g.deck=shuffle(g.discard.splice(0))
  if(!g.deck.length)break
  h.push(g.deck.pop())
  k++
 }
 return k
}
// -1 draws or accepts a storm, -2 passes after a playable draw.
function rememberPlay(g){
 g.trail=[g.msg,...(g.trail||[])].slice(0,3)
}
function play(g,players,p,i,o={}){
 if(!o||g.done||g.turn!==p||!Number.isInteger(i))return false
 const h=g.hands[p],size=players.length
 const group=o.group??[]
 if(!Array.isArray(group)||group.length&&(!g.rules.multi||g.drawn>=0||typeof h[i]?.n!=='number'||new Set([i,...group]).size!==group.length+1||group.some(k=>!Number.isInteger(k)||h[k]?.n!==h[i].n)))return false
 let steps=1,extra=false
 if(i===-2){
  if(g.drawn<0)return false
  g.lastAction={actor:p,kind:'pass'}
  g.msg=players[p]+' giữ lá vừa bốc.'
 }else if(i===-1){
  if(g.drawn>=0||(!g.debt&&h.some((a,k)=>legal(g,a,k))))return false
  const debt=g.debt
  const n=drawCards(g,h,debt||1)
  g.lastAction={actor:p,kind:'draw',amount:n}
  g.msg=players[p]+' bốc '+n+' lá.'
  g.debt=0
  if(!debt&&n&&g.rules.instant&&legal(g,h.at(-1),h.length-1)){
   g.drawn=h.length-1;rememberPlay(g)
   return true
  }
 }else{
  let a=h[i]
  if(!legal(g,a,i))return false
  const swap=a.n==='⇄'&&h.length>1
  if(swap&&(!Number.isInteger(o.target)||o.target===p||!g.hands[o.target]?.length))return false
  if(a.n==='◈'&&![0,1,2,3].includes(o.color))return false
  const played=[i,...group].map(k=>h[k])
  g.lastAction={actor:p,kind:'play',amount:played.length,target:swap?o.target:null}
  for(const c of played){
   h.splice(h.indexOf(c),1)
   g.discard.push(g.topCard)
   g.topCard=c
   g.recent.unshift({p,n:c.n,c:c.c})
  }
  g.recent.length=Math.min(12,g.recent.length)
  a=g.topCard
  g.color=a.n==='◈'?o.color:a.c
  g.msg=players[p]+' đánh '+(group.length?played.length+' lá số ':'')+(skills[a.n]||a.n)+' '+['♥','♣','♠','♦'][a.c]+'.'
  if(a.n==='☾'||a.n==='↩'&&g.debt)g.dir*=-1
  const duel=size===2&&g.rules.duel
  if(a.n==='⊘'&&(!duel||!g.bonus))steps=2
  if(a.n==='↩'&&g.debt){
   g.counters??=players.map(()=>0)
   g.counters[p]++
   g.msg=players[p]+' phản +'+g.debt+'.'
  }
  if(a.n==='+2')g.debt+=2
  if(a.n==='⬡')g.debt=0
  if(swap){
   g.hands[p]=g.hands[o.target]
   g.hands[o.target]=h
   g.msg=players[p]+' đổi bài với '+players[o.target]+'.'
  }
  extra=!g.bonus&&(a.n==='✦'||duel&&a.n==='☾')
  if(duel&&steps===2){steps=1;extra=true}
  if(extra)g.msg+=' Đánh tiếp.'
  if(g.rules.call&&g.hands[p].length===1){
   if(o.call===true)g.msg+=' Đã báo một lá!'
   else g.msg+=' Quên báo, bốc phạt '+drawCards(g,g.hands[p],2)+' lá.'
  }
 }
 const out=!g.hands[p].length
 if(out){g.finish.push(p);extra=false}
 g.done=out&&(!g.rules.rank||g.finish.length===size-1)
 g.drawn=-1
 g.bonus=extra
 if(!g.done&&!extra){
  while(steps>0){
   g.turn=(g.turn+size+g.dir)%size
   if(g.hands[g.turn].length)steps--
  }
 }
 if(g.done){
  g.deadline=0;g.debt=0
  const rest=players.map((_,i)=>i).filter(i=>!g.finish.includes(i)).sort((a,b)=>g.hands[a].length-g.hands[b].length)
  g.finish.push(...rest)
  g.finish.forEach((k,j)=>{
   const pos=g.rules.rank?j:g.finish.findIndex(x=>g.hands[x].length===g.hands[k].length)
   g.scores[k]+=size-1-pos
  })
  g.turn=g.finish[0]
 }
 else resetTime(g)
 rememberPlay(g)
 return true
}
function view(g,p){
 const {hands,deck,discard,...rest}=g
 return {...rest,drawn:p===g.turn?g.drawn:-1,hand:hands[p]||[],counts:hands.map(h=>h.length),left:deck.length||discard.length,me:p}
}
function strategy(s,bot){
 const {hand,counts,turn,dir}=s
 let next=(turn+counts.length+dir)%counts.length
 while(!counts[next]&&next!==turn)next=(next+counts.length+dir)%counts.length
 const freq=[0,1,2,3].map(c=>hand.filter(a=>a.c===c).length)
 const target=counts.reduce((best,n,k)=>k!==turn&&n>0&&n<counts[best]?k:best,next)
 let i=-1,score=-Infinity
 hand.forEach((a,k)=>{
  if(!legal(s,a,k))return
  let v=freq[a.c]+Math.random()
  if(['⊘','+2'].includes(a.n))v+=counts[next]<=2?10:2
  if((a.n==='✦'||a.n==='☾'&&s.rules.duel&&counts.length===2)&&!s.bonus)v+=4
  if(a.n==='◈')v-=2
  if(a.n==='⇄'&&hand.length>1)v+=3*(hand.length-1-counts[target])
  if(s.debt&&a.n==='↩')v+=6
  if(bot){
   const number=typeof a.n==='number'
   if(bot==='Mai'&&number)v+=3
   if(bot==='An'&&['⊘','+2'].includes(a.n))v+=5
   if(bot==='Bảo'&&!s.debt&&['⬡','↩'].includes(a.n))v-=6
   if(bot==='Linh'&&s.recent){
    const seen=s.recent.filter(c=>c.p===next).slice(0,3)
    v-=seen.filter(c=>c.c===a.c).length*2
   }
   if(bot==='Lan'&&!s.debt&&['⬡','↩'].includes(a.n))v-=5
   if(bot==='Hà')v+=freq[a.c]*2
   if(bot==='Khoa'&&a.n==='✦'&&!s.bonus)v+=5
   if(bot==='Minh'&&a.n==='⇄'&&counts[target]<hand.length-1)v+=5
  }
  if(s.rules.level==='easy')v=Math.random()
  if(s.rules.level==='hard'){
   if(typeof a.n==='number'&&s.rules.multi)v+=hand.filter(c=>c.n===a.n).length*3
   if(counts[next]===1&&a.n==='☾'&&counts.filter(Boolean).length>2)v+=8
   if(a.n==='⬡'&&!s.debt)v-=2
   if(a.n==='⇄'&&hand.length>1&&counts[target]===1)v+=9
  }
  if(v>score){score=v;i=k}
 })
 const group=s.rules.multi&&s.rules.level!=='easy'&&s.drawn<0&&typeof hand[i]?.n==='number'?hand.map((_,k)=>k).filter(k=>k!==i&&hand[k].n===hand[i].n):[]
 return {i,group,target,color:freq.indexOf(Math.max(...freq)),call:true}
}
function autoMove(g,players){
 const m=strategy(view(g,g.turn),players[g.turn])
 return play(g,players,g.turn,m.i,m)
}
function expire(g,players){
 if(!g||g.done||!g.deadline||Date.now()<g.deadline)return false
 autoMove(g,players)
 if(g.drawn>=0)autoMove(g,players)
 g.msg='Hết giờ · '+g.msg
 return true
}
if(typeof module!=='undefined')module.exports={settings,deal,play,view,legal,strategy,expire,autoMove,resetTime}
