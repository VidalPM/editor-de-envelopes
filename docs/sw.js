/* abre sem internet; com internet, busca sempre a versão nova */
const C="editor-envelopes-bcd52cb845",A=["./","./manifest.webmanifest","./icone-192.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)));self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("editor-envelopes-")&&x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin) return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const x=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request.mode==="navigate"?"./":e.request,x)));}return r;}).catch(()=>caches.match(e.request.mode==="navigate"?"./":e.request)));});
