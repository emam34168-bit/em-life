/* EM Life service worker — offline-first shell.
   Works at a domain root and under a sub-path (GitHub Pages project sites):
   every URL is resolved against the scope this file was served from. */
const CACHE = 'em-life-v2'
const SCOPE = self.registration.scope
const abs = (path) => new URL(path, SCOPE).href
const CORE = [abs('./'), abs('index.html'), abs('manifest.webmanifest')]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(abs('index.html')).then((r) => r || caches.match(abs('./')))),
    )
    return
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached
      return fetch(request).then((response) => {
        const cacheable = /\/(assets|fonts|icons)\//.test(url.pathname)
        if (response.ok && cacheable) {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      }).catch(() => cached)
    }),
  )
})
