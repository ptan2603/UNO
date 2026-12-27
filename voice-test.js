// Exercise the actual speech controls without requiring OS voice packs in CI.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const elements=new Map(),speech=[],events={}
function $(key){
 if(!elements.has(key))elements.set(key,{value:'80',addEventListener(name,handler){this[name]=handler},
  replaceChildren(option){this.options=[option]},add(option){this.options.push(option)}})
 return elements.get(key)
}
const festival={dialect:'Removed voice'},prefs={},foreign={name:'English Neural',lang:'en-US'},
 local={name:'Linh',lang:'vi_VN',localService:true},natural={name:'Microsoft HoaiMy Natural',lang:'vi-VN'}
let voices=[foreign],cancelCount=0
const window={SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
 speechSynthesis:{getVoices:()=>voices,speak:line=>speech.push(line),cancel:()=>cancelCount++,addEventListener:(type,fn)=>events[type]=fn}}
const scope={window,document:{documentElement:{},createElement(){},addEventListener(){}},
 Option:class{constructor(name,value){this.value=value}},SpeechSynthesisUtterance:window.SpeechSynthesisUtterance,
 $,festival,prefs,isQuiet:()=>prefs.mute,saveFestival(){}}
vm.runInNewContext(fs.readFileSync('vietnamese.js','utf8'),scope)
const player=window.sacVoice
player.play('Đến lượt bạn','turn')
assert.equal(speech.length,0)
assert.match($('#voiceInfo').textContent,/chưa có giọng Việt/)
voices.push(local,natural)
events.voiceschanged()
assert.equal($('#dialect').options.length,3)
player.play('UNO! Đỡ +6 lá. Bốc 15 lá, 21 lá.','turn')
assert.equal(speech[0].voice,natural)
assert.equal(speech[0].lang,'vi-VN')
assert.equal(speech[0].text,'u nô! Đỡ cộng sáu lá. Bốc mười lăm lá, hai mươi mốt lá.')
assert.equal(speech[0].volume,.8)
player.play('Hay đấy!','quip')
assert.equal(speech.length,1)
$('#dialect').value=local.name
$('#dialect').onchange()
assert.equal(cancelCount,1)
for(const kind of ['quip','turn']){
 player.play('Cay chưa, cay chưa?',kind)
 assert.equal(speech.at(-1).voice,local)
 assert.equal(speech.at(-1).text,'Cay chưa, cay chưa?')
 speech.at(-1).onend()
}
assert.equal(speech.length,3)
prefs.mute=true
player.play('Lượt bạn','turn')
prefs.mute=false
$('#voiceLevel').value=0
player.play('Nghe thử','turn',true)
assert.equal(speech.length,3)
$('#voiceLevel').value=70
$('#dialect').value=''
$('#dialect').onchange()
player.play('Đỡ 104 lá','turn')
assert.equal(speech.at(-1).text,'Đỡ một trăm lẻ bốn lá')
speech.at(-1).onerror({error:'network'})
assert.equal(speech.at(-1).voice,local)
assert.equal(speech.length,5)
player.stop()
speech.at(-1).onerror({error:'network'})
assert.equal(speech.length,5)
// An explicitly selected network voice may be unavailable mid-game.
$('#dialect').value=natural.name
$('#dialect').onchange()
player.play('Bộ bài 142 lá','turn')
assert.equal(speech.at(-1).text,'Bộ bài một trăm bốn mươi hai lá')
speech.at(-1).onerror({error:'network'})
assert.equal(speech.at(-1).voice,local)
player.stop()
window.speechSynthesis.speak=line=>{
 if(line.voice===natural)throw Error('voice unavailable')
 speech.push(line)
}
player.play('Lượt bạn','turn')
assert.equal(speech.length,8)
assert.equal(speech.at(-1).voice,local)
console.log('Vietnamese voice selection, pronunciation, priority, mute and subtitles OK')

// Verify the exact audio and captions shipped in the offline and Worker builds.
const captions=require('./voices/lines.json')
assert.equal(captions.length,14)
const packed=captions.map(([name,text],id)=>[name,text,fs.readFileSync('voices/'+id+'.mp3').toString('base64')])
assert.equal(new Set(packed.map(row=>row[2])).size,14)
const bundle='const piperLines='+JSON.stringify(packed)
assert(fs.readFileSync('Sac-Den-2.0.0.html','utf8').includes(bundle))
assert(fs.readFileSync('cloud/index.mjs','utf8').includes(JSON.stringify(bundle).slice(1,-1)))
console.log('All 14 Piper speech files and captions embedded OK')
