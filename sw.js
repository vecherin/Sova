// The owl works offline: everything is cached on install; after that the cache answers.
// v59: a new version comes only as a whole — a new sw.js caches all its files at once and takes over on the next launch.
// (Before, each file was refreshed in the background one by one, and a launch could mix an old styles.css with a new page.)
const CACHE='sova-v62.11-5c1ac0af';
const FILES=["./", "index.html", "styles.css", "app.js", "fonts.css", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "Sova-kamin.mp3", "fonts/caveat-cyrillic-600-normal.woff2", "fonts/caveat-cyrillic-700-normal.woff2", "fonts/caveat-latin-600-normal.woff2", "fonts/caveat-latin-700-normal.woff2", "fonts/lora-cyrillic-600-normal.woff2", "fonts/lora-cyrillic-700-normal.woff2", "fonts/lora-latin-600-normal.woff2", "fonts/lora-latin-700-normal.woff2", "fonts/nunito-cyrillic-400-normal.woff2", "fonts/nunito-cyrillic-600-normal.woff2", "fonts/nunito-cyrillic-700-normal.woff2", "fonts/nunito-cyrillic-800-normal.woff2", "fonts/nunito-latin-400-normal.woff2", "fonts/nunito-latin-600-normal.woff2", "fonts/nunito-latin-700-normal.woff2", "fonts/nunito-latin-800-normal.woff2"];
// v59.2: the files are fetched past the browser's HTTP cache (GitHub Pages lets it keep them 10 minutes) —
// otherwise a new version could be cached with the old app.js and stay so until the next one
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  const key=r.mode==='navigate'?'index.html':r;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(key,{ignoreSearch:true});
    // Safari can request the cached MP3 in byte ranges, including offline.
    // Keep the entire asset in the cache (never cache a partial 206 response).
    const range=r.headers.get('Range');
    if(range&&new URL(r.url).pathname.endsWith('/Sova-kamin.mp3')){
      if(!hit)return fetch(r);
      const bytes=await hit.arrayBuffer(),n=bytes.byteLength,m=/^bytes=(\d*)-(\d*)$/.exec(range);
      if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
      const start=m[1]?Number(m[1]):Math.max(0,n-Number(m[2]));
      const end=m[1]&&m[2]?Math.min(n-1,Number(m[2])):n-1;
      if(start>=n||start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
      return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+n,'Accept-Ranges':'bytes'}});
    }
    if(hit)return hit;
    return fetch(r).then(res=>{if(res.ok&&res.status!==206)c.put(key,res.clone());return res});
  }));
});
