const CACHE='spendwise-shell-__SPENDWISE_BUILD__'
const SHELL='/app'
const PAGES=[SHELL,'/workbench','/spendwise/money','/spendwise/plan']
const STATIC=['/manifest.webmanifest','/icon-180.png','/icon-192.png','/icon-512.png']
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...PAGES,...STATIC])))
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
 if(request.mode==='navigate'&&(url.pathname==='/'||PAGES.includes(url.pathname))){
  const path=url.pathname==='/'?SHELL:url.pathname
  event.respondWith(fetch(request).catch(async()=>await caches.match(path,{cacheName:CACHE})||Response.error()))
  return
 }
 if(STATIC.includes(url.pathname)){
  event.respondWith(caches.match(url.pathname,{cacheName:CACHE}).then(cached=>cached||fetch(request)))
 }
})
