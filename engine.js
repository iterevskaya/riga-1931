// All game calculations are deterministic except the explicitly randomised inspection games.
const modulesList=['Два редактора','Поиски равновесия','Ход за ходом','Цена доверия','Кому верить','Последний выпуск'];
const recordRows=rawCases.trim().split(/\n\s*\n/);
const cases=[null,{id:1,title:'Цена молчания',topic:'Дилемма заключённого',theory:'При разовой встрече обоим выгодно нарушить договор. Вместе они теряют часть возможного выигрыша. Не путай личную выгоду с совместной.'},...recordRows.map((row,k)=>{
  const [a,story,b,c,theory,...quiz]=row.split('\n'),[title,topic,actor,kind,own,other,nums,rule]=a.split('|'),v=nums.split(' ').map(Number);
  return {id:k+2,title,topic,actor,kind,own:own.split(','),other:other.split(','),board:[[[v[0],v[1]],[v[2],v[3]]],[[v[4],v[5]],[v[6],v[7]]]],rule,story,doc:b.split('|'),news:c.split('|'),theory,quiz:quiz.map(line=>{
    const [text,a,b,c,index,why]=line.split('|');return {text,opts:[a,b,c],correct:Number(index),why}
  })};
})];
const issues=cases.slice(1,31);
const pad=n=>String(n).padStart(2,'0');
const unit=n=>n===31?0:Math.floor((n-1)/5);
const fmt=x=>String(Number(x.toFixed(2))).replace('.',',').replace('-','−');
function nextOpponent(c,h,own=0){
  if(c.kind==='T')return Game.best(c.board,1,own)[0];
  if(c.kind==='B')return +c.rule.split(' ')[3];
  if(c.kind!=='R')return +c.rule;
  if(c.rule==='never')return 1;
  if(c.rule==='grim')return +h.some(r=>r[0]===1);
  if(c.rule==='noise'&&h.length===2)return 1;
  return h.length?h.at(-1)[0]:0;
}
function total(c,h,w=0){return h.reduce((a,[x,y])=>a+c.board[x][y][w],0)}
function outcomes(c,h,me,p=50,rand=Math.random){
  if(c.kind==='Z'){
    const [a,b]=mix(c,p);
    return [+(rand()>=p/100),a===b?+(rand()>=.5):+(a>b)];
  }
  return [me,nextOpponent(c,h,me)];
}
function mix(c,p){
  return [0,1].map(j=>(p*c.board[0][j][0]+(100-p)*c.board[1][j][0])/100);
}
function posterior(c,p){
  const [,a,b]=c.rule.split(' ').map(Number),x=p*a/100,y=(100-p)*b/100;
  return [x,y,x/(x+y)];
}
function altPath(c,plan){
  const h=[];for(const choice of plan)h.push([choice,nextOpponent(c,h,choice)]);return h;
}
function eqList(b){return [0,1,2,3].filter(i=>Game.equilibrium(b,i>>1,i%2))}
function treeValues(b){return b.map((row,i)=>row[Game.best(b,1,i)[0]][0])}
const tnames=['Кто решает','Прогноз','Партия','Расчёт','Проверка','Эксперимент','Перенос','Итог'];
const fresh=()=>({page:0,pred:null,h:[],p:50,a:[],tries:[],pick:[],lab:null,saved:false,tryAgain:false,design:[],flip:0});
function correctPairs(c){
 if(c.kind==='T')return c.board.map((r,i)=>i*2+Game.best(c.board,1,i)[0]);
 if(c.kind==='B')return [0,1];
 if(c.kind==='R')return [0,2];
 return [0,1].flatMap(j=>Game.best(c.board,0,j).map(i=>2*i+j));
}
function puzzle(c){
 const b=c.board, [u,v]=c.own,[x,y]=c.other;
 if(c.kind==='T')return ['Найди ответ в обеих ветвях','Выбери по одному исходу после каждого твоего действия. Сравни очки второго игрока внутри каждой ветви.','В каждой строке выбирай большее второе число. Затем сравни первые числа оставшихся исходов.'];
 if(c.kind==='B')return ['Отдели гипотезу от решения','Если выбрано «'+u+'», какие два исхода ещё возможны до вскрытия? Отметь оба.','Действие задаёт строку. Скрытый тип задаёт столбец. Тип нельзя выбрать по своему желанию.'];
 if(c.kind==='R')return ['Проверь соблазн нарушить договор','Партнёр сегодня выбрал «'+x+'». Отметь оба результата, которые зависят от твоего хода в этой смене.','Фиксируй первый столбец и сравнивай свои числа. Выгода сегодня не учитывает реакцию завтра.'];
 return ['Выбери лучшие ответы','В каждом столбце отметь все клетки с наибольшим твоим выигрышем в этом столбце. При равенстве отметь обе.','Сопоставляй только первые числа сверху вниз. Не сравнивай два разных столбца.'];
}
function labConfig(c){
 let n=c.id;
 if(c.kind==='T'){
   const a=c.board[0][1][1],max=Math.max(9,a+3);
   return ['Измени только выигрыш второго игрока в верхней левой клетке. Какое наименьшее целое число заставит его строго предпочесть «'+c.other[0]+'» после «'+c.own[0]+'»?',-8,max,1,-8,a+1,'Сравниваем со второй оценкой справа, '+fmt(a)+'. Чтобы исключить ничью, прибавляем единицу.'];
 }
 if(c.kind==='R'){
   if(n===19)return ['При каком наименьшем δ постоянный обмен по 3 не хуже немедленного нарушения с последующим наказанием? Выбери процент будущего веса.',0,90,5,0,50,'3 ≥ 5(1 − δ) + δ. Переносим, 4δ ≥ 2. При δ = 0,5 получаем равенство.'];
   const plans=Array.from({length:6},(_,k)=>Array.from({length:5},(_,i)=>+(i>=k)));
   const values=plans.map(p=>total(c,altPath(c,p)));
   return ['Испытай шесть планов. Сколько первых смен нужно делиться, а затем всё скрывать, чтобы набрать больше всего очков за пять смен? При равенстве выбери самое короткое сотрудничество.',0,5,1,0,values.indexOf(Math.max(...values)),'Сравни суммы для 0–5 открытых смен. Они равны '+values.join(', ')+'. Мы сравнили эти шесть планов с заданным правилом соперника.'];
 }
 if(c.kind==='B'){
   const [,a,b]=c.rule.split(' ').map(Number);
   let k=0;while(posterior(c,k)[2]<=.5)k+=5;
   return ['Измени исходную долю первого типа. Найди наименьшую долю с шагом в 5 процентных пунктов, при которой после сигнала первый тип строго вероятнее второго.',0,100,5,0,k,'Вес первого типа должен быть строго больше второго. Сравни p × '+a+' и (100 − p) × '+b+' до округления.'];
 }
 if(c.kind==='Z')return ['Выбери частоту пирса в процентах, которая максимизирует худший из двух средних выигрышей.',0,100,5,0,+c.rule,'Уравняй оба средних. Сдвиг частоты в любую сторону уменьшит один из двух результатов.'];
 if(c.kind==='A')return ['Твоя оценка 8. Выбери наименьшую целую ставку, с которой выиграешь у ставки 7, но не купишь дороже своей оценки при ставке противника 8. При равенстве выигрывает другой.',0,12,1,0,8,'Нужно перебить 7. Ставка 8 также избегает переплаты при любом ином предложении.'];
 if(n===9)return ['Меняй шанс совместной переправы. Какой наименьший процент с шагом 5 даёт парому строго больше 4 в среднем?',0,100,5,0,45,'4 / 9 ≈ 44,44 процента. Первое доступное значение выше порога — 45 процентов.'];
 const b=c.board,threshold=Math.max(...[0,1].map(j=>b[1][j][0]-b[0][j][0]))+1;
 return ['Добавь к обоим твоим выигрышам за «'+c.own[0]+'» одну и ту же целую премию. Какой минимум сделает этот вариант строго лучше второго при обоих ответах?',0,Math.max(8,threshold+2),1,0,Math.max(0,threshold),'Нужно покрыть наибольшее отставание первого хода и превысить его хотя бы на единицу. Равенства недостаточно.'];
}
function labData(c,k){
 const b=c.board;
 if(c.kind==='R'){
   if(c.id===19){const d=k/100;return ['Бесконечный обмен','Сразу нарушить',3/(1-d),5+d/(1-d)]}
   const h=altPath(c,Array.from({length:5},(_,i)=>+(i>=k)));
   return ['Твоя сумма','Сумма партнёра',total(c,h),total(c,h,1),h];
 }
 if(c.kind==='T')return ['Ответ слева','Ответ справа',k,b[0][1][1]];
 if(c.kind==='B'){const [a,b,p]=posterior(c,k);return ['Первый тип со знаком','Второй тип со знаком',a,b,null,'Доля первого среди получивших сигнал — '+fmt(p*100)+' %.']}
 if(c.kind==='Z')return ['Патруль у пирса','Патруль у склада',...mix(c,k)];
 if(c.kind==='A')return ['Соперник ставит 7','Соперник ставит 8',k>7?1:0,0,null,'Лот при ставке 7 — '+(k>7?'твой':'чужой')+'. При ставке 8 — '+(k>8?'твой с нулевой прибылью':'чужой')+'.'];
 if(c.id===9)return ['Паром','Мост',9*k/100,4];
 return ['Разница при «'+c.other[0]+'»','Разница при «'+c.other[1]+'»',b[0][0][0]+k-b[1][0][0],b[0][1][0]+k-b[1][1][0],null,'Из первой строки с премией вычитаем вторую. Нужны два положительных числа.'];
}

