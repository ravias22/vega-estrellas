'use strict';
// Scope = alba only. Atomically caches one version before replacing the old cache.
const CACHE='alba-jardin-magico-v4-20261221b';
const FILES=['./','./index.html','./style.css?v=4.1','./expansion.css?v=4.1','./datos.js?v=4.1','./dibujos.js?v=4.1','./expansion.js?v=4.1','./game.js?v=4.1','./manifest.webmanifest','./favicon.ico','./assets/jardin.webp','./assets/prado.webp','./assets/luna.webp','./assets/nilo.webp','./assets/objetos.webp','./assets/animales-3d.webp','./assets/juguetes-3d.webp','./assets/casas-3d.webp','./assets/nilo-poses.webp','./assets/icono-180.png','./assets/icono-192.png','./assets/icono-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('alba-jardin-magico-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const u=new URL(event.request.url),scope=new URL(self.registration.scope);
  if(event.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
  if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).catch(()=>caches.match('./index.html')));return}
  event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
});
