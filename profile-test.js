const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync(__dirname+'/Sac-Den-2.0.0.html','utf8')
const code=html.split('<script>')[1].split('</script>')[0]
const db=new Map([['sd.name','Mai'],['sd.avatar','3']])
function run(test){
 const els={}
 vm.runInNewContext(code+'\n'+test,{
  assert,document:{body:{dataset:{}},querySelector:k=>els[k]??={value:'0',style:{},showModal(){this.open=true},close(){this.open=false},focus(){}}},
  localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},location:{protocol:'file:'},setInterval(){},setTimeout(){},clearTimeout(){}})
}
run(`
for(let avatar=0;avatar<10;avatar++){
 const cast=assignHeroes(Array.from({length:10},(_,i)=>({avatar,bot:i!==0})))
 assert.equal(cast[0],avatar)
 assert.equal(new Set(cast).size,10)
}
assert.equal(player.table,4)
assert.equal(player.back,4)
assert.match(backDesign(),/liXi/)
assert.equal(player.name,'Mai')
assert.equal(player.icon,3)
assert.equal(new Set(soloNames()).size,4)
openPlayer()
$('#alias').value='<b>'
savePlayer()
assert.equal(player.name,'Mai')
$('#alias').value='Hoa Đăng'
for(const k of ['frame','icon','table','back'])changeLook(k,k==='icon'?7:3)
savePlayer()
assert.equal(document.body.dataset.back,3)
changeOption('track',2)
who=soloNames()
const s={matchId:'1',done:true,me:0,counts:[0,4,5,6],finish:[0,1,2,3],rules:{rank:true}}
recordRound(s);recordRound(s)
recordRound({...s,matchId:'x',done:false})
assert.equal(new Set(soloNames(7)).size,8)
session={me:1}
recordRound({...s,matchId:'b',me:-1})
recordRound({...s,matchId:'2',me:1})
assert.equal(readBook().totals.all.games,2)
assert.equal(readBook().totals.all.points,5)
assert.equal(readBook().totals.all.wins,1)
`)
run(`
assert.equal(player.name,'Hoa Đăng')
assert.equal(player.icon,7)
assert.equal(player.frame,3)
assert.equal(player.table,3)
assert.equal(player.back,3)
assert.equal(prefs.track,2)
who=soloNames()
session={me:1}
recordRound({done:true,matchId:'2',me:1})
assert.equal(readBook().rows.length,2)
openPlayer('stats')
$('#pastMode').value='solo';showPast()
assert(!$('#pastRows').innerHTML.includes('Trực tuyến'))
assert($('#pastRows').innerHTML.includes('Với máy'))
for(let i=0;i<101;i++)recordRound({matchId:'r'+i,done:true,me:0,counts:[0,4,5,6],finish:[0,1,2,3],rules:{rank:true}})
assert.equal(readBook().rows.length,100)
assert.equal(readBook().totals.all.games,103)
`)
run(`
openPlayer('style')
chooseSet(4)
assert.equal(player.table,3)
assert.equal($('#tableSample').className,'maiPreview')
savePlayer()
`)
run(`
assert.equal(player.table,4)
assert.equal(player.back,4)
assert.equal(player.frame,3)
openPlayer('style')
chooseSet(0)
savePlayer()
`)
run(`
assert.equal(player.table,0)
assert.equal(player.back,0)
assert.doesNotMatch(backDesign(),/liXi/)
`)
db.set('sd.look',JSON.stringify({table:0,back:0,frame:2}))
run(`
assert.equal(player.table,4)
assert.equal(player.back,4)
assert.equal(player.frame,2)
assert.equal(prefs.track,2)
assert.equal(migratedLook,true)
`)
run(`
assert.equal(migratedLook,false)
assert.equal(player.table,4)
openPlayer('style')
chooseSet(0)
savePlayer()
`)
run(`
assert.equal(player.table,0)
assert.equal(player.back,0)
assert.equal(player.frame,2)
`)
db.set('sd.look',JSON.stringify({table:0,back:2,frame:1}))
run(`
assert.equal(player.table,0)
assert.equal(player.back,2)
`)
console.log('V14 profile, preferences, history, filters and resume OK')

// Exercise the embedded bootstrap without using real portal credentials.
{
 const els={},messages=[],urls=[],storage=new Map([['sd.name','Khách']])
 const boot={origin:'https://portal.example',user:{name:'Minh',id:'demo',ticket:'test-only'}}
 const script=code.replace('/*PORTAL_BOOT*/null',JSON.stringify(boot))
 vm.runInNewContext(script+'\nrememberPlayer()',{
  document:{body:{dataset:{}},querySelector:k=>els[k]??={style:{},value:'0'}},
  window:{parent:{postMessage:(msg,to)=>messages.push([msg,to])}},
  crypto:{randomUUID:()=> 'test'},
  history:{replaceState:(_,__,url)=>urls.push(url)},
  location:{protocol:'https:',search:''},navigator:{onLine:false},
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
  setTimeout(){},clearTimeout(){},setInterval(){}
 })
 assert.deepEqual(urls,['/play'])
 assert.equal(messages.length,1)
 assert.equal(messages[0][0].type,'READY')
 assert.equal(messages[0][0].channel,'zingme-gtk-sdk')
 assert.equal(messages[0][1],boot.origin)
 assert.equal(els['#nickname'].value,'Minh')
 assert(els['#nickname'].readOnly&&els['#alias'].readOnly)
 assert.equal(storage.get('sd.name'),'Khách')
 assert(!JSON.stringify([...storage]).includes('test-only'))
 console.log('Portal profile, URL cleanup and READY OK')
}
