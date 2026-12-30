// Predictions use the public view only. Never look at an opponent's hand.
function effect16(s,a){
 const p=s.me,n=a.n,size=s.counts.length
 function next(dir){
  let k=p
  do{k=(k+dir+size)%size}while(k!==p&&!s.counts[k])
  return k
 }
 const forward=next(s.dir),back=next(-s.dir)
 if(s.hand.length===1&&!s.rules.rank)return 'Hết bài · Thắng ván'
 const incoming=(k,num)=>{
  const limit=attackLimit({...s,turn:k,remainingTurns:s.remainingTurns-1})
  return who[k]+' · '+(Number.isInteger(s.hunt)?'tìm '+names[s.hunt]+' ≤ '+Math.min(limit,huntCap(s.rules)):'+'+Math.min(num,limit))
 }
 const debt=s.debt||0
 if(damage[n])return incoming(forward,Math.min(stormLimit(s.rules),debt+damage[n]))
 if(n==='✧'&&echoSkill(s))return 'Sao chép · '+effect16(s,{n:echoSkill(s)})
 if(n==='◇')return 'Trả '+incoming(s.chain?.at(-1)?.p??back,debt)
 if(n==='↩'||n==='◉')return debt?'Trả '+incoming(back,debt):'Chuyển lượt · '+who[forward]
 if(n==='彡')return incoming(forward,Math.ceil(debt/2))
 if(n==='∩')return 'Chọn người nhận đòn'
 if(n==='⬡')return debt?'Khiên · Xóa phạt':s.firework?'Gỡ pháo hẹn giờ':'Khiên · Không có phạt'
 if(n==='+?')return who[forward]+' · Chọn màu để truy'
 if(n==='◈')return 'Chọn màu cho lượt kế'
 if(n==='⊘')return 'Bỏ lượt '+who[forward]
 if(n==='☾')return 'Đảo chiều · '+who[back]
 if(n==='⇄'&&s.hand.length>1)return 'Đổi '+(s.hand.length-1)+' lá · Chọn người'
 if(n==='⟳'||n==='↻')return 'Nhận '+s.counts[back]+' lá từ '+who[back]
 if(n==='✦')return s.bonus?'Đã dùng lượt thưởng':'Bạn được đánh tiếp'
 if(n==='✹')return 'Mỗi người khác bốc 1 lá'
 if(n==='⌛')return 'Sau 3 lượt · +4'
 if(n==='◐')return 'Chỉ lá số trong 1 vòng'
 if(n==='◉?')return 'Chọn lá bốc kế tiếp'
 if(n==='×')return 'Bỏ lượt '+who[forward]
 if(pickTarget(n))return skills[n]+' · Chọn người'
 return names[a.c]+' · '+a.n
}
if(typeof window!=='undefined'&&document.createElement&&document.documentElement){
 const hand=$('footer')
 let frame=0,prev=''
 window.polish16=(s,active)=>{
  const tag=document.body
  tag.classList.toggle('defending16',!!s.debt&&active)
  tag.classList.toggle('completed16',s.done)
  const key=JSON.stringify([s.matchId,s.turn,s.remainingTurns,s.drawn,s.msg])
  if(s.done){
   const summary=$('#scoreBox .outcome')
   if(summary){
    const big=(s.journal||[]).filter(x=>x.debt).sort((a,b)=>b.debt-a.debt)[0]
    const d=document.createElement('div')
    d.className='recap16'
    d.textContent=[big&&big.debt>1?'Chuỗi lớn nhất +'+big.debt:'',s.me>=0?'Phản đòn '+(s.counters?.[s.me]||0)+' · Bắt UNO '+(s.catches?.[s.me]||0):''].filter(Boolean).join(' · ')
    summary.append(d)
   }
  }
  if(key!==prev&&s.lastAction?.kind==='play'&&!s.done&&allowMotion()&&+$('.air15')?.dataset.q>0){
   const target=$('#seat'+(s.lastAction.target??s.turn)+' .portrait')
   if(target&&s.debt)target.animate([{boxShadow:'0 0 0 0 #ffb85c'},{boxShadow:'0 0 0 12px transparent'}],520)
  }
  prev=key
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>{
   if(state!==s)return
   sortedHand(s).forEach(({a,i},k)=>{
    const b=hand.children[k]
    if(!b)return
    const hint=s.hand.length===1&&skills[a.n]?'Chỉ được về bằng lá số':active&&legal(s,a,i)?effect16(s,a):descriptions[a.n]||'Cùng màu hoặc cùng số'
    const label=names[a.c]+' '+(skills[a.n]||a.n)+' · '+hint
    b.title=label;b.setAttribute('aria-label',label)
   })
  })
 }
}
