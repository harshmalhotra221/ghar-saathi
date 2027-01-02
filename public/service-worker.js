const CACHE_NAME = 'ghar-saathi-static-v2'
const SCOPE_URL = new URL('./', self.registration.scope)
const ASSETS_PATH = new URL('assets/', SCOPE_URL).pathname
const ICON_PATH = new URL('ghar-saathi.svg', SCOPE_URL).pathname

function isStaticAppAsset(url) {
  return url.origin === self.location.origin
    && (url.pathname.startsWith(ASSETS_PATH) || url.pathname === ICON_PATH)
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    const shell = await fetch(SCOPE_URL.href, { cache: 'reload' })
    if (!shell.ok) throw new Error('Could not cache the app shell')

    const html = await shell.clone().text()
    await cache.put(SCOPE_URL.href, shell)
    const assets = [...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)]
      .map((match) => new URL(match[1], SCOPE_URL))
      .filter(isStaticAppAsset)
      .map((url) => url.href)
    await cache.addAll([...new Set(assets)])
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names
      .filter((name) => name.startsWith('ghar-saathi-static-') && name !== CACHE_NAME)
      .map((name) => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  const isAppShell = request.mode === 'navigate' && url.pathname === SCOPE_URL.pathname
  if (!isAppShell && !isStaticAppAsset(url)) return

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME)
    const cacheKey = isAppShell ? SCOPE_URL.href : request
    const cached = await cache.match(cacheKey, { ignoreVary: true })
    if (cached) return cached

    const response = await fetch(request)
    if (response.ok) await cache.put(cacheKey, response.clone())
    return response
  })())
})
