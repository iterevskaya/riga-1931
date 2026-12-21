'use strict';
const byId=id=>document.getElementById(id);
const stage=byId('stage'),modal=byId('modal');
const paths={
  book:'<path d="M12 6C8 3 5 4 2 4v15c3-1 6-1 10 1 4-2 7-2 10-1V4c-3 0-6-1-10 2Zm0 0v14"/>',
  folder:'<path d="M2 7V5a1 1 0 0 1 1-1h6l2 2h10a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7Zm0 2h20"/>',
  mute:'<path d="M11 4 6 9H2v6h4l5 5ZM16 10l5 5m0-5-5 5"/>',
  sound:'<path d="M11 4 6 9H2v6h4l5 5Zm4 5q3 3 0 6m3-9q6 6 0 12"/>',
  time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  mail:'<rect x="2" y="5" width="20" height="14" rx="1"/><path d="m3 6 9 7 9-7"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3v.1"/>',
  reset:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6"/>',
  doc:'<path d="M5 2h10l4 4v16H5zM9 10h6m-6 4h6m-6 4h4"/>',
  bulb:'<path d="M9 18h6m-5 3h4M9 15c0-3-4-3-4-7a7 7 0 0 1 14 0c0 4-4 4-4 7Z"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1-1 1.8m0 3v.1"/>'
};
const ico=name=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
byId('guide').innerHTML=ico('book')+'<span>Как играть</span>';
byId('guide').setAttribute('aria-label','Как играть');
byId('docs').innerHTML=ico('folder')+'<span>Досье</span>';
byId('docs').setAttribute('aria-label','Досье и ход дела');
byId('sound').innerHTML=ico('mute');

const empty=()=>({page:0,pred:null,move:null,fine:0,answer:{},tries:{},chosen:[],error:'',examined:0});
let s=empty(),storageOK=true,atCover=false;
function save(){record(1,s)}
const sc=['','Досье','Досье','Твой ход','Твой ход','Результат','Разбор','Разбор','Разбор','Разбор','Эксперимент','Новое дело','Новое дело','Итоги'];
const step=[0,1,1,2,2,3,4,4,4,4,5,6,6,6];
const chapters=['Досье','Твой ход','Результат','Разбор','Эксперимент','Новое дело'];
const labels=['Ждёт','Печатает'];
const rival=Game.sealed;
const P=Game.press(),F=Game.fair;
const action=(text,cmd,icon='',kind='primary')=>`<button class="${kind}" data-do="${cmd}">${icon?ico(icon):''}${text}</button>`;
const next=text=>action(text,'next');
const title=t=>`<h1>${t}</h1>`;
const par=(t,cl='')=>`<p class="${cl}">${t}</p>`;
const line=(text,cls='')=>`<div class="actions ${cls}">${text}</div>`;
const note=(text,cls='')=>`<div class="note ${cls}">${ico(cls==='ok'?'check':'info')}<div>${text}</div></div>`;
const small=t=>par(t,'small');
function toast(t){
  const n=byId('toast'); n.textContent=t; n.classList.add('visible');
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>n.classList.remove('visible'),3000);
}
function head(n){
  const p=step[n];
  return `<div class="progress"><div class="kicker"><b>${n===13?'Дело № 001':String(p).padStart(2,'0')+' / 06'}</b><i></i>${sc[n]}</div><div class="bars" aria-label="Этап ${p} из 6">${chapters.map((c,i)=>`<span class="${i+1<p||n===13?'done':i+1===p?'now':''}" title="${c}"></span>`).join('')}</div></div>`;
}
function telegram(){
  return `<article class="paper telegram"><div class="paperHead"><span>RĪGA &nbsp; • &nbsp; 23:50</span><strong>Телеграмма</strong><span>№ 074</span></div>
  <div class="telegramText">Договор в силе. В ночном номере ведомости не будет. Даю слово. Оба выпускаем материал в восемь утра.</div>
  <div class="sig"><span>Ян Вилкс, «Курьер»</span><b>Срочно</b></div></article>`;
}
function ledger(){
  return `<article class="paper ledger"><div class="paperHead"><strong>Прогноз тиражей</strong><span>«Маяк» · Внутреннее</span></div>
  <dl><div><dt>Оба ждут утра</dt><dd>По 3 очка</dd></div><div><dt>Только один печатает ночью</dt><dd>Ему 5, второму 0</dd></div><div><dt>Оба печатают ночью</dt><dd>По 1 очку</dd></div></dl></article>`;
}
function stakes(){
  return par('Обе редакции хотят набрать как можно больше очков за тираж. Сделка разовая. За нарушение слова штрафа нет.')+ledger()+small('Утром успеете проверить все подписи. Если оба поторопятся, сенсация потеряет ценность, а времени на проверку не останется. Обе газеты знают эти условия.');
}
function options(rows,cmd,pick=null){
  return `<div class="choices">${rows.map((r,i)=>{
    const [main,sub]=Array.isArray(r)?r:[r,''];
    return `<button data-do="${cmd}" data-i="${i}" class="option ${pick===i?'selected':''}" ${pick==null?'':'aria-pressed="'+(pick===i)+'"'}><span class="letter">${'АБВГ'[i]}</span><span>${main}${sub?`<small>${sub}</small>`:''}</span></button>`
  }).join('')}</div>`;
}
function escapeText(text){
  const node=document.createElement('span');node.textContent=String(text);return node.innerHTML;
}
function feedback(){
  return '<div id="feedback" aria-live="polite" tabindex="-1">'+(s.error?note(escapeText(s.error),'warn'):'')+'</div>';
}
function q(id,question,rows,correct,msg,hints,proceed='Дальше'){
  quizzes[id]={correct,msg,hints};
  const solved=s.answer[id]===correct;
  return `<h2>${question}</h2>`+(solved?note('<b>'+rows[correct]+'</b>. '+msg,'ok')+line(next(proceed)):options(rows,'answer-'+id,s.answer[id])+feedback());
}
const quizzes={};
function results(){
  const m=s.move,score=P[m][rival],guess=s.pred===rival;
  return title('Утренний выпуск')+`<article class="paper news"><div class="paperHead"><span>Рига</span><strong>Маяк</strong><span>08:00</span></div>
    <div class="headline">${m?'Скандал в порту. Две газеты вышли с одной сенсацией':'«Курьер» первым раскрыл аферу в порту'}</div>
    <div class="pressscore"><span>«Маяк» · ты</span><b>${score[0]} <i>:</i> ${score[1]}</b><span>«Курьер» · Ян</span></div></article>`+
    par(m?'Вы оба нарушили слово. Читатели разделились между двумя ночными выпусками. Каждой редакции досталось по одному очку.':'Ты дождалась утра. Ян отправил ведомость в ночной выпуск и забрал весь тираж. «Маяк» остался без очков.')+
    note(`<b>${guess?'Ты верно предсказала ход Яна.':'Ян поступил иначе, чем ты ожидала.'}</b> Он выбрал ночной выпуск до твоего решения и не видел его. ${m?'Если бы ты подождала, у тебя было бы 0 вместо 1. А если бы подождали оба?':'Если бы ты тоже выпустила статью ночью, у тебя было бы 1 очко вместо 0. Мы пока не учитываем, сколько для тебя стоит держать слово.'}`)+line(next('Разобрать партию'));
}
function matrix(board,{mode='read',who=-1,selected=[],other=false,fine=false}={}){
  const own=other?['Общий','Свой']:['Ждать','Печатать'];
  const b=other?['Общий','Свой']:labels;
  const colPlayer=other?'Соседка':'Ян';
  const player='Ты';
  let html=`<div class="matrix ${mode} who${who}"><table aria-label="Таблица выигрышей"><thead><tr><th></th><th colspan="2" scope="colgroup">${colPlayer}</th></tr><tr><th scope="col">${player}</th>${b.map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead><tbody>`;
  for(let i=0;i<2;i++){
    html+='<tr><th scope="row">'+own[i]+'</th>';
    for(let j=0;j<2;j++){
      const id=i*2+j, [x,y]=board[i][j], pressed=selected.includes(id);
      const text=`<b>${x}</b><span aria-hidden="true"></span><b>${y}</b>`, style=(pressed?'picked ':'')+(fine&&Game.equilibrium(board,i,j)?'stable':'');
      const aria=`Ты — ${own[i]}, ${colPlayer} — ${b[j]}. Твои очки ${x}, очки соперника ${y}`;
      html+='<td>'+(mode==='read'?`<div class="cell ${style}" aria-label="${aria}">${text}</div>`:`<button class="cell ${style}" aria-label="${aria}" aria-pressed="${pressed}" data-do="cell" data-i="${id}">${text}${pressed?ico('check'):''}</button>`)+'</td>';
    }
    html+='</tr>';
  }
  return html+'</tbody></table><div class="legend"><span>Первое число — твоё</span><span>Второе — '+(other?'соседки':'Яна')+'</span></div></div>';
}
function analysis(who){
  const id='best'+who,done=!!s.answer[id];
  const intro=who?'Теперь ищем лучшие ответы Яна. В каждой <b>строке</b> твой ход уже задан. Выбери клетку, где <b>второе число</b> больше.':'Это <b>матрица выигрышей</b>. Строки показывают твои действия, столбцы — ходы Яна. В каждой клетке слева стоят твои очки, справа — его. В каждом столбце выбери клетку, где <b>твоё число больше</b>.';
  return title(who?'А как считает Ян?':'Два возможных утра')+par(intro)+matrix(P,{mode:done?'read':'pick',who,selected:s.chosen})+
    (done?note(who?'Если ты ждёшь, Ян сравнивает 3 и 5. Если печатаешь, он сравнивает 0 и 1. В обоих случаях он печатает ночью. Поэтому Ян смог выбрать ход заранее.':'Если Ян ждёт, ты получишь 5 вместо 3. Если он печатает, получишь 1 вместо 0. Ночной выпуск выгоднее при любом его ходе. Такая стратегия называется <b>строго доминирующей</b>.','ok')+line(next(who?'Найти равновесие':'Сменить точку зрения')):
    small(who?'Отметь по одной клетке в каждой строке.':'Отметь по одной клетке в каждом столбце.')+feedback()+line(action('Проверить','testcells')+action('Подсказка','hint','bulb','link')));
}
function eq(){
  const done=!!s.answer.eq;
  return title('Кто передумает?')+par('Представь, что решения уже приняты. Где ни ты, ни Ян не улучшите свой результат, если измените <b>только свой</b> ход? Выбери одну клетку.')+
    matrix(P,{mode:done?'read':'eq',selected:s.chosen})+(done?
    note('Такое сочетание ходов называют <b>равновесием Нэша</b>. У каждого по 1 очку. Если только один передумает и станет ждать, его результат упадёт до 0.','ok')+line(next('Сравнить исходы')):feedback()+line(action('Проверить','testcells')+action('Подсказка','hint','bulb','link')));
}
function compare(){
  let i=Math.floor(s.examined/2),j=s.examined%2;
  let [x,y]=P[i][j];
  const outcome=[
    'Оба получают по 3. Но каждый может забрать 5, если один нарушит слово.',
    'Если ты тоже напечатаешь ночью, твой результат вырастет с 0 до 1.',
    'Если Ян тоже напечатает ночью, его результат вырастет с 0 до 1.',
    'Переход к ожиданию в одиночку стоит одному игроку его единственного очка.'
  ];
  return title('Ловушка двух газет')+par('Нажми на любой исход, чтобы сравнить его с вашей партией.')+
    matrix(P,{mode:'explore',selected:[s.examined]})+
    note('<b>Вместе '+x+' + '+y+' = '+(x+y)+'.</b> '+outcome[s.examined])+
    q('sum','В каком случае общая сумма очков самая большая?',['Оба печатают ночью','Оба ждут утра','Только один печатает ночью'],1,'Вы получаете 6 очков на двоих, но каждому выгодно нарушить договор. Это <b>дилемма заключённого</b>. Равновесие может оказаться хуже для обоих.',['У обоих по 1. Можно ли вместе получить больше 2?','','Сложи 5 и 0. Сравни с 3 и 3.'],'Изменить правила');
}
function diff(n){return n>0?'+'+n:String(n).replace('-','−')}
function incentive(){
  const b=Game.press(s.fine);
  const a=Game.pay(b,0,0,0)-Game.pay(b,0,1,0),c=Game.pay(b,0,0,1)-Game.pay(b,0,1,1);
  return matrix(b)+`<div class="dif"><span>Выгода ожидания</span><strong>${diff(a)}</strong><strong>${diff(c)}</strong></div>`;
}
function experiment(){
  const done=!!s.answer.fine;
  return title('Цена обещания')+par('Появилось новое условие. За ночную публикацию каждая нарушившая договор газета теряет очки. Штраф одинаков для обеих, даже если нарушили обе.')+
  '<h2>Какой самый маленький целый штраф сделает ожидание строго выгоднее при любом ходе Яна?</h2>'+
  `<div class="fines" role="group" aria-label="Штраф в очках">${[0,1,2,3,4].map(n=>`<button data-do="fine" data-i="${n}" ${done?'disabled':''} aria-pressed="${s.fine===n}">${n}</button>`).join('')}</div>
  <div id="calculation">${incentive()}</div>`+
  (done?note('Минимум — <b>3 очка</b>. Теперь при ожидании Яна ты сравниваешь 3 и 2, при его ночном выпуске — 0 и −2. Ян считает так же. Штраф в 2 оставил бы ничью в первом столбце.','ok')+line(next('Проверить себя на другой истории')):
  small('В нижней строке вычитаем твои очки за печать из очков за ожидание в том же столбце. Минус означает убыток.')+feedback()+line(action('Проверить штраф','testfine')));
}
function fairProblem(){
  return title('Ярмарка переплётчиков')+par('Ты и соседка по мастерской выбираете стенд на ярмарке. Можно вложиться в общий или арендовать свой. Вы договариваетесь с организатором отдельно.')+
    par('Большой стенд привлекает публику, но его дорого оплачивать одной. В таблице — прибыль каждой из вас за день в латах.','small')+matrix(F,{other:true})+
    q('transfer','Как поступить, если заранее узнаешь выбор соседки?',['Всегда брать свой стенд','Всегда выбирать общий','Выбирать тот же вариант, что и она'],2,'Если соседка за общий стенд, тебе выгоднее 6, чем 4. Если она выбрала свой, 3 лучше 1. Лучший ответ зависит от её решения.',['Если соседка хочет общий стенд, сравни свои 6 и 4.','Если соседка арендует свой, сравни свои 1 и 3.',''],'Проверить устойчивость');
}
function fairEq(){
  const done=!!s.answer.fairEq;
  return title('Один исход или несколько?')+par('Отметь <b>все</b> клетки, где ни одна из вас не увеличит свою прибыль, сменив решение в одиночку. Речь только о конкретных ходах, без случайного выбора.')+
  matrix(F,{mode:done?'read':'multi',selected:s.chosen,other:true})+(done?
  note('<b>Два равновесия в чистых стратегиях.</b> На общем стенде каждая получает 6 вместо возможных 4. Если у каждой свой — 3 вместо 1. Здесь помогает координация. В истории с газетами одной договорённости было мало.','ok')+line(next('Завершить дело')):
  feedback()+line(action('Проверить','testcells')+action('Подсказка','hint','bulb','link')));
}

const skills=[['Условия сделки',['read']],['Лучшие ответы',['best0','best1']],['Равновесие и общий выигрыш',['eq','sum']],['Изменение стимулов',['fine']],['Перенос на новую задачу',['transfer','fairEq']]];
function summary(){
  const qs=skills.flatMap(([,a])=>a),hits=qs.filter(k=>s.tries[k]===1).length;
  return title('Дело закрыто')+
    par(`Ты ${s.move?'отправила ведомость в печать':'сдержала слово'}. ${s.pred===rival?'Прогноз о ходе Яна совпал с его решением.':'Ян нарушил слово вопреки твоему прогнозу.'} Сама партия не влияет на оценку.`)+
    `<article class="paper report"><div class="paperHead"><strong>С первой попытки</strong><span>${hits} из ${qs.length}</span></div>${skills.map(([label,arr])=>`<div class="scoreRow"><span>${label}</span><b>${arr.filter(k=>s.tries[k]===1).length} / ${arr.length}</b></div>`).join('')}</article>`+
    par('Все восемь проверок пройдены. В следующей спорной ситуации разбери по очереди, как тебе выгодно ответить на каждый ход другого человека. Потом проверь, меняется ли ответ, если люди ценят доверие или встретятся снова.')+
    line(action('Дело 02 · След на копирке','day2')+action('Конспект дела','notes','book','link')+action('Сыграть заново','restart','reset','link'));
}
function page(n){
  switch(n){
    case 1:return title('Десять минут до печати')+
      par('Ты возглавляешь рижскую газету «Маяк». В редакцию попала ведомость из порта. Грузчикам платили за разгрузку судов, которых не было.')+
      par('Такая же копия у Яна Вилкса, редактора «Курьера». Только что пришла его телеграмма.')+telegram()+
      par('В полночь вы одновременно передадите полосы в типографии. Каждый видит только своё решение.','small')+line(next('Изучить расчёты'));
    case 2:return title('Что стоит на кону?')+stakes()+
      q('read','Как распределятся очки, если ты ждёшь утра, а Ян печатает ночью?',['Тебе 3, Яну 3','Тебе 0, Яну 5','Тебе 5, Яну 0'],1,'Только «Курьер» выйдет с сенсацией ночью. Все 5 очков получит Ян.',['По 3 очка вы получите, если оба дождётесь утра.','','Посмотри, кто здесь печатает первым. Он забирает все 5 очков.'],'Сделать прогноз');
    case 3:return title('Веришь ли ты Яну?')+par('Его номер уже запечатан. Ян знает условия сделки и выбирает ход, который принесёт его газете больше очков. Твоего решения он не знает.')+
      telegram()+'<h2>Какой номер Ян отправил в типографию?</h2>'+
      options(['Без ведомости. Он ждёт утра.','С ведомостью. Он печатает ночью.'],'pred',s.pred)+
      small('Это твой прогноз. Свой приказ ты отдашь на следующем шаге.');
    case 4:return title('Твой приказ')+par(`Твой прогноз — Ян ${s.pred?'опубликует ведомость ночью':'дождётся утра'}. Теперь решай за «Маяк».`)+ledger()+
      options([['Ждать утра','Сдержать слово и проверить подписи.'],['Печатать ночью','Отдать ведомость в ночной номер.']],'move',s.move)+
      line(action('Передать в печать','commit','mail').replace('<button ',s.move===null?'<button disabled ':'<button ')+action('Изменить прогноз','backpred','','link'));
    case 5:return results();
    case 6:return analysis(0);
    case 7:return analysis(1);
    case 8:return eq();
    case 9:return compare();
    case 10:return experiment();
    case 11:return fairProblem();
    case 12:return fairEq();
    case 13:return summary();
    default:return "";
  }
}
function render(reset=true,focus=''){
  const n=s.page || 1;
  document.body.className=n===0?'cover':'playing p'+n;
  byId('docs').classList.toggle('hidden',!n);
  stage.innerHTML=n?`<section class="layout ${reset?'entering':''}">${head(n)}${page(n)}</section>`:'';
  if(reset){window.scrollTo(0,0);if(n)stage.focus({preventScroll:true})}
  else if(focus){stage.querySelector(focus)?.focus({preventScroll:true})}
  if(!restoring)save();
}
function showFeedback(){
  const el=byId('feedback')||stage.querySelector('.note.ok');
  if(!el)return;
  el.setAttribute('tabindex','-1');el.focus({preventScroll:true});
  if(el.getBoundingClientRect().bottom+75>window.innerHeight)el.scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'});
}
function go(n){
  s.page=n;s.error='';s.chosen=[];
  if(n===9)s.examined=s.move*2+rival;
  atCover=false;render();tick();
}
function attempt(id,correct,error){
  s.tries[id]=(s.tries[id]||0)+1;
  if(correct)s.answer[id]=true;
  s.error=correct?'':error;
  render(false);showFeedback();if(correct)tick();
}
function cell(i){
  const n=s.page;
  let v=s.chosen;
  if(n===9){
    s.examined=i;
  }else if(n===8){
    s.chosen=[i];
  }else if(v.includes(i)){
    s.chosen=v.filter(x=>x!==i);
  }else if(n===12){
    s.chosen=[...v,i];
  }else{
    const group=x=>n===6?x%2:Math.floor(x/2);
    s.chosen=v.filter(x=>group(x)!==group(i)).concat(i);
  }
  s.error='';render(false,'[data-do="cell"][data-i="'+i+'"]');
}
function testCells(){
  const n=s.page,v=s.chosen, board=n===12?F:P;
  if(!v.length||((n===6||n===7)&&v.length!==2)){
    s.error=n===6?'Выбери по одной клетке в каждом столбце.':n===7?'Выбери по одной клетке в каждой строке.':'Сначала отметь свой ответ в таблице.';
    render(false);showFeedback();return;
  }
  if(n===6||n===7){
    const who=n-6;
    const bad=v.find(k=>{
      const i=k>>1,j=k%2;
      return !Game.best(P,who,who?i:j).includes(who?j:i);
    });
    let hint='';
    if(bad!==undefined){
      const o=who?bad>>1:bad%2;
      hint=who?`Если ты ${o?'печатаешь':'ждёшь'}, Ян выбирает между ${P[o][0][1]} и ${P[o][1][1]}. Сравни вторые числа по горизонтали.`:`Когда Ян ${o?'печатает':'ждёт'}, сравни свои ${P[0][o][0]} и ${P[1][o][0]} в одном столбце. Какое число больше?`;
    }
    attempt('best'+who,bad===undefined,hint);
  }else{
    const all=[0,1,2,3].filter(k=>Game.equilibrium(board,k>>1,k%2));
    const wrong=v.find(k=>!all.includes(k));
    let hint='Ты нашла одно равновесие. Есть ещё одно. Отметь обе клетки, прежде чем проверить снова.';
    if(wrong!==undefined){
      const i=wrong>>1,j=wrong%2,a=board[i][j],own=board[1-i][j][0]>a[0];
      hint=own?`Здесь ты можешь увеличить выигрыш с ${a[0]} до ${board[1-i][j][0]}, сменив строку. Чужой ход остаётся прежним.`:`Здесь ${n===12?'соседка':'Ян'} может увеличить выигрыш с ${a[1]} до ${board[i][1-j][1]}, сменив столбец. Твой ход остаётся прежним.`;
    }
    attempt(n===8?'eq':'fairEq',wrong===undefined&&v.length===all.length,hint);
  }
}
function dialog(title,content){
  byId('modalBody').innerHTML=action('','close','close','tool close').replace('<button ','<button aria-label="Закрыть" ')+
    `<h2 id="modalHeading">${title}</h2>`+content;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;byId('modalBody').querySelector('.close').focus({preventScroll:true});
}
function guide(){
  dialog('Как играть',par('Ты принимаешь решения за редакцию «Маяка». История и персонажи вымышлены. Специальные знания не понадобятся.')+
    '<ol><li>Прочитай телеграмму и сводку. В «Досье» их можно открыть снова.</li><li>Предскажи ход конкурента и выбери свой. До передачи в печать решение можно изменить.</li><li>Сравни очки, проверь альтернативы и измени одно из правил. В конце тебя ждёт другая история.</li></ol>'+
    par('За прогноз и выбор редактора оценки нет. В итогах видно, какие из восьми учебных проверок ты прошла с первой попытки. Можно исправлять ответы и брать подсказки.')+
    note(storageLabel())+
    line(action('Понятно','close')));
}
function docs(){
  const n=s.page;
  dialog('Досье № 001',`<div class="toc">${chapters.map((c,i)=>`<span class="${step[n]>i+1||n===13?'completed':step[n]===i+1?'current':''}">${step[n]>i+1||n===13?'✓':i+1} ${c}</span>`).join('')}</div>`+
    (n>=5?note(`Твой прогноз — Ян ${s.pred?'печатает':'ждёт'}. Ты ${s.move?'напечатала ночью':'дождалась утра'}. Ян напечатал ночью.`):'')+
    telegram()+(n>=2?ledger()+small('Это исходные условия без штрафа. Очки отражают только ценность тиража.'):'')+
    line((n>=10?action('Конспект','notes','book','link'):'')+action('Заново','restart','reset','link')+action('Вернуться','close')));
}
function notes(){
  dialog('Конспект дела',par('<b>Игроки</b> — те, от чьих решений зависит исход. В нашем деле это две редакции. Выбор каждой влияет на обе.')+
    par('<b>Выигрыш</b> показывает, насколько желателен исход. В нашей модели важен тираж. Если добавить репутацию или будущие сделки, результат может измениться.')+
    matrix(P,{selected:[3]})+
    par('<b>Лучший ответ</b> — самый выгодный ход при заданном выборе другого игрока. Смотри на свои числа в одном столбце, на числа Яна в одной строке.')+
    par('<b>Строго доминирующая стратегия</b> даёт больше, чем любая другая твоя стратегия, при каждом ходе соперника. Обеим редакциям в исходной игре выгодно печатать ночью.')+
    par('<b>Равновесие Нэша</b> — сочетание стратегий, при котором никто не может улучшить свой выигрыш, меняя лишь собственную стратегию.')+
    par('<b>Дилемма заключённого.</b> Когда обе газеты выбирают свой строго доминирующий ход, они получают по 1, хотя могли вместе получить по 3.')+
    (s.page===13?par('<b>Координация.</b> У переплётчиц два устойчивых сочетания конкретных действий. Ни одна стратегия не лидирует при каждом решении соседки. В такой игре полезно заранее выяснить планы партнёра.'):'')+line(action('Вернуться','close')));
}
function restart(){
  dialog('Открыть дело заново?',par('Начнёшь с телеграммы Яна. Лучший результат останется в журнале.')+line(action('Начать заново','confirm')+action('Отмена','close','','link')));
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let ctx,volume,audible=false;
function audioToggle(){
  try{
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;
      ctx=new Audio();volume=ctx.createGain();volume.gain.value=0;volume.connect(ctx.destination);
      // Rain on glass: independent stereo noise through two bands.
      const buf=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate);
      for(let j=0;j<2;j++){let d=buf.getChannelData(j);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(.85+.13*Math.cos(i/d.length*2*Math.PI));}
      const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
      for(const [hz,amp] of [[420,.26],[2700,.048]]){
        let f=ctx.createBiquadFilter(),g=ctx.createGain();f.type='lowpass';f.frequency.value=hz;g.gain.value=amp;
        src.connect(f);f.connect(g);g.connect(volume);
      }
      src.start();
    }
    ctx.resume().catch(()=>toast('Разреши воспроизведение звука в браузере.'));
    audible=!audible;volume.gain.setTargetAtTime(audible ? .64 : 0,ctx.currentTime,.07);
    byId('sound').innerHTML=ico(audible?'sound':'mute');
    byId('sound').setAttribute('aria-pressed',String(audible));
    byId('sound').setAttribute('aria-label',audible?'Выключить звуки дождя':'Включить звуки дождя');
  }catch{toast('В этом браузере звук недоступен.')}
}
function tick(){
  if(!audible||!ctx)return;
  const tone=ctx.createOscillator(),amp=ctx.createGain(),t=ctx.currentTime;
  tone.type='triangle';tone.frequency.value=350;tone.frequency.exponentialRampToValueAtTime(80,t+.07);
  amp.gain.setValueAtTime(.12,t);amp.gain.exponentialRampToValueAtTime(.0001,t+.09);
  tone.connect(amp);amp.connect(volume);tone.start();tone.stop(t+.1);
}
document.addEventListener('visibilitychange',()=>{
  if(ctx&&audible){if(document.hidden)ctx.suspend().catch(()=>{});else ctx.resume().catch(()=>{})}
});
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-do]');if(!b||b.disabled)return;
  const cmd=b.dataset.do,i=Number(b.dataset.i);
  if(courseClick(cmd,i,b))return;
  if(cmd.startsWith('answer-')){
    const id=cmd.slice(7),cfg=quizzes[id];if(!cfg)return;
    s.tries[id]=(s.tries[id]||0)+1;
    s.answer[id]=i;s.error=cfg.correct===i?'':cfg.hints[i];
    render(false);showFeedback();if(!s.error)tick();return;
  }
  switch(cmd){
    case 'enter': if(s.page===0)go(1);else{atCover=false;render()}break;
    case 'home':atCover=true;render();break;
    case 'guide':guide();break;
    case 'docs':docs();break;
    case 'notes':notes();break;
    case 'close':modal.close();break;
    case 'restart':restart();break;
    case 'confirm':modal.close();s=empty();go(1);break;
    case 'next':go(s.page+1);break;
    case 'sound':audioToggle();break;
    case 'pred':s.pred=i;go(4);break;
    case 'backpred':go(3);break;
    case 'move':s.move=i;render(false,'[data-do="move"][data-i="'+i+'"]');break;
    case 'commit':if(s.move!==null)go(5);break;
    case 'cell':cell(i);break;
    case 'testcells':testCells();break;
    case 'hint':dialog('Как сравнивать',par(s.page===6?'Зафиксируй ход Яна. Если он ждёт утра, посмотри на левый столбец. В верхней клетке твои 3 очка, в нижней 5. Повтори при втором варианте.':s.page===7?'Зафиксируй свой выбор. В верхней строке Ян сравнивает вторые числа, 3 и 5. Повтори в нижней строке.':'Начни с любой клетки. Сравни первое число с первым в клетке над ней или под ней. Затем сравни второе число со вторым у соседа по горизонтали. Если хотя бы одно изменение выгодно, равновесия здесь нет.')+line(action('Попробовать','close')));break;
    case 'fine':s.fine=i;s.error='';render(false,'[data-do="fine"][data-i="'+i+'"]');break;
    case 'testfine':attempt('fine',s.fine===Game.minFine(),s.fine===2?'Если Ян ждёт, печать и ожидание дают по 3. Нужен строгий выигрыш, ничьей недостаточно.':s.fine>Game.minFine()?'Штраф сработал. Но можно ли добиться того же меньшим штрафом?':'Когда Ян ждёт, за ночную печать ты всё ещё получаешь больше 3. Попробуй повысить штраф.');break;
  }
});