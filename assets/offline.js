const CACHE='spendwise-shell-__SPENDWISE_BUILD__'
const SHELL='/app'
const ASSETS=[SHELL,'/manifest.webmanifest','/icon-180.png','/icon-192.png','/icon-512.png']
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)))
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('spendwise-shell-')&&key!==CACHE)await caches.delete(key)
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url)
 if(request.method!=='GET'||url.origin!==self.location.origin)return
 if(request.mode==='navigate'&&(url.pathname==='/'||url.pathname===SHELL)){
  event.respondWith(fetch(request).catch(async()=>await caches.match(SHELL,{cacheName:CACHE})||Response.error()))
  return
 }
 if(ASSETS.includes(url.pathname)&&url.pathname!==SHELL){
  event.respondWith(caches.match(url.pathname,{cacheName:CACHE}).then(cached=>cached||fetch(request)))
 }
})
