/* Release manifest is injected from the actual build output. */
const release = self.EM_LIFE_RELEASE
const scope = new URL(self.registration.scope)
const urlFor = path => new URL(path, scope).href
const prefix = 'em-life-shell:' + scope.pathname + ':'
const cacheName = prefix + release.id
const files = new Set(release.files.map(urlFor))

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    await cache.addAll([...files].map(url => new Request(url, { cache: 'reload' })))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(name =>
      (name.startsWith(prefix) && name !== cacheName) ||
      (scope.pathname === '/em-life/' && name === 'em-life-v2'))
    await Promise.all(old.map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return
  if (url.href === urlFor('version.json')) return
  if (request.mode === 'navigate' && [scope.pathname, new URL('index.html', scope).pathname].includes(url.pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-cache' })
        if (response.ok) return response
      } catch { /* use the complete last installed release */ }
      return (await (await caches.open(cacheName)).match(urlFor('index.html'))) || Response.error()
    })())
    return
  }
  if (!files.has(url.href)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    return (await cache.match(request)) || fetch(request)
  })())
})
