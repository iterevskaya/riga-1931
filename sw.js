'use strict';
// Cache only the self-contained course and its install assets. Never intercept journal API calls.
const RELEASE='2828cfd4270282eb';
const BASE=new URL(self.registration.scope);
const PREFIX='mayak-pwa:'+BASE.pathname+':';
const CACHE=PREFIX+RELEASE;
const ROOT=BASE.href;
const urlFor=name=>new URL(name,BASE).href;
const shell=urlFor('index.html');
const resources=['manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable.png'].map(urlFor);
const wanted=[shell,...resources];

async function prepare(){
  const cache=await caches.open(CACHE);
  async function save(url){
    const res=await fetch(url,{cache:'reload',credentials:'same-origin',redirect:'error'});
    if(!res.ok || res.redirected || res.url!==url)throw Error('Unexpected response');
    const mime=res.headers.get('content-type')||'';
    if(url===shell){
      if(!mime.startsWith('text/html')||!(await res.clone().text()).includes('data-release="'+RELEASE+'"'))throw Error('Wrong course version');
    }else if(url.endsWith('.png')){
      if(!mime.startsWith('image/png'))throw Error('Missing icon');
    }else if((await res.clone().json()).display!=='standalone')throw Error('Invalid manifest');
    // Consume this response immediately so pending downloads can use the network slots.
    await cache.put(url,res);
  }
  await save(shell);
  await Promise.all(resources.map(save));
  await self.skipWaiting();
}
self.addEventListener('install',event=>event.waitUntil(prepare()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{
  if(event.data!=='MAYAK_READY'||!event.ports[0])return;
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const all=new Set((await cache.keys()).map(req=>req.url));
    event.ports[0].postMessage({release:RELEASE,ready:wanted.every(u=>all.has(u))});
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==BASE.origin)return;
  const plain=url.origin+url.pathname;
  const nav=request.mode==='navigate' && (plain===ROOT || plain===shell);
  if(!nav && !resources.includes(url.href))return;
  // Leave sign-in callbacks and other parameterised navigations to the server.
  if(url.search)return;
  event.respondWith((async()=>{
    const key=nav?shell:url.href;
    const fallback=async()=>{
      const hit=await caches.match(key,{cacheName:CACHE,ignoreVary:true});
      if(hit)return hit;
      return fetch(request);
    };
    if(nav && BASE.pathname==='/'){
      // Respect any authentication response from the private host while online.
      try{return await fetch(request)}catch{return fallback()}
    }
    return fallback();
  })());
});
