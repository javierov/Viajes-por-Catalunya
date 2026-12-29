const CACHE="vc-viajes-v88",MAPA="vc-mapa",PIN="vc-pin";
const FILES=["./","./index.html","./motor.html","./maplibre-gl.js","./manifest.webmanifest","./icon-192.png","./icon-512.png","./apple-touch-icon.png","./datos.json"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>fetch(f,{cache:"reload"}).then(r=>r.ok&&c.put(f,r)).catch(()=>{})))));self.skipWaiting();});
// solo borra copias propias (las demás apps viven en el mismo sitio)
// en la app de Android (localhost) la web solo cambia al actualizar desde Play: al activarse una versión nueva se suelta la copia fija del viaje
self.addEventListener("activate",e=>{const app=self.location.hostname==="localhost";e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith("vc-")&&k!==CACHE&&k!==MAPA&&(app||k!==PIN))||k==="viajes-v1"||k==="viajes-v2").map(k=>caches.delete(k)))));self.clients.claim();});
const keyOf=u=>{const p=u.pathname;return p.endsWith("/")?"./index.html":"."+p.slice(p.lastIndexOf("/"))};
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  // mapa: el estilo y la lista de teselas, primero la red; teselas, letras e iconos, primero la copia (sirven sin señal)
  if(u.hostname==="tiles.openfreemap.org"||u.hostname.endsWith("tile.openstreetmap.org")){
    const fresh=/\/styles\/|\/planet$/.test(u.pathname);
    e.respondWith(caches.open(MAPA).then(c=>fresh?c.match(r).then(m=>{const red=fetch(r).then(n=>{if(n.ok)c.put(r,n.clone());return n});return m?Promise.race([red.catch(()=>m),new Promise(k=>setTimeout(()=>k(m),2500))]):red}):c.match(r).then(m=>m||fetch(r).then(n=>{if(n.ok)c.put(r,n.clone());return n}))));return}
  if(u.origin!==location.origin)return; // horarios en vivo: siempre de la red
  if(u.pathname.startsWith("/p1/"))return; // vídeos de la portada: los guarda la propia portada
  if(u.pathname.endsWith('.mp4')&&self.location.hostname==="localhost")return; // los vídeos ya van dentro de la app: no se guardan dos veces
  if(r.mode==="navigate"){
    const k=keyOf(u);
    // con un viaje en curso, se sirve la misma versión con la que empezó (no cambia a mitad de viaje)
    e.respondWith(pinned(k).then(pm=>pm||fetch(r,{cache:"no-cache"}).then(n=>{const cp=n.clone();if(n.ok)caches.open(CACHE).then(c=>c.put(k,cp));return n}).catch(()=>caches.match(k).then(m=>m||caches.match("./index.html")))));return}
  e.respondWith(fetch(r).then(n=>{const cp=n.clone();if(n.ok)caches.open(CACHE).then(c=>c.put(r,cp));return n}).catch(()=>caches.match(r)));
});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs){if(c.url.includes("Viajes-por-Catalunya")&&"focus" in c)return c.focus()}return self.clients.openWindow("./")}))});
// ---- versión fija durante un viaje en curso ----
const PIN_MAX=18*36e5;
function pinned(k){return caches.open(PIN).then(c=>c.match(k).then(m=>{if(!m)return null;const t=+m.headers.get("x-pinned-at")||0;if(Date.now()-t>PIN_MAX){c.delete(k);return null}return m}))}
self.addEventListener("message",e=>{const d=e.data||{};if(!("pin" in d))return;const k=d.key||"./index.html";
  e.waitUntil(caches.open(PIN).then(async pc=>{
    if(!d.pin)return Promise.all((await pc.keys()).map(q=>pc.delete(q)));
    if(await pc.match(k))return;
    const m=await caches.match(k,{cacheName:CACHE})||await caches.match(k);if(!m)return;
    const h=new Headers(m.headers);h.set("x-pinned-at",String(Date.now()));
    return pc.put(k,new Response(await m.blob(),{status:200,headers:h}))}))});
