// Service worker: the app opens offline, covers are kept once seen.
const APP = 'vinyl-app-v1'
const COVERS = 'vinyl-covers-v1'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png'])))
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => ![APP, COVERS].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  // Album art: cache first, it never changes.
  if (url.hostname === 'i.discogs.com') {
    e.respondWith(
      caches.open(COVERS).then(async (c) => {
        const hit = await c.match(req)
        if (hit) return hit
        const res = await fetch(req)
        if (res.ok || res.type === 'opaque') c.put(req, res.clone())
        return res
      }),
    )
    return
  }

  if (url.origin !== location.origin) return // Discogs API is cached by the app itself

  // Pages: network first so updates arrive, fall back to the cached shell offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          caches.open(APP).then((c) => c.put('/', res.clone()))
          return res
        })
        .catch(() => caches.match('/')),
    )
    return
  }

  // Built assets have hashed names: cache first.
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) caches.open(APP).then((c) => c.put(req, res.clone()))
          return res
        }),
    ),
  )
})
