// The owl works offline: everything is cached on install; after that the cache answers.
// v59: a new version comes only as a whole — a new sw.js caches all its files at once and takes over on the next launch.
// (Before, each file was refreshed in the background one by one, and a launch could mix an old styles.css with a new page.)
const CACHE='sova-v59-dacc6aa2';
const FILES=["./", "index.html", "styles.css", "app.js", "fonts.css", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "fonts/caveat-cyrillic-600-normal.woff2", "fonts/caveat-cyrillic-700-normal.woff2", "fonts/caveat-latin-600-normal.woff2", "fonts/caveat-latin-700-normal.woff2", "fonts/lora-cyrillic-600-normal.woff2", "fonts/lora-cyrillic-700-normal.woff2", "fonts/lora-latin-600-normal.woff2", "fonts/lora-latin-700-normal.woff2", "fonts/nunito-cyrillic-400-normal.woff2", "fonts/nunito-cyrillic-600-normal.woff2", "fonts/nunito-cyrillic-700-normal.woff2", "fonts/nunito-cyrillic-800-normal.woff2", "fonts/nunito-latin-400-normal.woff2", "fonts/nunito-latin-600-normal.woff2", "fonts/nunito-latin-700-normal.woff2", "fonts/nunito-latin-800-normal.woff2"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  const key=r.mode==='navigate'?'index.html':r;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(key,{ignoreSearch:true});
    if(hit)return hit;
    return fetch(r).then(res=>{if(res.ok)c.put(key,res.clone());return res});
  }));
});
