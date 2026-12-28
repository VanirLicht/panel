/* Service worker del panel: la página siempre se pide nueva (red primero) y, sin internet, se usa la guardada.
   Solo guarda archivos de este mismo sitio; la página publicada va cifrada.
   Si cambias los iconos o este archivo, sube el número de CACHE. */
const CACHE = 'panel-v4';
const BASE = ['./', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png', 'icono-maskable-512.png', 'apple-touch-icon.png'];
const RAIZ = new URL('./', self.location).pathname, FIJOS = new Set(BASE.slice(1).map(f => RAIZ + f));
const guardar = (clave, res) => { const copia = res.clone(); return caches.open(CACHE).then(c => c.put(clave, copia)).catch(() => {}); };
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('panel-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(RAIZ)) return;
  if (u.pathname === RAIZ || u.pathname === RAIZ + 'index.html') {
    /* «no-cache» pregunta siempre al servidor: GitHub Pages deja guardada la página 10 minutos y se veía la versión anterior */
    e.respondWith(fetch(u.href, { cache: 'no-cache' }).then(res => { if (res.ok) e.waitUntil(guardar('./', res)); return res; }).catch(() => caches.match('./').then(m => m || Response.error())));
    return;
  }
  if (FIJOS.has(u.pathname)) { e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r).then(res => { if (res.ok) e.waitUntil(guardar(r, res)); return res; }))); return; }
  /* lo demás (código al probar en local, portafolio): red primero, copia guardada solo si no hay internet */
  e.respondWith(fetch(r).then(res => { if (res.ok && res.status === 200) e.waitUntil(guardar(r, res)); return res; }).catch(() => caches.match(r).then(m => m || Response.error())));
});
