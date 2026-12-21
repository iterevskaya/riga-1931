// Optional installation UI. The downloaded HTML remains usable without a server.
const MayakInstall = (() => {
  const available = typeof navigator !== 'undefined' && /^https?:$/.test(location.protocol);
  const isApple = available && (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1));
  const isAndroid = available && /Android/.test(navigator.userAgent);
  const standalone = () => available && (navigator.standalone === true ||
    matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches);
  let promptEvent = null, installed = false, preparing = false;
  let offline = 'Готовим курс для занятий без интернета…';
  const launch = '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>';
  const share = '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M12 2v13M8 6l4-4 4 4M7 9H4v13h16V9h-3"/></svg>';
  const button = () => !available || installed || standalone() ? '' :
    '<button class="installBtn" data-do="installCourse">'+launch+'Установить</button>';
  const hint = () => available ? '<p class="offlineInfo" data-offline role="status">'+offline+'</p>' : '';
  function status(text){
    offline=text;
    for(const n of document.querySelectorAll('[data-offline]'))n.textContent=text;
  }
  function directions(){
    const phone = '<ol><li>Открой курс в <b>Safari</b>. Если ссылка открылась внутри другого приложения, выбери «Открыть в Safari».</li>'+
      '<li>Нажми <b>'+share+' Поделиться</b>. В компактном режиме сначала нажми «…».</li>'+
      '<li>Выбери <b>На экран «Домой»</b>. Если пункта нет, добавь его через «Редактировать действия».</li>'+
      '<li>Включи <b>«Открыть как веб-приложение»</b>, если есть такой переключатель, и нажми <b>«Добавить»</b>.</li></ol>';
    const pc = '<ol><li>Открой курс в <b>Chrome</b> или <b>Edge</b>.</li><li>Нажми значок установки в адресной строке или найди установку приложения в меню браузера.</li><li>Подтверди установку. Ярлык можно закрепить на панели задач.</li></ol><p>На Mac в Safari выбери «Файл» → «Добавить в Dock».</p>';
    const android = '<ol><li>Открой курс в <b>Chrome</b> и нажми «⋮».</li><li>Выбери «Добавить на главный экран» → «Установить».</li></ol>';
    const sections=[['iPhone и iPad',phone],['Android',android],['Компьютер',pc]];
    const platform=isApple?0:isAndroid?1:2;
    const guide=sections[platform][1]+sections.filter((_,i)=>i!==platform).map(([name,body])=>'<details><summary>'+name+'</summary>'+body+'</details>').join('');
    const backUp=remote?'<p class="small">Для общего журнала войди с той же учётной записью. Перед сменой устройства дождись отметки «Синхронизировано».</p>':
      '<p class="small">На iPhone у приложения отдельный журнал. Если ты уже начала курс, перед установкой сохрани копию. В приложении открой «Журнал» → «Загрузить копию».</p>';
    const saveCopy=!remote && Object.keys(records).length ? line(action('Сохранить копию','export','doc','link')):'';
    dialog('Установка курса','<section class="installSheet"><div class="appBadge"><img width="56" height="56" alt="" src="./apple-touch-icon.png"><div><strong>Рижские дела</strong><small>Теория игр · 30 дел</small></div></div>'+
      guide+backUp+saveCopy+'<p class="small">Первый раз открой приложение с иконки при включённом интернете. В журнале появится отметка о готовности к работе без сети.</p>'+hint()+line(action('Понятно','close'))+'</section>');
  }
  async function install(){
    if(!promptEvent || isApple){directions();return}
    const request=promptEvent;promptEvent=null;
    try{await request.prompt();const choice=await request.userChoice;
      if(choice.outcome==='accepted')hide();
    }catch{directions()}
  }
  function hide(){installed=true;promptEvent=null;for(const b of document.querySelectorAll('.installBtn'))b.hidden=true}
  async function register(){
    if(preparing)return;
    if(!('serviceWorker' in navigator) || !window.isSecureContext){
      status('Этот браузер не поддерживает автономную загрузку курса.');return;
    }
    preparing=true;
    const error='Офлайн-копия пока недоступна. Открой курс с интернетом и обнови страницу.';
    try{
      const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
      const probe=async()=>{
        const active=reg.active;
        if(!active)return;
        const channel=new MessageChannel();
        const timer=setTimeout(()=>{channel.port1.close();status(error)},10000);
        channel.port1.onmessage=e=>{
          clearTimeout(timer);channel.port1.close();
          if(!e.data?.ready){status(error);return}
          if(e.data.release!==document.documentElement.dataset.release){
            status('Готово обновление. Закрой и снова открой приложение.');return;
          }
          status('Курс доступен без интернета.'+(remote?' При подключении журнал синхронизируется.':''));
        };
        active.postMessage('MAYAK_READY',[channel.port2]);
      };
      navigator.serviceWorker.addEventListener('controllerchange',probe);
      const timer=setTimeout(()=>status(error),35000);
      navigator.serviceWorker.ready.then(()=>{clearTimeout(timer);probe()});
      const pending=reg.installing;
      pending?.addEventListener('statechange',()=>{if(pending.state==='redundant'&&!reg.active){clearTimeout(timer);status(error)}});
      addEventListener('online',()=>{reg.update().catch(()=>{});probe()});
    }catch{preparing=false;status(error)}
  }
  if(available){
    addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event});
    addEventListener('appinstalled',hide);
    addEventListener('load',register,{once:true});
  }
  return {button,hint,install};
})();
