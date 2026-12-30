const icons=['😄','😮','😂','😎','🔥','👏']
let previous=null,previousRound=-1,round=0,seen=[],sourcePoint=null
function tone(hz,delay=0,len=.12){
 if(!fxBus||!prefs.fx||isQuiet())return
 const ctx=audioCtx,t=ctx.currentTime+delay
 const osc=ctx.createOscillator(),gain=ctx.createGain()
 osc.frequency.value=hz
 gain.gain.setValueAtTime(.001,t)
 gain.gain.exponentialRampToValueAtTime(.065,t+.008)
 gain.gain.exponentialRampToValueAtTime(.001,t+len)
 osc.connect(gain).connect(fxBus)
 osc.start(t);osc.stop(t+len)
}
function seats(s){
 const pos=who.length>=9?['south','sw','west','nw','upperLeft',...(who.length===10?['north']:[]),'upperRight','ne','east','se']:[[],[],['south','north'],['south','west','east'],['south','west','north','east']][who.length]||['south',...(['sw','west','nw','north','ne','east','se'].filter((_,i)=>({5:[0,2,4,6],6:[0,2,3,4,6],7:[0,1,2,4,5,6],8:[0,1,2,3,4,5,6]})[who.length].includes(i)))]
 $('#arena').className=who.length>=9?'wide crowded':who.length>4?'wide':''
 paint('nav',()=>who.map((w,i)=>{
  const n=s.counts[i],k=Math.min(7,n)
  const backs=i===s.me?'':'<div class=backs>'+Array.from({length:k},(_,j)=>'<b class=mini style="--tilt:'+((j-(k-1)/2)*4)+'deg">✧</b>').join('')+'</div>'
  return '<div id="seat'+i+'" class="seat '+pos[(i+who.length-s.me)%who.length]+(n===1?' critical':'')+(i===s.turn?' live':'')+'">'+portrait(roster?.avatars?.[i]??(i===0?player.icon:i),roster?.frames?.[i]??(i===0?player.frame:0))+'<div class=tag>'+(s.finish.includes(i)?'#'+roundRank(s,i)+' ':'')+(roster?.bots[i]?'⚙ ':roster?.away[i]?'◌ ':'')+w+' · '+n+(n===1?' ⚑':'')+'</div>'+backs+'</div>'
 }).join(''),JSON.stringify([who,s.counts,s.turn,s.me,s.finish,roster?.avatars,roster?.frames,player.icon,player.frame,roster?.away,roster?.bots,s.rules.rank]))
 $('#direction').textContent=s.dir===1?'↻':'↺'
}
function point(el){
 if(!el?.getBoundingClientRect)return
 const r=el.getBoundingClientRect()
 return [r.x+r.width/2,r.y+r.height/2]
}
function fly(a,b,delay=0,card=null){
 if(!a||!b||document.hidden||prefs.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const e=document.createElement('div')
 e.className='flying'
 e.innerHTML=card?medal(card):backDesign()
 if(card){e.style.background=colors[card.c];e.style.setProperty('--c',colors[card.c])}
 e.style.left=a[0]-24+'px';e.style.top=a[1]-34+'px'
 document.body.append(e)
 const x=b[0]-a[0],y=b[1]-a[1]
 const side=x<0?-1:1
 const pose=(progress,lift,tilt,spin,scale)=>
  'translate('+x*progress+'px,'+(y*progress-lift)+'px) perspective(600px) rotateX('+tilt+'deg) rotateY('+side*tilt+'deg) rotateZ('+side*spin+'deg) scale('+scale+')'
 cardMotion(e,[
  {opacity:0,transform:pose(0,0,0,0,.68)},
  {opacity:1,offset:.17},
  {opacity:1,offset:.52,transform:pose(.52,Math.min(65,Math.hypot(x,y)*.21),36,16,1.52)},
  {opacity:1,offset:.88},
  {opacity:0,transform:pose(1,0,8,3,1.2)}
 ],{duration:card?345:960,delay,easing:'cubic-bezier(.2,.55,.45,1)',fill:'both'},true)
}
// One filtered noise burst per action, even for multi-card plays.
function paperSound(draw){
 if(!fxBus||!prefs.fx||isQuiet()||!audioCtx?.createBuffer)return
 const ctx=audioCtx,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 const gain=ctx.createGain(),start=ctx.currentTime
 const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.13),ctx.sampleRate)
 const samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 source.buffer=buffer
 filter.type='bandpass'
 filter.frequency.setValueAtTime(draw?850:3100,start)
 filter.frequency.exponentialRampToValueAtTime(draw?3300:520,start+.12)
 gain.gain.setValueAtTime(.001,start)
 gain.gain.exponentialRampToValueAtTime(.28,start+.02)
 gain.gain.exponentialRampToValueAtTime(.001,start+.125)
 source.connect(filter).connect(gain).connect(fxBus)
 source.start(start)
}
function landCard(target,card){
 const [x,y]=point(target)
 const special=!!skills[card.n]
 cardMotion(target,[{scale:.84,rotate:'-9deg'},{scale:1.07,rotate:'2deg'},{scale:1,rotate:'0deg'}],{duration:300,delay:235})
 if(window.graphics15==='low')return
 const count=document.body.classList.contains('light16')?5:special?16:9
 for(let i=0;i<=count;i++){
  const el=document.createElement('i')
  el.className=i?'spark20':'impact20'
  el.setAttribute('aria-hidden','true')
  const multicolor=card.n==='◈'||card.n==='✦'
  el.style.color=multicolor?colors[i%4]:i%2?'#ffe29a':colors[card.c]
  el.style.left=x+'px';el.style.top=y+'px'
  document.body.append(el)
  const angle=360*i/count
  const radius=Math.min(innerWidth*.22,special?142:100)*(i%2 ? .75 : 1)
  const start=i?'rotate('+angle+'deg) translateY(-18px) scale(.4)':'scale(.4)'
  const end=i?'rotate('+angle+'deg) translateY(-'+radius+'px) rotate(110deg) scale(.2)':'scale(1.75)'
  cardMotion(el,[{opacity:0,transform:start},{offset:.24,opacity:1},{opacity:0,transform:end}],
   {duration:special?580:410,delay:265,easing:'ease-out',fill:'both'},true)
 }
}
const movingCards=new Set()
function cardMotion(el,frames,options,remove=false){
 const anim=el.animate(frames,options)
 anim.playbackRate=Number($("#pace")?.value)||1
 movingCards.add(anim)
 anim.oncancel=anim.onfinish=()=>{
  movingCards.delete(anim)
  if(remove)el.remove()
 }
}
function clearFlight(){
 for(const anim of movingCards)anim.cancel()
 movingCards.clear()
}
function deliver(s,actor,amount,opening=false){
 if(!allowMotion()||document.hidden||!document.body?.animate||!amount)return
 const deck=$('section .back'),origin=point(deck)
 if(!origin)return
 const mine=actor===s.me,seat=$('#seat'+actor)
 const targets=mine?document.querySelectorAll('footer .card'):seat?.querySelectorAll('.mini')
 const order=mine?sortedHand(s):[]
 const total=Math.min(amount,opening?7:12)
 const spacing=opening?Math.min(126,Math.round(1220/(7*who.length))):Math.min(155,Math.round(950/total))
 for(let k=0;k<total;k++){
  const idx=mine?order.findIndex(item=>item.i===s.hand.length-total+k):Math.max(0,(targets?.length||0)-total+k)
  const target=targets?.[idx]
  let dest=point(target)
  const onScreen=dest&&dest[0]>0&&dest[0]<window.innerWidth&&dest[1]>0&&dest[1]<window.innerHeight
  if(!onScreen)dest=point(seat)
  if(!dest)continue
  const delay=spacing*(opening?k*who.length+actor:k),duration=opening?395:850
  const x=dest[0]-origin[0],y=dest[1]-origin[1],side=x<0?-1:1
  const e=document.createElement('div')
  e.className='flying delivery'
  e.setAttribute('aria-hidden','true')
  e.innerHTML=backDesign()
  e.style.left=origin[0]-24+'px'
  e.style.top=origin[1]-34+'px'
  document.body.append(e)
  const scale=mine&&onScreen?Math.min(2,target.getBoundingClientRect().width/48):.64
  cardMotion(e,[
   {transform:'scale(1.15)',opacity:0},
   {offset:.12,opacity:1},
   {offset:.5,transform:'translate('+(x*.52+side*20)+'px,'+(y*.5-48)+'px) rotate('+side*19+'deg) scale(1.18)',opacity:1},
   {offset:.86,opacity:1},
   {transform:'translate('+x+'px,'+y+'px) rotateY('+(mine?89:0)+'deg) scale('+scale+')',opacity:0}
  ],{duration,delay,easing:'cubic-bezier(.24,.57,.35,1)',fill:'backwards'},true)
  if(target&&onScreen&&(mine||opening)){
   cardMotion(target,mine?[
    {opacity:0,transform:'perspective(550px) rotateY(-90deg) translateY(-6px)'},
    {offset:.74,opacity:1,transform:'perspective(550px) rotateY(7deg) translateY(-5px)'},
    {transform:'perspective(550px) rotateY(0deg)'}
   ]:[{opacity:0},{opacity:1}],{duration:mine?235:130,delay:delay+duration-85,easing:'ease-out',fill:'backwards'})
  }
 }
 if(!opening)cardMotion(deck,[{scale:1},{scale:.91},{scale:1}],{duration:320})
}
function effects(s){
 const old=previous
 if(s===old)return
 if(document.hidden){previous=s;previousRound=round;sourcePoint=null;return}
 if(old&&previousRound===round&&s.msg===old.msg&&s.turn===old.turn&&s.left===old.left&&s.counts.join()===old.counts.join()){previous=s;return}
 const destination=point($('section label:last-child .card'))
 const from=i=>point($('#seat'+i))
 if(!s.done&&(!old||previousRound!==round)){
  clearFlight()
  if(!s.lastAction&&s.counts.every(n=>n===7))who.forEach((_,i)=>deliver(s,i,7,true))
  ;[330,440,660].forEach((v,i)=>tone(v,i*.11))
 }else if(!s.done){
  clearFlight()
  const action=s.lastAction,actor=action?.actor??old.turn
  const delta=s.counts[actor]-old.counts[actor]
  const played=action?action.kind==='play':delta<0
  if(played){
   paperSound(false)
   castSpell(s,actor)
   const amount=action?.amount||1
   for(let j=0;j<Math.min(amount,8);j++){
    const card=s.recent[amount-1-j]||s.topCard
    fly(actor===s.me&&sourcePoint||from(actor),destination,j*55,card)
   }
   skillAccent(s,s.topCard.n,actor,action?.target)
  }
  const drawn=action?.kind==='draw'?action.amount:played&&s.topCard.n!=='⇄'?Math.max(0,delta+(action?.amount||1)):0
  if(drawn){
   paperSound(true)
   deliver(s,actor,drawn)
   tone(310)
  }
  if(s.counts.some((n,i)=>n===1&&old.counts[i]!==1)){
   tone(880,.2);tone(1175,.32)
   if(allowMotion())$('#lastCard').animate?.([{scale:.9},{scale:1.08},{scale:1}],480)
  }
  if(allowMotion()&&s.debt&&s.debt!==old.debt)$('#message').animate?.([{scale:1},{scale:1.1,color:'#ffac81'},{scale:1}],480)
 }
 if(s.done){
  const won=s.me<0||roundRank(s,s.me)===1
  ;(won?[392,493,587,784,988]:[494,392,330]).forEach((n,j)=>tone(n,j*.11,.32))
  if(allowMotion())$('.outcome')?.animate?.([{opacity:0,translate:'0 18px'},{opacity:1,translate:'0 0'}],420)
  if(won&&allowMotion()){
   for(let j=0;j<24;j++){
    const dot=document.createElement('div')
    dot.style.cssText='position:fixed;pointer-events:none;top:-16px;left:'+Math.random()*100+'%;width:8px;height:13px;background:'+colors[j%4]+';z-index:9'
    dot.style.cssText+=';border-radius:45%;box-shadow:0 0 10px #ffc45e;border-block:2px solid #ffd679'
    document.body.append(dot)
    dot.animate([{transform:'none'},{transform:'translate(55px,105vh) rotate(680deg)'}],{duration:1500+Math.random()*1500,delay:Math.random()*450}).onfinish=()=>dot.remove()
   }
  }
 }
 previous=s;previousRound=round;sourcePoint=null
}
function bubble(p,i,target){
 if(i>=6)return partyEvent(p,i,target)
 const el=$('#seat'+p)
 if(!el?.append)return
 const b=document.createElement('span')
 b.className='bubble';b.textContent=icons[i]
 el.append(b)
 setTimeout(()=>b.remove(),2000)
}
function react(i){
 if(session)requestGame('emoji',i)
 else bubble(state.me,i)
 tone(740)
}
function intro(){
 decorate()
 $('#showcase').innerHTML=[{c:2,n:7},{c:0,n:'✦'},{c:1,n:5}].map((a,i)=>face(a).replace('--c:','--rot:'+(i-1)*22+'deg;--c:')).join('')
 $('#reactions').innerHTML='<button onclick="partyMenu()">💬 Nói</button><button onclick="partyMenu(true)">🥚 Ném</button>'+icons.slice(0,3).map((emoji,i)=>'<button onclick="react('+i+')">'+emoji+'</button>').join('')
}
