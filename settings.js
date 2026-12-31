// Old profiles stored the former default even when only the avatar changed.
function readTableLook(){
 const look=JSON.parse(localStorage.getItem(profileScope+'sd.look')||'{}')
 if(!look?.version&&look?.table===0&&look.back===0)return {...look,table:4,back:4,migrated:true}
 return look
}
const defaults={track:0,music:0,fx:0,mute:false,background:true,reduce:false}
const prefs={...defaults}, audioKey='sacden.settings.1'
try{
 const saved=JSON.parse(localStorage.getItem(audioKey))
 if(!saved&&typeof document.body?.dataset!=='undefined'){
  const look=readTableLook()
  if((look?.table??4)===4){prefs.track=4;prefs.music=32}
 }
 for(const k in defaults){
  const v=saved?.[k]
  if(typeof defaults[k]==='boolean'?typeof v==='boolean':Number.isInteger(v)&&v>=0&&v<=100)prefs[k]=v
 }
}catch{}
if(![0,1,2,4].includes(prefs.track))prefs.track=0
let audioCtx,musicBus,fxBus,musicTimer,beat=0
const notes=[293.66,440,493.88,587.33,659.25,587.33,440,0,392,440,587.33,493.88,440,392,293.66,0]
const tracks=[notes,[220,329.63,440,523.25,493.88,440,329.63,0,261.63,392,523.25,659.25,587.33,523.25,392,0],[392,493.88,587.33,783.99,659.25,587.33,493.88,587.33,440,523.25,659.25,880,783.99,659.25,523.25,0]]
// Files stay in this tab. Reuse one media element and expose only its active
// file as a blob URL, including when advancing automatically on mobile.
let ownSong=null,pausedSong=false,previousTrack=prefs.track
const fileHint='Chọn một hoặc nhiều bài. Chỉ bạn nghe được. Tải lại trang sẽ xóa danh sách.'
function openMyMusic(){
 $('#preferences').showModal()
 $('#addSong').focus({preventScroll:true})
 $('#musicPanel').scrollIntoView({block:'center'})
}
function showQueue(){
 const count=ownSong?.files.length||0
 $('#ownChoice').hidden=$('#songQueue').hidden=!count
 $('#addSong').textContent=count?'＋ Thêm bài':'＋ Chọn nhạc từ máy'
 const list=$('#songList')
 list.replaceChildren()
 if(!count)return
 ownSong.files.forEach((file,i)=>{
  const option=document.createElement('option')
  option.value=i
  option.textContent=(i+1)+'. '+file.name
  list.append(option)
 })
 $('#prevSong').hidden=$('#nextSong').hidden=$('#clearSong').hidden=count===1
}
function removeSong(silent=false){
 if(ownSong){
  const old=ownSong
  ownSong=null
  old.audio.onerror=old.audio.onended=null
  old.audio.pause()
  old.node?.disconnect()
  old.audio.removeAttribute('src')
  old.audio.load()
  URL.revokeObjectURL(old.url)
 }
 if(prefs.track===3)prefs.track=previousTrack
 pausedSong=false
 showQueue()
 $('#songNote').textContent=fileHint
 if(!silent)updateOptions()
}
function loadSong(index){
 const player=ownSong,{files,audio}=player
 player.index=(index+files.length)%files.length
 const old=player.url
 const url=player.url=URL.createObjectURL(files[player.index])
 audio.pause()
 audio.loop=files.length===1
 audio.onended=()=>{
  if(ownSong===player&&player.url===url&&prefs.track===3&&!pausedSong){
   loadSong(player.index+1)
   syncSong()
  }
 }
 audio.onerror=()=>{
  if(ownSong!==player||player.url!==url||!audio.error)return
  const name=files[player.index].name
  dropSong()
  $('#songNote').textContent='Đã bỏ qua “'+name+'” vì trình duyệt không đọc được tệp này.'
 }
 audio.src=url
 if(old)URL.revokeObjectURL(old)
}
function importSong(input){
 const selected=Array.from(input.files||[])
 input.value=''
 if(!selected.length)return
 const files=ownSong?.files||[],before=files.length
 const key=f=>JSON.stringify([f.name,f.size,f.lastModified])
 const seen=new Set(files.map(key))
 let bad=0,duplicate=0
 for(const file of selected){
  if(!file.size||(!file.type?.startsWith('audio/')&&!/\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(file.name))){bad++;continue}
  if(seen.has(key(file))){duplicate++;continue}
  files.push(file)
  seen.add(key(file))
 }
 if(files.length>before){
  if(!ownSong)ownSong={files,audio:new Audio()}
  showQueue()
  if(!before||prefs.track!==3){
   loadSong(before)
   changeOption('track',3)
  }else{
   ownSong.audio.loop=false
   syncSong()
  }
 }
 const notes=[]
 if(bad)notes.push('Bỏ qua '+bad+' tệp không hợp lệ.')
 if(duplicate)notes.push('Bỏ qua '+duplicate+' bài trùng.')
 if(notes.length)$('#songNote').textContent=notes.join(' ')
}
function dropSong(){
 const {files,index}=ownSong
 if(files.length===1){removeSong();return}
 files.splice(index,1)
 showQueue()
 loadSong(index)
 syncSong()
}
function playLocal(index){
 if(!ownSong)return
 if(index!==ownSong.index)loadSong(index)
 if(!prefs.music)prefs.music=30
 changeOption('track',3)
}
function toggleSong(){
 if(prefs.track!==3||pausedSong||!prefs.music){playLocal(ownSong.index);return}
 pausedSong=true
 syncSong()
}
function syncSong(){
 if(!ownSong)return
 const {audio,url,index,files}=ownSong
 const selected=prefs.track===3
 $('#songList').value=String(index)
 $('#songName').textContent=!selected?'Danh sách của bạn':pausedSong||!prefs.music||isQuiet()?'Tạm dừng':files.length===1?'Phát lặp':'Tự chuyển bài'
 $('#songCount').textContent=(index+1)+' / '+files.length
 $('#songToggle').textContent=!selected?'Phát':pausedSong||!prefs.music?'Phát tiếp':'Tạm dừng'
 $('#songNote').textContent=selected&&prefs.mute?'Đang tắt tất cả âm thanh.':selected&&!prefs.music?'Tăng âm lượng nhạc nền để nghe.':fileHint
 if(!selected||pausedSong||isQuiet()||!prefs.music){audio.pause();return}
 if(!ownSong.node&&audioCtx?.createMediaElementSource){
  try{ownSong.node=audioCtx.createMediaElementSource(audio);ownSong.node.connect(musicBus)}catch{}
 }
 if(!ownSong.node)audio.volume=prefs.music/100
 if(audio.paused)audio.play().catch(err=>{
  if(ownSong?.url!==url||prefs.track!==3||err.name==='AbortError')return
  pausedSong=true
  $('#songName').textContent='Tạm dừng'
  $('#songToggle').textContent='Phát tiếp'
  $('#songNote').textContent='Không phát được nhạc. Bấm Phát tiếp hoặc chọn tệp khác.'
 })
}
function isQuiet(){return prefs.mute||(document.hidden&&prefs.background)}
// Keep only the current track and its successor in memory. Fetch the next
// track near the end so the first move does not download the whole playlist.
const springSongs=[
 ['Tết rộn ràng','data:audio/mpeg;base64,SPRING_AUDIO(xuan)'],
 ['Lân xuống phố','data:audio/mpeg;base64,SPRING_AUDIO(lan)'],
 ['Mai vàng đón nắng','data:audio/mpeg;base64,SPRING_AUDIO(mai)'],
 ['Hẹn nhau trẩy hội','data:audio/mpeg;base64,SPRING_AUDIO(hoi)']
]
let springIndex=0,springBuffer,springLoading,springSource,springStart=0,springOffset=0
let springNext,springTimer,springFailures=0
function showSpringSong(){
 $('#springPanel').hidden=prefs.track!==4
 $('#springTitle').textContent=springSongs[springIndex][0]
 $('#springCount').textContent='Tự chuyển bài · '+(springIndex+1)+'/'+springSongs.length
}
async function fetchSpringSong(index){
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),20000)
 try{
  const response=await fetch(springSongs[index][1],{signal:controller.signal})
  if(!response.ok)throw Error('music')
  return await audioCtx.decodeAudioData(await response.arrayBuffer())
 }finally{clearTimeout(timeout)}
}
function stopSpringSong(){
 clearTimeout(springTimer)
 if(!springSource)return
 springSource.onended=null
 springSource.stop()
 springSource.disconnect()
 springSource=null
}
function nextSpringSong(){
 stopSpringSong()
 springIndex=(springIndex+1)%springSongs.length
 springOffset=0
 springBuffer=springLoading=null
 showSpringSong()
 syncSpringSong()
}
function syncSpringSong(){
 if(prefs.track!==4||!prefs.music||isQuiet()){
  if(springSource){
   springOffset=(audioCtx.currentTime-springStart)%springBuffer.duration
   stopSpringSong()
  }
  if(prefs.track!==4)springNext=null
  return
 }
 if(!audioCtx||springSource||springLoading)return
 if(!springBuffer){
  const request=springNext?.index===springIndex?springNext.request:fetchSpringSong(springIndex).catch(()=>null)
  springNext=null
  springLoading=request
  request.then(buffer=>{
   if(springLoading!==request)return
   springLoading=null
   if(!buffer){
    if(++springFailures<springSongs.length)nextSpringSong()
    else{springFailures=0;audioError()}
    return
   }
   springFailures=0
   springBuffer=buffer
   syncSpringSong()
  })
  return
 }
 const source=audioCtx.createBufferSource()
 source.buffer=springBuffer
 source.connect(musicBus)
 source.onended=()=>{
  if(springSource===source)nextSpringSong()
 }
 springSource=source
 springStart=audioCtx.currentTime-springOffset
 source.start(0,springOffset)
 const index=(springIndex+1)%springSongs.length
 if(!springNext)springTimer=setTimeout(()=>{
  if(springSource===source)springNext={index,request:fetchSpringSong(index).catch(()=>null)}
 },Math.max(0,(springBuffer.duration-springOffset-15)*1000))
}
function toggleSpringSong(){
 if(prefs.mute){$('#preferences').showModal();return}
 if(prefs.track!==4)changeOption('track',4)
 else changeOption('music',prefs.music?0:32)
}
function pluck(){
 if(prefs.track>=3||!prefs.music||isQuiet()||audioCtx.state!=='running')return
 const f=tracks[prefs.track][beat++%notes.length]
 if(!f)return
 const t=audioCtx.currentTime,osc=audioCtx.createOscillator(),vol=audioCtx.createGain()
 osc.frequency.value=f
 vol.gain.setValueAtTime(.0001,t)
 vol.gain.exponentialRampToValueAtTime(.034,t+.025)
 vol.gain.exponentialRampToValueAtTime(.0001,t+1.2)
 osc.connect(vol).connect(musicBus);osc.start(t);osc.stop(t+1.25)
}
function syncMix(){
 syncSong()
 syncSpringSong()
 if(!audioCtx)return
 const quiet=isQuiet()
 for(const [bus,value] of [[musicBus,prefs.music],[fxBus,prefs.fx]]){
  bus.gain.setTargetAtTime(quiet?0:value/100,audioCtx.currentTime,.012)
 }
 if(quiet||!prefs.music||prefs.track>=3){
  clearInterval(musicTimer);musicTimer=null
 }else if(!musicTimer){
  pluck();musicTimer=setInterval(pluck,480)
 }
}
function audioError(){$('#audioNote').textContent='Không thể phát âm thanh trên trình duyệt này.'}
function unlockMix(){
 // Unlock on a user gesture even with music and effects off. A remote
 // character reaction may be received later, outside that gesture.
 if(typeof window==='undefined'||isQuiet()||(!prefs.fx&&!prefs.music&&!window.sacVoice?.enabled()))return
 if(!window.AudioContext&&!window.webkitAudioContext)return
 try{
  if(!audioCtx){
   audioCtx=new (window.AudioContext||window.webkitAudioContext)()
   musicBus=audioCtx.createGain();fxBus=audioCtx.createGain()
   for(const bus of [musicBus,fxBus]){bus.gain.value=0;bus.connect(audioCtx.destination)}
   syncMix()
  }
  if(audioCtx.state!=='running')audioCtx.resume().catch(audioError)
 }catch{audioError()}
}
function updateOptions(save=true){
 const playingSpring=prefs.track===4&&!prefs.mute&&prefs.music>0
 $('#springSound').textContent=playingSpring?'♫ Tắt nhạc':'♫ Nhạc Tết'
 $('#springSound').ariaPressed=String(playingSpring)
 showSpringSong()
 $('#trackSelect').value=prefs.track
 for(const key of ['music','fx']){
  const v=prefs[key],slider=$('#'+key+'Level')
  slider.value=v
  slider.style.backgroundSize=v+'% 100%'
  $('#'+key+'Value').textContent=v+'%'
 }
 for(const key of ['mute','background','reduce'])$('#'+key+'Option').checked=prefs[key]
 if(prefs.reduce)clearFlight()
 document.documentElement?.classList.toggle('lowMotion',prefs.reduce)
 $('#previewFx').disabled=prefs.mute||!prefs.fx
 $('#audioNote').textContent=prefs.mute?'Đang tắt toàn bộ âm thanh.':'Áp dụng ngay trên trình duyệt này.'
 if(save){
  try{localStorage.setItem(audioKey,JSON.stringify({...prefs,track:prefs.track===3?previousTrack:prefs.track}))}catch{$('#audioNote').textContent='Chỉ áp dụng trong phiên này.'}
  unlockMix();syncMix()
 }
}
function changeOption(key,value){
 if(key==='track'){
  if(value===3&&!ownSong)return
  if(value!==3)previousTrack=value
  if(value!==prefs.track&&!prefs.music)prefs.music=30
  beat=0;pausedSong=false
 }
 prefs[key]=value
 updateOptions()
}
function sampleFx(){unlockMix();tone(480);tone(720,.07)}
document.addEventListener?.('visibilitychange',syncMix)
for(const ev of ['pointerdown','keydown','click'])document.addEventListener?.(ev,unlockMix,true)
updateOptions(false)
