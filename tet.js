// Shared vector artwork. Keep the rank and action glyphs from medal() on top.
function tetSymbols(){
 const petals=Array.from({length:5},(_,i)=>`<g transform="rotate(${72*i})">
  <path d="M0 1C-16-3-16-19-5-20Q0-18 5-20C16-19 16-3 0 1" fill="url(#foil)" stroke="#ffeb95" stroke-width=".9"/>
  <path d="M0 0L-3-11 0-8 3-11Z" fill="#f38a16"/>
 </g>`).join('')
 return `<defs>
  <linearGradient id="foil" x2="0.27" y2="1"><stop stop-color="#fff8b3"/><stop offset=".48" stop-color="#ffcf52"/><stop offset="1" stop-color="#e98913"/></linearGradient>
  <radialGradient id="silk"><stop stop-color="#fffdf0"/><stop offset=".85" stop-color="#ffefba"/><stop offset="1" stop-color="#ffd473"/></radialGradient>
  <g id="maiFlower">${petals}<circle r="4" fill="#c53619" stroke="#fff3b0" stroke-width="2"/></g>
  <g id="maiBranch">
   <path d="M100-12Q66-9 60 15M79-17L84-8M76-6L89 5" fill="none" stroke="#ffcf69" stroke-width="2"/>
   <use href="#maiFlower" transform="translate(72 -5) scale(.53)"/>
   <use href="#maiFlower" transform="translate(90 5) scale(.35)"/>
   <circle cx="82" cy="-17" r="3" fill="#ffe38e"/>
   <path d="M40-5h16m-10-5h12" stroke="#ffe7a6" stroke-width="2" stroke-linecap="round"/>
  </g>
  <g id="maiSeal">
   <use href="#maiBranch"/><use href="#maiBranch" transform="rotate(180 50 50)"/>
   <path d="M50 2Q62-3 71 12Q90 10 90 30Q105 41 96 55Q101 72 83 79Q80 97 62 93Q50 105 38 93Q20 97 17 79Q-1 72 4 55Q-5 41 10 30Q10 10 29 12Q38-3 50 2" fill="url(#foil)" stroke="#ffeabb" stroke-width="2"/>
   <circle cx="50" cy="50" r="40" fill="url(#silk)" stroke="#c9852a" stroke-width="2"/>
   <circle cx="50" cy="50" r="37" fill="none" stroke="#eca935" stroke-width="1.5"/>
  </g>
  <g id="liXi">
   <path d="M-8-36H108V-6L50 39-8-6Z" fill="#8f0d24" stroke="url(#foil)" stroke-width="3"/>
   <path d="M-8-19L50 26 108-19" fill="none" stroke="#ffd16b" stroke-width="2"/>
   <circle cx="50" cy="50" r="44" fill="#a00920" stroke="url(#foil)" stroke-width="4"/>
   <circle cx="50" cy="50" r="38" fill="none" stroke="#ffdd85" stroke-width="1.6" stroke-dasharray="2 3"/>
   <use href="#maiFlower" transform="translate(50 50) scale(1.5)"/>
   <path d="M50 95v17m-5-9v17m5-5v12m5-24v17" stroke="url(#foil)" stroke-width="3"/>
   <use href="#maiBranch" transform="rotate(180 50 50)"/>
  </g>
 </defs>`
}

function tetBack(){
 return '<svg class="liXi" aria-hidden="true" viewBox="0 0 100 100"><use href="#liXi"/></svg>'
}

function tableOrnaments(){
 const design=player.table===4?
  '<svg aria-hidden="true" viewBox="-30 -30 60 60"><circle r="29" fill="none" stroke="#ffdf8d" stroke-width=".5"/><circle r="26" fill="none" stroke="#ffdf8d" stroke-dasharray="1 2"/><use href="#maiFlower"/></svg>':
  backDesign(player.back===4?0:player.back)
 $('#motifs').innerHTML=design+design
}
