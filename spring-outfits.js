// Silk, brocade and hair ornaments are painted once per hero, then attached
// to the existing neck, torso and wrist joints in the 300-unit rig.
function springWardrobe(){
 const cache=new Map()
 const fabrics=[
  ['#ff6c53','#d61632','#780923','#ffce48'], // Mèo
  ['#ffcee0','#f45286','#9b115b','#ffdfdf'],
  ['#ffe46a','#ee8d13','#a82d0d','#f52228'],
  ['#65eecb','#049579','#06424d','#ffe576'],
  ['#ffad43','#f54123','#970927','#ffdf42'],
  ['#ffe78e','#e19b28','#a13c0c','#16b999'],
  ['#e09bfe','#9a308e','#4a155c','#ff9799'],
  ['#ff8780','#cb1329','#600828','#ffd957'],
  ['#ffec83','#ffae1d','#bc3e15','#ff414c'],
  ['#84fff1','#14aeaf','#014975','#ffc1d6']
 ]
 function layer(w,h,x,y,paint){
  const tile=document.createElement('canvas')
  tile.width=w*2;tile.height=h*2
  const g=tile.getContext('2d')
  g.scale(2,2);g.translate(-x,-y)
  g.lineCap=g.lineJoin='round'
  paint(g)
  return ctx=>ctx.drawImage(tile,x,y,w,h)
 }
 function dress(id){
  if(cache.has(id))return cache.get(id)
  const [light,base,dark,accent]=fabrics[id]
  const gold='#ffd465',cream='#fff1ac',red='#c90e28',ink='#6b1a22'
  function brushes(g){
   function path(p,fill,line,width=1.5){
    if(typeof p==='string')p=new Path2D(p)
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke(p)}
   }
   function dot(x,y,r,f,l,w){
    const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);path(p,f,l,w)
   }
   function silk(x,b,...cols){
    const f=g.createLinearGradient(x,0,b,0)
    cols.forEach((col,i)=>f.addColorStop(i/(cols.length-1),col))
    return f
   }
   function bloom(x,y,r,color){
    g.save();g.translate(x,y);g.scale(r/13,r/13)
    for(let j=0;j<5;j++){
     g.rotate(Math.PI*.4)
     path('M0 0C-11 -5 -5 -16 0 -12C5 -16 11 -5 0 0',color,'#fff4bd',.95)
     path('M0 0L-2 -8L0 -6L2 -8Z','#e8552399')
    }
    dot(0,0,3,red,cream,1.4);g.restore()
   }
   return {path,dot,silk,bloom}
  }
  const body=layer(164,124,-82,-6,g=>{
   const {path,dot,silk,bloom}=brushes(g)
   const robe='M-23 3Q-52 6 -53 26L-56 62L-72 95Q-58 107 -11 108L0 98L11 108Q58 107 72 95L56 62L53 26Q52 6 23 3Z'
   const brocade=silk(-72,72,dark,base,light,base,dark,base,light,base,dark)
   path(robe,brocade,ink,3)
   g.clip(new Path2D(robe))
   path('M-74 87Q0 118 74 87L74 104Q0 126 -74 104Z',dark,gold,3)
   path('M-74 93Q0 122 74 93',null,cream,2)
   path('M-24 0Q-10 22 31 36L53 93M0 41L0 101',null,gold,3)
   path('M-58 18Q0 53 58 18L44 3H-44Z',dark,cream,2)
   for(const s of [-1,1]){
    g.save();g.scale(s,1)
    path('M8 91Q28 68 61 72Q46 76 48 90Q32 83 8 91',dark,gold,1.7)
    bloom(46,82,11,accent);bloom(29,89,6,cream)
    dot(13,91,2.4,cream);g.restore()
   }
  })
  const arm=layer(52,74,-26,-16,g=>{
   const {path,silk,bloom}=brushes(g)
   path('M-19 1C-16 -17 14 -18 19 0L24 41Q0 55 -24 41Z',silk(-22,22,dark,base,light,base,dark),dark,2)
   path('M-22 30Q-1 43 22 30L24 44Q0 57 -24 44Z',dark,gold,3)
   path('M-20 36Q0 48 20 36',null,cream,2)
   bloom(-4,14,12,accent);bloom(10,24,5,cream)
  })
  const hat=layer(226,205,-113,-195,g=>{
   const {path,dot,silk,bloom}=brushes(g)
   const gilt=silk(-45,46,'#b3450a',gold,cream,gold,'#db690f')
   const crimson=silk(-56,54,'#8b061a','#ed1329','#ff6251','#c70924','#890620')
   function fringe(x,y){
    path(`M${x} ${y}v28`,null,gold,2.8)
    dot(x,y+17,4,red,cream)
    path(`M${x} ${y+21}q-6 8 -6 21q6 5 12 0q0 -13 -6 -21`,red,gold,1)
    path(`M${x} ${y+25}v16`,null,'#ff9971',1.6)
   }
   function cluster(x,y,r,color){
    fringe(x+(x<0?-12:10),y+6)
    bloom(x-15,y-8,r*.68,cream);bloom(x+13,y-11,r*.76,'#ff9182');bloom(x,y,r,color)
    dot(x-14,y+5,3,cream)
   }
   function turban(y,f){
    g.save();g.translate(0,y)
    path('M-56 11Q-63 -17 -47 -24Q-8 -42 44 -26Q62 -23 57 10Q0 1 -56 11Z',f,gold,2.5)
    path('M-56 1Q0 -7 57 1M-54 -9Q0 -18 57 -9M-48 -19Q0 -29 49 -18',null,'#6e0b2477',4)
    path('M-56 0Q0 -9 57 0M-54 -10Q0 -20 57 -10M-48 -20Q0 -31 49 -19',null,cream,1.6)
    path('M-55 8Q-18 0 50 -23L57 -11Q19 1 -18 6Z',f,gold,2)
    bloom(2,-5,12,gold);g.restore()
   }
   switch(id){
    case 0:
     path('M47 -114Q83 -147 99 -102L87 -92L106 -53L90 -57L78 -46L55 -92L25 -87L31 -110Z',crimson,gold,2)
     cluster(63,-107,17,gold);break
    case 1:
     for(let k=0;k<10;k++)dot(-73+k*5,-61-34*Math.sin(k*.19),3.5,cream,'#e98946',1)
     cluster(-52,-99,17,'#ff789c');break
    case 2:turban(-123,crimson);break
    case 3:
     turban(-126,silk(-54,52,dark,base,light,base,dark))
     bloom(43,-133,12,gold);break
    case 4:
     path('M-80 -91Q-13 -113 80 -91L89 -80Q0 -104 -89 -80Z',crimson,gold,2)
     cluster(60,-99,14,gold);break
    case 5:
     path('M-32 -119L-39 -150L-18 -139L0 -164L18 -139L39 -150L32 -119Q0 -128 -32 -119Z',gilt,ink,2)
     path('M-34 -132Q0 -140 34 -132L32 -118Q0 -127 -32 -118Z',red,cream,2)
     dot(0,-136,11,'#037472',gold,3);dot(-3,-139,4,'#beffea');break
    case 6:
     path('M-68 -106Q0 -131 68 -106L65 -91Q0 -114 -65 -91Z',crimson,gold,2)
     cluster(-62,-102,17,'#ffacb9');break
    case 7:
     path('M-45 -122Q-51 -160 0 -163Q51 -160 45 -122Z',crimson,gold,2)
     path('M-43 -133Q-72 -150 -81 -137L-74 -124L-40 -120M43 -133Q72 -150 81 -137L74 -124L40 -120',dark,gold,3)
     path('M-52 -133Q0 -144 52 -133L53 -117Q0 -130 -53 -117Z',gilt,ink,2)
     dot(0,-162,8,gold,cream);bloom(0,-130,13,red);break
    case 8:
     g.translate(0,10)
     path('M-61 -129Q-45 -183 0 -177Q45 -183 61 -129L42 -121Q0 -146 -42 -121Z',crimson,gold,3)
     path('M-48 -142Q0 -190 48 -142M-38 -136Q0 -166 38 -136',null,gold,2.5)
     bloom(0,-154,17,gold);bloom(-25,-147,9,cream);bloom(25,-147,9,cream);break
    case 9:
     for(let k=-3;k<=3;k++)bloom(k*19,-141+k*k*3.5,k===0?17:12,k%2?cream:accent)
     fringe(72,-111);fringe(-72,-111);break
   }
  })
  const set={body,arm,hat}
  cache.set(id,set)
  return set
 }
 return dress
}
