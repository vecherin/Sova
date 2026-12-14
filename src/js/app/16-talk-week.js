  // Неделя
  function weekDone(){const from=now()-7*D;return S.tasks.filter(x=>x.done&&x.doneAt&&x.doneAt>=from&&!x.repeat)}
  function N1(){say(pick(['Пора оглянуться на неделю. Сейчас удобно?','Давай подведём итоги недели?']));
    if(T.free)return buttons([['Да, давай',N2],['Не сейчас',()=>closeTalk(false)]]);
    buttons([['Да, давай',N2],['Позже',()=>{S.week.postponed++;S.week.due=now()+2*H;const l=letter('week');if(l)l.read=true;closeTalk(false)}],['Завтра',()=>{S.week.postponed++;S.week.due=now()+D;const l=letter('week');if(l)l.read=true;closeTalk(false)}]])}
  /* v32: the review is about two things only — what worked (the owl praises) and what got stuck
     (overdue tasks, wilting goals). Steps of every task and the monthly «still yours?» are gone (Илья: too tiring). */
  function weekGoalWins(){const from=now()-7*D;return activeGoals().map(g=>({g,n:goalSteps(g).filter(x=>stepDone(x)&&x.doneAt>=from).length})).filter(o=>o.n).sort((a,b)=>b.n-a.n)}
  /* v36: «неделя в картинках» — seven days as little weathers (evening mood, or morning energy if the evening was skipped)
     and how many tasks were done. No axes, no percentages, no «worse than last week» (Илья: a soft picture, not a curve). */
  const WEATHER={
    sun:'<circle cx="12" cy="12" r="5" fill="#F5B63C"/><g stroke="#F5B63C" stroke-width="2" stroke-linecap="round"><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.800 1.800M16.900 16.900l1.800 1.800M5.300 18.700l1.800-1.800M16.900 7.100l1.800-1.800"/></g>',
    part:'<circle cx="9" cy="9" r="4.500" fill="#F5B63C"/><g stroke="#F5B63C" stroke-width="1.800" stroke-linecap="round"><path d="M9 1.800v1.800M1.800 9h1.800M3.900 3.900l1.300 1.300M14.100 3.900l-1.300 1.300"/></g><path d="M8 20h10a4 4 0 0 0 0-8 5.500 5.500 0 0 0-10.400 1.600A3.300 3.300 0 0 0 8 20Z" fill="#C9D3DA"/>',
    cloud:'<path d="M14 9.500h5a3 3 0 0 0 0-6 4 4 0 0 0-7.600 1.200" fill="#B7C2CB"/><path d="M6.500 19.500h11a4.200 4.200 0 0 0 0-8.400 5.800 5.800 0 0 0-11 1.700 3.400 3.400 0 0 0 0 6.700Z" fill="#A9B5BF"/>',
    rain:'<path d="M6.500 15h11a4 4 0 0 0 0-8 5.500 5.500 0 0 0-10.400 1.600A3.300 3.300 0 0 0 6.500 15Z" fill="#9FB0BC"/><g stroke="#6E9AB8" stroke-width="1.800" stroke-linecap="round"><path d="M8.500 17.500l-1 3M12.500 17.500l-1 3M16.500 17.500l-1 3"/></g>',
    storm:'<path d="M6.500 14h11a4 4 0 0 0 0-8 5.500 5.500 0 0 0-10.400 1.600A3.300 3.300 0 0 0 6.500 14Z" fill="#7F8E9C"/><path d="M12.500 14l-2.500 4.200h2.600L11 22.500l4.500-5.600h-2.700l1.500-2.900Z" fill="#F5C54A"/><g stroke="#6E9AB8" stroke-width="1.600" stroke-linecap="round"><path d="M7.500 16.500l-.8 2.400M18 16.500l-.8 2.400"/></g>',
    none:'<circle cx="12" cy="12" r="7" fill="none" stroke="#CDBBA4" stroke-width="1.600" stroke-dasharray="2.500 2.500"/>'};
  const WEATHER_LBL={sun:'хорошо',part:'нормально',cloud:'устала',rain:'грустно',storm:'тяжёлый день',none:'без отметки'};
  // evening mood → weather; a sad evening with nothing done is a storm; if the evening was skipped, the morning energy decides
  function dayWeather(ev,en,done){
    if(ev&&ev.mood)return ev.mood==='good'?'sun':ev.mood==='ok'?'part':ev.mood==='tired'?'cloud':done===0?'storm':'rain';
    return en==='high'?'sun':en==='mid'?'part':en==='low'?'cloud':'none'}
  function weekPicture(){const t=now(),days=[];
    for(let i=6;i>=0;i--){const k=dayKey(t-i*D),ev=S.evenings.find(e=>e.day===k),en=(S.energy||{})[k];
      const from=keyToTime(k),done=S.tasks.filter(x=>x.done&&x.doneAt&&!x.repeat&&x.doneAt>=from&&x.doneAt<from+D).length,w=dayWeather(ev,en,done);
      days.push({k,w,done,wd:new Date(from).toLocaleDateString('ru-RU',{weekday:'short'}),today:i===0})}
    const wins=S.wins.filter(w=>keyToTime(w.day)>=t-7*D).length,total=days.reduce((s,d)=>s+d.done,0);
    const seen=['sun','part','cloud','rain','storm'].filter(w=>days.some(d=>d.w===w));
    const ic=w=>`<svg viewBox="0 0 24 24" aria-hidden="true">${WEATHER[w]}</svg>`;
    return `<div class="wk" role="img" aria-label="Настроение за неделю: ${days.map(d=>d.wd+' — '+WEATHER_LBL[d.w]+', дел '+d.done).join('; ')}">
      <div class="wk-title">Погода твоего настроения</div>
      <div class="wk-days">${days.map(d=>`<div class="wk-d${d.today?' today':''}"><small>${d.wd}</small>${ic(d.w)}<span class="wk-n">${d.done?`<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.500 6.500l2.300 2.300L9.500 3.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>${d.done}`:'·'}</span></div>`).join('')}</div>
      ${seen.length?`<div class="wk-key">${seen.map(w=>`<span>${ic(w)}${WEATHER_LBL[w]}</span>`).join('')}</div>`:''}
      <div class="wk-foot"><span>Дел за неделю: <b>${total}</b></span>${wins?`<span>В копилке побед: <b>${wins}</b></span>`:''}</div></div>`}
  function sayCard(html){const d=document.createElement('div');d.className='msg owl card';d.innerHTML=html;$('msgs').appendChild(d);toEnd()}
  // v37: the picture is explained, and the owl waits until Sofia has looked at it (Илья: it read as a weather forecast, and the next question came too soon)
  function N2(){say('Я нарисовала твою неделю. Это не прогноз: погода — твоё настроение по вечерам.');
    later(()=>{sayCard(weekPicture());later(()=>{say('Солнце — хороший день, гроза — тяжёлый. Галочки — сделанные дела.');buttons([['Дальше',N2a]])},700)},700)}
  function N2a(){
    const wd=weekDone(),gw=weekGoalWins();
    if(!wd.length){say('Неделя была непростая, и это нормально. Посмотрим, чем я могу помочь.');return later(()=>Nnotice(NP),700)}
    say(pick([`За неделю ты сделала ${cnt(wd.length,'дело','дела','дел')}. Я тобой горжусь!`,`${cnt(wd.length,'дело','дела','дел')} за неделю! Ух-ху, вот это да.`]));
    const top=wd.slice().sort((a,b)=>(b.goal?1:0)-(a.goal?1:0)||(b.steps.length-a.steps.length)).slice(0,3).map(x=>`«${short(x.title,34)}»`);
    if(wd.length>1)say(`Среди них — ${top.length>1?top.slice(0,-1).join(', ')+' и '+top[top.length-1]:top[0]}.`);
    gw.slice(0,2).forEach(o=>say(`Цель «${short(o.g.title,30)}» стала ближе на ${cnt(o.n,'дело','дела','дел')}.`));
    later(N3,900)}
  // what the evenings of this week told the owl: tiredness or lack of time three times or more
  function weekEves(){const from=now()-7*D;return S.evenings.filter(e=>keyToTime(e.day)>=from-D)}
  function Nnotice(next){const ev=weekEves(),low=ev.filter(e=>e.why==='energy'||e.mood==='tired').length,time=ev.filter(e=>e.why==='time').length,sad=ev.filter(e=>e.mood==='sad').length;
    if(low>=3){say(`На этой неделе ты ${low===3?'трижды':cnt(low,'раз','раза','раз')} говорила, что сил мало. Давай в новой неделе брать поменьше — по два дела в день?`);
      return buttons([['Давай',()=>{S.lightUntil=now()+7*D;say('Договорились. Неделю буду следить, чтобы дел было не больше двух.');later(next,700)}],['Справлюсь и с тремя',next]])}
    if(time>=3){say(`${time===3?'Трижды':cnt(time,'раз','раза','раз')} за неделю не хватало времени. Может, дела крупноваты? Большое дело можно разбить на шаги.`);return later(next,900)}
    if(sad>=3){say('На этой неделе тебе часто было грустно. Я рядом. И помни: можно рассказать кому-то близкому.');return later(next,900)}
    next()}
  function N3(){const wd=weekDone();if(wd.length<2)return Nnotice(NP);
    say('Что из этого для тебя самое важное?');pickList(wd.map(x=>({key:'w',title:x.title})),{multi:false,custom:true,extra:['Всё важно',()=>{say('Согласна!');later(()=>Nnotice(NP),600)}]},ch=>{S.wins.push({day:today(),text:ch[0].title});say(pick(['Положила в копилку побед.','Запомню. Это победа!']));later(()=>Nnotice(NP),600)})}
  // what got stuck: overdue tasks (not of goals — those show up as wilting plants), up to three; wilting goals, up to two
  function weekStuck(){const t=now();
    T.late=S.tasks.filter(x=>!x.done&&!x.repeat&&!x.goal&&x.due&&dayDiff(x.due,t)<0).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,3);
    T.wilt=sillGoals().filter(g=>wiltOf(g)).sort((a,b)=>wiltOf(b)-wiltOf(a)).slice(0,2)}
  function NP(){weekStuck();
    if(!T.late.length&&!T.wilt.length){say(pick(['Ни одной просрочки, и все ростки бодрые. Так держать!','Ничего не застряло. Отличная неделя!']));return later(N8,700)}
    say('Теперь о том, что застряло. Только самое важное.');
    if(!T.late.length)return later(()=>{T.wi=0;NPg()},600);
    later(()=>{say(T.late.length===1?`У дела «${short(T.late[0].title,34)}» прошёл срок.`:`Прошёл срок у ${cnt(T.late.length,'дела','дел','дел')}: ${T.late.map(x=>'«'+short(x.title,26)+'»').join(', ')}.`);N6()},600)}
  // one «why» for all of them (principle 16), then each task in turn
  function N6(){say('Что помешало? Это не упрёк, я просто хочу понять.');
    const n=w=>{S.week.why=S.week.why||[];S.week.why.push({day:today(),why:w});if(S.week.why.length>20)S.week.why.shift();T.mi=0;say('Понятно. Разберём по одному.');later(N7)};
    buttons([['Не хватило сил',()=>n('energy')],['Не хватило времени',()=>n('time')],['Не захотелось',()=>n('mood')],['Стало неважно',()=>n('irrelevant')],['Своё…',()=>textInput('Что помешало',v=>n('other:'+v))]])}
  function N7(){
    const x=T.late[T.mi];if(!x){T.wi=0;return NPg()}
    const next=()=>{T.mi++;N7()},tom=dayKey(now()+D),wk=dayKey(now()+7*D);
    say(`«${x.title}». Что с ним делаем?`);
    buttons([['На завтра',()=>{x.due=tom;x.planned=tom;say('Поставила на завтра.');later(next,500)}],['Новый срок — через неделю',()=>{x.due=wk;next()}],
      ['Сделать поменьше',()=>textInput('Как сформулируем поменьше?',v=>{if(v)x.title=v;x.due=wk;next()})],['Убрать совсем',()=>{S.tasks=S.tasks.filter(y=>y.id!==x.id);next()}]]);
  }
  function NPg(){
    const g=T.wilt[T.wi];if(!g)return N8();
    const next=()=>{T.wi++;NPg()},t=now(),w=wiltOf(g),x=lateTask(g),pd=planDay(),tom=dayKey(t+D);
    const why=g.due&&dayDiff(g.due,t)<0?'срок цели прошёл':x&&x.due&&dayDiff(x.due,t)<0?`дело «${short(x.title,28)}» просрочено`:'цель отстаёт от срока';
    say(`Росток «${short(g.title,30)}» ${wiltWord(g,w)}: ${why}.`);
    const b=[];
    if(x)b.push([closed()?'Возьму дело завтра':'Возьму дело сегодня',()=>{x.planned=closed()?tom:pd;if(x.due&&dayDiff(x.due,t)<0)x.due=x.planned;say(pick(['Ух-ху! Росток уже ждёт.','Отлично, он оживёт.']));later(next,600)}]);
    b.push(['Сдвинуть срок на месяц',()=>{const base=Math.max(t,keyToTime(g.due||today()));g.due=dayKey(base+30*D);goalTasks(g).forEach(y=>{if(!y.done&&!y.repeat&&y.due&&dayDiff(y.due,t)<0)y.due=y.goalDueRequired?dayKey(keyToTime(y.due)+30*D):null});say('Сдвинула. Спешить не будем.');later(next,600)}]);
    b.push(['Цель уже неважна',()=>{dropGoal(g);say('Убрала. Её дела остались в списках. Цели меняются, и это нормально.');later(next,900)}]);
    buttons(b)}
  function N8(){const inbox=S.tasks.filter(x=>x.list==='inbox'&&!x.done&&!x.planned);if(!inbox.length)return N12();
    say(`И ещё: во «Входящих» ${cnt(inbox.length,'запись','записи','записей')}. Разберём или в другой раз?`);buttons([['Разберём',()=>{T.ii=0;T.inbox=inbox;N9()}],['В другой раз',N12]])}
  function N9(){
    const e=T.inbox[T.ii];if(!e)return N12();
    say(`«${e.title}»`);const next=()=>{T.ii++;N9()};
    buttons([['В список',()=>{say('В какой? Можно завести новый.');pickList(S.lists.map(l=>({key:l.id,title:l.name})),{multi:false,custom:true,ph:'Новый список',add:'Создать'},ch=>{const c=ch[0];if(c.key==='new'){const l={id:uid(),name:c.title.slice(0,30)};S.lists.push(l);e.list=l.id}else e.list=c.key;next()})}],
      ['Шагом к делу',()=>{say('К какому делу? Если его нет, напиши новое.');pickList(S.tasks.filter(x=>!x.done&&x.list!=='inbox'&&!x.repeat).map(x=>({key:x.id,title:x.title})),{multi:false,custom:true,ph:'Новое дело',add:'Создать'},ch=>{const c=ch[0];let x=c.key==='new'?null:S.tasks.find(y=>y.id===c.key);
        if(!x){x={id:uid(),title:c.title,list:'inbox',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:null,done:false,doneAt:null,created:now()};S.tasks.push(x)}
        x.steps.push({id:uid(),title:e.title,done:false});S.tasks=S.tasks.filter(y=>y.id!==e.id);next()})}],
      ['Оставить пока',next],['Удалить',()=>{S.tasks=S.tasks.filter(y=>y.id!==e.id);next()}]]);
  }
  function N12(){say('Как тебе эта неделя в целом?');scale(n=>{S.week.score.push(n);N13()})}
  function N13(){say(pick(['Неделя разобрана! Спасибо, что нашла на это время.','Готово. Новую неделю начинаем с чистого листа.']));finishBtn(T.free?'Завершить':'Завершить · +15 листьев')}
