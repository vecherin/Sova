  /* ---------- mood ---------- */
  function status(){
    const t=now(),h=hourOf(t),items=todayTasks(),cl=closed(),done=doneToday();
    const first=S.startDay===today();
    const morningLate=!!letter('morning')&&h>=12&&!cl&&!first;
    const weekLate=!!letter('week')&&S.week.due<t-6*H&&done===0;
    const allDone=items.length>0&&items.every(x=>x.done)&&!cl;
    // Duolingo effect inside the day: chosen tasks with nothing done — waits, then grieves, then sulks
    const noneDone=!cl&&items.length>0&&done===0;
    const waitLvl=noneDone?(h>=19?2:h>=14?1:0):0;
    const emptyLvl=!cl&&!first&&S.onboarded&&items.length===0?(h>=19?2:h>=13?1:0):0;
    // after 23:00: chosen for today and nothing done
    const todays=S.tasks.filter(x=>x.planned===today());
    const failed=cl&&!first&&S.onboarded&&todays.length>0&&done===0;
    const miss=done>0||restDay(today())?0:(S.missStreak||0);
    const base=Math.max(waitLvl,emptyLvl,failed?2:0,Math.min(miss,2));
    const level=base||(morningLate?1:0);
    const partial=!cl&&items.length>0&&done>0&&!allDone&&h>=20;
    const hz=S.hunger<=0?'red':S.hunger<=HUNGRY_YELLOW?'yellow':'green'; // the same edges as the fish on the tag
    let mood='ok';
    if(S.pause&&!tourOn)return {t,h,hz,items,morningLate:false,weekLate:false,waitLvl:0,emptyLvl:0,failed:false,miss:0,partial:false,allDone:false,mood:S.pause.kind==='trip'?'trip':cl||h<6||h>=23?'sleep':'cozy',idle:false};
    if(S.sick)mood='sick';else if(hz==='red')mood='hungry';else if(cl||h<6)mood='sleep';else if(level>=2)mood='sulky';else if(level===1)mood='sad'; /* v51: at night she sleeps even when sad — only illness or real hunger keep her up */else if(allDone||done>0)mood='happy';
    return {t,h,hz,items,morningLate,weekLate,waitLvl,emptyLvl,failed,miss,partial,allDone,mood,idle:waitLvl>0};
  }
  const MOOD={trip:'в гостях',cozy:'отдыхает',ok:'спокойна',happy:'счастлива',sad:'грустит',hungry:'хочет есть',angry:'злится',sulky:'нахохлилась',sick:'болеет',sleep:'спит'};
  /* v32: mood and hunger tags — the same shape: icon, word, five pips */
  const MOOD_LV={trip:5,cozy:5,happy:5,ok:4,sleep:4,hungry:3,sad:2,sulky:2,angry:1,sick:1};
  const FACE={ // little owl faces for the mood tag, drawn with the tag's colour
    happy:'<path d="M6 11q2-3 4 0M14 11q2-3 4 0"/><path d="M9 15q3 3 6 0"/>',
    cozy:'<path d="M6 11q2-2 4 0M14 11q2-2 4 0"/><path d="M10 15q2 1.500 4 0"/>',
    ok:'<circle cx="8" cy="10.500" r="1.400" fill="currentColor" stroke="none"/><circle cx="16" cy="10.500" r="1.400" fill="currentColor" stroke="none"/><path d="M10 15.500q2 1.200 4 0"/>',
    sleep:'<path d="M6 11q2 2 4 0M14 11q2 2 4 0"/><path d="M11 16h2"/>',
    hungry:'<circle cx="8" cy="10.500" r="1.400" fill="currentColor" stroke="none"/><circle cx="16" cy="10.500" r="1.400" fill="currentColor" stroke="none"/><ellipse cx="12" cy="16" rx="1.800" ry="1.400"/>',
    sad:'<path d="M6 11l3-1.500M18 11l-3-1.500"/><path d="M9.500 16.500q2.500-2 5 0"/>',
    sulky:'<path d="M6 10h4M14 10h4"/><path d="M10 16h4"/>',
    angry:'<path d="M6 8.500l4 2M18 8.500l-4 2"/><path d="M9.500 16.500q2.500-2.200 5 0"/>',
    sick:'<path d="M6.500 9l3 3M9.500 9l-3 3M14.500 9l3 3M17.500 9l-3 3"/><path d="M9.500 16q1.200-1 2.500 0t2.500 0"/>'};
  const pipsHtml=(n,icon)=>Array.from({length:5},(_,i)=>`<svg class="${i<n?'on':''}"><use href="#${icon}"/></svg>`).join('');
  function renderTags(mood){
    const ml=MOOD_LV[mood]||4,hl=Math.max(0,Math.min(5,Math.ceil(S.hunger/20)));
    const name=MOOD[mood]||'';$('moodName').textContent=name.charAt(0).toUpperCase()+name.slice(1);
    $('moodTag').dataset.lv=ml;$('moodIco').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${FACE[mood]||FACE.ok}</svg>`;
    $('moodPips').innerHTML=pipsHtml(ml,'i-heart');$('moodTag').setAttribute('aria-label',`Настроение: ${name}, ${ml} из 5`);
    $('hungerTxt').textContent=hungerWord();$('hungerTag').dataset.lv=hl>=3?Math.max(hl,4):hl>0?3:0; // colour by zone: 3+ fish green, 1–2 amber, none red
    $('hungerPips').innerHTML=pipsHtml(hl,'i-fishpip');$('hungerTag').setAttribute('aria-label',`Сытость: ${hungerWord().toLowerCase()}, ${hl} из 5`);
  }
  const PREVIEW={}; // texts for the demo mood preview
  function phrase(st){
    const next=st.items.find(x=>!x.done);
    // v59.5 (Ilya): asleep, she says nothing by herself — only when Sofia taps her (owlPoke has the sleepy answers)
    if(st.mood==='sleep'&&!tourOn)return S.pause&&S.pause.kind==='sick'?'Хр-р… (сова спит под пледом)':'Хр-р… (сова сладко спит, спрятав клюв в перья)'; // like Mars: «(Марс спит на прилавке)»
    if(S.pause&&!tourOn)return pauseLine();
    if(st.mood==='sick')return pick(['Апчхи… Я заболела. Мне нужно лекарство из лавки.','Мне плохо… Лекарство продаётся в лавке.']);
    if(st.mood==='angry')return pick(['Я голодная и злая! Покорми меня, пожалуйста.','Ух! Я так проголодалась, что уже злюсь.']);
    if(st.mood==='sulky'){
      if(st.failed)return 'Из выбранного ничего не сделано. Я нахохлилась…';
      if(st.miss>=2&&!st.waitLvl&&!st.emptyLvl)return pick([`Уже ${cnt(st.miss,'день','дня','дней')} без дел. Я нахохлилась.`,`${cnt(st.miss,'день','дня','дней')} подряд без дел… Одно дело, и я оттаю.`]);
      if(st.waitLvl&&next)return `Вечер, а «${short(next.title,22)}» всё ждёт. Я нахохлилась.`;
      if(st.emptyLvl)return 'Вечер, а дел на сегодня нет. Я нахохлилась.';
      return 'Я нахохлилась. Сделай хоть одно дело, и я оттаю.';
    }
    if(closed()){
      if(st.mood==='hungry')return 'Хочу кушать, не могу уснуть… Покормишь?';
      if(st.mood==='sad')return 'Сегодня мы ничего не сделали. Я грущу.';
      return doneToday()?pick(['Я сплю. Ты сегодня молодец, отдыхай.','Сплю и вижу сны про мышек. Ты сегодня молодец.']):'Я сплю. Если хочешь, выбери в календаре дела на завтра.';
    }
    if(st.allDone)return pick(['Всё сделано! Я самая счастливая сова в лесу.','Ух-ху! План на день выполнен. Отдыхай.']);
    if(st.mood==='hungry')return pick(['Хочу кушать… Покормишь?','Животик урчит. Покормишь меня?']);
    if(S.lanternOut===today()&&!doneToday()&&!st.waitLvl)return pick(['Ночью мой фонарик погас. Зажжём его снова?','У меня погас фонарик, и стало темновато. Поможешь?']);
    if(st.miss===1&&!st.waitLvl)return 'Вчера мы ничего не сделали. Давай сегодня одно?';
    if(st.waitLvl===1&&next)return pick([`Я жду, когда мы начнём. Может, «${short(next.title,24)}»?`,`Мы ещё не начали. Может, «${short(next.title,26)}»?`]);
    if(st.morningLate)return 'Я ждала тебя утром… Письмо всё ещё ждёт.';
    if(st.weekLate)return 'Пора обсудить неделю. На почте письмо.';
    if(letter('evening'))return pick(['Добрый вечер! На почте письмо: подведём день.','Я написала тебе вечернее письмо. Заглянешь?']);
    if(letter('morning'))return pick(['Доброе утро! На почте письмо от меня.','Привет! Я оставила тебе письмо на почте.']);
    if(letter('week'))return 'На почте письмо: пора оглянуться на неделю.';
    const gstep=nextGoalStep();
    const wg=!closed()&&sillGoals().find(g=>wiltOf(g)&&!todayTasks().some(x=>x.goal===g.id&&!x.done));
    if(wg)return wiltOf(wg)===2?`Росток «${short(wg.title,18)}» чахнет. Возьмёмся за его дело?`:`Росток «${short(wg.title,18)}» подвял. Сделаем дело для него?`;
    if(!st.items.length)return gstep?`День пока пустой. Возьмём «${short(gstep[1].title,22)}» для цели?`:S.tasks.some(x=>!x.done&&!x.repeat)?'День пока пустой. Выберем дела в календаре?':'Запишем первое дело? Нажми «+» внизу.';
    if(st.partial&&next)return `Осталось «${next.title}». Успеем до 23:00?`;
    if(doneToday())return next?`Ух-ху! Дальше «${next.title}».`:'Горжусь тобой!';
    return next?`Начнём с «${next.title}»? Я рядом.`:'Я рядом.';
  }

