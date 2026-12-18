const cacheName='sac-den-shell-VERSION'
const files=ASSETS
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(['/',...files].map(path=>new Request(path,{cache:'reload'})))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('sac-den-shell-')&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url)
 if(req.method!=='GET'||u.origin!==self.location.origin)return
 if(u.pathname==='/'&&req.mode==='navigate'){
  event.respondWith(fetch(req).catch(()=>caches.match('/',{cacheName})))
 }else if(!u.search&&files.includes(u.pathname)){
  event.respondWith(caches.match(req,{cacheName}).then(hit=>hit||fetch(req)))
 }
})
