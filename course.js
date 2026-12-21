paths.map='<path d="m2 5 7-2 6 2 7-2v16l-7 2-6-2-7 2zm7-2v16m6-14v16"/>';
paths.stats='<path d="M3 3v18h18M8 16v-5m5 5V6m5 10V9"/>';
paths.cloud='<path d="M6 17a4 4 0 1 1 0-8A6 6 0 0 1 18 9a4 4 0 1 1 0 8M9 17l2 2 5-6"/>';
byId('mapTool').innerHTML=ico('map')+'<span>Карта курса</span>';
byId('statTool').innerHTML=ico('stats')+'<span>Журнал</span>';
byId('guide').setAttribute('aria-label','Справочник');
byId('guide').innerHTML=ico('book')+'<span>Справочник</span>';
const nav=(n,text,kind='primary')=>action(text,'day'+n,'',kind);
const dates=n=>{const m=n<=15?'ноября':'декабря';return (n<=15?15+n:n-15)+' '+m+' 1931'};
const stamp=(a,b)=>`<div class="kicker"><b>${a}</b><i></i>${b}</div>`;
const episode=()=>cases[day];
const number=x=>Number(x).toLocaleString('ru-RU');
const art=i=>`<span class="print" style="--column:${i%2*100}%;--row:${Math.floor(i/2)*50}%"></span>`;
function cover(){
 const n=lastDay(),played=Object.keys(records).length>0;
 return `<div class="splash"><div class="mast"><div class="kicker covercase"><i></i>Курс из 30 дел</div>${MayakInstall.button()}</div>
 <h1>Рижские<br>дела</h1>
 <div class="dateline">Рига <span></span> Ноябрь 1931 года</div>
 <p>В порту платят за разгрузку несуществующих судов. Возглавь редакцию «Маяка» и выясни, кому выгодно молчание.</p>
 <div class="actions start">${action(played?(doneCount()===30?'Открыть итоги':'Продолжить · '+pad(n)):'Начать расследование',doneCount()===30?'stats':'day'+n,'folder')}<span class="time">${ico('time')}15–20 мин в день</span></div>
 <div class="shelf">${action('Все дела','map','map','link')}<div class="strip">${issues.map(c=>`<span class="${solved(c.id)?'passed':records[c.id]?'begun':''}"></span>`).join('')}</div><strong>${doneCount()} / 30</strong></div></div>`;
}
function mapView(){
 const next=lastDay();
 return `<div class="wide">${stamp('1931','Редакция «Маяк»')}<div class="maphead">${title('Карта расследования')}${nav(next,'К делу '+pad(next))}</div>
 ${par('Шесть глав, тридцать дел. Можно идти по порядку или открыть любой день. Выполнено '+doneCount()+' из 30.')}
 <div class="grid6">${modulesList.map((name,i)=>`<section class="chapter"><div class="chapterCover">${art(i)}<div><span>Глава ${pad(i+1)}</span><h2>${name}</h2></div></div>
 ${issues.slice(i*5,i*5+5).map(c=>`<button data-do="day${c.id}" class="caseRow ${c.id===next?'upnext':''}"><b>${pad(c.id)}</b><span>${c.title}<small>${c.topic}</small></span><i>${solved(c.id)?ico('check'):records[c.id]?ico('time'):''}</i></button>`).join('')}</section>`).join('')}</div>
 ${line(nav(31,'Бонус · Ночной трамвай','link')+action('К журналу','stats','stats','link'))}</div>`;
}
function getStats(){
 let all=0,best=0,forecast=0,numPred=0;
 for(const {id} of issues){
  const r=records[id];if(!r)continue;
  if(r.best>=0){best+=r.best;all+=id===1?8:5}
  const x=r.data;
  if(id===1?x.page>=5:x.h.length){numPred++;if(x.pred===(id===1?rival:cases[id].kind==='T'?nextOpponent(cases[id],[],0):x.h[0][1]))forecast++}
 }
 return {all,best,forecast,numPred};
}
function statsView(){
 const {all,best,forecast,numPred}=getStats();
 return `<div class="wide journal">${stamp('Архив','Личные результаты')}${title('Журнал редактора')}
 <div class="counts">${[[doneCount()+' / 30','Закрыто дел'],[best+' / '+all,'С первой попытки'],[forecast+' / '+numPred,'Верных прогнозов']].map(([n,t])=>`<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
 ${small('В зачёт идёт лучшее завершённое прохождение каждого дела. Прогноз берётся из последней сыгранной партии. У бонуса отдельный счёт.')}
 ${doneCount()===30?note(finalStory(),'ok'):''}
 <div class="actions">${nav(lastDay(),doneCount()===30?'Читать финал':'Продолжить расследование')}${action('Карта курса','map','map','link')}</div>
 <div class="records">${issues.filter(c=>records[c.id]).sort((a,b)=>records[b.id].time-records[a.id].time).map(c=>{
 const r=records[c.id],x=r.data,move=c.id===1?x.move:x.h[0]?.[0],word=c.id===1?namesPilot:c.own;
 return `<button data-do="day${c.id}" class="caseRow"><b>${pad(c.id)}</b><span>${c.title}<small>${move==null?'В процессе':word[move]+(r.prev!=null?' · раньше — '+word[r.prev]:'')}${r.runs?' · прохождений '+r.runs:''}</small></span><strong>${r.best<0?'…':r.best+' / '+(c.id===1?8:5)}</strong></button>`
 }).join('')}</div><h2>Перенос результатов</h2>${MayakInstall.hint()}<p id="statusLine" class="small">${storageLabel()}</p>
 <div class="actions">${action('Сохранить копию','export','doc','link')}${action('Загрузить копию','import','folder','link')}<input type="file" id="file" accept=".json,application/json" hidden>${remote?action('Синхронизировать','sync','cloud','link'):''}</div>
 ${small('Копия содержит твои ответы. При загрузке для каждого дела останется более свежая запись. Не добавляй личную копию в публичный репозиторий.')}
 </div>`;
}
const namesPilot=['Ждать утра','Печатать ночью'];
function glossary(){
 dialog('Справочник',line(action('Как играть','how','help','link')+action('Бонусная партия','day31','mail','link'))+
 '<label class="sr" for="find">Поиск по понятиям</label><input id="find" placeholder="Например, равновесие" type="search">'+
 '<div id="terms">'+issues.map(c=>`<details><summary>${pad(c.id)} · ${c.topic}</summary>${par(c.theory)}${nav(c.id,'Открыть дело','link')}</details>`).join('')+'</div>'+
 '<h2>Для углублённого чтения</h2>'+small('Учебные материалы на английском. Все персонажи и расчёты в делах вымышлены.')+
 '<p class="reading"><a href="https://oyc.yale.edu/economics/econ-159" target="_blank" rel="noopener noreferrer">Yale · Game Theory, Ben Polak</a><a href="https://ocw.mit.edu/courses/15-040-game-theory-for-managers-spring-2004/pages/lecture-notes/" target="_blank" rel="noopener noreferrer">MIT · Стратегии, информация и торги</a><a href="https://ocw.mit.edu/courses/14-126-game-theory-spring-2016/pages/lecture-notes/" target="_blank" rel="noopener noreferrer">MIT · Математические модели</a></p>'+line(action('Закрыть','close')));
 byId('find').oninput=e=>{
  let count=0;for(const child of byId('terms').children){child.hidden=!child.textContent.toLowerCase().includes(e.target.value.toLowerCase().trim());if(!child.hidden)count++}
  byId('terms').classList.toggle('noresults',!count);
 };
}
function method(){
 dialog('Как играть',par('Ты ведёшь дело о фиктивных рейсах в Риге 1931 года. Сначала открой досье. Из него можно вернуться к уликам в любой момент.')+
 par('В каждой клетке слева стоят твои очки, справа — очки другого игрока. Смотри на подписи. Иногда в столбцах скрыты обстоятельства, которые никто из вас не выбирает.')+
 par('Сделай прогноз, затем отдай распоряжение. За твой выбор и за прогноз оценок нет. В проверках можно сколько угодно раз исправлять ошибки. Кикимора подскажет, где искать причину.')+
 par('Первое дело подробно знакомит с правилами. Дальше пробуй менять условия, разыгрывать другие ходы и проверять идею на новой ситуации. В журнале хранятся итоги. Карта открыта с первого дня.')+note(storageLabel())+line(action('Понятно','close')));
}
function backStory(n){
 const before=records[n-1]?.data;
 if(n===31||!before)return '';
 if(n===2&&before.page>=5)return before.move?'После двух одинаковых ночных выпусков читатели требуют доказательств.':'Пока «Курьер» празднует победу, у «Маяка» есть время проверить источник.';
 if(!before.h?.length)return '';
 return cases[n-1].news[before.h[0][0]];
}
function finalStory(){
 if(!records[30]?.data?.h?.length)return 'Номер ждёт решения редактора. Заверши заседание в деле 30.';
 const first=records[1]?.data,finish=records[30]?.data;
 const byline=first?.move==null?'':first?.move?'В архив ты положила два конкурирующих ночных выпуска.':'Первой в папке осталась телеграмма Яна с обещанием ждать.';
 const trust=[16,17,18,19,20].reduce((n,i)=>n+(records[i]?.data.h?.filter(r=>r[0]===0).length||0),0);
 return (finish?.h?.[0]?.[0]===1?'Слушания открыты. Главным документом номера становится заключение экспертов.':'Двери совета закрылись. «Маяк» печатает собственное расследование.')+' '+byline+' '+(![16,17,18,19,20].some(i=>records[i]?.data.h?.length)?'':trust>=13?'На следующий день рабочие присылают в редакцию общий дневник смен.':'В порту предпочитают больше не обмениваться бумагами. Нора собирает свидетельства по одному.');
}
function card(c){
 return `<article class="paper clue"><div class="paperHead"><strong>${c.doc[0]}</strong><span>№ ${pad(c.id)}</span></div><div class="telegramText">${c.doc[1]}</div></article>`;
}
function dossier(){
 const c=episode();dialog(c.title,par(c.story)+card(c)+(day===30&&!state.saved?'':grid(c))+line(action('Вернуться','close')+action('Переиграть','retry','reset','link')));
}
const advance=t=>line(action(t,'forward'));
const explain=t=>`<div class="critic"><b>Кикимора</b>${par(t)}</div>`;
const hintInfo=['Посмотри, кто здесь принимает решение, что он знает и в какой момент. Подсказка есть в документе.','Проверь, чьи числа ты сравниваешь. Удерживай всё остальное неизменным.','Сначала перенеси роли и порядок ходов. Совпадение декораций ничего не гарантирует.'];
function grid(c,mode='read',b=c.board){
 const who=c.kind==='B'?'Тип':c.actor;
 return `<div class="matrix daily"><table aria-label="Выигрыши двух сторон"><thead><tr><th></th><th colspan="2">${who}</th></tr><tr><th>Ты</th>${c.other.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${b.map((row,i)=>`<tr><th>${c.own[i]}</th>${row.map(([x,y],j)=>{
   const k=i*2+j,hit=mode==='choose'?state.pick.includes(k):mode==='view'?state.flip===k:false;
   const cell=`<b>${fmt(x)}</b><span></span><b>${fmt(y)}</b>${hit?ico('check'):''}`;
   return `<td>${mode==='read'?'<div class="cell">'+cell+'</div>':`<button class="cell ${hit?'picked':''}" aria-pressed="${hit}" data-do="${mode}" data-i="${k}" aria-label="${c.own[i]}, ${c.other[j]}, очки ${x} и ${y}">${cell}</button>`}</td>`;
 }).join('')}</tr>`).join('')}</tbody></table><div class="legend"><span>Твои очки</span><span>${c.kind==='B'?'Очки источника':'Очки партнёра'}</span></div></div>`;
}
function tree(c,choose=false){
 return `<div class="tree"><small>Ты выбираешь первой</small>${c.board.map((row,i)=>`<div class="limb"><strong>${c.own[i]}</strong><div>${row.map(([x,y],j)=>{
 const k=i*2+j,sel=choose?state.pick.includes(k):state.page>=3&&nextOpponent(c,[],i)===j;
 const tag=choose?'button':'div';
 return `<${tag} class="leaf ${sel?'hit':''}" ${choose?'data-do="choose" data-i="'+k+'" aria-pressed="'+sel+'"':''}><span>${c.other[j]}</span><b>${fmt(x)}</b><b>${fmt(y)}</b></${tag}>`;
 }).join('')}</div></div>`).join('')}<small>${c.actor} отвечает. Первое число твоё, второе — чужое.</small></div>`;
}
function stripRounds(c,h){
 return `<div class="rounds">${h.map(([x,y],i)=>`<div><small>Смена ${i+1}</small><strong>${c.board[x][y].join(' / ')}</strong><small>${x?'−':'+'} ${y?'−':'+'}</small></div>`).join('')}</div>`+small('Слева твои очки и ход, справа — чужие. Плюс означает обмен, минус — отказ.');
}
function headerD(c){
 return `<div class="progress">${stamp(day===31?'Бонус':'Дело '+pad(day),tnames[state.page])}<div class="bars" aria-label="Шаг ${state.page+1} из 8">${tnames.map((_,i)=>'<span class="'+(i<state.page?'done':i===state.page?'now':'')+'"></span>').join('')}</div></div>`;
}
const qq=(c,k)=>{
 const q=c.quiz[k];
 if(state.a[k])return note('<b>'+q.opts[q.correct]+'.</b> '+q.why,'ok')+advance(['К прогнозу','К эксперименту','Подвести итог'][k]);
 return `<h2>${q.text}</h2>`+options(q.opts,'grade'+k)+fail(k);
};
let errorMessage='';
const fail=k=>`<div role="status" id="casefeedback" tabindex="-1">${errorMessage?explain(errorMessage):''}</div>`;
function buildBoard(c){
 return par('Восстанови матрицу по протоколу. Впиши сначала очки редакции, затем совета. Отрицательные значения можно выбрать в списке.')+
 `<div class="constructor">${c.board.flat().map((_,k)=>`<label>${c.own[k>>1]} · ${c.other[k%2]}${[0,1].map(j=>`<select aria-label="${c.own[k>>1]} · ${c.other[k%2]} · ${j?'совет':'редакция'}" data-design="${2*k+j}"><option value="">?</option>${[-2,0,1,2,4,5,6,7].map(x=>`<option ${state.design[2*k+j]===x?'selected':''}>${x}</option>`).join('')}</select>`).join('')}</label>`).join('')}</div>`+fail()+line(action('Сверить модель','design'));
}
function story(c){
 const prev=backStory(day);
 return title(c.title)+`<div class="topic">${day===31?'Дополнительное дело':dates(day)} · ${c.topic}</div>`+
 (prev?small('Из прошлого дела. '+prev):'')+par(c.story)+card(c)+(day===30&&!state.saved?buildBoard(c):qq(c,0));
}
function predict(c){
 const t=c.kind==='T',r=c.kind==='R',b=c.kind==='B',z=c.kind==='Z';
 return title(b?'Какая версия вернее?':'Сделай прогноз')+par(t?'Представь, что ты выбрала «'+c.own[0]+'». Что сделает второй игрок в этой ветви?':b?'Попробуй угадать, что обнаружится при проверке. Если шансы равны, выбери любую версию. За эту догадку баллов нет.':r?'Как поступит партнёр в первую смену? Затем вы сыграете пять раундов.':z?'Выбери частоту визитов на пирс и предположи, где встанет сторож. Дальше маршрут будет разыгран случайно.':'Что выберет '+(['Ян','Элза','Нора'].includes(c.actor)?c.actor:c.actor.toLowerCase())+'? Твой прогноз на решение другого игрока не влияет.')+
 card(c)+(t?tree(c):grid(c))+(z?slider(0,100,5,state.p,'frequency','Шанс пирса, %'):'')+options(c.other,'forecast');
}
function move(c){
 const z=c.kind==='Z',r=c.kind==='R';
 return title(r?'Смена '+(state.h.length+1)+' из 5':'Твоё решение')+
 small((c.kind==='T'?'Прогноз после «'+c.own[0]+'»':r?'Прогноз на первую смену':'Твой прогноз')+' · '+c.other[state.pred])+
 (r&&state.h.length?stripRounds(c,state.h)+par('За '+state.h.length+['',' смену у тебя ',' смены у тебя ',' смены у тебя ',' смены у тебя '][state.h.length]+total(c,state.h)+', у партнёра '+total(c,state.h,1)+'. Последний ответ — «'+c.other[state.h.at(-1)[1]]+'».'):par(c.story))+
 (c.kind==='T'?tree(c):grid(c))+(z?par('Вероятность пирса '+state.p+' %. Охрана выбирает лучший ответ на частоту до розыгрыша маршрута.')+advanceCustom('Разыграть маршрут','roll'):options(c.own,'play'))+
 (state.h.length?'':action('Изменить прогноз','repredict','','link'));
}
function advanceCustom(t,id){return line(action(t,id))}
function reveal(c){
 const [x,y]=state.h[0],t=c.kind==='T',r=c.kind==='R',forecast=t?nextOpponent(c,[],0):y;
 const A=total(c,state.h),B=total(c,state.h,1);
 let comment=t?'В ветви «'+c.own[0]+'» ответ — «'+c.other[forecast]+'». При твоём фактическом выборе ответ — «'+c.other[y]+'».':r?'В первую смену ответ — «'+c.other[y]+'». После неё соперник следовал правилу из досье.':c.kind==='B'?'В этой папке оказался вариант «'+c.other[y]+'». Один случай не опровергает расчёт вероятностей.':'Твой выбор — «'+c.own[x]+'». Ответ — «'+c.other[y]+'».';
 if(c.kind==='R'&&day===20)comment+=' Во второй смене сигнал испорчен.';
 const storyText=c.kind==='B'?(x?'Редакция воздержалась от немедленного действия.':'Редакция приняла риск и действовала сразу.')+' После проверки выяснился тип «'+c.other[y]+'».':c.news[x];
 const [i,j]=[state.flip>>1,state.flip%2],q=c.board[i][j];
 const alt=state.h.length===1?'<h2>Сравни с другим исходом</h2>'+small(t?'Подсветка на дереве показывает, что выберет партнёр после каждого из твоих ходов.':'Нажми на клетку. Ты увидишь, как изменились бы очки по сравнению с партией.')+
 (t?tree(c)+par('При первом решении тебе досталось бы '+treeValues(c.board)[0]+', при втором — '+treeValues(c.board)[1]+'.'):grid(c,'view')+small('«'+c.own[i]+'» и «'+c.other[j]+'». Разница к партии — у тебя '+diff(q[0]-A)+', у другой стороны '+diff(q[1]-B)+'.')):stripRounds(c,state.h);
 return title('После хода')+`<div class="paper news"><div class="paperHead"><strong>Маяк</strong><span>${c.topic}</span></div><div class="headline">${storyText}</div><div class="pressscore"><span>Ты</span><b>${A} : ${B}</b><span>${c.actor}</span></div></div>`+note('<b>'+(forecast===state.pred?'Прогноз сбылся.':'Прогноз не сбылся.')+'</b> '+comment)+alt+advance('Разобрать решение');
}

function lesson(c){
 const [name,ask,hint]=puzzle(c),good=state.a[3];
 const answer=correctPairs(c);
 const more=c.kind==='T'?'Каждый ответ определяется второй оценкой. После него сравни свои достижимые выплаты — '+treeValues(c.board).join(' и ')+'.':c.kind==='R'?hint:c.kind==='B'?hint:'Твои лучшие оценки по столбцам — '+[0,1].map(j=>Math.max(c.board[0][j][0],c.board[1][j][0])).join(' и ')+'.';
 return title(c.topic)+par(c.theory)+(good?note(more,'ok')+(c.kind==='T'?tree(c):grid(c))+qq(c,1):
 '<h2>'+name+'</h2>'+par(ask)+(c.kind==='T'?tree(c,true):grid(c,'choose'))+fail()+line(action('Проверить','paircheck')+action('Подсказка','tip','bulb','link')));
}
function slider(min,max,step,v,id,label){
 return `<div class="range"><label for="${id}">${label}<output id="number">${v}</output></label><div><button aria-label="Уменьшить" data-do="less">−</button><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"><button aria-label="Увеличить" data-do="more">+</button></div></div>`;
}
function liveData(c,k){
 const [a,b,x,y,h,s]=labData(c,k);
 return `<div class="figures"><div>${a}<b>${fmt(x)}</b></div><div>${b}<b>${fmt(y)}</b></div></div>`+(h?stripRounds(c,h):'')+(s?small(s):'')+(c.kind==='T'?small('Ответ после «'+c.own[0]+'» — '+(x===y?'оба хода равноценны':c.other[+(x<y)])+'.'):'')+(c.kind==='Z'?small('Гарантированное среднее — '+fmt(Math.min(x,y))+'.'):'');
}
function experimentDay(c){
 const [ask,min,max,step,start,target,reason]=labConfig(c),v=state.lab??start,solved=state.a[4];
 const param=c.kind==='T'?'Выигрыш партнёра':c.kind==='A'?'Твоя ставка':c.kind==='B'?'Исходная доля, %':c.kind==='R'?(day===19?'Будущий вес, %':'Смен с обменом'):c.kind==='Z'||day===9?'Вероятность, %':'Премия';
 return title('Измени одно условие')+par(ask)+
 (solved?note('<b>'+param+' — '+target+'.</b> '+reason,'ok'):slider(min,max,step,v,'lab',param))+
 '<div id="live">'+liveData(c,v)+'</div>'+(solved?advance('Применить в другой ситуации'):fail()+line(action('Проверить расчёт','labcheck')+action('Условия','docs','folder','link')));
}
function finishDay(c){
 const solved=firsts(day,state),prior=records[day]?.prev;
 const text=day===30?finalStory():solved===5?'Пять точных ответов. Теперь попробуй назвать одно предположение, из-за которого твой вывод перестал бы работать.':'Вернись к условию «'+c.topic+'». Самый полезный вопрос — в какой момент ты подменила чью-то цель или изменила сразу два условия?';
 const upcoming=day<30?day+1:0;
 return title(day===30?'Последний выпуск':'Дело закрыто')+
 `<div class="paper report"><div class="paperHead"><strong>С первой попытки</strong><span>${solved} / 5</span></div>${['Условия','Главный вывод','Новая ситуация','Модель','Эксперимент'].map((q,i)=>`<div class="scoreRow"><span>${q}</span><b>${state.tries[i]===1?'✓':'Со второй или позже'}</b></div>`).join('')}</div>`+
 (prior==null?'':small('В прошлой партии — «'+c.own[prior]+'». Сейчас — «'+c.own[state.h[0][0]]+'».'))+
 (day===30?par(text):explain(text))+par(c.theory,'small')+
 (upcoming?'<h2>Дальше · '+cases[upcoming].title+'</h2>':'')+line((upcoming?nav(upcoming,'Открыть дело '+pad(upcoming)):action('Журнал','stats','stats'))+action('Переиграть','retry','reset','link'))+line(action('Карта курса','map','map','link'));
}
function dashboard(){
 const dest=location.hash;
 if(day===1){render();return}
 if(day){
   const c=episode(),p=state.page;
   document.documentElement.style.setProperty("--column",unit(day)%2*100+"%");document.documentElement.style.setProperty("--row",Math.floor(unit(day)/2)*50+"%");
   document.body.className='playing dailyPlay';
   byId('docs').classList.remove('hidden');
   stage.innerHTML=`<div class="casegrid"><section class="layout entering">${headerD(c)}${[story,predict,move,reveal,lesson,experimentDay,c=>title('За пределами редакции')+qq(c,2),finishDay][p](c)}</section>
   <aside><div class="blockprint">${art(unit(day))}</div><div class="credit"><b>${modulesList[unit(day)]}</b><span>${c.topic}</span></div>${action('Материалы дела','docs','folder','link')}</aside></div>`;
 }else{
   const central=dest==='#map'||dest==='#journal';
   byId('docs').classList.add('hidden');
   document.body.className=central?'playing indexPage':'cover home';
   stage.innerHTML=central?(dest==='#map'?mapView():statsView()):cover();
   if(byId('file'))byId('file').onchange=e=>upload(e.target.files[0]);
 }
}
function route(top=true){
 if(modal.open)modal.close();errorMessage='';
 const match=/^#day-(\d{1,2})$/.exec(location.hash);day=match?num(+match[1],1,31,0):0;
 restoring=true;
 if(day===1){s=structuredClone(records[1]?.data||empty());s.page=s.page||1;atCover=false}
 else if(day)state=structuredClone(records[day]?.data||fresh());
 dashboard();restoring=false;
 if(top){window.scrollTo(0,0);stage.focus({preventScroll:true})}
 document.title=(day?cases[day].title+' · ':'')+'Рижские дела · Теория игр';
}
function gotoHash(path){
 if(modal.open)modal.close();
 if(location.hash===path)route();else location.hash=path;
}
function refresh(withTop=true){
 record(day,state);dashboard();
 if(withTop){window.scrollTo(0,0);stage.focus({preventScroll:true});tick()}
 else{
   stage.querySelector('.entering')?.classList.remove('entering');
   const target=errorMessage?byId('casefeedback'):stage.querySelector('.note.ok');
   if(target&&target.getBoundingClientRect().bottom+70>innerHeight)target.scrollIntoView({block:'center'});
 }
}
function advanceD(){errorMessage='';state.page++;refresh()}
function grade(i,good,msg){
 state.tries[i]=(state.tries[i]||0)+1;state.a[i]=good;
 errorMessage=good?'':msg;refresh(false);if(good)tick();
}
function updateKnob(el){
 const v=Number(el.value);
 if(el.id==='lab'){state.lab=v;byId('live').innerHTML=liveData(episode(),v);byId('casefeedback').innerHTML=''}
 else state.p=v;
 byId('number').textContent=v;record(day,state);
}
document.addEventListener('input',e=>{if(['lab','frequency'].includes(e.target.id))updateKnob(e.target)});
document.addEventListener('change',e=>{if(e.target.matches('[data-design]')){
 state.design[Number(e.target.dataset.design)]=e.target.value===''?null:Number(e.target.value);record(day,state);
}});
function courseClick(cmd,i,b){
 if(cmd==='sound'||cmd==='close')return false;
 if(cmd==='installCourse'){MayakInstall.install();return true}
 if(cmd==='home'){gotoHash('');return true}
 if(cmd==='guide'){glossary();return true}
 if(cmd==='how'){method();return true}
 if(cmd==='map'||cmd==='stats'){gotoHash(cmd==='map'?'#map':'#journal');return true}
 if(/^day\d+$/.test(cmd)){gotoHash('#day-'+Number(cmd.slice(3)));return true}
 if(cmd==='export'){download();return true}
 if(cmd==='import'){byId('file').click();return true}
 if(cmd==='sync'){sync();return true}
 if(day===1)return false;
 const c=episode();
 if(cmd==='docs'){dossier();return true}
 if(cmd==='retry'){dialog('Пройти дело ещё раз?',par('Сохраним лучший результат и первый ход прошлой партии для сравнения.')+line(action('Переиграть','again')+action('Отмена','close','','link')));return true}
 if(cmd==='again'){modal.close();state=fresh();errorMessage='';refresh();return true}
 if(cmd.startsWith('grade')){
   const k=+cmd.at(-1),q=c.quiz[k];
   if(!q||state.a[k])return true;
   const msg=state.tries[k]?q.why:hintInfo[k]+' '+(k===0?c.doc[1]:k===1?c.theory.split('. ')[0]+'.':'Попробуй выписать два возможных исхода.');
   grade(k,i===q.correct,msg);return true;
 }
 switch(cmd){
   case 'forward':advanceD();break;
   case 'forecast':state.pred=i;advanceD();break;
   case 'repredict':state.page=1;refresh();break;
   case 'play':case 'roll':{
     const turn=outcomes(c,state.h,i,state.p);
     state.h.push(turn);state.flip=turn[0]*2+turn[1];
     if(c.kind==='R'&&state.h.length<5)refresh();else advanceD();break;
   }
   case 'view':state.flip=i;refresh(false);break;
   case 'choose':{
     const a=state.pick;
     if(a.includes(i))state.pick=a.filter(x=>x!==i);
     else state.pick=c.kind==='T'?a.filter(x=>(x>>1)!==(i>>1)).concat(i):a.concat(i);
     errorMessage='';refresh(false);stage.querySelector('[data-do="choose"][data-i="'+i+'"]')?.focus({preventScroll:true});break
   }
   case 'paircheck':{
     if(!state.pick.length){toast('Отметь клетки перед проверкой.');break}
     const right=correctPairs(c),ok=right.length===state.pick.length&&right.every(k=>state.pick.includes(k));
     const hint=puzzle(c)[2];
     const detail=state.tries[3]?' Нужные пары — '+right.map(k=>c.own[k>>1]+' / '+c.other[k%2]).join(', ')+'.':'';
     grade(3,ok,hint+detail);break;
   }
   case 'tip':dialog('Подсказка Кикиморы',par(puzzle(c)[2])+line(action('К таблице','close')));break;
   case 'less':case 'more':{
    const el=byId('lab')||byId('frequency');
    if(cmd==='less')el.stepDown();else el.stepUp();updateKnob(el);break;
   }
   case 'labcheck':{
    const [,,,,start,target,why]=labConfig(c),v=state.lab??start;
    grade(4,v===target,(state.tries[4]?'Получается '+target+'. ':'Попробуй '+(v<target?'увеличить':'уменьшить')+' значение. ')+why);break;
   }
   case 'design':{
    const ix=c.board.flat(2).findIndex((n,k)=>state.design[k]!==n);
    if(ix===-1){state.saved=true;errorMessage='';refresh(false);stage.querySelector('h2')?.scrollIntoView({block:'center'})}
    else{errorMessage='Сверь пару «'+c.own[ix>>2]+' / '+c.other[(ix>>1)%2]+'». Проверь число для '+(ix%2?'совета':'редакции')+'.';refresh(false)}
    break;
   }
 }
 return true;
}
addEventListener('hashchange',()=>route());
route();
if(remote){setStatus('Подключение…');stage.inert=typeof navigator==='undefined'||navigator.onLine!==false;sync().finally(()=>{stage.inert=false})}
if(!storageOK)toast('Хранилище недоступно. Сохрани результаты в журнале.');

