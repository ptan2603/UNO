// Only visible portraits own a canvas. Hidden tabs and static icons use no animation loop.
if(typeof window!=='undefined'&&typeof Image!=='undefined'&&document.body){
 const rig=createChibiRig()
 const fallback=()=>document.documentElement.classList.add('rigFallback')
 rig.ready.then(()=>{
  const visible=new Map()
  let frame=0
  const wake=()=>{
   if(!frame&&!document.hidden&&visible.size)frame=requestAnimationFrame(tick)
  }
  function tick(now){
   frame=0
   if(document.hidden)return
   const still=!allowMotion(),tet=document.body.dataset.table==='4'
   let animate=false
   for(const [spot,entry] of visible){
    const {ctx,seat,id,preview,turn}=entry
    const mood=spot.matches('.cheer,.race16')?'cheer':spot.matches('.dismay')?'dismay':spot.matches('.playCard')?'playCard':'idle'
    const count=seat!=null?(state?.counts[seat]??4):4
    const moving=!still&&(seat!=null||preview||mood!=='idle')
    animate||=moving
    if(entry.mood!==mood){
     entry.mood=mood
     entry.start=now
     entry.card=mood==='playCard'&&(preview?true:state?.topCard)
    }else if(entry.tet===tet&&entry.count===count&&entry.still===still&&(!moving||now-entry.last<(mood==='idle'&&!preview?76:32)))continue
    entry.tet=tet;entry.last=now;entry.count=count;entry.still=still
    // Keep the winning wave on the podium. Seats return to idle on the game timer.
    const age=still?.34:(now-entry.start)/1000
    ctx.clearRect(0,0,300,300)
    rig.draw(ctx,id,still?1:now/1000,mood,mood==='cheer'?Math.min(age,1.19):age,turn,0,0,still,entry.card,count+(mood==='playCard'&&seat!=null?1:0),tet)
   }
   if(animate)wake()
  }
  const observer=new IntersectionObserver(records=>{
   for(const {target:spot,isIntersecting} of records){
    if(!isIntersecting||!spot.isConnected){visible.delete(spot);continue}
    const icon=spot.querySelector('.chibi')
    if(!icon||visible.has(spot))continue
    const owner=spot.closest('.seat'),preview=!!spot.closest('#heroSample')
    const size=preview?384:owner?208:160
    let canvas=icon.querySelector('canvas')
    if(!canvas){
     canvas=document.createElement('canvas')
     canvas.width=canvas.height=size
     icon.append(canvas)
    }
    const ctx=canvas.getContext('2d')
    if(!ctx){fallback();continue}
    ctx.setTransform(size/300,0,0,size/300,0,0)
    const turn=owner?.matches('.nw,.west,.sw,.upperLeft')?.9:owner?.matches('.ne,.east,.se,.upperRight')?-.9:0
    visible.set(spot,{ctx,seat:owner?Number(owner.id.slice(4)):null,id:Number(spot.dataset.hero),preview,turn})
   }
   wake()
  })
  const hero='.portrait[data-hero]'
  function handle(node,add){
   if(node.nodeType!==1)return
   const visit=el=>{
    if(add)observer.observe(el)
    else{observer.unobserve(el);visible.delete(el)}
   }
   if(node.matches(hero))visit(node)
   else node.querySelectorAll(hero).forEach(visit)
  }
  handle(document.body,true)
  new MutationObserver(changes=>{
   for(const change of changes){
    if(change.type==='attributes'){
     if(visible.has(change.target)||change.target===document.documentElement||change.target===document.body)wake()
     continue
    }
    change.removedNodes.forEach(n=>handle(n,false))
    change.addedNodes.forEach(n=>handle(n,true))
   }
  }).observe(document.documentElement,{childList:true,subtree:true,attributeFilter:['class','data-table']})
  document.addEventListener('visibilitychange',wake)
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',wake)
 }).catch(fallback)
}
