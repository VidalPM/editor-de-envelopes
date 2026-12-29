/* App KAH FERREIRA CASEIRINHOS: abre sem internet; com internet, busca sempre a versão nova.
   Vale só para esta pasta e só mexe no cache com nome "kah-". */
const C="kah-caseirinhos-v1";
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.add("./")));self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("kah-")&&x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener("fetch",e=>{if(e.request.mode!=="navigate")return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok){const x=r.clone();e.waitUntil(caches.open(C).then(c=>c.put("./",x)));}return r;}).catch(()=>caches.open(C).then(c=>c.match("./"))));});
