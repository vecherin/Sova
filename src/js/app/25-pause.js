  /* ---------- v59: «Пуховые дни» — a pause while Sofia is ill or out of strength ----------
     Legend: when someone in an owl's home falls ill, the owls fluff up their down, wrap everyone in blankets, and the chores wait.
     While S.pause = {since, from (day key), until (day key or null)}: hunger, illness, the lantern, the fire, wilting and goal deadlines
     stand still (02-time, 07-goals, 22-library); no letters; today's tasks go back to their lists. A task done anyway still brings leaves.
     The end — «Мне лучше» or the chosen day: deadlines of open goals move on by the days of the pause, the owl throws off the blanket. */
  // two kinds (Ilya, 4.12): sick — «Пуховые дни», the owl stays and keeps Sofia company; trip — «Отпуск», the owl packs a suitcase
  // and flies to visit her aunt in the fir forest, sends postcards, comes back when Sofia does
  const PAUSE_KIND={sick:{name:'Пуховые дни',ask:'Болею или нет сил',len:[['Пока не станет лучше',0],['Три дня',3],['Неделю',7]],
      legend:'Когда совам холодно или нездоровится, они распушают перья — под ними тепло, как под пуховым одеялом. Так совы пережидают трудные дни: тихо, тепло и без дел. Поэтому такие дни зовутся пуховыми.',
      what:['Я не проголодаюсь и не заболею','Фонарик и камин не погаснут','Ростки не завянут, сроки целей подвинутся','Писем не будет — только тишина и чай']},
    trip:{name:'Отпуск',ask:'Уезжаю',len:[['Пока не вернусь',0],['Неделю',7],['Две недели',14]],
      legend:'Когда ты уезжаешь, я тоже собираю чемодан и лечу в гости к тётушке в еловый лес. Пока нас нет, дом спит и ждёт.',
      what:['Я не проголодаюсь — тётушка накормит','Фонарик и камин не погаснут','Ростки не завянут, сроки целей подвинутся','Вместо писем — открытки из леса']}};
  const pauseKind=()=>S.pause&&S.pause.kind||'sick';
  const TRIP_CARDS=['Привет из елового леса! Тётушка печёт пироги с брусникой. Скучаю. Твоя сова.',
    'Тут столько снега, что я провалилась в сугроб по самые ушки. Отдыхай хорошо!','Ходили с тётушкой смотреть на звёзды. Одна была похожа на твой фонарик.',
    'Белка-соседка передаёт привет. Я ей рассказала про Марса — она не верит, что коты бывают в шляпах.','Сплю на ветке и вижу сны про наш дом. Скоро увидимся!'];
  const PAUSE_LINES=['Я рядом. Пей чай с мёдом.','Укройся потеплее. Дела подождут.','Ты важнее любых дел.','Спи побольше — во сне всё заживает.',
    'Я грею тебе местечко на пледе.','Хочешь, просто посидим тихо?','Совы, когда болеют, много спят. Тебе тоже можно.','Попей тёплого. Я подержу кружку.',
    'Я распушила перья — так теплее. Прижмись.','Пух греет лучше любого свитера. Проверено совами.','Когда я была совёнком, мама грела меня под крылом. Теперь я грею тебя.'];
  let pauseN=0;
  const pauseLine=()=>{if(pauseKind()==='trip')return tripLine();
    if(S.pause.fresh){S.pause.fresh=false;return 'Устраиваемся поудобнее. Пуховые дни начались!'}return PAUSE_LINES[pauseN++%PAUSE_LINES.length]};
  const tripLine=()=>{const u=S.pause.until;return `Совы нет: она в гостях у тётушки в еловом лесу. ${u?`Вернётся ${fmtDay(dayKey(keyToTime(u)+D))}.`:'Вернётся вместе с тобой.'}`};
  const pauseDays=()=>S.pause?Math.max(1,Math.round((keyToTime(today())-keyToTime(S.pause.from))/D)+1):0;
  function pauseDay(tk){if(!S.pause)return;S.pause.fresh=false;S.rest=S.rest||{};S.rest[tk]=1;S.letters=S.letters.filter(l=>l.kind!=='pread'||l.day===tk);
    // on a trip, a postcard every third day
    const n=Math.round((keyToTime(tk)-keyToTime(S.pause.from))/D);
    if(S.pause.kind==='trip'&&n>0&&n%3===2&&!S.letters.some(l=>l.kind==='card'&&l.day===tk)){S.letters.push({id:uid(),kind:'card',day:tk,read:false,n:S.pause.cards=(S.pause.cards||0)+1})}}
  function pauseStart(days,kind){
    const t=now(),tk=today();
    S.pause={kind:kind||'sick',since:t,from:tk,until:days?dayKey(t+(days-1)*D):null,fresh:true};
    S.rest=S.rest||{};S.rest[tk]=1;
    // today's tasks go quietly back to their lists; unread letters are retired — nothing should call her now
    S.tasks.forEach(x=>{if(x.planned===tk&&!x.done){x.planned=null;unseeToday(x)}});
    S.letters=S.letters.filter(l=>l.read||l.kind==='mars');
    closeCareSafe();save();render();
    if(roomVisible()&&S.pause.kind==='sick')owlAct('yawn',1600);
  }
  let owlArriveLater=false;
  // the trip begins with the owl taking her suitcase and flying off; only then the pause starts (the room is empty)
  function tripStart(days){
    if(!roomVisible()||calm())return pauseStart(days,'trip');
    $('say').textContent=pick(['Чемодан собран! Лечу к тётушке. Хорошей поездки!','Беру шарф и чемодан. До встречи, отдыхай!']);
    owlAct('depart',2600);setTimeout(()=>pauseStart(days,'trip'),2500);
  }
  function pauseEnd(auto){
    if(!S.pause)return;const days=Math.max(1,Math.round((now()-S.pause.since)/D));
    // goals do not lose the days of the pause: their deadlines (and the tasks' due dates) move on
    S.goals.filter(g=>!g.doneAt).forEach(g=>{
      if(g.due)g.due=dayKey(keyToTime(g.due)+days*D);if(g.created)g.created+=days*D;
      goalTasks(g).forEach(x=>{if(!x.done&&x.due)x.due=dayKey(keyToTime(x.due)+days*D)})});
    // the fire and the lantern wake up where they were
    if(S.lib&&S.lib.streak&&S.lib.fireDay&&S.lib.fireDay>=dayKey(keyToTime(S.pause.from)-D))S.lib.fireDay=dayKey(now()-D);
    S.rest=S.rest||{};S.rest[today()]=1;
    const trip=S.pause.kind==='trip';
    S.pause=null;S.afterPause=today();S.dueMoved=today(); // the first day back is light: nothing moves into today by itself
    S.letters=S.letters.filter(l=>(l.kind!=='card'||!l.read)&&l.kind!=='pread');save();
    // no task right away (Ilya, 4.12): the owl is glad, and Sofia decides when to take something up
    sayOverride=trip?pick(['Я вернулась! Тётушка передаёт привет и шишку. Как съездила?','Ух-ху, я дома! Соскучилась. Как ты?'])
      :auto?'Пуховые дни кончились. Как ты? Если нужно ещё отдохнуть — нажми на меня.':'Вот и славно! Выбери одно маленькое дело, когда захочешь. Я рядом.';
    render();
    if(trip){if(roomVisible())owlAct('arrive',2200);else owlArriveLater=true}
    else if(roomVisible()){owlAct('stretch',1800);setTimeout(cheer,900)}
  }
  let pauseAsk=null;
  function openPause(kind){
    const el=$('pauseSheet');pauseAsk=kind||null;const k=PAUSE_KIND[kind];
    const top=`<div class="ed-top"><span></span><span class="grab"></span><button class="secondary ed-save" type="button" data-ps="close">Не сейчас</button></div>`;
    const body=!k?`<h3>Пауза</h3><p class="gmeta">Что у нас случилось?</p>
      <div class="pause-kinds"><button type="button" data-pk="sick"><svg aria-hidden="true"><use href="#i-plaid"/></svg><b>Болею или нет сил</b><span>Пуховые дни: сова рядом, под пледом</span></button>
      <button type="button" data-pk="trip"><svg aria-hidden="true"><use href="#i-suitcase"/></svg><b>Уезжаю</b><span>Отпуск: сова улетает в гости</span></button></div>`
      :`<h3>${k.name}</h3><p class="pause-legend">${k.legend}</p><ul class="pause-what">${k.what.map(w=>`<li>${w}</li>`).join('')}</ul>
      <p class="gmeta">${kind==='trip'?'Надолго уезжаешь?':'Сколько отдыхаем?'}</p>
      <div class="pause-len">${k.len.map(([l,d])=>`<button class="${d?'secondary':'primary'}" type="button" data-ps="${d}">${l}</button>`).join('')}</div>`;
    el.innerHTML=`<div class="sheet pause-sheet" role="dialog" aria-modal="true" aria-label="${k?k.name:'Пауза'}">${top}${body}</div>`;
    sheetShow(el);document.body.style.overflow='hidden';
  }
  function closePause(){sheetHide($('pauseSheet'));document.body.style.overflow=''}
  $('pauseSheet').addEventListener('click',e=>{
    if(e.target===$('pauseSheet'))return closePause();
    const pk=e.target.closest('[data-pk]');if(pk)return openPause(pk.dataset.pk);
    const b=e.target.closest('[data-ps]');if(!b)return;const k=b.dataset.ps,kind=pauseAsk;
    closePause();if(k==='close')return;
    if(view!=='home')go('home');if(pane)showPane(0);window.scrollTo({top:0,behavior:'smooth'});
    setTimeout(()=>kind==='trip'?tripStart(+k):pauseStart(+k,'sick'),400);
  });
  // «Мне лучше»: the owl is glad and asks whether Sofia is ready — the pause ends only on «Да, потихоньку»
  function pauseBetter(){
    if(!S.pause)return;if(S.pause.kind==='trip')return pauseEnd(false);
    S.pause.ask=true;sayOverride=pick(['Ура, тебе лучше! Я так рада!','Ух-ху! Тебе лучше? Как же я рада!']);render();owlFace('love');
  }
  function pauseStay(){if(!S.pause)return;S.pause.ask=false;sayOverride=pick(['Конечно. Отдыхай, дела подождут. Я рядом.','Хорошо, ещё поваляемся под пледом.']);render()}
  // the card under the room while the pause lasts
  function pauseCard(){
    const u=S.pause.until,trip=pauseKind()==='trip';
    return trip?`<div class="pause-card trip"><b>Отпуск</b><span>${u?`До ${fmtDay(u)}. `:''}Сова в гостях у тётушки, дом спит: фонарик ждёт, сроки стоят. Хорошей поездки!</span>
      <button class="secondary" type="button" data-act="pauseEnd">Я вернулась</button></div>`
      :S.pause.ask?`<div class="pause-card"><b>Тебе лучше!</b><span>Готова потихоньку вернуться к делам?</span>
      <div class="pause-ask"><button class="primary" type="button" data-act="pauseEnd">Да, потихоньку</button><button class="secondary" type="button" data-act="pauseStay">Ещё отдохну</button></div></div>`
      :`<div class="pause-card"><b>Пуховые дни</b><span>${u?`До ${fmtDay(u)}. `:''}Сова не голодает, фонарик ждёт, сроки стоят. Отдыхай и поправляйся.</span>
      <button class="secondary" type="button" data-act="pauseBetter">Мне лучше</button></div>`;
  }
  // v59.4 (Sofia): on «Пуховые дни», from 20:00 — a quiet letter with one question, «Читала сегодня?» (if she reads at all)
  function pauseEvening(t,tk){
    if(!S.pause||S.pause.kind!=='sick'||hourOf(t)<EVE||hourOf(t)>=CLOSE||!libOn()||!libBooks('reading').length)return; // only when there is a book to ask about
    if(!S.letters.some(l=>l.kind==='pread'&&l.day===tk))S.letters.push({id:uid(),kind:'pread',day:tk,read:false});
  }
  function Pr1(){$('chatSub').textContent='тихий вечер у камина';say(pick(['Как ты сегодня? Я спрошу только одно.','Тихий вечер. Только один вопрос.']));
    later(()=>Vread(()=>{say(pick(['Спасибо. Спи сладко и поправляйся.','Вот и хорошо. Укрывайся потеплее, спокойной ночи.']));later(()=>finishBtn('Спокойной ночи'),600)}),700)}
  // a postcard from the trip: read in the chat, no leaves
  function Pc1(){$('chatSub').textContent='открытка из елового леса';const l=letter('card'),n=(l&&l.n||1)-1;
    say(TRIP_CARDS[n%TRIP_CARDS.length]);later(()=>finishBtn('Скучаю!'),700)}
