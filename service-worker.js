const CACHE='energia-chiara-v48';
const CORE=['./','./index.html','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./vendors.js','./tariffs.js','./places.js','./arera_data.js','./arera_data.json'];
const OPTIONAL=['./manuale-energia-chiara.pdf'];

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.allSettled([...CORE,...OPTIONAL].map(url=>cache.add(url)));
})()));

self.addEventListener('activate',event=>event.waitUntil(
  caches.keys()
    .then(keys=>Promise.all(keys.filter(key=>key.startsWith('energia-chiara-')&&key!==CACHE).map(key=>caches.delete(key))))
    .then(()=>self.clients.claim())
));

self.addEventListener('message',event=>{
  if(event&&event.data&&event.data.type==='SKIP_WAITING')self.skipWaiting();
});

self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname==='/download')return;
  const cleanKey=url.origin+url.pathname;
  const isNav=request.mode==='navigate'&&!/\.(pdf|json|js|png|svg|webmanifest)$/i.test(url.pathname);
  const isDynamic=isNav||/\/(index\.html|tariffs\.js|vendors\.js|arera_data\.(js|json))$/i.test(url.pathname)||url.pathname.endsWith('/');
  if(isDynamic){
    event.respondWith(fetch(request).then(response=>{
      if(response&&response.ok){
        const copy=response.clone();
        caches.open(CACHE).then(cache=>cache.put(cleanKey,copy).catch(()=>{})).catch(()=>{});
      }
      return response;
    }).catch(()=>caches.match(cleanKey,{ignoreSearch:true}).then(r=>r||(isNav?caches.match('./index.html',{ignoreSearch:true}):new Response('Offline',{status:503})))));
    return;
  }
  event.respondWith(caches.match(cleanKey,{ignoreSearch:true}).then(cached=>cached||fetch(request).then(response=>{
    if(response&&response.ok){
      const copy=response.clone();
      caches.open(CACHE).then(cache=>cache.put(cleanKey,copy).catch(()=>{})).catch(()=>{});
    }
    return response;
  })));
});
