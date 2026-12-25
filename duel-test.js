const assert=require('node:assert/strict')
const {deal,play,view,autoMove}=require('./engine')
const seats=['An','Bảo','Mai','Lan']
function start(n,debt=0){
 const g=deal(seats,{mode:'teams',trial:true,call:false})
 g.hands[0]=[{n,c:g.color},{n:1,c:2}]
 g.debt=debt
 return g
}
let g=start('∩',6)
assert(!play(g,seats,0,0,{target:2}))
assert(play(g,seats,0,0,{target:3}))
assert.equal(g.turn,3)
g=start('彡',5)
assert(play(g,seats,0,0));assert.equal(g.debt,3)
g=start('◉?')
assert.equal(view(g,1).forecast,undefined)
assert.equal(view(g,-1).forecast,undefined)
const next=view(g,0).forecast[2]
assert(!play(g,seats,0,0,{peek:3}))
assert(play(g,seats,0,0,{peek:2}))
assert.deepEqual(g.deck.at(-1),next)
g=start('∞')
assert(play(g,seats,0,0,{target:1}))
assert.deepEqual(g.thread.pair,[0,1])
for(const balance of ['calm','tactic','fury'])for(let j=0;j<100;j++){
 const g=deal(seats,{mode:j%2?'teams':'grand',balance,trial:true,expansion:true})
 const count=()=>g.deck.length+g.discard.length+1+g.hands.flat().length
 const total=count()
 for(let i=0;i<500&&!g.done;i++){
  if(g.uno)g.uno.until=0
  assert(autoMove(g,seats))
  assert.equal(count(),total)
  assert(g.debt<={calm:8,tactic:12,fury:24}[balance])
 }
 assert(g.done)
}
console.log('Four trial cards, forecast privacy, team locks and 300 balanced games OK')
g=start('+4',12)
g.remainingTurns=98
g.penaltyAt={0:101}
const before=g.hands[0].length
assert(play(g,seats,0,-1))
assert.equal(g.hands[0].length-before,6)
g=start('+4',12)
g.remainingTurns=98;g.penaltyAt={0:103}
assert(play(g,seats,0,-1))
assert.equal(g.hands[0].length-before,12)
console.log('Repeat penalty shield expires after one circuit OK')
