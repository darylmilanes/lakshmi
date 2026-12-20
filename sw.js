const version='lakshmi-1.0', files=['./','index.html','style.css','app.js','config.js','engine.js','cloud.js','manifest.webmanifest','favicon.ico','icon-192.png','icon-512.png']
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('lakshmi-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(u.href.startsWith(self.registration.scope)&&e.request.method==='GET')
 e.respondWith(caches.open(version).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))
}
