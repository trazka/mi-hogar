const root=self.registration.scope
const assets=['','family.js','manifest.webmanifest','hogar-check.png','small.png','icon.png'].map(path=>root+path)
const meta='mi-hogar-control'
const pointer=root+'active-cache'
async function current(){
 const saved=await (await caches.open(meta)).match(pointer)
 if(saved)return saved.text()
 for(const v of [20,19,18,17,16,15,14,13,12,11])if(await caches.has('mi-hogar-v'+v))return 'mi-hogar-v'+v
 return 'mi-hogar-v20'
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(await current())
 if(!await cache.match(root))await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).searchParams.has('release'))return
 const path=event.request.url.split('?')[0]
 const key=path===root+'index.html'?root:path
 if(!assets.includes(key))return
 event.respondWith((async()=>{
  const cache=await caches.open(await current())
  return (await cache.match(key))||fetch(event.request)
 })())
})
