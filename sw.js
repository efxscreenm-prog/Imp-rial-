/* Service worker : fonctionnement hors ligne et mises à jour. Placez ce fichier à côté de index.html dans le dépôt GitHub. */
const PREFIX='efx-cave-',CACHE=PREFIX+'1',API=/\.supabase\.co\//;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./'])).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
/* Ouverture instantanée depuis le cache (utile sur réseau lent), puis mise à jour du cache en arrière-plan. */
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||API.test(r.url)||!/^https?:/.test(r.url))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE),hit=await c.match(r,{ignoreSearch:r.mode==='navigate'});
  const net=fetch(r).then(x=>{if(x&&(x.ok||x.type==='opaque'))c.put(r,x.clone());return x}).catch(()=>null);
  if(hit){e.waitUntil(net);return hit}
  const x=await net;return x||(r.mode==='navigate'?await c.match('./'):null)||Response.error()})())});
self.addEventListener('message',e=>{const d=e.data||{};
 if(d.t==='WARM')e.waitUntil((async()=>{const c=await caches.open(CACHE);await Promise.all((d.urls||[]).map(async u=>{try{if(await c.match(u))return;let x=await fetch(u).catch(()=>fetch(u,{mode:'no-cors'}));if(x&&(x.ok||x.type==='opaque'))await c.put(u,x)}catch(_){}}))})());
 if(d.t==='REFRESH')e.waitUntil((async()=>{const p=e.ports[0];try{const c=await caches.open(CACHE),old=await c.match(d.url),a=old?await old.clone().text():null;
  const x=await fetch(d.url,{cache:'reload'});if(!x.ok)throw new Error('serveur injoignable ('+x.status+')');const b=await x.clone().text();await c.put(d.url,x.clone());
  for(const k of await c.keys()){const u=k.url;if(u.startsWith(self.location.origin)&&u!==d.url&&!/sw\.js$/.test(u)){try{const y=await fetch(u,{cache:'reload'});if(y.ok)await c.put(u,y)}catch(_){}}}
  p&&p.postMessage({ok:true,changed:a!==b,lm:x.headers.get('last-modified')||''})}catch(x){p&&p.postMessage({ok:false,error:String(x.message||x)})}})())});
