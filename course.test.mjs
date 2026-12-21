import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const page = readFileSync(new URL('./index.html',import.meta.url),'utf8');
const code = page.split('<script>')[1].split('</script>')[0];

function session(storage=new Map()){
  const listeners = {};
  const node=()=>({dataset:{},style:{setProperty(){}},addEventListener(){},setAttribute(){},getBoundingClientRect:()=>({bottom:120}),focus(){},scrollIntoView(){},querySelector(){return null},classList:{add(){},remove(){},toggle(){}},close(){}});
  const dom = new Map();
  const document={documentElement:node(),body:node(),addEventListener:(event,f)=>listeners[event]=f,getElementById(id){if(!dom.has(id))dom.set(id,node());return dom.get(id)}};
  const context={clearTimeout(){},setTimeout(){},document,location:{hash:''},window:{scrollTo(){},innerHeight:900},structuredClone,addEventListener(){},matchMedia:()=>({matches:false}),innerHeight:900,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},assert,click:(cmd,i)=>listeners.click({target:{closest:()=>({dataset:{do:cmd,i}})}})};
  runInNewContext(code,context);
  return src=>runInNewContext(src,context);
}

test('Payoffs, best responses, thresholds and hidden information',()=>{
 session()(`
 assert.equal(issues.length,30);
 assert.equal(cases.length,32);
 assert.equal(new Set(cases.slice(1).map(c=>c.title)).size,31);
 assert.equal(Game.minFine(),3);
 assert.equal(eqList(P).join(), '3');
 assert.equal(eqList(F).join(), '0,3');
 assert.equal(eqList(cases[10].board).length,0);
 assert.equal(treeValues(cases[30].board).join(),'-2,5');
 assert.equal(altPath(cases[20],[0,0,0,0,0]).map(r=>r[1]).join(),'0,0,1,0,0');
 for(const c of cases.slice(2)){
  assert.equal(c.quiz.length,3,c.title);
  assert.equal(c.board.flat(2).filter(Number.isFinite).length,8);
  assert.ok(c.quiz.every(q=>q.opts[q.correct]&&q.why),c.title);
  assert.ok(c.news[0]&&c.news[1]&&c.doc[1],c.title);
  const [,lo,hi,step,start,goal]=labConfig(c);
  assert.ok(goal>=lo&&goal<=hi&&(goal-lo)%step===0&&start>=lo&&start<=hi,c.title);
  assert.ok(labData(c,goal).slice(2,4).every(Number.isFinite));
  if(c.kind==='T')assert.ok([0,1].every(i=>Game.best(c.board,1,i).length===1));
  if(c.kind==='Z'){
   const [x,y]=mix(c,goal);assert.equal(x,y);
   for(let p=0;p<=100;p++)assert.ok(Math.min(...mix(c,p))<=x)
  }
  if(c.kind==='B')assert.ok(posterior(c,goal)[2]>.5&&posterior(c,goal-step)[2]<=.5);
 }
 `);
});
test('Every case, both branches, persistence, replay, bonus and stats',()=>{
 const storage=new Map(),run=session(storage);
 run(`
 function openCase(n){location.hash='#day-'+n;route()}
 function press(cmd,i){
   assert.ok(stage.innerHTML.includes('data-do="'+cmd+'"'),day+' / '+cmd);
   click(cmd,i);assert.doesNotMatch(stage.innerHTML,/undefined|NaN/);
 }
 openCase(1);press('next');press('answer-read',1);press('next');press('pred',1);press('move',0);press('commit');press('next');
 for(const picks of [[2,3],[1,3],[3]]){for(const k of picks)press('cell',k);press('testcells');press('next')}
 press('answer-sum',1);press('next');press('fine',3);press('testfine');press('next');press('answer-transfer',2);press('next');press('cell',0);press('cell',3);press('testcells');press('next');
 assert.equal(records[1].best,8);
 for(const c of cases.slice(2)){
   for(const choice of [0,1]){
    openCase(c.id);
    if(choice)courseClick('again');
    if(c.id===30){state.design=c.board.flat(2);press('design');assert.ok(state.saved)}
    if(choice===0)press('grade0',(c.quiz[0].correct+1)%3);
    press('grade0',c.quiz[0].correct);press('forward');press('forecast',0);
    for(let i=0;i<(c.kind==='R'?5:1);i++)press(c.kind==='Z'?'roll':'play',choice);
    assert.ok(state.page===3);
    press('forward');
    for(const k of correctPairs(c))press('choose',k);
    press('paircheck');press('grade1',c.quiz[1].correct);press('forward');
    const config=labConfig(c);
    if(choice===0){state.lab=config[5]===config[1]?config[2]:config[1];press('labcheck');assert.ok(!state.a[4])}
    state.lab=config[5];press('labcheck');press('forward');press('grade2',c.quiz[2].correct);press('forward');
    assert.equal(state.page,7);
    assert.equal(records[c.id].best,choice?5:3,c.title);
    assert.equal(records[c.id].runs,choice+1);
   }
 }
 assert.equal(doneCount(),30);
 assert.equal(getStats().best,153);
 assert.equal(getStats().numPred,30);
 `);
 session(storage)(`
 assert.equal(doneCount(),30);
 assert.equal(records[31].runs,2);
 for(const c of issues){location.hash='#day-'+c.id;route();assert.ok(complete(c.id,c.id===1?s:state))}
 location.hash='#map';route();assert.match(stage.innerHTML,/30 из 30/);
 location.hash="#journal";route();assert.ok(stage.innerHTML.includes("153 / 153"));
 assert.equal(Object.keys(decode({format:'other'})).length,0);
 `);
});
