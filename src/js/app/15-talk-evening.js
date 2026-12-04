  // Вечер. Что спрашивать, зависит от того, как прошёл день:
  //  всё сделано или дел не было — настроение, затем завтра;
  //  сделана часть — «довольна днём?»; если нет — настроение и «что помешало», затем хвосты и завтра;
  //  ничего не сделано — сначала настроение; если устала или грустно — без расспросов, мягко к завтра; иначе «что помешало», хвосты, завтра.
  // «Всё ли успела» сова не спрашивает: она это знает и говорит сама. «Что помешало» — один вопрос за вечер.
  const BAD=['tired','sad'];
  const tomKey=()=>dayKey(now()+D);
  function eveData(){const tk=today(),items=S.tasks.filter(x=>x.planned===tk);return {items,done:items.filter(x=>x.done),undone:items.filter(x=>!x.done&&!x.repeat)}}
  const names=arr=>{const n=arr.slice(0,3).map(x=>'«'+short(x.title,40)+'»').join(', ');return arr.length>3?n+` и ещё ${arr.length-3}`:n};
  // how many evenings in a row (counting today's answer) share the same value
  function eveStreak(field,val){let n=1;for(let i=1;i<7;i++){const k=dayKey(now()-i*D),e=S.evenings.find(x=>x.day===k);if(e&&e[field]===val)n++;else break}return n}
  function V1(){
    const d=eveData(),n=d.items.length,k=d.done.length;
    T.ev={day:today(),total:n,done:k,mood:null,sat:null,why:null,note:null};T.adj=0;
    const hi=pick(['Добрый вечер!','Привет! Вот и вечер.']);
    if(!k&&restDay(today())){T.ev.rest=true;say(`${hi} Сегодня у нас был выходной. Надеюсь, ты отдохнула.`);return later(V6,700)}
    if(!n){say(`${hi} Сегодня мы не выбирали дел. Так тоже бывает.`);return later(()=>Vmood('Как ты?',V6))}
    if(k===n){say(`${hi} Сегодня сделано всё: ${k} из ${n}. ${pick(['Я тобой горжусь.','Это было здорово.'])}`);return later(()=>Vmood('Как ты сейчас?',V6),700)}
    if(k>0){say(`${hi} Сегодня сделано ${k} из ${n}: ${names(d.done)}.`);return later(Vsat,700)}
    say(`${hi} Сегодня дела так и не сдвинулись. Я не ругаюсь, просто хочу знать, как ты.`);
    later(()=>Vmood('Как ты?',m=>BAD.includes(m)?Vsoft():Vwhy(()=>Vtails(V6))),700);
  }
  function Vsat(){say('Ты довольна днём?');
    buttons([['Да',()=>{T.ev.sat='yes';say(pick(['Вот и я довольна!','Ух-ху! Хороший день.']));later(()=>Vtails(V6),600)}],
      ['Скорее да',()=>{T.ev.sat='mostly';say('Хороший день не обязан быть идеальным.');later(()=>Vtails(V6),600)}],
      ['Не очень',()=>{T.ev.sat='no';later(()=>Vmood('Понимаю. А как ты сама?',m=>BAD.includes(m)?Vtails(V6):Vwhy(()=>Vtails(V6))))}]])}
  function Vmood(q,next){say(q);
    const set=(m,reply)=>{T.ev.mood=m;say(reply);
      if(m==='sad'&&eveStreak('mood','sad')>=3)return later(()=>{say('Уже третий вечер тебе грустно. Может, расскажешь кому-то близкому? Мне кажется, это важно.');later(()=>next(m),900)},600);
      if(m==='sad')return later(()=>{say('Хочешь рассказать, что случилось? Можно и не рассказывать.');buttons([['Расскажу',()=>textInput('Что случилось',v=>{T.ev.note=v;say('Спасибо, что поделилась. Я рядом.');later(()=>next(m),700)},'Передумала')],['Не сейчас',()=>next(m)]])},600);
      later(()=>next(m),600)};
    buttons([['Хорошо',()=>set('good',pick(['Ух-ху! Это я запомню.','Как я рада!']))],['Нормально',()=>set('ok','Ровный день — тоже хороший день.')],
      ['Устала',()=>set('tired','Тогда завтра не будем перегружаться.')],['Грустно',()=>set('sad','Мне жаль. Я рядом.')]])}
  function Vwhy(next){say(pick(['Что помешало? Мне просто важно понять.','Что сегодня помешало? Хочу понять, чем помочь.']));
    const set=(w,reply,streakReply)=>{T.ev.why=w;
      if(streakReply&&eveStreak('why',w)>=3){T.adj=-1;say(streakReply)}else say(reply);later(next,800)};
    buttons([['Не хватило времени',()=>set('time','Бывает. Может, дела были крупноваты для одного дня?','Третий вечер подряд не хватает времени. Давай завтра возьмём на одно дело меньше?')],
      ['Не хватило сил',()=>set('energy','Тогда завтра начнём с самого лёгкого.','Уже третий вечер не хватает сил. Завтра возьмём поменьше, а сегодня ляг пораньше.')],
      ['Появились срочные дела',()=>set('urgent','Так бывает. Главное, ты с ними справилась.')],
      ['Не захотелось',()=>set('mood','Честно. Может, дело слишком большое? Его можно сделать поменьше.','Третий вечер не хочется браться за дела. Может, они не те? Давай завтра выберем то, что правда хочется.')],
      ['Стало неважно',()=>set('irrelevant','Тогда его можно убрать, и это нормально.')],
      ['Своё…',()=>textInput('Что помешало',v=>set('other:'+v,'Спасибо, что рассказала.'))]])}
  // undone tasks of today: tomorrow, back to the calendar, or still today (until 22:00)
  function Vtails(next){const u=eveData().undone;if(!u.length)return next();
    const one=u.length===1,tom=tomKey();
    say(one?`Остался ${names(u)}. Что с ним делаем?`:`Не успели: ${names(u)}. Что с ними делаем?`);
    const toCal=x=>{x.planned=null;S.missed.push({id:uid(),title:x.title})};
    const o=[[one?'На завтра':'Всё на завтра',()=>{u.forEach(x=>x.planned=tom);say(one?'Перенесла на завтра.':'Перенесла всё на завтра.');later(next,600)}]];
    if(!one)o.push(['Разобрать по одному',()=>{T.ui=0;T.ul=u;Vone(next)}]);
    o.push(['Вернуть в календарь',()=>{u.forEach(toCal);say('Вернула в календарь, там они не потеряются.');later(next,600)}]);
    if(!closed()&&hourOf(now())<22)o.push(['Ещё успею сегодня',()=>{say('Верю! До 23:00 ещё есть время.');later(next,600)}]);
    buttons(o)}
  function Vone(next){const x=T.ul[T.ui];if(!x)return next();const go=()=>{T.ui++;Vone(next)},tom=tomKey();
    say(`«${x.title}». Что с ним?`);
    buttons([['На завтра',()=>{x.planned=tom;go()}],['В календарь',()=>{x.planned=null;S.missed.push({id:uid(),title:x.title});go()}],
      ['Сделать поменьше',()=>textInput('Как сформулируем поменьше?',v=>{x.title=v;x.planned=tom;go()})],
      ['Убрать совсем',()=>{S.missed.push({id:uid(),title:x.title});S.tasks=S.tasks.filter(y=>y.id!==x.id);go()}]])}
  // nothing done and a hard evening: no questions, undone tasks wait for the week review
  function Vsoft(){say(pick(['Ничего. Сегодня просто такой день. Дела не убегут, утром я про них напомню.','Отдыхай. Дела подождут, утром посмотрим, что взять.']));T.adj=-1;T.ev.soft=true;later(V6,800)}
  function eveLimit(){const e=T.ev;let n=3;if(BAD.includes(e.mood)||(e.total>0&&e.done===0)||(S.lightUntil&&now()<S.lightUntil))n=2;return Math.max(1,n+(T.adj||0))}
  // v46 (Ilya): before tomorrow — a line for the diary, optional, asked once per talk
  // v55: before the diary — reading: what page she reached, the log for the fire, a log from the woodpile on a day without reading
  function Vread(next){const L=S.lib,n=L.norm,p=readToday(),rd=libBooks('reading');
    const days=()=>cnt(L.streak,'день','дня','дней');
    const fireOffer=()=>{if(fireState()==='lit')return next();
      if(S.pause&&L.ready!==today()){say('Камин тихо тлеет и ждёт: в пуховые дни он не гаснет.');return later(next,600)}
      if(L.ready===today()){say('Бросим полено в огонь прямо сейчас?');
        return buttons([['Бросить',()=>{L.ready=null;fireFor(today());say(`Пш-ш! Камин горит ${days()} подряд.`);later(next,600)}],['Брошу сама в библиотеке',next]])}
      if((L.logs||0)>0&&L.streak){say(`Сегодня до нормы не дошли, камин тлеет. Подбросить полено из поленницы? Там ${L.logs}.`);
        return buttons([['Подбросить',()=>{L.logs--;fireFor(today());say(`Камин горит ${days()} подряд. В запасе ${L.logs}.`);later(next,600)}],['Не надо',()=>{say('Хорошо. Разожжём заново, когда почитаешь.');later(next,500)}]])}
      next()};
    if(n&&p>=n){say(`Сегодня прочитано ${pg(p)} — норма есть!`);return later(fireOffer,600)}
    if(!rd.length)return fireOffer();
    say(p?`Сегодня уже ${pg(p)}. Читала ещё?`:'Читала сегодня?');
    const ask=b=>{say(b.kind==='paper'?`До какой страницы дошла в «${short(b.title,30)}»?`:`Сколько процентов прочитано в «${short(b.title,30)}»?`);
      textInput(b.kind==='paper'?`Страница, сейчас ${b.pos||0}`:`Процент, сейчас ${b.pos||0}`,v=>{if(v===null)return fireOffer();const x=parseInt(String(v).replace(/[^0-9]/g,''),10);
        if(isNaN(x)){say('Не поняла число. Запишешь потом в библиотеке.');return later(fireOffer,500)}
        say(setProgress(b,x)||'Записала.');later(fireOffer,700)},'Передумала')};
    buttons(rd.slice(0,3).map(b=>[`Да, «${short(b.title,24)}»`,()=>ask(b)]).concat([['Не читала',()=>{say(pick(['Ничего, книги подождут.','Бывает. Завтра почитаем.']));later(fireOffer,500)}]]));
  }
  function V6(){if(libOn()&&!T.readAsked&&(libBooks('reading').length||S.lib.norm)){T.readAsked=true;return Vread(V6)}
    if(T.diaryAsked)return V6t();T.diaryAsked=true;
    say(pick(['Что важного было сегодня? Пара слов — для дневника.','Запишем в дневник, что сегодня было важного?']));
    textInput('Что было важного',v=>{if(v){diaryAdd(v);say(pick(['Записала в дневник.','Сохранила. Дневник на полке слева.']))}later(V6t,v?600:200)},'Сегодня без записи')}
  function V6t(){
    const tom=tomKey(),lim=eveLimit(),have=()=>S.tasks.filter(x=>x.planned===tom&&!x.repeat);
    const ask=()=>{const h=have(),left=lim-h.length;
      const items=S.tasks.filter(x=>!x.done&&!x.repeat&&x.planned!==tom).sort((a,b)=>(a.list==='inbox')-(b.list==='inbox')||(a.due||'9').localeCompare(b.due||'9'))
        .map(x=>({key:x.id,title:x.title,src:x.list==='inbox'?'входящие':(x.due?dueLabel(x.due,now()).txt:listName(x.list))}));
      say(h.length?`На завтра уже: ${names(h)}. Добавим что-то?`:!items.length?'Что хочешь сделать завтра? Напиши одно дело или выбери утром.':`${pick(['Что возьмём на завтра?','Выберем дела на завтра?'])} ${lim===1?'Одного хватит.':`Лучше не больше ${lim===2?'двух':'трёх'}.`}`);
      pickList(items,{multi:true,custom:true,doneLabel:'На завтра',extra:[h.length?'Хватит':'Выберу утром',V9]},ch=>{
        ch.forEach(it=>{if(it.key==='new')S.tasks.push({id:uid(),title:it.title,list:'inbox',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:tom,done:false,doneAt:null,created:now()});else{const x=S.tasks.find(y=>y.id===it.key);if(x)x.planned=tom}});
        have().length>lim?Vtrim(lim):V9()})};
    if(have().length>lim)return Vtrim(lim);
    if(have().length===lim){say(`На завтра уже: ${names(have())}. Этого хватит, правда?`);return buttons([['Да, хватит',V9],['Добавить ещё',ask]])}
    ask();
  }
  function Vtrim(lim){const h=S.tasks.filter(x=>x.planned===tomKey()&&!x.repeat);
    say(lim===1?`Многовато на завтра: ${h.length}. Давай оставим одно, самое важное? Остальные подождут в календаре.`:`Многовато на завтра: ${h.length}. Какие оставим? Лучше до ${lim===2?'двух':'трёх'}.`);
    pickList(h.map(x=>({key:x.id,title:x.title})),{multi:true,doneLabel:'Оставить эти'},ch=>{const keep=new Set(ch.map(c=>c.key));h.forEach(x=>{if(!keep.has(x.id))x.planned=null});V9()})}
  function V9(){
    S.evenings=S.evenings.filter(e=>e.day!==T.ev.day);S.evenings.push(T.ev);if(S.evenings.length>60)S.evenings.shift();
    const m=T.ev.mood,ls=lanternState();
    if(ls==='on'||ls==='full')say(pick(['Мой фонарик сегодня горит. Спасибо — с ним спокойнее спится.','Фонарик горит, мне светло и уютно. Спасибо тебе!']));
    say(m==='sad'?'Спокойной ночи. Завтра будет новый день, я буду рядом.':m==='tired'?'Отдыхай. Спокойной ночи, ух-ху.':pick(['Спокойной ночи! До завтра.','Ух-ху, сладких снов. Увидимся утром.']));
    finishBtn('Завершить · +3 листа')}

