// One speech channel for announcements, card effects and the character menu.
// Never let the browser pick its default (often en-US) for a Vietnamese line.
function vietnameseVoices(voices){
 const score=v=>/eSpeak|compact/i.test(v.name)?0:/Ho[aà]i\s*My|Nam\s*Minh|Neural|Natural|Premium|Enhanced/i.test(v.name)?3:
  /Google|Linh|Microsoft/i.test(v.name)?2:1
 return voices.filter(v=>/^vi(?:[-_]VN)?$/i.test(v.lang)).sort((a,b)=>score(b)-score(a))
}
function readVietnamese(text){
 const digit=['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín']
 function count(n){
  if(n<10)return digit[n]
  if(n>=100)return 'một trăm'+(n===100?'':(n<110?' lẻ ':' ')+count(n-100))
  const tens=Math.floor(n/10),unit=n%10
  return (tens===1?'mười':digit[tens]+' mươi')+
   (!unit?'':' '+(unit===5?'lăm':unit===1&&tens>1?'mốt':digit[unit]))
 }
 return text.normalize('NFC').replace(/\bUNO\b/gi,'u nô').replace(/\+(?=\d)/g,'cộng ')
  .replace(/\d+/g,n=>+n<=104?count(+n):n)
}
if(typeof window!=='undefined'&&document.documentElement&&document.createElement){
 const synth=window.speechSynthesis,menu=$('#dialect'),info=$('#voiceInfo'),volume=$('#voiceLevel')
 let active
 function available(){
  try{return synth&&window.SpeechSynthesisUtterance?vietnameseVoices(synth.getVoices()):[]}
  catch{return []}
 }
 function refresh(){
  const list=available()
  menu.replaceChildren(new Option('Tự động',''))
  for(const v of list)menu.add(new Option(v.name,v.name))
  const chosen=list.find(v=>v.name===festival.dialect)
  menu.value=chosen?.name||''
  const voice=chosen||list[0]
  info.textContent=voice?'Tiếng Việt · '+voice.name:'Máy chưa có giọng Việt. Vào Cài đặt thiết bị, tìm “Chuyển văn bản thành giọng nói” hoặc “Nội dung được đọc”, thêm tiếng Việt rồi mở lại game. Vẫn có phụ đề.'
 }
 function stop(channel){
  if(!active||channel&&active.channel!==channel)return
  active=null
  synth?.cancel()
 }
 function play(text,channel,preview=false,report=null){
  const feedback=message=>{info.textContent=message;if(report)report(message)}
  if(!text)return
  if(isQuiet()||!+volume.value){
   if(preview)feedback('Bật âm thanh và tăng âm lượng giọng đọc để nghe thử.')
   return
  }
  // A delayed joke must not interrupt a turn announcement.
  if(!preview&&channel==='quip'&&active&&active.channel!=='quip')return
  stop()
  const list=available()
  const selected=list.find(v=>v.name===festival.dialect)
  const voice=selected||list[0]
  if(!voice){refresh();if(report)report(info.textContent);return}
  if(preview)refresh()
  const backup=!selected&&!voice.localService&&list.find(v=>v.localService)
  function speakWith(vi){
   let started=false
   const line=new SpeechSynthesisUtterance(readVietnamese(text))
   const current=active={channel}
   line.voice=vi
   line.onstart=()=>{started=true}
   line.lang='vi-VN'
   line.volume=+volume.value/100
   line.pitch=channel==='quip'?([1,1.06,.95][festival.voice]||1):1
   line.rate=.98
   line.onend=()=>{if(active===current)active=null}
   line.onerror=e=>{
    if(active!==current)return
    active=null
    if(!started&&vi===voice&&backup&&!isQuiet()&&['network','voice-unavailable','synthesis-unavailable','synthesis-failed'].includes(e?.error)){
     feedback('Đang dùng giọng Việt trên máy · '+backup.name)
     speakWith(backup)
     return
    }
    feedback('Không phát được giọng này. Hãy thử giọng Việt khác.')
   }
   try{synth.speak(line)}catch{line.onerror()}
  }
  speakWith(voice)
 }
 window.sacVoice={play,stop,refresh}
 menu.onchange=()=>{stop();festival.dialect=menu.value;saveFestival();refresh()}
 synth?.addEventListener?.('voiceschanged',refresh)
 $('#optionsBtn').addEventListener('click',refresh)
 volume.addEventListener('input',()=>{if(!+volume.value)stop()})
 $('#muteOption').addEventListener('change',()=>{if(prefs.mute)stop()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 refresh()
}
