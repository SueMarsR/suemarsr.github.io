// The build binds the worker to one complete set of static files.
const prefix = 'volleyflow-shell-'
const cacheName = prefix + '19b81fbd77671960ee7df68ed060fcbd79a120dedc2b0f06582e96e7b88b7e26'
const root = self.registration.scope
const files = ['./', 'manifest.webmanifest', 'icon-256.png', 'icon-512.png']
const urls = files.map(path => new URL(path, root).href)

async function precache() {
  // Check the build marker so an auth page or a mixed deployment cannot
  // replace a working offline copy. Store nothing until all requests succeed.
  const responses = await Promise.all(urls.map(async (url, index) => {
    const response = await fetch(url, {cache:'no-store', redirect:'error'})
    if (!response.ok) throw new Error('Missing ' + files[index])
    if (index === 0 && !(await response.clone().text()).includes('content="19b81fbd77671960ee7df68ed060fcbd79a120dedc2b0f06582e96e7b88b7e26"'))
      throw new Error('Unexpected app version')
    return response
  }))
  const cache = await caches.open(cacheName)
  await Promise.all(responses.map((response, i) => cache.put(urls[i], response)))
}

self.addEventListener('install', event => event.waitUntil((async () => {
  await precache()
  // The open editor is self-contained. Switch future loads without reloading
  // the current tab or interrupting an export.
  await self.skipWaiting()
})()))

self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim()
  const names = await caches.keys()
  await Promise.all(names.filter(key => key.startsWith(prefix) && key !== cacheName)
    .map(key => caches.delete(key)))
})()))

// A browser can evict site storage while the worker is still registered.
self.addEventListener('message', event => {
  const revision = event.data === 'check-revision'
  if ((!revision && event.data !== 'check-offline') || !event.ports[0]) return
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(cacheName)
      const keys = await cache.keys()
      if (!urls.every(url => keys.some(request => request.url === url))) await precache()
      // Older open editors still expect a boolean.
      event.ports[0].postMessage(revision ? '19b81fbd77671960ee7df68ed060fcbd79a120dedc2b0f06582e96e7b88b7e26' : true)
    } catch {
      event.ports[0].postMessage(false)
    }
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  url.hash = ''
  // Explicit online recovery path. If the network drops, keep working offline.
  if (url.href === root + 'latest.html' && request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, {cache:'no-store'})
        if (response.ok) return response
      } catch {}
      return (await caches.open(cacheName)).match(root, {ignoreVary:true})
    })())
    return
  }
  const key = url.href === root + 'index.html' ? root : url.href
  if (!urls.includes(key)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const hit = await cache.match(key, {ignoreVary:true})
    if (hit) return hit
    return fetch(request)
  })())
})
