const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const src=['effects.js','settings.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')
let saved='',count=0,active=0
const elements={},ctx=vm.createContext({assert,setTimeout(){return 1},clearTimeout(){},$:id=>elements[id]??={style:{}},document:{hidden:false},
 localStorage:{getItem:()=>saved,setItem:(_,data)=>saved=data},
 setInterval(){active++;return 1},clearInterval(id){if(id)active--},
 window:{AudioContext:class {
  state='running';currentTime=0
  createGain(){return {connect(){},gain:{setTargetAtTime(v){this.value=v},setValueAtTime(){},exponentialRampToValueAtTime(){}}}}
  createOscillator(){return {frequency:{},start(){count++},stop(){},connect(node){return node}}}
 }}})
vm.runInContext(src+`
assert.equal(prefs.music,0)
changeOption('music',40)
changeOption('fx',65)
sampleFx()
assert.equal(musicBus.gain.value,.4)
assert.equal(fxBus.gain.value,.65)
changeOption('mute',true)
assert.equal(musicBus.gain.value,0)
assert.equal(fxBus.gain.value,0)
sampleFx()
changeOption('mute',false)
document.hidden=true;syncMix()
assert.equal(fxBus.gain.value,0)
changeOption('background',false)
assert.equal(fxBus.gain.value,.65)
changeOption('reduce',true)
`,ctx)
assert.equal(active,1);assert.equal(count,5)
vm.runInContext('(()=>{'+src+'\nassert.equal(prefs.music,40);assert.equal(prefs.fx,65);assert.equal(prefs.reduce,true);assert.equal(audioCtx,undefined)})()',ctx)
console.log('Audio controls, mute, tab, persistence OK')
let released=0
ctx.document.createElement=()=>({})
elements['#songList']={options:[],replaceChildren(){this.options=[]},append(option){this.options.push(option)}}
ctx.URL={createObjectURL:()=> 'blob:local',revokeObjectURL:()=>released++}
ctx.Audio=class{
 paused=true
 pause(){this.paused=true}
 play(){this.paused=false;return Promise.resolve()}
 removeAttribute(){}
 load(){}
}
vm.runInContext(`
document.hidden=false
changeOption('background',true)
changeOption('music',0)
importSong({files:[{name:'Nghe thử.mp3',size:500,type:'audio/mpeg'}]})
assert.equal(ownSong.audio.paused,false)
assert.equal(ownSong.audio.loop,true)
assert.equal(ownSong.audio.volume,.30)
assert.equal(prefs.track,3)
toggleSong();assert(ownSong.audio.paused)
toggleSong();assert(!ownSong.audio.paused)
changeOption('mute',true);assert(ownSong.audio.paused)
changeOption('mute',false);assert(!ownSong.audio.paused)
document.hidden=true;syncMix();assert(ownSong.audio.paused)
document.hidden=false;syncMix();assert(!ownSong.audio.paused)
changeOption('track',1);assert(ownSong.audio.paused)
changeOption('track',3)
removeSong()
assert.equal(ownSong,null)
assert.equal(prefs.track,1)
`,ctx)
assert.equal(released,1)
vm.runInContext(`
const files=['Một.mp3','Hai.wav','Ba.ogg'].map(name=>({name,type:'audio/mpeg',size:400}))
importSong({files:[...files.slice(0,2),files[0],{type:'text/plain',name:'skip.txt',size:4}]})
assert.equal(ownSong.files.length,2)
assert.equal($('#songList').options.length,2)
const media=ownSong.audio
assert(!media.loop)
media.onended()
assert.equal(ownSong.index,1)
toggleSong()
importSong({files:[files[2]]})
assert.equal(ownSong.index,1)
assert(media.paused)
playLocal(2)
assert(!media.paused)
assert.equal(ownSong.audio,media)
media.onended()
assert.equal(ownSong.index,0)
playLocal(-1)
assert.equal(ownSong.index,2)
media.error={code:4}
media.onerror()
assert.equal(ownSong.files.length,2)
assert.equal(ownSong.index,0)
dropSong()
assert.equal(ownSong.files.length,1)
assert.equal(ownSong.files[0].name,'Hai.wav')
assert(media.loop)
dropSong()
assert.equal(ownSong,null)
assert.equal(prefs.track,1)
assert.equal(media.onended,null)
assert.equal(media.onerror,null)
`,ctx)
assert.equal(released,8)
assert.equal(elements['#songList'].options.length,0)
assert(!saved.includes('Hai.wav'))
console.log('Local queue, duplicate and invalid files, advance, removal, error and wraparound OK')
assert(!saved.includes('mp3'))
console.log('Local file, loop, pause, background, replacement and cleanup OK')
vm.runInContext(`
springBuffer={duration:63}
audioCtx.createBufferSource=()=>({
 connect(bus){assert.equal(bus,musicBus)},
 start(time,offset){this.offset=offset},
 stop(){this.stopped=true},
 disconnect(){this.detached=true}
})
changeOption('track',4)
const first=springSource
assert(!first.loop)
assert.equal(first.offset,0)
audioCtx.currentTime=71
changeOption('mute',true)
assert(first.stopped&&first.detached)
assert.equal(springSource,null)
changeOption('mute',false)
assert.equal(springSource.offset,8)
document.hidden=true;syncMix()
assert.equal(springSource,null)
document.hidden=false;syncMix()
assert(!springSource.loop)
toggleSpringSong()
assert.equal(springSource,null)
toggleSpringSong()
assert.equal(springSource.offset,8)
const stalled=springSource.onended
changeOption('track',0)
assert.equal(springSource,null)
stalled()
assert.equal(springIndex,0)
`,ctx)
vm.runInContext(`
(async()=>{
 const advance=async()=>{await springLoading;await Promise.resolve()}
 fetchSpringSong=async index=>({duration:64,index})
 changeOption('track',4)
 for(const index of [1,2,3,0]){
  const old=springSource
  old.onended()
  await advance()
  assert.equal(springIndex,index)
  assert.equal(springSource.buffer.index,index)
  assert.equal(springSource.offset,0)
  assert(old.detached)
 }
 let release
 fetchSpringSong=index=>index===1?new Promise(resolve=>release=resolve):Promise.resolve({duration:64,index})
 nextSpringSong()
 nextSpringSong()
 await advance()
 release({duration:64,index:1})
 await advance()
 assert.equal(springSource.buffer.index,2)
 fetchSpringSong=async index=>{
  if(index===3)throw Error('offline')
  return {duration:64,index}
 }
 nextSpringSong()
 await advance();await advance()
 assert.equal(springIndex,0)
 assert.equal(springSource.buffer.index,0)
 changeOption('track',0)
})()
`,ctx).then(()=>console.log('Spring playlist, wraparound, resume, skips and recovery OK'),err=>{console.error(err);process.exitCode=1})
