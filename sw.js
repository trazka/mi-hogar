const root = self.registration.scope
const nameKey = 'mi-hogar-v10'
const assets = ['','family.js','manifest.webmanifest','hogar-check.png','small.png','icon.png'].map(path=>root+path)
self.addEventListener('install', event => event.waitUntil((async()=>{
  const cache = await caches.open(nameKey)
  await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return
  const path=event.request.url.split('?')[0]
  const key=path===root+'index.html'?root:path
  if(!assets.includes(key))return
  const cached=caches.open(nameKey).then(cache=>cache.match(key))
  const refresh=fetch(event.request).then(async response=>{
    if(response.ok && !response.redirected){
      const copy=response.clone()
      try{await (await caches.open(nameKey)).put(key,copy)}catch{}
    }
    return response
  })
  event.waitUntil(refresh.then(()=>{},()=>{}))
  event.respondWith(cached.then(hit=>hit||refresh,()=>refresh))
})
