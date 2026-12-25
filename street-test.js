const assert=require('node:assert/strict')
const {deal,play,view,legal,autoMove}=require('./engine')
const seats=['Mai','Bảo','Linh']
const card=(n,c=0)=>({n,c})
function setup(n,opts={}){
 const g=deal(seats,{mode:'street',...opts})
 g.color=0;g.hands=[[card(n),card(2)],[card(3),card(4)],[card(5),card(6)]]
 return g
}
let g=setup(1)
g.deck.push(card(8))
assert(play(g,seats,0,-1))
assert.equal(g.drawn,2)
assert(!play(g,seats,0,-1))
assert(!play(g,seats,0,0))
assert(play(g,seats,0,-2))
assert(!play(setup(1,{mode:'classic'}),seats,0,-1))
g=setup('+4')
g.hands[1][0]=card('+6')
g.hands[2][0]=card('+4')
for(let p=0;p<3;p++)assert(play(g,seats,p,0,{call:true}))
assert.equal(g.debt,12)
g=setup('+?')
g.hands[1][0]=card('◉')
g.deck.push(card(1,2),card(6,1),card(8,3))
assert(play(g,seats,0,0,{color:2,call:true}))
assert(play(g,seats,1,0,{call:true}))
assert(play(g,seats,0,-1))
assert.equal(g.lastAction.amount,3)
assert.equal(g.hunt,undefined)
g=setup('×')
assert(play(g,seats,0,0,{target:1,call:true}))
assert(play(g,seats,1,0,{call:true}))
assert(!g.uno.called)
const flag={windowId:g.uno.id}
assert(!play(g,seats,1,-3,flag))
assert(!play(g,seats,2,-3,flag))
g.uno.catchAt=0
assert(play(g,seats,2,-3,flag))
assert.equal(g.hands[1].length,3)
assert(!play(g,seats,0,-3,flag))
g=setup(7)
assert(play(g,seats,0,0))
assert(!play(g,seats,1,0))
assert(play(g,seats,0,-3,{windowId:g.uno.id}))
g.uno.catchAt=0
assert(!play(g,seats,1,-3,{windowId:g.uno.id}))
g.rules.strict=true
assert(play(g,seats,1,-3,{windowId:g.uno.id}))
assert.equal(g.hands[1].length,3)
let count=0,max=0
for(const mode of ['street','chaos','rush','friends','custom']){
 for(let size=2;size<=8;size++){
  const players=['Mai','An','Bảo','Linh','Hà','Minh','Khoa','Lan'].slice(0,size)
  for(let r=0;r<20;r++){
   g=deal(players,{mode,rank:r%2===0,multi:r%3===0,numberEnd:r%4===0,strict:true,duel:true})
   const cards=mode==='chaos'?132:120
   let i=0
   for(;!g.done&&i<1500;i++){
    if(g.uno)g.uno.until=0
    assert(autoMove(g,players),JSON.stringify([mode,g.msg,g.turn,g.debt,g.drawn]))
    assert.equal(g.hands.reduce((s,h)=>s+h.length,0)+g.deck.length+g.discard.length+1,cards)
    assert(!view(g,0).hands)
   }
   assert(g.done,JSON.stringify([mode,size,r,g.hands.map(h=>h.length),g.topCard]))
   max=Math.max(max,i);count++
  }
 }
}
console.log('Street rules, UNO, free draw, hunt and deck conservation OK',count,'matches, longest',max)
g=setup(6,{strict:true})
assert(play(g,seats,0,0))
assert(!require('./engine').settleUno(g,seats,g.uno.until-1))
assert(require('./engine').settleUno(g,seats,g.uno.until))
assert.equal(g.hands[0].length,3)
g=setup(4)
g.remainingTurns=1
assert(play(g,seats,0,0,{call:true}))
assert(g.sunset&&g.done&&g.finish[0]===0)
assert.equal(deal(seats,{mode:'rush'}).rules.seconds,7)
assert.equal(deal(seats,{mode:'classic'}).rules.free,false)
console.log('Strict deadline, final standings and preset checks OK')
