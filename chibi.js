// Keep existing icon numbers for profiles, room snapshots and saved games.
const petNames=['Mèo tam thể','Thỏ ngọc','Gấu trúc','Hổ con','Ếch cốm','Rồng ngọc','Cáo lửa','Cánh cụt','Mai đèn lồng','Tiên hoa']
const spriteCells=[8,1,0,7,2,3,5,4,6,9]
function portrait(id,frame=0,mood=''){
 const k=spriteCells[id]===undefined?3:id
 const cell=spriteCells[k],x=cell%5*25,y=Math.floor(cell/5)*20
 return '<div class="portrait rim'+frame+' '+mood+'" data-hero="'+k+'" style="--cx:'+x+'%;--cy:'+y+'%;--delay:-'+(k*.41)+'s"><i class=chibi role=img aria-label="'+petNames[k]+'"></i></div>'
}

function pickAvatar(i){
 avatar=i
 const chip=portrait(i,player.frame)+'<span>Chọn nhân vật<b>'+petNames[i]+'</b></span><i aria-hidden=true>›</i>'
 for(const id of ['homeHero','localHero','petChoice'])$('#'+id).innerHTML=chip
}
function openCharacters(){
 const dialog=$('#chibiPicker')
 $('#avatars').innerHTML=petNames.map((name,id)=>
  '<button type=button aria-pressed="'+(avatar===id)+'" onclick="selectHero('+id+')">'+portrait(id,player.frame)+'<b>'+name+'</b></button>'
 ).join('')
 selectHero(avatar)
 dialog.showModal()
 $('#avatars button[aria-pressed=true]').focus({preventScroll:true})
}
function sampleMood(mood){
 const spot=$('#heroSample .portrait')
 if(!spot)return
 clearTimeout(spot.moodTimer)
 spot.classList.remove('cheer','dismay','playCard')
 spot.classList.add(mood)
 spot.moodTimer=setTimeout(()=>spot.classList.remove(mood),mood==='playCard'?500:1680)
}
function selectHero(id){
 const buttons=$('#avatars').children
 for(let i=0;i<buttons.length;i++)buttons[i].setAttribute('aria-pressed',String(i===id))
 $('#heroSample').innerHTML=portrait(id)
 $('#heroName').textContent=petNames[id]
 $('#chibiPicker').dataset.choice=id
 $('#confirmHero').textContent='Chọn '+petNames[id]
}
function confirmHero(){
 const dialog=$('#chibiPicker')
 player.icon=Number(dialog.dataset.choice)
 // Changing a character while joining must not erase the typed nickname.
 const name=$('#nickname').value
 rememberPlayer()
 $('#nickname').value=name
 dialog.close()
}

function tableHeroes(){
 if(roster)return roster.avatars
 return assignHeroes(who.map((name,i)=>({name,avatar:player.icon,bot:i!==0})))
}

// React once per action, before effects() advances the previous snapshot.
// A timer, an emoji or a re-sort should never replay the last reaction.
function reactHeroes(s){
 const old=previous
 if(!old||previousRound!==round||s.done||s.matchId!==old.matchId)return
 const action=s.lastAction
 if(!action)return
 const react=(i,mood)=>{
  const actor=$('#seat'+i+' .portrait')
  if(!actor?.classList)return
  actor.classList.remove('cheer','dismay','playCard')
  actor.classList.add(mood)
  const end=()=>actor.classList.remove(mood)
  clearTimeout(actor.moodTimer)
  actor.moodTimer=setTimeout(end,mood==='playCard'?480:1680)
 }
 const i=action.actor
 if(action.kind==='uno'||action.kind==='play'&&s.counts[i]===1)react(i,'cheer')
 else if(action.kind==='play')react(i,'playCard')
 s.counts.forEach((n,k)=>{
  if(n>old.counts[k]&&(action.kind==='uno'||action.kind==='draw'||action.kind==='play'))react(k,'dismay')
 })
}
