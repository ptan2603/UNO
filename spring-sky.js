// The sky stays behind every card, portrait and control. Render only when visible.
if(typeof window!=='undefined'&&typeof requestAnimationFrame==='function'&&typeof matchMedia==='function'){
 const sky=$('#springSky'),ctx=sky.getContext('2d')
 if(ctx){
  const {sin,cos,min,max}=Math
  let width,height,frame=0,last=-100
  const petals=Array.from({length:44},(_,i)=>({
   side:i%2,offset:(i*.618)%1,rate:1/(8+(i*13)%6),phase:i*2.349,
   size:5+i%5,x:.012+(i*17%41)*.006,pink:i%7<2?i%2===0:i%2===1
  }))
  function resize(){
   width=innerWidth;height=innerHeight
   const scale=min(devicePixelRatio||1,1.4,1720/max(width,height))
   sky.width=width*scale;sky.height=height*scale
   ctx.setTransform(scale,0,0,scale,0,0)
  }
  function petalsAt(t){
   for(let i=0;i<(width<620?24:petals.length);i++){
    const {side,offset,rate,phase,size,x,pink}=petals[i]
    const u=(t*rate+offset)%1
    const wind=sin(t*.91+phase)*.025+sin(t*.46)*.015
    ctx.save()
    ctx.translate(width*((side?1-x:x)+wind),height*(u*1.14-.07))
    ctx.rotate(phase+t*1.21+1.2*sin(t+phase))
    const s=size*(width<620?.74:1)
    ctx.scale(s*(.58+.42*cos(t*2.6+phase)),s)
    ctx.globalAlpha=.93
    ctx.fillStyle=pink?'#ff91ac':'#ffbb14'
    ctx.beginPath();ctx.moveTo(0,1.1)
    ctx.bezierCurveTo(-1.52,.3,-.75,-1.66,0,-.89)
    ctx.bezierCurveTo(.76,-1.59,1.55,.25,0,1.1)
    ctx.fill()
    ctx.beginPath();ctx.moveTo(0,1)
    ctx.quadraticCurveTo(-1.08,-.41,-.25,-1)
    ctx.lineTo(.1,-.3);ctx.fillStyle=pink?'#ffe6e6':'#fff3a1';ctx.fill()
    ctx.restore()
   }
  }
  function fireworks(t){
   const small=width<620
   for(let k=0;k<2;k++){
    const clock=t+k*2.26+1.1,seq=Math.floor(clock/4.52),a=clock%4.52
    if(a>2.47)continue
    const x=width*((k?.72:.28)+.082*sin(seq*7+k*2))
    const y=height*(small?.158:.132)+sin(seq*5)*height*.016
    const r=min(width*(small?.148:.098),height*.155)
    const hue=['#ffbc36','#ff708b','#ffdfa2','#ff9754'][(seq+k)%4]
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    ctx.lineCap='round'
    if(a<.48){
     const h=(1-a/.48)**1.6
     ctx.translate(x+h*r*.19,y+h*r)
     ctx.strokeStyle=hue;ctx.lineWidth=1.7
     ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(3,16);ctx.stroke()
     ctx.restore();continue
    }
    const u=(a-.48)/2
    const glow=ctx.createRadialGradient(x,y,0,x,y,r*.66)
    glow.addColorStop(0,hue+'90');glow.addColorStop(1,hue+'00')
    ctx.globalAlpha=(1-u)**5;ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,2*r,2*r)
    for(let j=0;j<(small?32:60);j++){
     const angle=j*2.399+seq,dx=cos(angle),dy=sin(angle)
     const radius=r*(.52+.48*(j%7)/6)
     const point=q=>radius*(1-Math.exp(-3.9*q))
     const head=point(u),tail=point(max(0,u-.09))
     ctx.globalAlpha=min(1,1.6*(1-u))*(.8+.2*cos(j+u*37))
     ctx.strokeStyle=j%3?hue:'#fff4ae'
     ctx.lineWidth=max(.6,(small?1.55:2.25)*(1-u))
     ctx.beginPath()
     ctx.moveTo(x+dx*tail,y+dy*tail+r*.45*(u-.09)**2)
     ctx.lineTo(x+dx*head,y+dy*head+r*.45*u*u)
     ctx.stroke()
     if(u<.64||sin(j+u*42)>.38){
      ctx.fillStyle='#fff7cf';ctx.fillRect(x+dx*head,y+dy*head+r*.45*u*u,1.6,1.6)
     }
    }
    ctx.restore()
   }
  }
  function tick(now){
   if(now-last>=39){
    last=now;ctx.clearRect(0,0,width,height)
    fireworks(now/1000);petalsAt(now/1000)
   }
   frame=requestAnimationFrame(tick)
  }
  function syncSky(){
   const run=document.body.dataset.table==='4'&&allowMotion()&&!document.hidden
   if(run&&!frame){resize();frame=requestAnimationFrame(tick)}
   if(!run&&frame){cancelAnimationFrame(frame);frame=0;sky.width=1}
  }
  new MutationObserver(syncSky).observe(document.body,{attributeFilter:['data-table']})
  new MutationObserver(syncSky).observe(document.documentElement,{attributeFilter:['class']})
  document.addEventListener('visibilitychange',syncSky)
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',syncSky)
  window.addEventListener('resize',()=>{if(frame)resize()})
  syncSky()
 }
}
