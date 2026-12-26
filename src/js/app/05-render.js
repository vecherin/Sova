  /* ---------- render ---------- */
  let view='home',openList=null,showDone=false,sayOverride=null,lastKey='',preview=null;
  // The home speech card speaks once on entering a hunger zone (not at every render).
  // Never interrupt a specific action, a conversation, a tour, sleep or illness.
  let announcedMealZone='';
  const hungerWord=()=>S.hunger>HUNGRY_YELLOW?'Сытая':S.hunger>0?'Хочет есть':'Голодная';
  function go(v,arg){if(v==='hall'&&!DEMO.render)v='home';if(v==='fullLibrary'||v==='library')return openHomeLibrary(v==='fullLibrary');if(v==='shop'){closeCareSafe();const ms=marsSay,was=view;if(view!=='home'){view='home';render()}marsSay=ms;window.scrollTo(0,0);return showPane(2,was==='home')}
    if(v===view&&v!=='home'&&!arg)v='home';closeCareSafe();$('peek').classList.remove('on');const wasHome=view==='home';view=v;if(arg)openList=arg;listMenu=false;confirmDel=null;showListDone=false;window.scrollTo(0,0);$('app').scrollTop=0;render();if(v==='home'&&!wasHome)showPane(0)}
  function taskRow(x,t,opts){
    const o=opts||{};const dl=x.due?dueLabel(x.due,t):null;if(dl&&o.soft&&dl.cls==='past')dl.cls='muted-past';
    const g=x.goal&&S.goals?S.goals.find(y=>y.id===x.goal):null;
    const steps=x.steps.length?`<span>${ic('i-steps','mi')}${x.steps.filter(s=>s.done).length}/${x.steps.length}</span>`:'';
    const meta=[o.source&&x.planned&&!x.done?`<span>${x.planned===today()?'Сегодня':x.planned===tomKey()?'Завтра':esc(x.planned)}</span>`:'',o.showList&&x.list!=='inbox'?`<span><i class="ldot" style="width:8px;height:8px;background:${listColor(x.list)}"></i>${esc(listName(x.list))}</span>`:'',dl&&(!x.done||counted(x))?`<span class="${dl.cls}">${ic('i-flag','mi')}${dl.txt}</span>`:'',steps,x.reminder&&!x.done&&!repeatPaused(x)?`<span>${ic('i-bell','mi')}${fmtTime(x.reminder)}</span>`:'',x.repeat?`<span>${ic('i-repeat','mi')}${repeatPaused(x)?'На паузе · ':''}${repeatLabel(x)}${counted(x)?' · '+hitLabel(x):''}</span>`:'',g?`<span>${ic('i-sprout','mi')}${esc(g.title)}</span>`:''].join('');
    const right=o.plus&&x.planned&&x.planned!==planDay()?`<button class="plus on" type="button" data-act="unplan" data-id="${x.id}" aria-label="Снять с плана: ${esc(x.title)}">✓</button>`:o.plus?`<button class="plus ${x.planned===planDay()?'on':''}" type="button" data-act="togglePlan" data-id="${x.id}" aria-label="${x.planned===planDay()?'Убрать из':'Добавить в'} ${closed()?'завтра':'сегодня'}: ${esc(x.title)}">${x.planned===planDay()?'✓':'+'}</button>`
      :(o.unplan&&!x.done&&!x.repeat?`<button class="del" type="button" data-act="unplan" data-id="${x.id}" aria-label="Убрать из ${closed()?'завтра':'сегодня'}">${ic('i-x')}</button>`:'<span></span>');
    const inner=`
      <button class="check" type="button" data-act="done" data-id="${x.id}" ${o.lock||!canCheck(x)?'disabled':''} aria-label="${x.done?'Вернуть':'Отметить'}: ${esc(x.title)}">${ic('i-check')}</button>
      <button class="rbody" type="button" data-act="edit" data-id="${x.id}"><div class="rtitle">${esc(x.title)}</div>${meta?`<div class="rmeta">${meta}</div>`:''}</button>
      ${o.swipe&&x.repeat&&!x.done?'<button type="button" class="moreRep" data-act="tray" aria-label="Действия с повтором"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button>':right}`;
    if(o.swipe&&x.repeat&&x.planned===today()&&!closed())return `<li class="swipe repeat-swipe" data-id="${x.id}">
      <div class="swipe-bg" aria-hidden="true"><span class="l">✓ Сделано</span><span class="r">Действия</span></div>
      <div class="repeat-tray" role="group" aria-label="Действия с повтором" inert>
        <button type="button" data-act="edit" data-id="${x.id}">Настроить<br>повтор</button>
        <button type="button" data-act="skipDate" data-id="${x.id}" data-day="${today()}">Убрать на<br>сегодня</button><button data-act="cancelTray" aria-label="Закрыть действия" type="button">×</button>
      </div><div class="row">${inner}</div></li>`;
    if(o.swipe)return `<li class="swipe" data-id="${x.id}"><div class="swipe-bg" aria-hidden="true"><span class="l">✓ Сделано</span><span class="r">На завтра →</span></div><div class="row">${inner}</div></li>`;
    return `<li class="row ${x.done?'done':''}">${inner}</li>`;
  }
  function render(){
    tick();
    libTick();
    owlWhere();
    streakCheck();
    medalCheck();
    const st=status(),t=st.t,isClosed=closed(),said=sayOverride;
    ['home','calendar','mail','lists','list','diary','hall','library','rewards'].forEach(v=>$('v-'+v).hidden=view!==v);
    $('feathers').textContent=Math.round(S.feathers);
    document.querySelectorAll('.dk[data-view]').forEach(d=>{if(d.dataset.view===view||(view==='list'&&d.dataset.view==='lists'))d.setAttribute('aria-current','page');else d.removeAttribute('aria-current')});
    if(view!=='home')classicRoom=false;
    if(view==='home')renderHome(st,t,isClosed);
    if(view==='calendar')renderCalendar(t,isClosed);
    if(view==='mail')renderMail(t);
    if(view==='lists')renderLists();
    if(view==='diary')renderDiary(t);
    if(view==='list')renderList(t);
    if(view==='library')renderLibrary();
    if(view==='rewards')renderRewards();
    if(view==='hall'){$('hallScene').dataset.night=isDark(t)?'1':'0';$('hallScene').dataset.xmas=xmasOn(t)?'1':'0';$('hallScene').dataset.orn=treeOn().join(' ');$('hallScene').dataset.gmode=(S.xmas&&S.xmas.mode)||'blink'}
    renderGone();
    syncScenery();
    faceCheck(); // v59: a moment of joy that happened while the owl was out of sight
    if(DEMO.after)DEMO.after(); // build hook: the backup reminder in Sofia's build
    save();
    // the owl speaks where Sofia is looking: in the room, or peeking from the side
    if(said&&!roomVisible()&&!(view==='home'&&pane!==0)){peekSay(said);if(view!=='home')sayOverride=null}
    if(pending.length){const p=pending.pop();pending=[];if(!tourOn&&S.toured)push(p)}
  }
  function renderHome(st,t,isClosed){
    $('date').textContent=new Date(t).toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
    if(DEMO.render)DEMO.render(t);
    renderWindow();renderJar();
    const sc=$('scene');const mood=tourOn?(tourI===0?'happy':'ok'):(preview||st.mood);sc.dataset.mood=mood;sc.dataset.food=!tourOn&&!preview&&st.hz==='yellow'?'think':'';sc.dataset.night=isDark(t)?'1':'0';sc.dataset.season=seasonOf(t);sc.dataset.snow=snowDay(t)?'1':'0'; /* v52: dusk and weather follow the season */sc.dataset.all=st.allDone&&!tourOn?'1':'0';
    if(!$('care').hidden)renderTags(mood);
    sc.dataset.pause=S.pause&&!tourOn?(S.pause.kind==='trip'?'trip':'1'):'0';sc.dataset.scarf=S.scarf?'1':'0';sc.dataset.lights=S.lightsOff?'0':'1';sc.dataset.bed=S.decor&&S.decor.bed?'1':'0';sc.dataset.yarn=S.decor&&S.decor.yarn?'1':'0';sc.dataset.shelf=S.decor&&S.decor.shelf?'1':'0';sc.dataset.shelf2=S.decor&&S.decor.shelf2?'1':'0';const away=owlAway();sc.dataset.away=away?'1':'0';sc.dataset.door=libOn()?'1':'0';sc.dataset.doorNew=S.doorNew&&!away?'1':'0';renderShelf();
    // the lantern by the owl is the streak: lit today, waiting for today's first task, or out
    const ls=lanternState();if(sc.dataset.streak&&sc.dataset.streak!=='on'&&sc.dataset.streak!=='full'&&(ls==='on'||ls==='full')){sc.classList.add('lantern-lit');setTimeout(()=>sc.classList.remove('lantern-lit'),1300)}
    sc.dataset.streak=ls;$('streak').textContent=S.streak||'';
    $('lantern').setAttribute('aria-label',(S.streak?`Фонарик серии: ${cnt(S.streak,'день','дня','дней')} подряд`:'Фонарик серии не горит')+(ls==='full'?', сегодня всё сделано':'')+'. Нажми — сова подскажет');

    $('owlName').textContent=S.owlName||'Сова';
    const hh=$('hudHunger');hh.hidden=!(S.sick||st.hz!=='green');hh.classList.toggle('mid',!S.sick&&st.hz==='yellow');$('hudHungerTxt').textContent=S.sick?'Болеет':st.hz==='red'?'Голодная':'Хочет есть';
    if(!$('care').hidden)renderCare();
    const mealZone=!tourOn&&!preview&&!S.pause&&!S.sick&&!S.gone&&mood!=='sleep'&&st.hz!=='green'?st.hz:'';
    if(!mealZone)announcedMealZone='';
    const announce=mealZone&&mealZone!==announcedMealZone&&!sayOverride&&pane===0&&!T&&!E&&!owlAway();
    const key=[mood,st.hz,st.items.length,doneToday(),unreadLetters().length,isClosed,st.morningLate,st.allDone].join('|');
    $('bubble').hidden=tourOn&&tourI===0;
    if(tourOn){$('say').textContent='Нажми на мои слова — и мы поговорим.';lastKey=''}
    else if(pane===2){if(key!==lastKey)$('say').textContent=(preview&&PREVIEW[preview])||phrase(st)}
    else if(owlAway()&&!sayOverride){$('owlName').textContent='Комната';$('say').textContent='Сова, наверное, читает у камина. Загляни на книжную полку.'}
    else if(announce){const rc=readingClock.state(),active=rc&&rc.since!==null;$('say').textContent=active?pick(mealZone==='yellow'?['Я проголодалась. Покормишь меня?','Не пора ли сделать паузу и перекусить?','М-м… Книжка интересная, но мышка бы не помешала.']:['Хочу кушать… Покормишь?','Животик урчит. Покормишь меня?']):mealZone==='yellow'?'Я проголодалась. Покормишь меня?':'Хочу кушать… Покормишь?';announcedMealZone=mealZone}
    else if(sayOverride||key!==lastKey)$('say').textContent=sayOverride||(preview&&PREVIEW[preview])||phrase(st);
    lastKey=key;if(pane!==2||tourOn)sayOverride=null; // in the shop Mars does the talking; the owl's words wait for her room
    paneUI();
    // calendar art
    const d=new Date(t);$('calMonth').textContent=d.toLocaleDateString('ru-RU',{month:'short'}).replace('.','').toUpperCase();$('calDay').textContent=d.getDate();
    const ml=$('mailThing');ml.dataset.letter=unreadLetters().length?'1':'0';
    const inboxN=S.tasks.filter(unresolved).length;
    {const late=S.tasks.filter(x=>!stepDone(x)&&!legacyRepeat(x)&&x.due&&dayDiff(x.due,t)<0).length,cb=$('calBadge');cb.hidden=!late;cb.textContent=late;
     $('calThing').setAttribute('aria-label','Календарь: все дела по срокам'+(late?`, просрочено ${cnt(late,'дело','дела','дел')}`:''))}
    const badge=$('mailBadge');badge.hidden=!unreadLetters().length;badge.textContent=unreadLetters().length;
    ml.setAttribute('aria-label',`Почта${unreadLetters().length?': есть письмо от совы':''}, во «Входящих» ${cnt(inboxN,'запись','записи','записей')}`);
    // today
    $('todayH').textContent=isClosed?'Завтра':'Сегодня';
    const pc=S.pause&&!tourOn?pauseCard():'';
    const items=st.items;
    $('todayCount').textContent=items.length&&!st.allDone?`${items.filter(x=>x.done).length} из ${items.length}`:'';
    let h='';
    if(isClosed){
      h=items.length?`<ul class="list">${items.map(x=>taskRow(x,t,{lock:true,unplan:true})).join('')}</ul><p class="note" style="margin-top:8px">День закрыт. Это дела, которые ты выбрала на завтра.</p>`
        :`<div class="empty">День закрыт. Хочешь заранее выбрать дела на завтра?<button class="secondary" type="button" data-act="go" data-view="calendar">Открыть календарь</button></div>`;
    }else if(st.allDone){
      h=`<div class="celebrate"><b>Всё на сегодня сделано!</b><span class="muted" style="font-weight:700">${cnt(items.length,'дело','дела','дел')} из ${items.length}. Можно отдыхать.</span>
        <button class="link" type="button" data-act="toggleDone">${showDone?'Скрыть сделанное':'Показать сделанное'}</button></div>
        ${showDone?`${repeatFilter(items)}<ul class="list done-list">${items.filter(x=>!S.hideDoneRepeats||!x.repeat).map(x=>taskRow(x,t,{})).join('')}</ul>`:''}`;
    }else if(items.length){
      h=`<ul class="list">${items.sort((a,b)=>a.done-b.done).map(x=>taskRow(x,t,{showList:true,soft:true,swipe:!x.done})).join('')}</ul>`;
      if(!S.swiped)h+=`<p class="swipe-hint">Вправо: готово. Влево: разовое дело на завтра, у повтора длинный свайп открывает действия.</p>`;
    }else if(S.pause&&!tourOn){h='';
    }else{
      h=letter('morning')?`<div class="empty">День пока пустой. Сова оставила письмо, давай вместе выберем дела.<button class="primary" type="button" data-act="openLetter" data-kind="morning">Открыть письмо</button></div>`
        :`<div class="empty">День пока пустой. Выбери в календаре, что сделать сегодня.<button class="secondary" type="button" data-act="go" data-view="calendar">Открыть календарь</button></div>`;
    }
    if(!isClosed){
      const k=today(),skips=S.tasks.filter(x=>skippedDate(x,k));
      if(skips.length)h+=`<details class="day-skips"${daySkipsOpen?' open':''}><summary>Убрано на сегодня: ${skips.length}</summary>${skips.map(x=>`<div><span>${esc(x.title)}</span><button type="button" class="link" data-act="restoreDate" data-id="${x.id}" data-day="${k}" aria-label="Вернуть сегодня: ${esc(x.title)}">Вернуть</button></div>`).join('')}</details>`;
    }
    $('todayBody').innerHTML=pc+h;
    const ds=$('todayBody').querySelector('.day-skips');if(ds)ds.ontoggle=()=>{if(ds.isConnected)daySkipsOpen=ds.open};
    const trayRow=trayId&&Array.from($('todayBody').querySelectorAll('li.repeat-swipe')).find(li=>li.dataset.id===trayId);
    if(trayRow)openRepeatTray(trayRow,false);else trayId=null;
  }
  function renderCalendar(t,isClosed){
    $('calNote').textContent=isClosed?'День закрыт. Плюсиком выбирай дела на завтра.':'Все дела по срокам. Плюсиком бери то, что хочешь сделать сегодня.';
    const open=S.tasks.filter(x=>!x.done&&!x.repeat); // v53: «Входящие» too — a task without a list must be findable
    const g={past:[],today:[],tomorrow:[],week:[],later:[],none:[]};
    open.forEach(x=>{if(!x.due)return g.none.push(x);const d=dayDiff(x.due,t);if(d<0)g.past.push(x);else if(d===0)g.today.push(x);else if(d===1)g.tomorrow.push(x);else if(d<=7)g.week.push(x);else g.later.push(x)});
    const by=(a,b)=>(a.due||'9').localeCompare(b.due||'9');
    const sec=(title,arr)=>arr.length?`<div class="group"><h3>${title}</h3><ul class="list">${arr.sort(by).map(x=>taskRow(x,t,{plus:true,showList:true,lock:isClosed})).join('')}</ul></div>`:'';
    const out=sec('Срок прошёл',g.past)+sec('Срок сегодня',g.today)+sec('Срок завтра',g.tomorrow)+sec('На этой неделе',g.week)+sec('Позже',g.later)+sec('Без срока',g.none);
    const series=S.tasks.filter(x=>x.list==='inbox'&&x.repeat&&!x.done);
    const repeats=series.length?'<div class="group"><h3>Повторы без списка</h3><ul class="list">'+series.map(x=>taskRow(x,t,{source:true,lock:isClosed})).join('')+'</ul></div>':'';
    $('calBody').innerHTML=(out+repeats)||'<div class="empty">Дел пока нет. Добавь первое кнопкой «+».</div>';
  }
  const LETTER_NAME={morning:['Письмо от совы','Поговорим про сегодня'],evening:['Вечернее письмо','Как прошёл день и что завтра'],week:['Письмо: обзор недели','Оглянемся на неделю'],mars:['Записка от Марса','Про старый дом и один ключ'],card:['Открытка от совы','Из елового леса'],pread:['Вечер у камина','Один вопрос: читала сегодня?']};
  function renderMail(t){
    const lt=unreadLetters();
    $('letterBox').innerHTML=lt.length?lt.map(l=>`<div class="letter"><svg aria-hidden="true"><use href="#i-env"/></svg><div><b>${LETTER_NAME[l.kind][0]}</b><p>${LETTER_NAME[l.kind][1]}</p></div>
        <button class="primary" type="button" data-act="openLetter" data-kind="${l.kind}">Прочитать</button></div>`).join('')
      :`<div class="letter read"><svg aria-hidden="true"><use href="#i-env"/></svg><div><b>Писем нет</b><p>${hourOf(t)<EVE&&!closed()&&!S.letters.some(l=>l.kind==='evening'&&l.day===today())?'Вечером придёт письмо: подведём день.':'Новое письмо от совы придёт завтра утром.'}</p></div></div>`;
    const inbox=S.tasks.filter(unresolved);
    $('inboxCount').textContent=inbox.length?cnt(inbox.length,'запись','записи','записей'):'';
    $('inboxList').innerHTML=inbox.length?inbox.map(x=>taskRow(x,t,{plus:!x.repeat,lock:closed(),source:true})).join('')
      :'<li class="note">Пусто. Кнопка «+» внизу добавляет сюда новые записи.</li>';
  }
  function renderLists(){
    const pz=S.pause;
    $('pauseNote').textContent=pz?(pz.kind==='trip'?'Сейчас отпуск: сова в гостях у тётушки.':'Сейчас пуховые дни: сова рядом, под пледом.')
      :'Заболела или уезжаешь? Сова подождёт: не проголодается, фонарик не погаснет, сроки целей подвинутся.';
    $('pauseBtn').textContent=pz?(pz.kind==='trip'?'Я вернулась':'Мне лучше'):'Поставить на паузу';
    const inN=S.tasks.filter(unresolved).length;
    const inboxRow=`<li><button class="lrow" type="button" data-act="go" data-view="list" data-list="inbox"><i class="lic" style="background:var(--muted)">${ic('i-env')}</i><b>Входящие</b><span>${inN||''}</span>${ic('i-chev','chev')}</button></li>`;
    const rows=inboxRow+S.lists.map(l=>{const n=S.tasks.filter(x=>x.list===l.id&&!x.done).length;
      return `<li><button class="lrow" type="button" data-act="go" data-view="list" data-list="${l.id}"><i class="lic" style="background:${listColor(l.id)}">${ic('i-list')}</i><b>${esc(l.name)}</b><span>${n||''}</span>${ic('i-chev','chev')}</button></li>`}).join('');
    $('listCards').innerHTML=(rows||'<li class="note" style="padding:14px">Списков пока нет. Придумай первый: например, «Дом» или «Учёба».</li>')
      +`<li><button class="lrow add" type="button" data-act="addList"><i class="lic">${ic('i-plus')}</i>Новый список</button></li>`;
  }
