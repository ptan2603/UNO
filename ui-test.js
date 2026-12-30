const vm=require('node:vm'),assert=require('node:assert/strict')
const html=require('node:fs').readFileSync(__dirname+'/Sac-Den-2.0.0.html','utf8')
const els={}
const ctx={document:{querySelector:k=>{
 if(!k.startsWith('#tools ')&&k.startsWith('#')&&!k.startsWith('#seat'))assert(html.includes('id='+k.slice(1).split(' ')[0])||html.includes('id="'+k.slice(1)+'"'),k)
 return els[k]??={value:k.endsWith('Time')?'15':'0',checked:!k.endsWith('Multi'),style:{},showModal(){this.open=true},close(){this.open=false}}
}},location:{protocol:'file:'},setTimeout:()=>{},clearTimeout:()=>{},setInterval:()=>{},assert}
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0]+
`for(let m=1;m<=7;m++){
 $('#setup input[name=opponents]:checked').value=String(m)
 const level=['easy','normal','hard'][m%3]
 $('#setup input[name=difficulty]:checked').value=level
 start()
 assert.equal(who.length,m+1)
 assert.equal(game.rules.level,level)
 assert.equal(game.hands.length,m+1)
 assert.equal(new Set(who).size,m+1)
 assert(!$('nav').innerHTML.includes('undefined'))
 for(let i=0;i<1000&&!game.done;i++){
  assert.equal($('section').innerHTML.split('<button').length,3)
  if(unoWaiting(game)){assert(play(game,who,game.uno.p,-3,{windowId:game.uno.id}));afterMove(game.uno.p);continue}
  if(game.turn){const p=game.turn;autoMove(game,who);afterMove(p);continue}
  assert(!$('#actions').innerHTML.includes('toggleCall'))
  const action=($('footer').innerHTML+' '+$('section').innerHTML).match(/onclick="((?:selectCard|move)[(]-?[0-9]+[)])"/)[1]
  eval(action)
  if(selection.open)eval($('#options').innerHTML.match(/onclick="([^"]+)"/)[1])
 }
 assert(game.done)
 replay();assert.equal(game.hands.length,m+1)
}`,ctx)
console.log('Simulated UI OK')
vm.runInNewContext(`
const demo={me:0,who:['An','Bình'],avatars:[0,1],ready:[true,true],bots:[false,false],away:[false,false],host:0,code:'012ABC',limit:8,rev:1,key:'test',now:Date.now(),round:0,state:null,title:'Hội An',tableRules:settings()}
applyPacket(demo)
assert(!$('#begin').disabled)
assert($('#roster').innerHTML.includes('Trao quyền'))
openTableRules()
assert.equal(JSON.stringify(settings(preferences('host'))),JSON.stringify(demo.tableRules))
applyPacket({...demo,starts:Date.now()+3000,rev:2})
assert($('#rulesEditor').open===false&&$('#countIn').textContent.includes('giây'))
applyPacket({...demo,me:-1,rev:3})
assert($('#begin').hidden&&$('#hostOps').hidden)
assert(qrMatrix('https://example.org/?room=012ABC').length>20)
`,ctx)
console.log('Lobby UI OK')
vm.runInNewContext(`
const audioLog=[]
tone=(hz)=>audioLog.push(hz)
for(const n of [6,5,5,4,3,2,1,0])timeAlert({deadline:9000,me:1,turn:1},n)
assert.equal(audioLog.length,5)
timeAlert({deadline:9001,me:-1,turn:1},3)
assert.equal(audioLog.length,5)
for(const n in skills)skillAccent({dir:1},n,0,null)
handWarning({counts:[1,1]})
assert.equal($('#lastCard').hidden,false)
handWarning({counts:[2,3]})
assert.equal($('#lastCard').hidden,true)
const summary={me:0,finish:[1,0],scores:[1,1],stage:3,rules:{rounds:3,rank:false},counts:[4,0]}
assert(roundResult(summary).includes('Bạn về hạng 2'))
assert(roundResult({...summary,me:1}).includes('Bạn thắng'))
assert(roundResult({...summary,me:-1}).includes('Bình thắng'))
`,ctx)
assert(html.normalize('NFC').split('Sắc Đèn').length-1>=4)
assert(html.includes('data:font/woff;base64,'+require('node:fs').readFileSync(__dirname+'/fonts/Lora_700Bold.woff').toString('base64')))
console.log('Typography, turn alerts, last card and results OK')
vm.runInNewContext(`
const originalGame=game
assert.equal(Object.keys(descriptions).length,28)
for(const [i,wrong,right] of [[0,0,1],[1,0,-1],[2,0,1],[3,1,0]]){
 learn(i);practice(wrong);assert(!lessonDone)
 practice(right)
 if(i===3){assert(!lessonDone);practice(-2)}
 assert(lessonDone)
}
assert.equal(game,originalGame)
`,ctx)
vm.runInNewContext(`
for(const mode of ['create','join','watch']){
 setNetMode(mode)
 assert.equal($('#joinOptions').hidden,mode==='create')
 assert.equal($('#createOptions').hidden,mode!=='create')
 assert.equal($('#restoreSeat').hidden,mode!=='join')
 assert.equal($('#watchNote').hidden,mode!=='watch')
}

`,ctx)
vm.runInNewContext(`
applyPacket({...demo,rev:5,audience:1})
assert($('#hallLabel').textContent.includes('1 ĐANG XEM'))
let left=false
requestGame=op=>{left=op==='leave'}
homePage();assert($('#leaveDialog').open&&!left)
$('#leaveDialog').close();assert(!left)
homePage();exitNow();assert(left&&!$('#leaveDialog').open)
`,ctx)
vm.runInNewContext(`
const testMotions=[]
function fakeEl(x=0){
 return {style:{},setAttribute(){},getBoundingClientRect:()=>({x,y:5,width:40,height:60}),animate(frames,opts){
  testMotions.push({x,frames,opts});return {cancel(){}}
 }}
}
document.body={animate(){},append(){}}
document.createElement=()=>fakeEl()
globalThis.window={innerWidth:900,innerHeight:800}
globalThis.matchMedia=()=>({matches:false})
Object.assign($('section .back'),fakeEl(500))
const slots=Array.from({length:7},(_,i)=>fakeEl(100+i*50))
document.querySelectorAll=()=>slots
Object.assign($('#seat0'),fakeEl(250))
prefs.reduce=false
who=['An','Bình']
const hand=[7,6,5,4,3,2,1].map((n,i)=>({n,c:6-i}))
const sample={me:0,hand}
deliver(sample,0,7,true)
assert.equal(testMotions.length,14)
for(const order of ['color','number']){
 sortMode=order;testMotions.length=0
 deliver(sample,0,1)
 assert.equal(testMotions[1].x,100)
 assert.equal(testMotions.length,3)
}
clearFlight()
prefs.reduce=true
testMotions.length=0;deliver(sample,0,7,true)
assert.equal(testMotions.length,0)
`,ctx)
console.log('Seven deliveries, sorted draw target and reduced motion OK')
vm.runInNewContext(`
{
 const names11=['Bạn','Mai','An']
 const sample=deal(names11,{seconds:30})
 const saved={game:sample,who:names11,elapsed:4000,remaining:26000,played:0,casts:0}
 globalThis.localStorage={getItem:key=>key===checkpointKey?JSON.stringify(saved):null}
 assert.deepEqual(readCheckpoint().game,sample)
 sample.turn=2
 assert.equal(readCheckpoint().game.turn,2)
 sample.deck[0].n='<img>'
 assert.equal(readCheckpoint(),null)
 saved.game=deal(names11,{})
 names11[0]='<script>'
 assert.equal(readCheckpoint(),null)
 const test={...view(saved.game,0),hand:[{n:3,c:0},{n:'+2',c:0}],color:0}
 assert.equal(strategy(test,'Mai').i,0)
 assert.equal(strategy(test,'Bảo').i,1)
}
`,ctx)
console.log('Checkpoints, invalid data and bot styles OK')
