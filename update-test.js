const assert=require('node:assert/strict')
const {deal,play,legal,strategy,view}=require('./engine')
const names=['An','Mai','Long']
for(const color of [0,1,2,3])for(const n of ['+4','+6']){
 const g=deal(names,{mode:'street'})
 const wild=[...g.deck,...g.hands.flat()].find(c=>c.n===n)
 assert.equal(wild.c,-1)
 g.color=color
 g.hands[0]=[wild,{n:1,c:(color+1)%4}]
 g.topCard={n:8,c:color}
 assert.equal(strategy(view(g,0)).i,0)
 assert(play(g,names,0,0))
 assert.equal(g.color,color)
 assert.equal(g.debt,Number(n))
 assert(!g.msg.includes('undefined'))
 const u=g.uno
 assert(u.until-Date.now()<=4000&&u.until-Date.now()>3900)
 assert(play(g,names,1,-3,{windowId:u.id}))
 assert.equal(g.hands[0].length,3)
 g.rules.stack=false
 assert(!legal(g,wild,0))
}
console.log('Neutral +4/+6, four colors, bot, immediate UNO, catch and penalty OK')
for(const mode of ['classic','street','chaos','grand','custom']){
 const g=deal(names,{mode,trial:true,numberEnd:false})
 const skills=[...g.deck,...g.hands.flat()].filter(a=>typeof a.n!=='number')
 for(const a of skills){
  g.hands[0]=[a];g.color=Math.max(a.c,0)
  assert(!legal(g,a,0))
  assert(!play(g,names,0,0,{color:1,target:1}))
  assert.equal(strategy(view(g,0)).i,-1)
 }
 g.hands[0]=[{n:2,c:g.color}]
 assert(play(g,names,0,0)&&g.done)
}
console.log('Only numbers finish, including against bots')
