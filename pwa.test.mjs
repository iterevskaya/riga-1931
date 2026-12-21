import {test} from 'node:test';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const get=name=>read(new URL(name,import.meta.url));
const release=get('index.html').toString().match(/data-release="([0-9a-f]{16})"/)[1];
const manifest=JSON.parse(get('manifest.webmanifest'));
test('Standalone launch, PNGs, local manifest, safe paths',()=>{
  assert.equal(manifest.display,'standalone');
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.id,'./');
  assert.equal(manifest.start_url,'./');
  assert.match(get('index.html').toString(),/rel="manifest" href="\.\/manifest.webmanifest"/);
  assert.match(get('index.html').toString(),/rel="apple-touch-icon".*apple-touch-icon.png/);
  assert.ok(manifest.icons.some(a=>a.purpose==='maskable'));
  for(const size of [192,512])assert.ok(manifest.icons.some(i=>i.purpose==='any'&&i.sizes===size+'x'+size));
  for(const img of [...manifest.icons,{src:'apple-touch-icon.png',sizes:'180x180'}]){
    const f=get(img.src);
    assert.equal(f.toString('hex',0,8),'89504e470d0a1a0a');
    assert.equal(f.readUInt32BE(16)+'x'+f.readUInt32BE(20),img.sizes);
  }
});
function emulate(path,wrongBuild=false){
  const events={}, scope='https://course.example'+path, saved=new Map(), buckets=new Set(['other','mayak-pwa:'+path+':old']);
  const cache={put:async(k,v)=>saved.set(k,v),keys:async()=>[...saved.keys()].map(url=>({url}))};
  const caches={open:async id=>{buckets.add(id);return cache},delete:async id=>buckets.delete(id),keys:async()=>[...buckets],match:async id=>saved.get(id)?.clone()};
  let online=true,activated=false,claimed=false;
  async function fetch(url){
    if(!online)throw TypeError('Offline');
    if(typeof url==='object')return new Response('Sign in',{status:401});
    assert.ok(url.startsWith(scope));
    const name=url.slice(scope.length);
    const response=new Response(wrongBuild&&name==='index.html'?'Login':get(name),{headers:{'content-type':name.endsWith('.html')?'text/html':name.endsWith('.png')?'image/png':'application/manifest+json'}});
    Object.defineProperty(response,'url',{value:url});
    return response;
  }
  const self={registration:{scope},clients:{claim(){claimed=true}},skipWaiting(){activated=true},addEventListener:(k,v)=>events[k]=v};
  runInNewContext(get('sw.js').toString(),{URL,self,caches,fetch});
  function dispatch(type,options={}){
    let result=null;
    events[type]({...options,waitUntil:p=>result=p,respondWith:p=>result=p});
    return result;
  }
  return {scope,saved,buckets,dispatch,offline(){online=false},active:()=>activated&&claimed,visit:(path='',mode='navigate',method='GET')=>dispatch('fetch',{request:{url:new URL(path,scope).href,method,mode}})};
}
for(const path of ['/riga-1931/','/'])test('Offline routes and journal isolation at '+path,async()=>{
  const sw=emulate(path);
  await sw.dispatch('install');await sw.dispatch('activate');
  assert.ok(sw.active());
  assert.equal(sw.saved.size,6);
  assert.ok(sw.buckets.has('other'));assert.ok(!sw.buckets.has('mayak-pwa:'+path+':old'));
  let answer;
  await sw.dispatch('message',{data:'MAYAK_READY',ports:[{postMessage:m=>answer=m}]});
  assert.equal(answer.ready,true);assert.equal(answer.release,release);
  if(path==='/')assert.equal((await sw.visit()).status,401);
  sw.offline();
  for(const link of ['', 'index.html','#day-1','#day-29','#day-30','#journal','#map']){
    const result=await sw.visit(link);
    assert.equal(result.status,200);
    assert.ok((await result.text()).includes('Последнее заседание'));
  }
  for(const asset of [...manifest.icons.map(i=>i.src),'manifest.webmanifest','apple-touch-icon.png'])assert.ok((await sw.visit(asset,'cors')).ok);
  for(const x of ['progress','auth','?code=example','../something','https://other.example/'])assert.equal(sw.visit(x),null);
  assert.equal(sw.visit('progress','cors','PUT'),null);
});
test('Stale CDN responses and sign-in pages must never replace a working offline copy',async()=>{
  const sw=emulate('/riga-1931/',true);
  await assert.rejects(sw.dispatch('install'),/Wrong course version/);assert.equal(sw.saved.size,0);
  assert.ok(sw.buckets.has('mayak-pwa:/riga-1931/:old'));
});
test('Platform instructions, standalone suppression and native install prompt',async()=>{
  const mock=(ua,installed=false)=>{
    const hooks={};let html='';
    const env={location:{protocol:'https:'},navigator:{userAgent:ua,platform:ua,standalone:installed},matchMedia:()=>({matches:false}),addEventListener:(k,f)=>hooks[k]=f,document:{querySelectorAll:()=>[]},records:{},remote:false,dialog:(t,s)=>html=s,line:x=>x,action:x=>x};
    const app=runInNewContext(get('pwa.js').toString()+'\nMayakInstall',env);
    return {app,hooks,content:()=>html};
  };
  const iphone=mock('iPhone');
  await iphone.app.install();assert.match(iphone.content(),/На экран «Домой»/);
  assert.equal(mock('iPhone',true).app.button(),'');
  const pc=mock('Chrome');let prompts=0;assert.match(pc.app.button(),/Установить/);
  pc.hooks.beforeinstallprompt({preventDefault(){},prompt:async()=>prompts++,userChoice:Promise.resolve({outcome:'accepted'})});
  await pc.app.install();assert.equal(prompts,1);assert.equal(pc.app.button(),'');
});
