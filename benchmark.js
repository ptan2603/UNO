// Run against an extracted game directory. Counts payload bytes only.
const path=require('node:path')
const server=require(path.resolve(process.argv[2]||__dirname,'server.js'))
const clients=[]
let bytes=0,events=0
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function wait(ok){
 for(let j=0;j<500;j++){if(ok())return;await sleep(10)}
 throw Error('No response')
}
async function run(){
 const url='http://127.0.0.1:'+server.address().port
 const page=await fetch(url)
 const html=await page.text()
 const urls=[...new Set(html.match(/\/art\/[a-z0-9.-]+\.(?:webp|woff)/g)||[])]
 let first=+(page.headers.get('Content-Length')||Buffer.byteLength(html))
 let reload=first
 for(const file of urls){
  const a=await fetch(url+file)
  const n=(await a.arrayBuffer()).byteLength
  first+=n
  const check=await fetch(url+file,{headers:{'If-None-Match':a.headers.get('etag')}})
  reload+=(await check.arrayBuffer()).byteLength
 }
 const again=await fetch(url,{headers:{'If-None-Match':page.headers.get('etag')||''}})
 if(again.status===304)reload-=+(page.headers.get('Content-Length')||Buffer.byteLength(html))
 for(let i=0;i<8;i++){
  const ws=new WebSocket(url.replace('http:','ws:')+'/live')
  clients.push(ws)
  ws.onmessage=e=>{
   const m=JSON.parse(e.data)
   if(m.error)throw Error(m.error)
   bytes+=Buffer.byteLength(e.data);events++
   if(m.code)ws.data=m
  }
  ws.onopen=()=>ws.send(JSON.stringify({op:i?'join':'create',name:'P'+i,code:clients[0].data?.code}))
  await wait(()=>ws.data)
  if(i){
   ws.send(JSON.stringify({op:'ready',rev:ws.data.rev}))
   await wait(()=>clients[0].data.ready[i])
  }
 }
 const host=clients[0]
 host.send(JSON.stringify({op:'start',rev:host.data.rev,rules:{seconds:0}}))
 await wait(()=>clients.every(c=>c.data.state))
 bytes=events=0
 for(let j=0;j<16;j++){
  if(j===8)await sleep(520)
  clients[j%8].send(JSON.stringify({op:'chat',text:'Tin nhắn thử số '+j}))
  await wait(()=>events===(j+1)*8)
 }
 console.log(JSON.stringify({first,reload,chat:bytes,events}))
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 clients.forEach(w=>w.close());server.close()
}))
