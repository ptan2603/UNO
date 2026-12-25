const assert=require('node:assert/strict')
const {deal,play,view,autoMove,legal}=require('./engine')
const seats=['Mai','Bảo','An','Bạn']
const card=(n,c=0)=>({n,c})
function setup(n,mode='grand'){
 const g=deal(seats,{mode,seconds:0,call:false})
 g.hands=seats.map(()=>[card(3),card(4),card(1)])
 g.hands[0][0]=card(n)
 g.topCard=card(7);g.color=0
 return g
}
let g=setup('+4')
g.hands[1][0]=card('◇')
assert(play(g,seats,0,0)&&play(g,seats,1,0))
assert.equal(g.turn,0);assert.equal(g.debt,4)
assert(!legal(g,card('◇'),0))
assert(play(g,seats,0,-1));assert.equal(g.hands[0].length,6)
g=setup('✿')
assert(!play(g,seats,0,0,{target:0}))
assert(play(g,seats,0,0,{target:1}))
assert.equal(g.hands[1].length,4);assert.equal(g.hands[0].length,1)
g=setup('↻')
const next=g.hands[3]
assert(play(g,seats,0,0));assert.equal(g.hands[0],next)
g=setup('⌛')
for(let i=0;i<3;i++)assert(play(g,seats,i,0))
assert.equal(g.hands[3].length,7)
g=setup('◐')
assert(play(g,seats,0,0));assert(!legal(g,card('✦'),0))
g=setup('✧')
assert(!play(g,seats,0,0))
g.topCard=card('+4')
assert(play(g,seats,0,0));assert.equal(g.debt,4)
assert(!legal(g,card('✧'),1))
g=setup(4,'lucky')
assert(!play(g,seats,0,-4,{pair:[0,1]}))
g.dry=[3]
assert(!play(g,seats,0,-4,{pair:[1,1]}))
assert(play(g,seats,0,-4,{pair:[0,2]}))
assert(!play(g,seats,0,-4,{pair:[1,2]}))
assert.throws(()=>deal(seats.slice(1),{mode:'teams'}))
g=setup(6,'teams');g.hands[0].length=1
assert(play(g,seats,0,0))
assert.deepEqual(g.scores,[3,0,3,0]);assert.deepEqual(g.finish.slice(0,2),[0,2])
for(const mode of ['teams','lucky','grand','chaos']){
 for(let j=0;j<100;j++){
  g=deal(seats,{mode,expansion:true,rank:j%2===0,multi:true})
  for(let i=0;i<600&&!g.done;i++){
   if(g.uno)g.uno.until=0
   assert(autoMove(g,seats))
   const count=g.deck.length+g.discard.length+1+g.hands.flat().length
   assert.equal(count,mode==='chaos'?138:126)
   if(!g.done)assert(!view(g,0).journal)
  }
  assert(g.done)
 }
}
console.log('Six skills, lucky exchange, teams and 400 expanded rounds OK')
