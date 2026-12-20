const version='lakshmi-3.3.2', cacheName=version+'-spacing1', files=['./','index.html','style.css','app.js','config.js','engine.js','ops.js','finance.js','planning.js','backup.js','export.js','cloud.js','signin.js','controls.js','sandbox.js','navigation.js','manifest.webmanifest','favicon.ico','icon-192.png','icon-512.png']
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('lakshmi-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(u.href.startsWith(self.registration.scope)&&e.request.method==='GET')
 e.respondWith(caches.open(cacheName).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))
}
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(url.origin==='https://www.gstatic.com'&&url.pathname.startsWith('/firebasejs/10.14.1/')&&e.request.method==='GET')
 e.respondWith(caches.open(cacheName).then(async cache=>{
 const hit=await cache.match(e.request)
 if(hit)return hit
 const response=await fetch(e.request)
 if(response.ok)await cache.put(e.request,response.clone())
 return response
 }))
})
