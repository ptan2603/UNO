// Layered character rig. Coordinates are relative to a 300 × 300 stage.
function createChibiRig(){
const costume=springWardrobe()
const heads=new Image(),coats=new Image()
heads.src="data:image/webp;base64,SPRITE_HEAD"
coats.src="data:image/webp;base64,SPRITE_COAT"
const ready=Promise.all([heads.decode(),coats.decode()])
// Source crop, centre of muzzle, eye spacing, height and scale, chin and atlas position.
const config=[
 [1186,409,408,346,1372,661,74,-40,32,39,.477,744,8],
 [391,13,397,357,624,267,59,-19,27,32,.452,361,1],
 [23,59,357,313,212,256,76,-31,34,39,.536,357,0],
 [806,444,376,313,998,649,71,-36,33,38,.524,744,7],
 [791,30,407,339,992,231,68,-23,34,36,.480,355,2],
 [1201,27,401,345,1396,265,68,-42,33,35,.487,359,3],
 [10,408,387,345,228,663,73,-48,33,38,.476,744,5],
 [1611,82,358,290,1786,257,77,-34,34,39,.562,357,4],
 [398,420,407,328,616,664,52,-25,28,35,.496,736,6],
 [1595,423,387,337,1778,662,54,-26,29,36,.483,726,9]
]
const coatsX=[23,418,814,1207,1599],sleevesX=[292,687,1080,1472,1867]
const paw=[['#fffef8','#efa77e'],['#fffcfe','#f6b8bb'],['#493241','#120d1c'],['#ffce59','#d06a1a'],['#c5e84c','#5c8a20'],['#b9ffe8','#299e92'],['#ffad49','#cc5326'],['#586289','#15172d'],['#ffecd1','#e49476'],['#fff1d9','#df8e75']]
const iris=['#a15326','#b64652','#81452e','#ad5d1b','#92582c','#138c78','#9c4213','#784534','#993624','#a7374e']
const {sin,cos,PI,abs,min,max,atan2,hypot}=Math,TAU=2*PI
const paths=new Map(),cap=v=>min(1,max(0,v)),smooth=x=>cap(x)**2*(3-2*cap(x))
const ink='#331728',gold='#ffcc5c'
function draw(c,id,t,mood='idle',age=0,turn=0,seed=0,aim=0,still=false,show=false,count=4,tet=false){
const suit=tet?costume(id):null
if(!heads.naturalWidth||!coats.naturalWidth)return
let [sx,sy,w,h,nx,ny,ex,ey,ew,eh,z,chin,q]=config[id]
let p=t+id*1.837+seed,sad=mood==='dismay',cheer=mood==='cheer',cast=mood==='playCard'
const pulse=(a,b)=>sin(PI*cap((age-a)/(b-a))),swing=(a,b,d,e)=>smooth((age-a)/(b-a))*smooth((e-age)/(e-d))
const joy=cheer?swing(0,.23,1.27,1.65):0,upset=sad?swing(0,.22,1.18,1.64):0
const fling=cast?swing(.045,.238,.276,.487):0
const hop=cheer?max(0,(tet&&[7,8,9].includes(id)?8:16)*pulse(.12,.64),8*pulse(.68,1.12))-4*pulse(0,.12):0
const bob=still?0:sin(2.92*p)*2.35+1.15*sin(p*1.42)
const drift=still?0:sin(1.76*p)
const lift=bob-hop+upset*4-fling*1.8
const look=turn*.48+(still?0:.16*sin(1.4*p)+.15*cos(p*3.11)+aim*.36)
const blink=still?1:smooth(abs((p+20)%(3.57+id*.073)-1.18)/.105)
const human=id>7,panda=id===2,bird=id===7
function at(x,y,r,fn,a=1,b=1){c.save();c.translate(x,y);if(r)c.rotate(r);if(a!==1||b!==1)c.scale(a,b);fn();c.restore()}
function grad(x,y,u,v,...colors){let g=c.createLinearGradient(x,y,u,v);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
function rad(x,y,r,...colors){let g=c.createRadialGradient(x,y,0,x,y,r);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
function mark(d,f,s,l=2){let obj=d;if(typeof d==='string'){if(!paths.has(d))paths.set(d,new Path2D(d));obj=paths.get(d)}if(f){c.fillStyle=f;c.fill(obj)}if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke(obj)}}
function ov(x,y,a,b,f,s,l=2,r=0){const path=new Path2D();path.ellipse(x,y,a,b,r,0,TAU);mark(path,f,s,l)}
function stroke(d,s,l=2){mark(d,null,s,l)}
function star(x,y,s){at(x,y,0,()=>mark('M0 -15 Q2 -2 10 0Q2 1 0 15Q-2 2 -10 0 Q-2 -1 0 -15','#fff8aa','#ffcb50',1),s,s)}
function card(front=false){
 const face=front===true?{c:0,n:7}:front
 const d=new Path2D();d.roundRect(-16,-24,32,48,4)
 mark(d,grad(-13,-15,12,21,...(front?[['#ff9a63','#e83d30','#9c2036'],['#7aeac7','#149b7d','#086159'],['#89aaff','#4273cf','#273278'],['#ffcf83','#f0982e','#993110']][face.c]||['#5a488e','#241839','#0d1633']:tet?['#ff6f3b','#c71924','#840823']:['#4c5288','#131e46','#040c24'])),'#ffc159',2.3)
 const trim=new Path2D();trim.roundRect(-14,-22,28,44,3);mark(trim,null,'#fff1b8',.8)
 if(front){const label=String(face.n);c.font='bold '+(label.length>1?16:25)+'px sans-serif';c.fillStyle='#fff3d3';c.textAlign='center';c.fillText(label,0,7)}
 else if(tet){stroke('M-14 -17L0 -7L14 -17',gold,1.5);for(let j=0;j<5;j++)at(0,0,j*TAU/5,()=>ov(0,-5,4,5,'#ffdc63'));ov(0,0,3,'#b00c27')}
 else{ov(0,-4,9,10,null,'#eabd68',.7);star(0,-4,.62);star(-10,-17,.24);star(10,17,.24)}
}
c.save();c.lineCap='round';c.lineJoin='round';c.translate(150,0)
ov(0,273,92-hop,16,rad(0,268,101,'#08061a9c','#03041d00'))
// Tail and wings articulate behind the torso.
if([0,3,5,6].includes(id)){
 at(-43,237,(still?0:sin(3.8*p)*.19)+joy*.46-upset*.21,()=>{
 const tail=id===6?'M0 15C-67 35 -71 -42 -94 -62C-41 -72 -23 -36 -28 -12Q-22 4 -5 -9Z':'M0 12C-57 36 -89 -5 -71 -47C-62 -68 -38 -56 -45 -37C-58 -12 -44 0 -8 -10Z'
 const fur=grad(-84,0,-19,-30,...(id===6?['#9a210b','#fb8021','#ffc17a']:id===3?['#ed7418','#ffbd3e','#9b401b']:id===5?['#18575e','#73caa0','#177570']:['#ce7d50','#fff7df','#e9ad83']))
 mark(tail,fur,'#713325',2);c.save();c.clip(paths.get(tail))
 if(id===6)mark('M-110 -16L-74 -23L-67 -35L-54 -30L-51 -44L-30 -46L-23 -68L-115 -99Z',grad(-90,-63,-61,-22,'#ffffe7','#fbd6b4'))
 else if(id!==5){stroke('M-70 -3L-44 -21','#4b2b2a',11);stroke('M-79 -40L-31 -34',id===3?'#632b1c':'#ef882a',14)}
 stroke('M-73 -49C-75 -32 -78 6 -41 4Q-14 6 -4 -4','#fff0ad30',5)
 stroke('M-69 -53Q-80 21 -22 11','#68042d19',7)
 c.restore()
 })
}
if(id===9)for(const s of [-1,1])at(s*42,215,.14*drift*s,()=>{
 for(let i=0;i<2;i++)at(0,0,i*.89,()=>{
 const d='M0 0C6 -34 63 -105 82 -65C96 -32 46 -3 0 0'
 mark(d,grad(7,0,82,-64,'#ff8a6466','#ffcf72b5','#fffcd9d6'),'#ffeea4',2)
 stroke('M4 -2Q49 -28 77 -68M25 -16Q50 -47 45 -61M43 -30Q65 -40 78 -37','#fff9cb',1.4)
 star(67,-56, .33)
 })
},s*(1+drift*.15),1)
for(const s of [-1,1])at(s*26,250-hop,.06*s+.15*joy*s,()=>{
 ov(0,0,17,20,'#352239')
 ov(0,14,22,11,rad(-5,9,23,...paw[id]),'#683b36',1.6)
 ov(-3,9,10,2,'#fff5c833')
})
const seq=q%5, row=q<5?0:380
at(0,159+lift*.76,.022*drift-.076*fling,()=>{
 if(suit){c.scale(.95,.94);suit.body(c);return}
 c.clip(new Path2D("M-72 -8H55L57 60L68 83V110H-72Z"))
 c.drawImage(coats,coatsX[seq],62+row,282,299,-66,0,132,103)
 ov(0,20,43,12,rad(0,21,46,'#541726b6','#390c1100'))
})
// Head pivot is at the neckline. The face is built in the atlas coordinate system.
const drop=upset*10,tilt=(still?0:.056*sin(2.12*p))+(id%2?-.125:.125)*upset-.105*joy+.108*fling+.044*turn
at(3*drift+3*turn,180+lift+drop,tilt,()=>{
 at(0,0,0,()=>{
  c.drawImage(heads,sx,sy,w,h,sx-nx,sy-chin,w,h)
  at(0,ny-chin,0,()=>{
   for(const s of [-1,1]){
    const tiltEye=s*(upset*.13-.085+fling*.09)
    at(s*ex+(id===1?8:0),ey+upset*2,tiltEye,()=>{
     const lin=panda?'#f2cead':'#34182a', openness=max(.006,blink*(1-joy))
     if(openness<.22){
       stroke('M-31 6 C-19 -16 13 -21 32 3',lin,8)
       if(human||id===1)at(0,0,0,()=>stroke('M22 -3L38 -8',lin,5),s,1)
     }else{
      at(0,0,0,()=>{
       let g=grad(0,-40,0,40,'#a57673','#ffeee0','#fffef5')
       ov(0,0,33,39,g,'#512631',2.3)
       c.save();c.beginPath();c.ellipse(0,0,33,39,0,0,TAU);c.clip()
       const pupil=look*10-s*2.1
       at(pupil,upset*8+(still?0:3*sin(1.45*p))-.9,0,()=>{
        ov(0,-2,28,36,grad(0,-35,0,34,'#170e22','#321328',iris[id],'#ffc55b'),'#391c24',1.6)
        ov(0,-6,21,27,rad(-4,12,32,'#361e27','#160e1a','#0a0713'))
        ov(-10,-17,9.6,10.2,'#fffdfd');ov(11,9,4.6,4.8,'#fff6dc')
        ov(6,-21,2.6,2.6,'#ffd6bc');ov(-7,24,8,3,'#fff3bc89',null,0,.28)
       })
       c.restore()
       mark('M-34 -6C-31 -56 28 -54 35 -11 Q14 -55 -25 -19Z','#371529')
       if(human||id===1||id===0)at(0,0,0,()=>mark('M19 -28Q33 -20 41 -32Q39 -16 29 -12Z','#341322'),s,1)
      },ew/33,openness*eh/39)
     }
     if(![4,5].includes(id)&&!(id===1&&s<0))at(0,-eh-8-4*upset,(.07+upset*.47)*s,()=>{
       stroke('M-19 2 Q-3 -8 16 -2',panda?'#edc79b':human?'#7c3729':'#773828c9',4)
     },s,1)
     if(upset>.01){
       const k=(age*1.55+(s>0?.45:.06))%1
       c.globalAlpha=upset
       ov(0,eh-6,26,7,grad(0,eh-12,0,eh+1,'#c2fffc88','#5fc6f9db'),'#fffef5ae',1.4)
       ov(11*s,eh+35*k,6,10,grad(1,eh+35*k-7,3,eh+35*k+7,'#ecffff','#4bbaf4'),'#fff9df',1)
       ov(10*s,eh+35*k-3,2,3,'#fff')
     }
    })
   }
   if(!bird){
    const y=human?13:id===5?38:id===4?32:17
    at(0,y,0,()=>{
     const open=joy*.87+fling*.67+upset*.4+(id===4||id===5||id===3?.39:.06)
     if(upset>.15){
       mark('M-25 13Q0 -13 25 13 Q31 28 9 20Q-3 15 -17 22 Q-30 23 -25 13','#8d3033','#54212a',3)
     }else if(open>.2){
       at(0,0,0,()=>{
        mark('M-33 0Q0 7 33 0Q25 40 0 41Q-25 40 -33 0Z',grad(0,0,0,40,'#450d23','#b33741'),'#72252b',3)
        mark('M-20 30Q0 12 20 30Q0 50 -20 30','#ff8d87')
        if(!human&&id!==4)mark('M-22 3L-17 12L-13 4Z','#fff9dc')
       },.92+joy*.17,open)
     }else if(human||id===2)stroke('M-17 0Q-2 16 17 0','#873237',5)
     else stroke('M-25 2Q-12 15 0 0Q13 15 25 2','#723331',4.5)
    })
   }else if(joy>.18)mark('M-25 14Q0 38 25 14 Q0 68 -25 14','#923329')
  })
 },z,z)
 if(suit)suit.hat(c)
})
// Sleeves are hinged at their shoulders. Gold cuffs track each wrist.
const joints=[]
for(const s of [-1,1]){
 const hand=s===1,reach=hand?fling:0,wave=hand?joy:0
 const ax=41*s,ay=186+lift*.89
 const wx=s*(25-(4-min(4,max(1,count)))*3.9+wave*74+reach*60+upset*4+(s<0?(joy+fling)*5:0))
 const wy=230+lift-9*upset-wave*(55+sin(19*age)*7)-49*reach
 const angle=atan2(ay-wy,ax-wx)+PI/2
 const len=hypot(ax-wx,ay-wy)
 at(ax,ay,angle,()=>{
   if(suit){c.scale(1,len/46);suit.arm(c);return}
   c.beginPath();c.moveTo(-26,-14);c.lineTo(24,-14);c.lineTo(24,len+8);c.lineTo(-17,len+8);c.lineTo(-22,len*.49);c.closePath();c.clip()
   c.drawImage(coats,sleevesX[seq],100+row,105,203,-22,-11,44,len+15)
 })
 joints.push([wx,wy,s])
}
at(-(14+min(4,count)*2)*(fling+joy)+2.3*drift,213+lift-9*upset,-.09+.05*drift-.21*joy,()=>{
 const num=max(1,min(4,count-(cast&&age>.07?1:0)))
 for(let j=0;j<num;j++){
   const n=j-(num-1)/2
   at(n*15,abs(n)*4,n*(.33+.022*drift),()=>card())
 }
})
if(fling>.06&&(!show?.release||age<.26))at(joints[1][0]+10,joints[1][1]-19,.45*fling,()=>card(show))
for(let [x,y,s] of joints){
 const wave=s>0?joy:0
 at(x,y,s*.13-wave*.45*sin(age*20),()=>{
   const f=paw[id]
   ov(1,3,16,14,'#3105184f')
   ov(0,0,15,14,rad(-5,-7,23,f[0],f[0],f[1]),'#7135359d',1.25)
   if(wave>.24&&!human){
    ov(0,3,7,5,'#fb7c85')
    for(const n of [-1,0,1])ov(n*7,-5-abs(1-abs(n))*2,2.65,3.2,'#ff9a9f')
   }else{
    ov(0,0,15,14,rad(-4,-8,24,'#fff9d911','#fff0f000','#4f0d2159'));stroke('M-6 -11L-5 -7M0 -12L1 -8','#7b414647',1.15)
   }
 },1+wave*.19,1+wave*.19)
}
if(id===8)at(-81,212+lift*.5,drift*.11,()=>{
 ov(0,17,38,43,rad(0,17,37,'#ffc042a3','#fc821700'))
 stroke('M-11 8V-4Q-8 -17 3 -17Q16 -17 13 8','#ffbc58',2.3)
 ov(0,13,17,20,rad(2,10,23,'#fff4a4','#ff8626','#b20d28'),'#f8c55c',1.7)
 stroke('M0 33V49M-6 -5H6M-6 33H6',gold,4);star(0,12,.77)
})
if(cheer)for(let j=0;j<8;j++){
 const k=cap((age-.06*j)/1.14),sz=sin(PI*k)*(.7+(j%3)*.26)
 if(sz>.02)star((j%2?1:-1)*(81+41*k),145-j*9-67*k,sz)
}
c.restore()
}
return {draw,ready}
}
