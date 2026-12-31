function rays(n,length){
 return Array.from({length:n},(_,k)=>'<path transform="rotate('+360*k/n+' 50 50)" d="M50 4Q'+(50+length)+' 20 50 40Q'+(50-length)+' 20 50 4Z"/>').join('')
}
function backDesign(style=player.back){
 if(style===4)return tetBack()
 if(style){
  const motif=['','<path d="M50 79Q16 75 14 44L33 51Q28 35 50 16Q72 35 67 51L86 44Q84 75 50 79Z" fill="#ffdaac"/><path d="M50 77Q30 50 50 28Q70 50 50 77" fill="#d26a83"/>',rays(16,8)+'<circle cx="50" cy="50" r="21" fill="#ffcf71"/>','<path d="M26 80Q47 66 54 42L37 40Q34 67 26 80M55 14 61 32 80 38 61 44 55 62 49 44 30 38 49 32Z" fill="#ffdf8a"/>'][style]
  return '<svg aria-hidden="true" viewBox="0 0 100 100" stroke="#ffdf97" fill="none"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="43"/>'+motif+'</svg>'
 }
 return '<svg aria-hidden="true" viewBox="0 0 100 100"><g fill="none" stroke="#ffdb91" stroke-width=".9"><circle cx="50" cy="50" r="48"/><circle cx="50" cy="50" r="45" stroke-dasharray="1 3"/>'+rays(12,12)+'</g><path fill="#11254a" stroke="#ffda85" d="M50 23 57 36 73 34 65 50 73 66 57 64 50 77 43 64 27 66 35 50 27 34 43 36Z"/><path fill="#ffda85" d="M50 32Q52 48 67 50Q52 52 50 68Q48 52 33 50Q48 48 50 32"/></svg>'
}
const symbols={
 '✦':'<path d="M50 21Q53 46 76 50Q53 54 50 79Q46 54 24 50Q46 46 50 21Z"/><path d="M69 24l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>',
 '☾':'<path d="M59 25A26 26 0 1 0 76 58A21 21 0 0 1 59 25Z"/><path d="M63 31l4 9 9 3-9 3-4 9-3-9-9-3 9-3Z"/>',
 '⬡':'<path fill-rule="evenodd" d="M50 21L75 31V49Q74 66 50 80Q26 66 25 49V31ZM50 30L33 37V48Q34 61 50 70Q66 61 67 48V37Z"/><path d="M50 36l4 9 9 4-9 4-4 10-4-10-9-4 9-4Z"/>',
 '⊘':'<g stroke="var(--c)" fill="none" stroke-width="8"><circle cx="50" cy="50" r="23"/><path d="M34 34L66 66"/></g>',
 '⇄':'<path d="M21 35H58V23L79 40L58 55V44H21ZM79 56H42V45L21 60L42 77V65H79Z"/>',
 '↩':'<path d="M22 42L45 20V34H53Q80 34 77 60Q75 77 48 76L47 65Q66 66 66 55Q66 45 51 45H45V61Z"/>',
 '◈':'<g stroke="#fff3ce" stroke-width="2"><path fill="#ce2746" d="M50 17L83 50H50Z"/><path fill="#eb7a14" d="M83 50L50 83V50Z"/><path fill="#2759c7" d="M50 83L17 50H50Z"/><path fill="#008873" d="M17 50L50 17V50Z"/></g>'
}
function medal(a){
 const glyph=symbols[a.n]||'<text x="50" y="'+(String(a.n).length>1?64:71)+'" font-family="Georgia,serif" font-weight="bold" font-size="'+(String(a.n).length>1?43:65)+'" text-anchor="middle">'+a.n+'</text>'
 const lantern='<g fill="none" stroke="#ffe4a1"><path d="M50 -24V9M50 92v14m-3 2v9m3-11v14m3-12v9"/><ellipse cx="50" cy="50" rx="43" ry="38" fill="#9e4b26"/><ellipse cx="50" cy="48" rx="42" ry="37" fill="#fff2ca" stroke-width="3"/><g stroke="#e3ab52" opacity=".6"><ellipse cx="50" cy="48" rx="33" ry="37"/><ellipse cx="50" cy="48" rx="19" ry="37"/></g><path d="M37 10H63M37 88H63" stroke-width="5" stroke-linecap="round"/></g>'
 return '<svg aria-hidden="true" viewBox="0 0 100 100"><g class="lanternMedal">'+lantern+'</g><use class="maiMedal" href="#maiSeal"/><g fill="var(--c)" transform="translate(0 -1)">'+glyph+'</g></svg>'
}
function face(a,action='',cls=''){
 const name=skills[a.n]||a.n
 return '<button aria-label="'+names[a.c]+' '+name+'" title="'+name+' · '+names[a.c]+'" class="card '+cls+'" style="--c:'+colors[a.c]+'" '+(action?'onclick="'+action+'"':'disabled')+'><b>'+a.n+'</b>'+medal(a)+(skills[a.n]?'<em>'+name+'</em>':'')+'</button>'
}
function decorate(){
 $('#tetArt').innerHTML=tetSymbols()
 tableOrnaments()
 $('#lights').innerHTML=Array.from({length:32},(_,i)=>'<i style="left:'+((i*43)%100)+'%;top:'+((i*71)%100)+'%;animation-delay:-'+(i*.7)+'s"></i>').join('')
}
function glowHero(seat,color,duration,iterations=1){
 const dim={filter:'drop-shadow(0 0 0 transparent)'}
 seat?.animate?.([dim,{offset:.36,filter:'drop-shadow(0 0 3px '+color+') drop-shadow(0 0 8px '+color+')'},dim],{duration,iterations})
}
function castSpell(s,actor){
 if(!allowMotion())return
 const n=s.topCard.n
 const target=$('section label:last-child .card')
 if(target?.animate&&document.body?.animate)landCard(target,s.topCard)
 if(!skills[n])return
 const box=$('#spell')
 box.innerHTML='<span>'+n+'　'+skills[n]+'</span>'
 box.animate([{opacity:0,transform:'scale(.82)'},{opacity:1,offset:.18,transform:'none'},{opacity:1,offset:.72},{opacity:0,transform:'scale(.96)'}],{duration:1080,fill:'forwards'})
 let victim=s.lastAction?.target??(s.debt?s.turn:actor)
 if(n==='⊘'){do{victim=(victim+s.dir+who.length)%who.length}while(!s.counts[victim]&&victim!==actor)}
 const seat=$('#seat'+victim+' .portrait')
 if(n==='⊘'||s.debt||s.lastAction?.target!=null)seat?.animate([{translate:'0'},{translate:'6px'},{translate:'-6px'},{translate:'0'}],{duration:170,iterations:3})
 else if(n==='⬡'||n==='✦')glowHero(seat,'#ffe28d',560,2)
 else if(n==='◈')$('#tone').animate([{scale:'1'},{scale:'1.45'},{scale:'1'}],650)
 else if(n==='⇄')$('footer').animate([{translate:'0'},{translate:'0 16px',opacity:.35},{translate:'0'}],500)
 else if(n==='↩')$('#tone').animate([{translate:'-15px'},{translate:'15px'},{translate:'0'}],450)
}
