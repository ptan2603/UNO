const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const src=['effects.js','settings.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')
let saved='',count=0,active=0
const elements={},ctx=vm.createContext({assert,$:id=>elements[id]??={style:{}},document:{hidden:false},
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
assert(first.loop)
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
assert(springSource.loop)
toggleSpringSong()
assert.equal(springSource,null)
toggleSpringSong()
assert.equal(springSource.offset,8)
changeOption('track',0)
assert.equal(springSource,null)
`,ctx)
console.log('Spring music, loop offset, tab, mute and track switch OK')
