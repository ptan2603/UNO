const crypto=require('node:crypto')
const digest=buf=>crypto.createHash('sha256').update(buf).digest('hex').slice(0,32)
function pack(html,mount=""){
 const assets={}
 const page=html.replace('<!--pwa-->',mount?'':'<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-192.png">').replace(/data:(image\/webp|font\/woff|audio\/mpeg);base64,([A-Za-z0-9+/=]+)/g,(_,type,base64)=>{
  const id=digest(Buffer.from(base64,'base64'))
  const url='/art/'+id+'.'+(type==='audio/mpeg'?'mp3':type.split('/')[1])
  assets[url]={type,base64,etag:'"'+id+'"'}
  return mount+url
 })
 if(mount)return {page,assets,pageTag:digest(page)}
 const read=name=>require('node:fs').readFileSync(__dirname+'/pwa/'+name)
 function add(name,type,data=read(name)){
  assets['/'+name]={type,base64:data.toString('base64'),etag:'"'+digest(data)+'"',mutable:true}
 }
 add('manifest.webmanifest','application/manifest+json')
 for(const n of [192,512])add('icon-'+n+'.png','image/png')
 const sw=read('sw.js').toString()
 add('sw.js','text/javascript',Buffer.from(sw.replace('VERSION',digest(page+JSON.stringify(assets)+sw)).replace('ASSETS',JSON.stringify(Object.keys(assets)))))
 return {page,assets,pageTag:'W/"'+digest(page)+'"'}
}
module.exports={pack,digest}
