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
const streetCards={'+4':'Hỏa Long','+6':'Đại Hồng Thủy','+?':'Truy Sắc','×':'Cấm Khẩu','◎':'Chỉ Điểm','⟳':'Vòng Xoáy','✹':'Pháo Hội','❄':'Đóng Băng','◉':'Gương Thần','✉':'Lì Xì'}
const grandCards={'◇':'Gương Hội An','✿':'Lì Xì Hội','↻':'Gió Hội','⌛':'Pháo Hẹn Giờ','◐':'Tắt Đèn','✧':'Mặt Nạ'}
const trialCards={'∩':'Nam Châm','彡':'Quạt Ba Tiêu','◉?':'Tiên Tri','∞':'Tơ Hồng'}
Object.assign(skills,streetCards,grandCards,trialCards)
function allyBlocked(r,p,k,n){
 return r.mode==='teams'&&!r.friendly&&p%2===k%2&&['◎','❄','×','∩','∞'].includes(n)
}
function huntCap(r){return r.balance==='calm'?5:8}
function attackLimit(g){
 const cap=stormLimit(g.rules)
 if(g.rules.balance==='fury'||['classic','custom','chaos'].includes(g.rules.mode))return cap
 const recent=g.penaltyAt?.[g.turn]
 const repeat=recent!=null&&recent-g.remainingTurns<=(g.counts||g.hands).length
 return repeat?Math.min(cap,g.rules.balance==='calm'?4:6):cap
}
function echoSkill(g){
 return ['+2','+4','+6','☾','✦','⊘','✹','↻','◐','⌛'].includes(g.topCard.n)?g.topCard.n:null
}
function stormLimit(r){return r.balance==='calm'?8:r.balance==='tactic'?12:r.balance==='fury'?24:r.mode==='classic'?Infinity:r.mode==='grand'?24:r.mode==='chaos'?20:12}
function luckyReady(g){
 return g.rules.mode==='lucky'&&!g.done&&!g.debt&&g.drawn<0&&g.dry?.[g.turn]>=3&&!g.lucky?.[g.turn]&&(g.hand||g.hands[g.turn]).length>=2
}
const streetModes={grand:'Đại chiến',teams:'Đồng đội 2v2',lucky:'May mắn',classic:'Cổ điển',street:'Phố Đèn',chaos:'Hỗn chiến',rush:'Siêu tốc',friends:'Bạn thân',custom:'Tự chọn'}
const damage={'+2':2,'+4':4,'+6':6}
const pickTarget=n=>['⇄','◎','×','❄','✉','✿','∩','∞'].includes(n)
function settings(o={}){
 const mode=typeof o?.mode==='string'&&Object.hasOwn(streetModes,o.mode)?o.mode:'classic'
 const custom=mode==='custom',modern=mode!=='classic'
 return {mode,trial:modern&&o.trial===true,friendly:mode==='teams'&&o.friendly===true,
  balance:modern&&['calm','tactic','fury'].includes(o.balance)?o.balance:'default',
  expansion:modern&&(o.expansion===true||mode==='grand'),free:modern&&(!custom||o.free!==false),catchUno:modern&&(!custom||o.catchUno!==false),
  numberEnd:modern&&o.numberEnd===true,noWild:modern&&o.noWild===true,strict:modern&&o.strict===true,
  duel:o?.duel===true,multi:o?.multi===true,rank:mode!=='teams'&&o?.rank===true,rounds:[1,3,5].includes(o?.rounds)?o.rounds:1,level:['easy','hard'].includes(o?.level)?o.level:'normal',seconds:mode==='rush'?7:[0,15,30].includes(o?.seconds)?o.seconds:15,stack:o?.stack!==false,call:o?.call!==false,instant:o?.instant!==false}
}
function resetTime(g){g.deadline=g.rules.seconds?Date.now()+1000*g.rules.seconds:0}
function deal(players,opts,last){
 const carry=last?.done&&last.stage<last.rules.rounds
 if(carry)opts=last.rules
 const rules=settings(opts)
 if(rules.mode==='teams'&&players.length!==4)throw Error('2v2 cần đúng 4 ghế')
 const deck=Array.from({length:104},(_,i)=>({c:i%4,n:i<72?1+Math.floor(i/4)%9:Object.keys(skills)[Math.floor((i-72)/4)]}))
 if(rules.mode!=='classic'){
  const extras=['+4','+4','+4','+4','+6','+6','+?','+?','+?','×','◎','⟳','✹','❄','◉','✉']
  if(rules.mode==='chaos')extras.push(...Object.keys(streetCards),'+4','+6')
  if(rules.expansion)extras.push(...Object.keys(grandCards))
  if(rules.trial)extras.push(...Object.keys(trialCards))
  const shift=shuffle([0,1,2,3])[0]
  extras.forEach((n,i)=>deck.push({n,c:(i+shift)%4}))
 }
 shuffle(deck)
 const topCard=deck.splice(deck.findIndex(a=>typeof a.n==='number'),1)[0]
 const g={startedAt:Date.now(),matchId:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2),stage:carry?last.stage+1:1,scores:carry?[...last.scores]:players.map(()=>0),finish:[],recent:[],deck,topCard,color:topCard.c,hands:players.map(()=>deck.splice(0,7)),discard:[],turn:0,dir:1,bonus:false,done:false,msg:'Ván mới · Mỗi người nhận 7 lá.',rules,debt:0,drawn:-1}
 // Distribute existing defensive cards without changing deck size or the top card.
 if(['street','teams','grand','lucky','rush'].includes(rules.mode)&&rules.balance!=='fury'){
  const guard=a=>['⬡','↩','◉','◇'].includes(a.n)
  for(const hand of shuffle(g.hands.slice())){
   if(hand.some(guard))continue
   const at=deck.findIndex(guard),slot=hand.findIndex(a=>typeof a.n==='number')
   if(at>=0&&slot>=0){[hand[slot],deck[at]]=[deck[at],hand[slot]];shuffle(hand)}
  }
  shuffle(deck)
 }
 resetTime(g)
 return g
}
function legal(g,a,i){
 if(!a||g.done||g.drawn>=0&&i!==g.drawn)return false
 const hand=g.hand||g.hands?.[g.turn]||[],counts=g.counts||g.hands?.map(h=>h.length)||[]
 if(hand.length===1&&((g.rules.numberEnd&&skills[a.n])||(g.rules.noWild&&['◈','+?'].includes(a.n))))return false
 if(g.frozen!=null&&g.frozen===g.turn&&skills[a.n])return false
 if(g.dark&&skills[a.n])return false
 if(a.n==='✧'&&!echoSkill(g))return false
 if(a.n==='∩')return !!g.debt&&!g.redirected
 if(a.n==='彡')return g.debt>1&&!Number.isInteger(g.hunt)
 if(a.n==='◉?'&&!(g.deck?.length??g.deckSize))return false
 if(a.n==='◇')return !!g.debt&&!g.mirrored
 if(g.debt)return ['⬡','↩','◉'].includes(a.n)||(!Number.isInteger(g.hunt)&&g.rules.stack&&!!damage[a.n])
 if(a.n==='×'&&g.rules.catchUno&&g.rules.call&&!counts.some((n,k)=>n===2&&k!==g.turn&&k!==g.lastSilence&&!allyBlocked(g.rules,g.turn,k,'×')))return false
 if(['✉','✿'].includes(a.n)&&hand.length<3)return false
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
 const action=g.lastAction
 if(action){
  const log=g.journal??=[]
  log.push({p:action.actor,kind:action.kind,n:action.kind==='play'?g.topCard.n:null,debt:g.debt,msg:g.msg,counts:g.hands.map(h=>h.length)})
  if(log.length>650)log.shift()
 }
 g.trail=[g.msg,...(g.trail||[])].slice(0,3)
}
function unoWaiting(g,now=Date.now()){
 return !!g.uno&&!g.uno.called&&now<g.uno.until
}
function settleUno(g,players,t=Date.now()){
 if(!g?.uno||g.done||g.uno.called||t<g.uno.until||!g.rules.strict)return false
 const p=g.uno.p
 delete g.uno
 const amount=drawCards(g,g.hands[p],2)
 g.lastAction={actor:p,kind:'draw',amount}
 g.msg=players[p]+' quên hô UNO, bốc '+amount+' lá.'
 rememberPlay(g)
 return true
}
function unoAction(g,players,p,o){
 const u=g.uno,now=Date.now()
 if(u?.called&&!g.rules.strict&&g.rules.mode!=='custom')return false
 if(!u||now>=u.until||!g.hands[p]?.length||g.hands[u.p].length!==1||o.windowId!==u.id)return false
 if(p===u.p){
  if(u.called||now<u.unlock)return false
  u.called=true
  g.msg=players[p]+' hô UNO!'
 }else{
  if(now<u.catchAt)return false
  const victim=u.called?p:u.p
  const n=drawCards(g,g.hands[victim],u.called?1:2)
  g.msg=players[p]+(u.called?' bắt sai. ':' bắt UNO! ')+players[victim]+' bốc '+n+' lá.'
  if(!u.called)(g.catches??=players.map(()=>0))[p]++
  delete g.uno
 }
 g.lastAction={actor:p,kind:'uno'}
 rememberPlay(g)
 return true
}
function play(g,players,p,i,o={}){
 if(i===-3&&o&&!g.done)return unoAction(g,players,p,o)
 if(unoWaiting(g))return false
 if(!o||g.done||g.turn!==p||!Number.isInteger(i))return false
 settleUno(g,players)
 const h=g.hands[p],size=players.length
 const group=o.group??[]
 const clearWindow=()=>{delete g.uno}
 if(!Array.isArray(group)||group.length&&(!g.rules.multi||g.drawn>=0||typeof h[i]?.n!=='number'||new Set([i,...group]).size!==group.length+1||group.some(k=>!Number.isInteger(k)||h[k]?.n!==h[i].n)))return false
 let steps=1,extra=false,reflect=-1
 if(i===-4){
  if(!luckyReady(g)||!Array.isArray(o.pair)||o.pair.length!==2||new Set(o.pair).size!==2||!o.pair.every(k=>Number.isInteger(k)&&h[k]))return false
  const fresh=[]
  if(g.deck.length+g.discard.length<2)return false
  drawCards(g,fresh,2)
  o.pair.forEach((k,j)=>{g.discard.push(h[k]);h[k]=fresh[j]})
  ;(g.lucky??=[])[p]=true
  g.lastAction={actor:p,kind:'exchange'}
  g.msg=players[p]+' đổi hai lá may mắn.'
  rememberPlay(g)
  return true
 }
 if(i===-2){
  if(g.drawn<0)return false
  clearWindow()
  g.lastAction={actor:p,kind:'pass'}
  g.msg=players[p]+' giữ lá vừa bốc.'
 }else if(i===-1){
  if(g.drawn>=0||(!g.rules.free&&!g.debt&&h.some((a,k)=>legal(g,a,k))))return false
  if(g.rules.mode==='lucky'){
   g.dry??=[]
   g.dry[p]=!g.debt&&!h.some((a,k)=>legal(g,a,k))?(g.dry[p]||0)+1:0
  }
  if(!g.debt&&!h.some((a,k)=>legal(g,a,k)))g.forced=(g.forced||0)+1
  const debt=g.debt
  g.chain=[];g.mirrored=false;g.redirected=false
  clearWindow()
  let n=0
  if(Number.isInteger(g.hunt)){
   while(n<Math.min(huntCap(g.rules),attackLimit(g))&&drawCards(g,h,1)){n++;if(h.at(-1).c===g.hunt)break}
   delete g.hunt
  }else{
   const amount=Math.min(debt||1,attackLimit(g))
   const link=g.thread
   const shared=debt&&link&&link.pair.includes(p)?link.pair.find(k=>k!==p):-1
   const part=shared>=0&&g.hands[shared].length?Math.min(4,Math.floor(amount/2)):0
   n=drawCards(g,h,amount-part)
   if(part){
    const count=drawCards(g,g.hands[shared],part)
    g.sharedNote=players[shared]+' chia '+count+' lá.'
    delete g.thread
   }
  }
  if(debt)(g.penaltyAt??={})[p]=g.remainingTurns??Math.max(100,size*40)
  g.lastAction={actor:p,kind:'draw',amount:n}
  g.msg=players[p]+' bốc '+n+' lá.'+(g.sharedNote?' '+g.sharedNote:'');delete g.sharedNote
  g.debt=0
  if(!debt&&n&&g.rules.instant&&legal(g,h.at(-1),h.length-1)){
   g.drawn=h.length-1;rememberPlay(g)
   return true
  }
 }else{
  let a=h[i]
  if(!legal(g,a,i))return false
  const swap=a.n==='⇄'&&h.length>1
  const aimed=swap||pickTarget(a.n)&&a.n!=='⇄'&&(a.n!=='×'||g.rules.catchUno&&g.rules.call)
  if(aimed&&(!Number.isInteger(o.target)||o.target===p||!g.hands[o.target]?.length))return false
  if(aimed&&allyBlocked(g.rules,p,o.target,a.n))return false
  if(a.n==='◉?'&&(!Number.isInteger(o.peek)||o.peek<0||o.peek>=Math.min(3,g.deck.length)))return false
  if(aimed&&a.n==='×'&&(g.hands[o.target].length!==2||o.target===g.lastSilence))return false
  if(['◈','+?'].includes(a.n)&&![0,1,2,3].includes(o.color))return false
  clearWindow()
  if(g.dry)g.dry[p]=0
  const copy=a.n==='✧'?echoSkill(g):null
  const played=[i,...group].map(k=>h[k])
  g.lastAction={actor:p,kind:'play',amount:played.length,target:aimed?o.target:null}
  for(const c of played){
   h.splice(h.indexOf(c),1)
   g.discard.push(g.topCard)
   g.topCard=c
   g.recent.unshift({p,n:c.n,c:c.c})
  }
  g.recent.length=Math.min(12,g.recent.length)
  a=g.topCard
  g.color=['◈','+?'].includes(a.n)?o.color:a.c
  g.msg=players[p]+' đánh '+(group.length?played.length+' lá số ':'')+(skills[a.n]||a.n)+' '+['đỏ','ngọc','lam','cam'][a.c]+'.'
  if(copy){a={...a,n:copy};g.msg+=' → '+skills[copy]}
  if(a.n==='∩'){reflect=o.target;g.redirected=true}
  if(a.n==='彡')g.debt=Math.ceil(g.debt/2)
  if(a.n==='∞')g.thread={pair:[p,o.target],remaining:size+1}
  if(a.n==='◉?')g.deck.push(...g.deck.splice(-1-o.peek,1))
  if(a.n==='◇'){
   reflect=g.chain?.at(-1)?.p??-1
   g.mirrored=true
   g.counters??=players.map(()=>0);g.counters[p]++
  }
  if(a.n==='⌛')g.firework=3
  if(a.n==='◐')g.dark=g.hands.filter(x=>x.length).length+1
  if(a.n==='☾'||['↩','◉'].includes(a.n)&&g.debt)g.dir*=-1
  const duel=size===2&&g.rules.duel
  if(a.n==='⊘'&&(!duel||!g.bonus))steps=2
  if(['↩','◉'].includes(a.n)&&g.debt){
   g.counters??=players.map(()=>0)
   g.counters[p]++
   g.msg=players[p]+' phản '+(Number.isInteger(g.hunt)?'Truy Sắc':'+'+g.debt)+'.'
  }
  if(damage[a.n])g.debt=Math.min(stormLimit(g.rules),g.debt+damage[a.n])
  if(a.n==='⬡'){delete g.firework;g.debt=0;delete g.hunt;if(g.silent===p)delete g.silent}
  if(a.n==='+?'){g.hunt=o.color;g.debt=1}
  if(g.debt)(g.chain??=[]).push({p,n:a.n})
  else {g.chain=[];g.mirrored=false;g.redirected=false}
  if(a.n==='✿')g.hands[o.target].push(...h.splice(Math.floor(Math.random()*h.length),1))
  if(a.n!=='×'&&g.lastSilence===p)delete g.lastSilence
  if(a.n==='×'&&!aimed)steps=2
  if(aimed&&a.n==='×'){g.silent=o.target;g.lastSilence=o.target}
  if(a.n==='❄')g.frozen=o.target
  if(a.n==='◎')drawCards(g,g.hands[o.target],2)
  if(a.n==='✉')g.hands[o.target].push(h.pop())
  if(aimed&&!swap)g.msg+=' → '+players[o.target]
  if(a.n==='✹')g.hands.forEach((hand,k)=>{if(k!==p&&hand.length)drawCards(g,hand,1)})
  if(a.n==='⟳'||a.n==='↻'){
   const active=g.hands.map((hand,k)=>hand.length?k:-1).filter(k=>k>=0)
   const old=g.hands.slice()
   active.forEach((k,j)=>g.hands[k]=old[active[(j+active.length-g.dir)%active.length]])
  }
  if(swap){
   g.hands[p]=g.hands[o.target]
   g.hands[o.target]=h
   g.msg=players[p]+' đổi bài với '+players[o.target]+'.'
  }
  extra=!g.bonus&&(a.n==='✦'||duel&&a.n==='☾')
  if(duel&&steps===2){steps=1;extra=true}
  if(extra)g.msg+=' Đánh tiếp.'
  if(g.rules.call&&g.hands[p].length===1){
   if(g.rules.catchUno){
    const now=Date.now(),locked=g.silent===p
    const called=!locked&&o.call===true
    g.uno={p,id:(g.sequence=(g.sequence||0)+1),called,unlock:now+(locked?1000:0),catchAt:now+(locked?1400:650),until:now+(g.networkGrace||0)+2000}
    g.msg+=called?' UNO!':locked?' Cấm Khẩu!':' Còn một lá!'
   }else if(o.call===true)g.msg+=' Đã báo một lá!'
   else g.msg+=' Quên báo, bốc phạt '+drawCards(g,g.hands[p],2)+' lá.'
  }
 }
 if(g.thread&&!--g.thread.remaining)delete g.thread
 if(g.dark)g.dark--
 if(g.frozen===p)delete g.frozen
 if(g.silent===p)delete g.silent
 const out=!g.hands[p].length
 if(out){g.finish.push(p);extra=false}
 g.done=out&&(!g.rules.rank||g.finish.length===size-1)
 if(g.rules.mode&&g.rules.mode!=='classic'){
  g.remainingTurns=(g.remainingTurns??Math.max(100,size*40))-1
  if(!g.done&&g.remainingTurns<=0){g.done=true;g.sunset=true}
 }
 g.drawn=-1
 g.bonus=extra
 if(!g.done&&!extra){
  if(reflect>=0&&g.hands[reflect]?.length){g.turn=reflect;steps=0}
  while(steps>0){
   g.turn=(g.turn+size+g.dir)%size
   if(g.hands[g.turn].length)steps--
  }
 }
 if(!g.done&&!extra&&g.firework&&!--g.firework){
  const n=drawCards(g,g.hands[g.turn],4)
  g.msg+=' 💥 '+players[g.turn]+' bốc '+n+' lá.'
  if(g.uno?.p===g.turn)delete g.uno
 }
 if(g.done){
  g.deadline=0;g.debt=0;delete g.uno;delete g.hunt
  const rest=players.map((_,i)=>i).filter(i=>!g.finish.includes(i)).sort((a,b)=>g.hands[a].length-g.hands[b].length)
  g.finish.push(...rest)
  if(g.rules.mode==='teams'){
   const teamTotal=t=>g.hands[t].length+g.hands[t+2].length
   const t=out?p%2:teamTotal(1)<teamTotal(0)?1:0
   g.teamTie=!out&&teamTotal(0)===teamTotal(1)
   g.finish.sort((a,b)=>(a%2!==t)-(b%2!==t))
  }
  g.finish.forEach((k,j)=>{
   if(g.rules.mode==='teams'){g.scores[k]+=g.teamTie?1:j<2?3:0;return}
   const pos=g.rules.rank?j:g.finish.findIndex(x=>g.hands[x].length===g.hands[k].length)
   g.scores[k]+=size-1-pos
  })
  g.turn=g.finish[0]
 }
 else {resetTime(g);if(g.deadline&&unoWaiting(g))g.deadline+=2000}
 rememberPlay(g)
 return true
}
function view(g,p){
 const {hands,deck,discard,journal,...rest}=g
 if(g.done)rest.journal=journal
 if(!g.done&&p===g.turn&&hands[p].some((a,i)=>a.n==='◉?'&&legal(g,a,i)))rest.forecast=deck.slice(-3).reverse()
 rest.deckSize=deck.length
 return {...rest,drawn:p===g.turn?g.drawn:-1,hand:hands[p]||[],counts:hands.map(h=>h.length),left:deck.length||discard.length,me:p}
}
function strategy(s,bot){
 const {hand,counts,turn,dir}=s
 let next=(turn+counts.length+dir)%counts.length
 while(!counts[next]&&next!==turn)next=(next+counts.length+dir)%counts.length
 const freq=[0,1,2,3].map(c=>hand.filter(a=>a.c===c).length)
 let target=counts.reduce((best,n,k)=>k!==turn&&n>0&&n<counts[best]?k:best,next)
 let i=-1,score=-Infinity
 hand.forEach((a,k)=>{
  if(!legal(s,a,k))return
  let v=freq[a.c]+Math.random()
  if(['⊘','+2','+4','+6','+?'].includes(a.n))v+=counts[next]<=2?10:2
  if((a.n==='✦'||a.n==='☾'&&s.rules.duel&&counts.length===2)&&!s.bonus)v+=4
  if(a.n==='◈')v-=2
  if(a.n==='⇄'&&hand.length>1)v+=3*(hand.length-1-counts[target])
  if(s.debt&&a.n==='↩')v+=6
  if(bot){
   const number=typeof a.n==='number'
   if(s.rules.mode==='teams'){
    const mate=(turn+2)%4
    if(a.n==='⊘'&&counts[mate]<=2)v+=12
    if(a.n==='⇄'&&counts[mate]<=2&&hand.length>3)v-=6
    if(a.n==='⇄'&&hand.length<=3&&counts[mate]>hand.length+1)v+=8
    if(a.n==='⬡'&&s.debt>=4)v+=6
    if(['◎','❄'].includes(a.n)&&counts[target]===1)v+=5
    if(a.n==='✹'&&counts[mate]<=2)v-=12
   }
   if(bot==='Mai'&&number)v+=3
   if(bot==='An'&&['⊘','+2','+4','+6','+?','◎'].includes(a.n))v+=5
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
 if(s.rules.mode==='teams'){
  const mate=(turn+2)%4,other=(turn+3)%4
  target=counts[(turn+1)%4]<=counts[other]?(turn+1)%4:other
  if(hand[i]?.n==='⇄'&&hand.length>1){
   // Either take a smaller enemy hand or pass a near win to our partner.
   if(hand.length<=3&&counts[mate]>hand.length+1)target=mate
   else if(counts[target]>=hand.length-1)target=counts[mate]>=hand.length?mate:target
  }
 }
 if(hand[i]?.n==='×'){
  const eligible=(n,k)=>k!==turn&&n===2&&k!==s.lastSilence&&!allyBlocked(s.rules,turn,k,'×')
  target=counts.findIndex((n,k)=>eligible(n,k)&&(s.rules.mode!=='teams'||k%2!==turn%2))
  if(target<0)target=counts.findIndex(eligible)
 }
 const group=s.rules.multi&&s.rules.level!=='easy'&&s.drawn<0&&typeof hand[i]?.n==='number'?hand.map((_,k)=>k).filter(k=>k!==i&&hand[k].n===hand[i].n):[]
 const call=!s.rules.catchUno||Math.random()>=({easy:.35,normal:.15,hard:0}[s.rules.level]||0)
 return {i,group,target,peek:0,color:freq.indexOf(Math.max(...freq)),call}
}
function autoMove(g,players){
 settleUno(g,players)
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
if(typeof module!=='undefined')module.exports={settleUno,unoWaiting,settings,deal,play,view,legal,strategy,expire,autoMove,resetTime}
