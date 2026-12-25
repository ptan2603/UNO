// Public responses never serialize a roster, portal account or private snapshot.
async function query15(db,sql,...values){
 const row=await db.prepare(sql).bind(...values).first()
 return JSON.parse(row?.data||'[]')
}
const season15=t=>new Date(t).toISOString().slice(0,7)
async function finish15(db,r,t){
 const g=r.g
 const journal=g.journal||[]
 const used={}
 for(const a of journal)if(skills[a.n]){
  const group=used[a.n]??=[0,0]
  group[0]++;if(a.p===g.finish[0])group[1]++
 }
 r.stats={ended:t,duration:Math.max(0,t-(g.startedAt||t)),forced:g.forced||0,skills:used}
 r.awards=awards(r,t)
 r.rated=[]
 if(!r.awards.length)return
 const season=season15(t),team=Number(g.rules.mode==='teams')
 const ratings=await Promise.all(r.awards.map(async(a,i)=>{
  const opponents=r.awards.filter((_,j)=>team?i%2!==j%2:i!==j).map(x=>x.account).sort().join(',')
  const row=await db.prepare('SELECT coalesce(sum(change),0) AS score,count(*) AS games,coalesce(sum(ended>? AND opponents=?),0) AS repeats FROM duel_rating WHERE season=? AND team=? AND account=?').bind(t-86400000,opponents,season,team,a.account).first()
  return {...row,opponents}
 }))
 for(const [i,a] of r.awards.entries()){
  const b=ratings[i],others=ratings.filter((_,j)=>team?i%2!==j%2:i!==j)
  const strength=others.reduce((n,x)=>n+x.score,0)/others.length
  const expected=1/(1+(team?1:others.length)*10**((strength-b.score)/400))
  const change=b.repeats>=3?0:Math.round((b.games<5?48:28)*(a.won-expected))
  r.rated.push({...a,change,season,team,opponents:b.opponents})
  if(b.repeats>=3)a.points=0
 }
 g.changes=r.rated.map(x=>x.change)
 r.rated=r.rated.filter((_,i)=>ratings[i].repeats<3)
}
async function rank15(db,user,team,t){
 const season=season15(t),id=user?.id||''
 const board=await query15(db,`WITH ranks AS (
 SELECT account,name,sum(change) score,count(*) games, max(ended) recent
 FROM duel_rating WHERE season=? AND team=? GROUP BY account
 ), sorted AS (SELECT *,rank() OVER(ORDER BY score DESC) pos FROM ranks)
 SELECT json_group_array(json_object('name',name,'rating',1000+score,'me',account=?,'games',games,'pos',pos)) data
 FROM (SELECT * FROM sorted WHERE pos<=50 OR account=? ORDER BY account=? DESC,pos LIMIT 60)`,season,team,id,id,id)
 const history=await query15(db,'SELECT json_group_array(change) data FROM (SELECT change FROM duel_rating WHERE account=? AND team=? AND season=? ORDER BY ended DESC LIMIT 12)',id,team,season)
 return {board,season,history}
}
async function sync15(db,user,m,t){
 check(user,'Hãy đăng nhập ZingMe.')
 const row=await db.prepare('SELECT revision,saved,data FROM duel_profiles WHERE account=?').bind(user.id).first()
 if(!m.data)return {revision:row?.revision||0,saved:row?.saved,snapshot:row?.data}
 check(typeof m.data==='string'&&m.data.length<=450000,'Bản sao quá lớn.')
 check(m.revision===(row?.revision||0),'Dữ liệu đã thay đổi ở thiết bị khác. Hãy tải lại.')
 const result=row?await db.prepare('UPDATE duel_profiles SET revision=revision+1,saved=?,data=? WHERE account=? AND revision=?').bind(t,m.data,user.id,m.revision).run():
 await db.prepare('INSERT OR IGNORE INTO duel_profiles VALUES (?,1,?,?)').bind(user.id,t,m.data).run()
 check(result.meta.changes,'Dữ liệu đã thay đổi.')
 return {revision:m.revision+1,saved:t}
}
async function travel15(db,user,t,claim){
 check(user,'Hãy đăng nhập ZingMe.')
 const row=await db.prepare('SELECT count(*) n,sum(won) wins FROM lantern_results WHERE account=? AND points>0 AND ended>=?').bind(user.id,Date.UTC(new Date(t).getUTCFullYear(),new Date(t).getUTCMonth(),1)).first()
 const past=await db.prepare('SELECT count(*) n FROM duel_rating WHERE account=? AND season=?').bind(user.id,season15(Date.UTC(new Date(t).getUTCFullYear(),new Date(t).getUTCMonth()-1,1))).first()
 const credit=claim&&row.n?(await db.prepare("INSERT OR IGNORE INTO duel_claims VALUES (?,?)").bind(user.id,season15(t)).run()).meta.changes*100:0
 return {credit,level:Math.min(50,row.n+Number(row.wins)),games:row.n,wins:row.wins||0,frame:past.n>=5}
}
async function browse15(db,user,t){
 const rooms=await query15(db,`SELECT json_group_array(json_object('code',code,'name',json_extract(data,'$.title'),
 'mode',json_extract(data,'$.tableRules.mode'),'size',json_array_length(data,'$.seats'),'limit',json_extract(data,'$.limit'),
 'watch',json_extract(data,'$.watchable'),'playing',json_type(data,'$.g')='object')) data FROM
 (SELECT code,data FROM rooms WHERE expires>? AND json_extract(data,'$.listed')=1 AND NOT coalesce(json_extract(data,'$.locked'),0)
 AND NOT coalesce(json_extract(data,'$.starts'),0) AND json_extract(data,'$.secret') IS NULL AND coalesce(json_extract(data,'$.g.done'),0)=0
 AND EXISTS (SELECT 1 FROM json_each(rooms.data,'$.seats') WHERE json_extract(value,'$.time')>?)
 ORDER BY expires DESC LIMIT 80)`,t,t-20000)
 const invites=user?await query15(db,`SELECT json_group_array(json_object('code',room,'name',name)) data FROM duel_invites JOIN rooms ON room=code WHERE recipient=? AND sent>? AND expires>?`,user.id,t-300000,t):[]
 return {rooms,invites}
}
async function stats15(db,t){
 const summary=await db.prepare('SELECT count(*) games,round(avg(duration)/1000) seconds,round(100.0*sum(forced)/max(1,sum(moves))) forced FROM duel_rounds WHERE ended>?').bind(t-604800000).first()
 const usage=await query15(db,`SELECT json_group_array(json_object('skill',k,'plays',n,'wins',wins)) data FROM
 (SELECT j.key k,sum(json_extract(j.value,'$[0]')) n,sum(json_extract(j.value,'$[1]')) wins FROM duel_rounds d,json_each(d.skills) j WHERE d.ended>? GROUP BY j.key ORDER BY n DESC)`,t-604800000)
 return {summary,usage}
}
// Tournament membership is private. Pairings use a stable bracket, with one
// room per pairing. Only the transaction finishing a room records its winner.
async function cup15(db,user,m,t){
 const sql='SELECT version,data FROM duel_cups WHERE id=? AND expires>?'
 const week=7*86400000
 if(m.action==='list')return {cups:await query15(db,`SELECT json_group_array(json_object('id',id,'title',json_extract(data,'$.title'),'start',json_extract(data,'$.start'),'size',json_extract(data,'$.size'),'team',json_extract(data,'$.team'),'n',json_array_length(data,'$.people'))) data FROM (SELECT * FROM duel_cups WHERE expires>? ORDER BY expires DESC LIMIT 40)`,t)}
 if(m.action==='create'){
  check(user&&[8,16,32].includes(m.size),'Đăng nhập và chọn 8, 16 hoặc 32 người.')
  const id=crypto.randomUUID().slice(0,8).toUpperCase()
  const start=m.weekend?t+((6-new Date(t).getUTCDay()+7)%7||7)*86400000: t
  const cup={title:'Cup '+user.name,start,size:m.size,team:!!m.team,people:[{id:user.id,name:user.name}],rounds:[]}
  const result=await db.prepare("INSERT OR IGNORE INTO duel_cups SELECT ?,1,?,? WHERE NOT EXISTS (SELECT 1 FROM duel_cups WHERE json_extract(data,'$.people[0].id')=? AND expires>?)").bind(id,start+week,JSON.stringify(cup),user.id,t).run()
  check(result.meta.changes,'Bạn đã có giải đang mở.')
  m.id=id
 }
 check(typeof m.id==='string')
 const row=await db.prepare(sql).bind(m.id,t).first()
 check(row,'Giải đã đóng.')
 const c=JSON.parse(row.data)
 const me=c.people.findIndex(x=>x.id===user?.id)
 if(m.action==='register'){
  check(user&&me<0&&c.people.length<c.size,'Cần đăng nhập và còn chỗ trống.')
  c.people.push({id:user.id,name:user.name})
 }
 const first=c.people.map((_,i)=>i)
 const teams=c.team?first.filter(k=>k%2===0).map(k=>[k,k+1]):first.map(k=>[k])
 const name=team=>team.map(k=>c.people[k].name).join(' + ')
 let pool=teams,stage=0
 const rounds=[]
 if(c.people.length===c.size&&t>=c.start)while(pool.length>1){
  const bracket=c.rounds[stage]??=[],lines=[],winners=[]
  for(let i=0;i<pool.length;i+=2){
   const sides=pool.slice(i,i+2),order=c.team?[sides[0][0],sides[1][0],sides[0][1],sides[1][1]]:sides.flat()
   const slot=i/2
   const match=bracket[slot]??={code:crypto.randomUUID().replaceAll('-','').slice(0,6).toUpperCase()}
   const code=match.code
   const score=await db.prepare('SELECT winner FROM cup_scores WHERE room=?').bind(m.id+':'+code).first()
   if(score)winners.push(sides[score.winner])
   if(!score&&m.action==='table'&&code===m.code&&order.includes(me)){
    const room={code,cup:m.id,cupSeats:order.map(k=>c.people[k].id),seats:[],watchers:[],rev:0,round:0,chat:[],chatId:0,emojiId:0,icons:[],salt:crypto.randomUUID(),next:0,watchable:true,title:c.title,limit:order.length,tableRules:settings({mode:c.team?'teams':'street',balance:'tactic',seconds:15})}
    await db.prepare('INSERT OR IGNORE INTO rooms VALUES (?,1,?,?)').bind(code,t+ttl,JSON.stringify(room)).run()
    const saved=await db.prepare("SELECT json_extract(data,'$.cup') cup FROM rooms WHERE code=?").bind(code).first()
    check(saved?.cup===m.id,'Bàn chưa sẵn sàng.')
   }
   lines.push({code,names:sides.map(name),mine:order.includes(me),winner:score?.winner})
  }
  rounds.push(lines)
  if(winners.length!==pool.length/2)break
  pool=winners;stage++
 }
 if(row.data!==JSON.stringify(c)){
  const result=await db.prepare('UPDATE duel_cups SET version=version+1,data=? WHERE id=? AND version=?').bind(JSON.stringify(c),m.id,row.version).run()
  check(result.meta.changes,'Giải vừa thay đổi, vui lòng mở lại.')
 }
 return {id:m.id,title:c.title,start:c.start,team:c.team,size:c.size,registered:c.people.map(x=>x.name),mine:c.people.some(x=>x.id===user?.id),rounds,champion:pool.length===1&&rounds.length?name(pool[0]):null}
}
