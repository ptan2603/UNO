function animal(i){
 const heads=[
 '<path fill="#e9643f" d="M28 48 7 23Q3 49 8 72L30 59Q75 98 94 49 71 6 28 48Z"/><path fill="#fff2cf" d="M36 42Q47 50 38 66L54 71Q64 56 53 33Z"/><path fill="#ffd78e" d="M52 54Q32 54 44 80L63 60Z"/><circle cx="76" cy="45" r="7" fill="#fff"/><circle cx="77" cy="46" r="4"/>',
 '<path fill="#b87350" d="M14 17 37 29Q50 24 63 29L86 17 81 52Q83 87 50 90 17 87 19 52Z"/><path fill="#fff2cf" d="M21 47Q36 24 50 45 64 24 79 47 83 70 50 78 17 70 21 47Z"/><path fill="#f0a439" d="M43 59H57L50 70Z"/>',
 '<path fill="#f77e36" d="M11 13 43 32H57L89 13 83 60 50 88 17 60Z"/><path fill="#fff1d7" d="M14 52Q41 55 50 73 59 55 86 52 82 77 50 88 18 77 14 52Z"/><ellipse cx="50" cy="74" rx="7" ry="5"/>',
 '<g fill="#ae6946"><circle cx="24" cy="28" r="15"/><circle cx="76" cy="28" r="15"/><ellipse cx="50" cy="55" rx="37" ry="33"/></g><ellipse cx="50" cy="68" rx="19" ry="14" fill="#ffe4b5"/><ellipse cx="50" cy="63" rx="7" ry="5"/>'
 ]
 const eyes=i===4?'':[34,66].map(x=>'<circle cx="'+x+'" cy="50" r="'+(i===5?10:5)+'"/><circle cx="'+(x-2)+'" cy="48" r="2" fill="white"/>').join('')
 return '<svg viewBox="0 0 100 100" fill="#291d2f" role="img" aria-label="'+petNames[i]+'"><circle cx="50" cy="50" r="50" fill="'+['#176277','#453152','#20645d','#69394c'][i-4]+'"/><path fill="#ffdd7b" d="M50 4 52 11 59 13 52 15 50 22 48 15 41 13 48 11Z"/>'+heads[i-4]+eyes+'</svg>'
}
function portrait(i,frame=0){
 const k=Number.isInteger(i)&&i>=0&&i<8?i:0
 return '<div class="portrait rim'+frame+'">'+(k>3?animal(k):'<div class="pet pet'+k+'" role=img aria-label="'+petNames[k]+'"></div>')+'</div>'
}
function rays(n,length){
 return Array.from({length:n},(_,k)=>'<path transform="rotate('+360*k/n+' 50 50)" d="M50 4Q'+(50+length)+' 20 50 40Q'+(50-length)+' 20 50 4Z"/>').join('')
}
function backDesign(style=player.back){
 if(style){
  const motif=['','<path d="M50 79Q16 75 14 44L33 51Q28 35 50 16Q72 35 67 51L86 44Q84 75 50 79Z" fill="#ffdaac"/><path d="M50 77Q30 50 50 28Q70 50 50 77" fill="#d26a83"/>',rays(16,8)+'<circle cx="50" cy="50" r="21" fill="#ffcf71"/>','<path d="M26 80Q47 66 54 42L37 40Q34 67 26 80M55 14 61 32 80 38 61 44 55 62 49 44 30 38 49 32Z" fill="#ffdf8a"/>'][style]
  return '<svg aria-hidden="true" viewBox="0 0 100 100" stroke="#ffdf97" fill="none"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="43"/>'+motif+'</svg>'
 }
 return '<svg aria-hidden="true" viewBox="0 0 100 100"><g stroke="#ffd689" stroke-width=".9" fill="none"><circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="44"/>'+rays(12,14)+'</g><circle cx="50" cy="50" r="16" fill="#122053" stroke="#efbf73"/><path fill="#ffda85" d="M50 36Q51 49 64 50Q51 51 50 64Q49 51 36 50Q49 49 50 36"/></svg>'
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
 return '<svg aria-hidden="true" viewBox="0 0 100 100"><g stroke="#ffde89" fill="none" stroke-width="1.1"><path d="M50 -24V12M50 88V118"/><ellipse cx="50" cy="50" rx="47" ry="40"/></g><ellipse cx="50" cy="50" rx="44" ry="37" fill="#fff1c7" stroke="#ffce75" stroke-width="2"/><g stroke="#dc983c" stroke-width="1" opacity=".52" fill="none"><ellipse cx="50" cy="50" rx="35" ry="37"/><ellipse cx="50" cy="50" rx="20" ry="37"/></g><path d="M36 10H64M36 90H64" stroke="#ffda84" stroke-linecap="round" stroke-width="5"/><g fill="var(--c)">'+glyph+'</g></svg>'
}
function face(a,action='',cls=''){
 const name=skills[a.n]||a.n
 return '<button aria-label="'+names[a.c]+' '+name+'" title="'+name+' · '+names[a.c]+'" class="card '+cls+'" style="--c:'+colors[a.c]+'" '+(action?'onclick="'+action+'"':'disabled')+'><b>'+a.n+'</b>'+medal(a)+(skills[a.n]?'<em>'+name+'</em>':'')+'</button>'
}
function decorate(){
 $('#motifs').innerHTML=backDesign()+backDesign()
 $('#lights').innerHTML=Array.from({length:32},(_,i)=>'<i style="left:'+((i*43)%100)+'%;top:'+((i*71)%100)+'%;animation-delay:-'+(i*.7)+'s"></i>').join('')
}
function castSpell(s,actor){
 if(!allowMotion())return
 const n=s.topCard.n
 const target=$('section label:last-child .card')
 target?.animate?.([{transform:'scale(.85) rotate(-9deg)'},{transform:'scale(1.06) rotate(4deg)'},{transform:'none'}],{duration:300,delay:215})
 if(!skills[n])return
 const box=$('#spell')
 box.innerHTML='<span>'+n+'　'+skills[n]+'</span>'
 box.animate([{opacity:0,transform:'translateY(12px) scale(.75)'},{opacity:1,offset:.18,transform:'none'},{opacity:1,offset:.72},{opacity:0,transform:'translateY(-20px)'}],{duration:1080,fill:'forwards'})
 let victim=s.lastAction?.target??(s.debt?s.turn:actor)
 if(n==='⊘'){do{victim=(victim+s.dir+who.length)%who.length}while(!s.counts[victim]&&victim!==actor)}
 const seat=$('#seat'+victim+' .portrait')
 if(n==='⊘'||s.debt||s.lastAction?.target!=null)seat?.animate([{translate:'0'},{translate:'6px'},{translate:'-6px'},{translate:'0'}],{duration:170,iterations:3})
 else if(n==='⬡'||n==='✦')seat?.animate([{boxShadow:'0 0 0 0 #fff4ad'},{boxShadow:'0 0 0 25px #ffd57400'}],{duration:560,iterations:2})
 else if(n==='◈')$('#tone').animate([{scale:'1'},{scale:'1.45'},{scale:'1'}],650)
 else if(n==='⇄')$('footer').animate([{translate:'0'},{translate:'0 16px',opacity:.35},{translate:'0'}],500)
 else if(n==='↩')$('#tone').animate([{translate:'-15px'},{translate:'15px'},{translate:'0'}],450)
}
