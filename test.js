const assert=require('node:assert/strict')
const {deal,play,view,legal,strategy,expire}=require('./engine')
const people=['A','B','C']
const card=(n,c=0)=>({n,c})
function scenario(n){
 const g=deal(people)
 g.color=0
 g.topCard=card(4)
 g.hands[0]=[card(n),card(3),card(1)]
 return g
}
function check(){
 let g=scenario('+2')
 g.hands[1]=[card('+2',2),card(1),card(3)]
 g.hands[2]=[card('↩',1),card(1),card(4)]
 assert(play(g,people,0,0))
 assert(!play(g,people,1,1))
 assert(play(g,people,1,0))
 assert.equal(g.debt,4)
 assert(play(g,people,2,0))
 assert.equal(g.turn,1)
 assert(play(g,people,1,-1))
 assert.equal(g.hands[1].length,6)
 assert.equal(g.debt,0)
 g=scenario('⬡')
 g.debt=6
 assert(play(g,people,0,0))
 assert.equal(g.debt,0)
 g=scenario('◈')
 assert(!play(g,people,0,0,{color:7}))
 assert(play(g,people,0,0,{color:2}))
 assert.equal(g.color,2)
 g=scenario('⇄')
 assert(!play(g,people,0,0,{target:0}))
 assert(play(g,people,0,0,{target:2}))
 assert.equal(g.hands[0].length,7)
 assert.equal(g.hands[2].length,2)
 for(const [n,t] of [['☾',2],['⊘',2],['✦',0]]){
  g=scenario(n)
  assert(play(g,people,0,0))
  assert.equal(g.turn,t)
 }
 for(const call of [false,true]){
  g=scenario(2);g.hands[0].pop()
  assert(play(g,people,0,0,{call}))
  assert.equal(g.hands[0].length,1)
  assert(!g.uno.called)
  assert(play(g,people,0,-3,{windowId:g.uno.id}))
 }
 g=scenario(3)
 g.hands[0]=[card(7,2)]
 g.deck=[];g.discard=[card(5)]
 assert(play(g,people,0,-1))
 assert.equal(g.drawn,1)
 assert(!play(g,people,0,0))
 assert(play(g,people,0,-2))
 assert.equal(g.turn,1)
 g=scenario('◈');g.deadline=1
 assert(expire(g,people))
 assert.equal(g.turn,1)
 assert(!expire(g,people))
 console.log('Skills, draw, penalty, timeout OK')
}
check()
async function test(){
 for(let n=2;n<=8;n++)for(let k=0;k<200;k++){
  const names=Array.from({length:n},(_,i)=>'P'+i),g=deal(names,{stack:!!(k&1),call:!!(k&2),instant:!!(k&4),rank:!!(k&8),multi:!!(k&16),level:["easy","normal","hard"][k%3]})
  assert.equal(g.deck.length,103-7*n)
  assert.equal(typeof g.topCard.n,'number')
  for(let t=0;t<1000&&!g.done;t++){
   if(g.uno&&!g.uno.called)assert(play(g,names,g.uno.p,-3,{windowId:g.uno.id}))
   const m=strategy(view(g,g.turn)),i=m.i
   const card=g.hands[g.turn][m.group.at(-1)??i]||g.topCard
   assert(play(g,names,g.turn,i,m))
   assert.equal(g.topCard,card)
   assert.equal(g.deck.length+g.hands.flat().length+g.discard.length+1,104)
  }
  assert(g.done)
 }
 console.log('1400 games OK')
}
test()

const a=deal(people,{multi:true,rank:true,rounds:3,level:'hard'})
a.hands[0]=[card(3),card(3,2),card(4)]
a.color=0
assert(!play(a,people,0,0,{group:[1,1]}))
assert(!play(a,people,0,0,{group:[2]}))
assert(play(a,people,0,0,{group:[1],call:true}))
assert.equal(a.color,2)
assert.equal(a.hands[0].length,1)
let prior
for(let n=1;n<=4;n++){
 const g=deal(people,{multi:true,rank:true,rounds:3,level:'hard'},prior)
 assert.equal(g.stage,n===4?1:n)
 assert.equal(g.scores.reduce((a,b)=>a+b),n===4?0:3*(n-1))
 for(let t=0;t<1000&&!g.done;t++){
  if(g.uno&&!g.uno.called)assert(play(g,people,g.uno.p,-3,{windowId:g.uno.id}))
  const m=strategy(view(g,g.turn))
  assert(play(g,people,g.turn,m.i,m))
 }
 assert(g.done)
 assert.equal(new Set(g.finish).size,3)
 assert(g.recent.length<=12)
 prior=g
}
console.log('Groups, rankings and series reset OK')

for(const duel of [false,true]){
 const names=['Mai','An']
 const g=deal(names,{duel})
 g.color=0
 g.hands[0]=[card('☾'),card('⊘'),card(1),card(2)]
 assert(play(g,names,0,0))
 assert.equal(g.turn,duel?0:1)
 if(duel){
  assert(play(g,names,0,0))
  assert.equal(g.turn,1)
 }
}
console.log('Optional duel reverse and bonus cap OK')
