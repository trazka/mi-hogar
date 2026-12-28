const homeURL = new URL('./', self.location.href).href
const cacheName = 'mi-hogar-v1'
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.add(new Request(homeURL, {cache:'reload'}))))
})
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate' || ![homeURL,homeURL+'index.html'].includes(event.request.url.split('?')[0])) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    try {
      const response = await fetch(event.request)
      if (response.ok) {
        try { await cache.put(homeURL, response.clone()) } catch {}
        return response
      }
      return (await cache.match(homeURL)) || response
    } catch {
      return (await cache.match(homeURL)) || Response.error()
    }
  })())
})
