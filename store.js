const remote=document.documentElement.dataset.cloud==='1';
const dbKey='mayak.course.v2.'+(remote?'private':'local');
const num=(n,a,b,d=a)=>Number.isInteger(n)&&n>=a&&n<=b?n:d;
const bit=x=>num(x,0,1,null);
const reduceArr=(v,f,l=8)=>Array.isArray(v)?v.slice(0,l).map(f):[];
function clean(id,o){
 if(!o||typeof o!=='object')return null;
 const a=id===1?empty():fresh();
 if(id===1){
   a.page=num(o.page,1,13);a.pred=bit(o.pred);a.move=bit(o.move);a.fine=num(o.fine,0,4);a.examined=num(o.examined,0,3);
   a.chosen=reduceArr(o.chosen,i=>num(i,0,3),4);
   for(const k of skills.flatMap(x=>x[1])){
     if(o.answer?.[k]===true||[0,1,2].includes(o.answer?.[k]))a.answer[k]=o.answer[k];
     if(o.tries?.[k])a.tries[k]=num(o.tries[k],1,1000000);
   }
   if(a.page>=5&&(a.move===null||a.pred===null))return null;
 }else{
   a.page=num(o.page,0,7);a.h=reduceArr(o.h,x=>[num(x?.[0],0,1),num(x?.[1],0,1)],5);
   a.pred=bit(o.pred);a.p=num(o.p,0,100,50);
   a.pick=reduceArr(o.pick,i=>num(i,0,3),4);a.tries=reduceArr(o.tries,i=>num(i,0,1000000));
   a.a=reduceArr(o.a,i=>i===true);a.lab=num(o.lab,-8,100,null);
   a.design=reduceArr(o.design,v=>num(v,-10,10,null));
   a.flip=num(o.flip,0,3);a.saved=o.saved===true;
   if(a.page>=3&&!a.h.length)return null;
 }
 return a;
}
function decode(x){
 const r={};
 if(x?.format!=='mayak-2')return r;
 for(let id=1;id<=31;id++){
   const m=x.days?.[id],data=clean(id,m?.data);
   if(!data)continue;
   r[id]={data,time:num(m.time,1,Date.now()+86400000,1),best:num(m.best,-1,8,-1),runs:num(m.runs,0,100000),prev:bit(m.prev)};
 }
 return r;
}
let records={},restoring=false,day=0,state=fresh(),statusText='',busy=false,dirty=false,again=false,waiter,version=0;
function readDB(){try{return decode(JSON.parse(localStorage.getItem(dbKey)))}catch{storageOK=false;return {}}}
records=readDB();
function serialize(d){
 // Canonicalise partially answered checklists before comparing two devices.
 const raw=JSON.stringify({format:'mayak-2',days:d});
 return JSON.stringify({format:'mayak-2',days:decode(JSON.parse(raw))});
}
function storeLocal(){try{localStorage.setItem(dbKey,serialize(records))}catch{storageOK=false}}
const complete=(n,x)=>x?.page===(n===1?13:7);
const firsts=(n,x)=>n===1?skills.flatMap(k=>k[1]).filter(k=>x.tries[k]===1).length:[0,1,2,3,4].filter(i=>x.tries[i]===1).length;
const solved=n=>records[n]?.best>=0;
const doneCount=()=>issues.filter(c=>solved(c.id)).length;
function lastDay(){
 const k=issues.filter(c=>records[c.id]).sort((a,b)=>records[b.id].time-records[a.id].time)[0]?.id;
 if(k&&!complete(k,records[k].data))return k;
 return issues.find(x=>!solved(x.id))?.id||30;
}
function record(n,x){
 const before=records[n],now=Date.now(),finished=complete(n,x);
 let best=before?.best??-1,runs=before?.runs||0;
 if(finished){best=Math.max(best,firsts(n,x));if(!complete(n,before?.data))runs++}
 const recent=before?.data,move=v=>n===1?v?.move:v?.h?.[0]?.[0];
 const prev=complete(n,recent)&&!finished?move(recent):before?.prev??null;
 records[n]={data:structuredClone(x),time:Math.max(now,(before?.time||0)+1),best,runs,prev};
 storeLocal();if(remote){dirty=true;setStatus('Сохраняю…');clearTimeout(waiter);waiter=setTimeout(sync,240)}
}
function storageLabel(){
 if(remote)return 'Синхронизация по учётной записи ChatGPT. '+(statusText||'Подключение…')+' При работе над одним делом на двух устройствах сохраняется последняя правка. Перед переходом дождись подтверждения.';
 return storageOK?'Результаты хранятся в этом браузере. Для другого устройства сохрани копию в «Журнале» и загрузи её там.':'Хранилище браузера недоступно. Сохрани копию перед выходом.';
}
function setStatus(t){statusText=t;byId('sync').textContent=t;const v=byId('statusLine');if(v)v.textContent=storageLabel()}
function merge(incoming){
 let changed=false;
 for(const [k,v] of Object.entries(incoming)){
   const old=records[k];
   if(!old||v.time>old.time){
     records[k]={...v,best:Math.max(v.best,old?.best??-1),runs:Math.max(v.runs,old?.runs||0)};
     changed=true;
   }else if(v.best>old.best){old.best=v.best;changed=true}
 }
 if(changed)storeLocal();return changed;
}
async function sync(){
 if(!remote)return;
 if(busy){again=true;return}
 busy=true;
 try{
  for(let i=0;i<4;i++){
    const r=await fetch('./progress',{cache:'no-store',signal:AbortSignal.timeout(9000)});
    if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error();
    const raw=await r.json();version=raw.version;
    const saved=decode(raw.payload);
    const prev=records[day]?.time;
    if(merge(saved)&&(!day||prev!==records[day]?.time))route(false);
    const data=serialize(records);
    if(data===serialize(saved)){dirty=false;break}
    dirty=true;
    const res=await fetch('./progress',{method:'PUT',headers:{'Content-Type':'application/json','If-Match':String(version)},body:data,keepalive:true,signal:AbortSignal.timeout(9000)});
    if(res.status===409)continue;
    if(!res.ok||!res.headers.get('content-type')?.includes('application/json'))throw Error();
    const json=await res.json();if(json.version!==version+1)throw Error();
    if(data===serialize(records)){dirty=false;break}
  }
  setStatus(dirty?'Ожидает синхронизации':'Синхронизировано');
 }catch{setStatus(storageOK?'Сохранено в браузере · нет связи':'Нет связи · сохрани копию')}
 finally{busy=false;if(again){again=false;setTimeout(sync,400)}}
}
addEventListener('storage',e=>{if(e.key===dbKey&&merge(readDB()))route(false)});
if(remote){
 addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden||dirty)sync()});
 setInterval(()=>{if(!document.hidden)sync()},40000);
}
function download(){
 const url=URL.createObjectURL(new Blob([serialize(records)],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download='mayak-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
async function upload(file){
 if(!file)return;
 try{
  if(file.size>100000)throw Error();
  const incoming=decode(JSON.parse(await file.text()));
  if(!Object.keys(incoming).length)throw Error();
  const changed=merge(incoming);modal.close();route(false);toast(changed?'Новые результаты добавлены':'Здесь уже есть эти или более новые результаты');if(remote)sync();
 }catch{dialog('Не удалось прочитать файл',par('Выбери JSON, сохранённый из журнала «Рижских дел». Текущие результаты сохранены.')+line(action('Вернуться','close')))}
}

