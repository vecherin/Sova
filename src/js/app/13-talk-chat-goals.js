  // Свободный разговор (по нажатию на реплику совы). Без ИИ — меню тем; с ИИ здесь будет живой диалог.
  const FACTS=['Совы могут повернуть голову почти на три четверти круга. Глаза у нас не двигаются, вот и вертим головой.','У нас в шее четырнадцать позвонков, вдвое больше, чем у людей. Поэтому голова и вертится так ловко.','Мы летаем почти бесшумно: края наших перьев мягкие, как бахрома.','Пучки перьев на голове — не уши. Настоящие уши спрятаны по бокам, и у многих сов одно ухо чуть выше другого: так легче понять, откуда шорох.','Перья вокруг глаз — это лицевой диск. Он собирает звуки к ушам, как тарелка-антенна.','Сипуха может поймать мышь в полной темноте, только по шороху.','Бородатая неясыть слышит мышь под снегом и ныряет за ней прямо в сугроб.','Вблизи мы видим неважно. То, что у самого клюва, мы ощупываем жёсткими пёрышками-щетинками.','Многие совы и днём видят хорошо. Белая сова вообще охотится днём: полярным летом ночи нет.','У белой совы перья даже на пальцах. Получаются тёплые тапочки.','Глаза мы не двигаем, зато у нас есть третье веко. Оно прозрачное и протирает глаз, как дворник стекло.','Моргаем мы верхним веком, как ты. А когда спим, закрываем глаза нижним.','Пальцы у нас хитрые: внешний поворачивается назад. Два пальца вперёд, два назад — так добычу не упустишь.','Мелкую добычу совы глотают целиком, а всё несъедобное потом отрыгивают аккуратным комочком. Только не за столом!','Одна сипуха за год ловит около тысячи мышей. Фермеры таким соседкам рады.','Многие совы почти не пьют: воды им хватает из еды.','В мире больше двухсот видов сов. Самая маленькая, сычик-эльф, весит около сорока граммов — как пачка жвачки.','Филин — самая большая сова Европы. Крылья у него раскрываются почти на два метра.','Самая крупная сова в мире — рыбный филин. Он живёт на Дальнем Востоке и ловит рыбу в речках.','Совы есть на всех континентах, кроме Антарктиды.','Гнёзд мы обычно не строим: селимся в дуплах, в чужих гнёздах и даже в норах.','Кроличий сыч живёт в норе. Если его потревожить, он шипит, как гремучая змея. Хитро, правда?','Птенцы вылупляются не разом, а по очереди, через день-два. Поэтому в гнезде они разного роста.','Совята часто вылезают из гнезда раньше, чем умеют летать, и лазают по веткам, цепляясь клювом и когтями.','Многие совы живут парой много лет и чистят друг другу пёрышки клювом. Это совиная нежность.','«Ух-ху» кричит неясыть. А сипуха не ухает вовсе: она шипит и пронзительно визжит.','Зимой ушастые совы собираются на деревьях компаниями, иногда по двадцать сов и больше.','Наши перья плохо держат воду. В сильный дождь мы прячемся и ждём, пока он кончится.','Домовый сыч был птицей Афины, богини мудрости. Его даже чеканили на древних монетах.','В Японии сова — к удаче. Её название звучит похоже на «без трудностей».'];
  let factN=Math.floor(Math.random()*5);
  function C1(){const mood=preview||status().mood;
    say(mood==='sulky'?'Хм. Ну давай поговорим. Хотя я немножко дуюсь.':mood==='sleep'?'Ух… Ты меня разбудила. Ладно, давай поговорим.':mood==='hungry'||mood==='angry'?'Привет! На голодный желудок говорить трудно, но я постараюсь.':mood==='sick'?'Апчхи… Привет. Говорить могу, только тихонько.':mood==='sad'?'Привет. Хорошо, что ты зашла.':pick(['Привет! О чём поговорим?','Ух-ху! Я вся внимание.']));
    later(chatMenu,500)}
  function chatMenu(){
    const o=[];
    if(letter('morning')&&!closed())o.push(['Давай соберём день',()=>openTalk('morning')]);
    if(letter('evening'))o.push(['Давай подведём день',()=>openTalk('evening')]);
    o.push([letter('week')?'Давай оглянемся на неделю':'Оглянуться на неделю',()=>openTalk('week')]);
    o.push(['Как ты?',Chow],['Наши цели',Cgoals],[closed()?'Что у меня на завтра?':'Что у меня на сегодня?',Ctoday],['Запиши мысль',Cnote],['Расскажи что-нибудь',Cfact],['Пока!',Cbye]);
    buttons(o)}
  const more=()=>later(()=>{say(pick(['Что-нибудь ещё?','О чём ещё поговорим?']));chatMenu()},700);
  function Chow(){const mood=preview||status().mood;
    const m={happy:'Отлично! Когда ты делаешь дела, у меня крылья сами хлопают.',ok:'Хорошо, спокойно. Сижу, смотрю в окно.',sad:'Немножко грустно. Но стоит тебе сделать одно дело, и мне станет лучше.',hungry:'Хочу кушать. В запасах что-нибудь осталось?',angry:'Злая и голодная! Покорми меня, тогда поговорим нормально.',sick:'Болею… Голова кружится. Мне нужно лекарство из лавки.',sulky:'Нахохлилась я. Дела стоят, и мне от этого неуютно. Одно сделанное дело, и я оттаю.',sleep:'Сонная. Вообще-то совы ночью не спят, но я домашняя.'};
    say(m[mood]||m.ok);
    if(mood==='hungry'||mood==='angry'||mood==='sick')return later(()=>buttons([[mood==='sick'?'Вылечить':'Покормить',()=>{closeTalk(false);openCare(true)}],['Потом',more]]),500);
    more()}
  function Ctoday(){const items=todayTasks(),left=items.filter(x=>!x.done),when=closed()?'На завтра':'Сегодня';
    if(!items.length){say(`${when} пока ничего не выбрано. Выберем?`);
      return buttons([['Давай',()=>{const c=candidates();say(c.length?'Отметь самое главное, лучше не больше трёх.':'Напиши, что хочешь сделать. Можно одно дело.');pickList(c,{multi:true,custom:true,doneLabel:'Готово'},ch=>{ch.forEach(applyChoice);say(`Добавила: ${ch.map(c=>'«'+c.title+'»').join(', ')}. Я в тебя верю!`);more()})}],['Не сейчас',more]])}
    say(`${when} у тебя ${cnt(items.length,'дело','дела','дел')}: ${items.map(x=>'«'+x.title+'»').join(', ')}. Сделано ${items.length-left.length} из ${items.length}.`);
    if(left.length&&!closed())later(()=>say(left.length===1?'Осталось совсем чуть-чуть. Я рядом.':'Начни с самого простого, а я буду рядом.'),600);
    more()}
  function Cnote(){say('Что записать?');textInput('Например: купить подарок маме',v=>{S.tasks.push({id:uid(),title:v,list:'inbox',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:null,done:false,doneAt:null,created:now()});save();
    say(pick(['Записала во «Входящие». Разберём, когда будет время.','Готово, мысль во «Входящих».']));more()})}
  function Cfact(){say(FACTS[factN++%FACTS.length]);later(()=>buttons([['Ещё!',Cfact],['Хватит',more]]),400)}
  function Cgoals(){const gs=activeGoals();
    if(!gs.length){say('Целей пока нет. Цель — это несколько дел к одному сроку. Придумаем?');return buttons([['Давай',()=>openTalk('goal')],['Потом',more]])}
    say(gs.map(g=>{const ts=goalSteps(g),w=wiltOf(g);return `«${g.title}»: сделано ${ts.filter(stepDone).length} из ${ts.length}${w?(w===2?', растение чахнет':', растение подвяло'):''}`}).join('\n'));
    const nx=nextGoalStep();
    if(!nx)return more();
    later(()=>{say(`Следующее дело — «${nx[1].title}». Возьмём ${closed()?'на завтра':'на сегодня'}?`);buttons([['Да',()=>{stepToToday(nx[0],nx[1]);say('Добавила. Росток ждёт!');more()}],['Не сейчас',more]])},600)}
  // Новая цель (Ц1–Ц7): название → зачем → как пойму → дела (из списков или новые) → срок → семечко
  const newTask=title=>({id:uid(),title,list:'goals',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:null,done:false,doneAt:null,created:now()});
  function G1(){
    const pre=goalPre||{};goalPre=null;T.g={title:null,tasks:(pre.tasks||[]).slice(),fresh:[]};
    if(pre.title){T.g.title=pre.title.slice(0,60);say(`Новая цель — «${T.g.title}»!`);return later(G2,600)}
    say(T.g.tasks.length?`Соберём ${cnt(T.g.tasks.length,'дело','дела','дел')} в цель. Как она называется?`:pick(['Новая цель! Чего ты хочешь добиться?','Новая цель! К чему хочешь прийти?']));
    textInput('Например: пробежать 5 км',v=>{T.g.title=v.slice(0,60);G2()})}
  function G2(){say('Почему это важно для тебя?');const w=v=>{T.g.why=v;G3()};
    buttons([['Чтобы гордиться собой',w],['Для здоровья',w],['Для работы или денег',w],['Для радости',w],['Своё…',()=>textInput('Почему это важно',w)]])}
  function G3(){say('Как ты поймёшь, что получилось? Чтобы потом честно сказать «да».');textInput('Например: пробегу 5 км без остановки',v=>{T.g.doneWhen=v;G3a()},'Пропустить')}
  function G3a(){say('Насколько это реально сейчас? Ответь честно, я не строгая.');
    buttons([['Вполне реально',G4],['Страшновато, но хочу',()=>{say('Это нормально. Начнём с маленького дела — дальше будет легче.');later(G4,700)}],
      ['Сложно — давай поменьше',()=>{say('Давай. Какую часть возьмём на этот раз?');textInput('Например: пробежать 2 км',v=>{T.g.title=v.slice(0,60);say('Отличная цель. Её точно можно достичь.');later(G4,700)})}]])}
  const gCount=()=>T.g.tasks.length+T.g.fresh.length;
  function G4(){
    if(gCount()>=3)return G5();
    const free=S.tasks.filter(x=>!x.done&&!x.goal&&!x.repeat&&!T.g.tasks.includes(x.id));
    if(!gCount()&&free.length){say('Цель — это несколько дел, хотя бы три. Возьмём дела из списков или придумаем новые?');
      return buttons([['Возьму из списков',()=>{say('Отметь, какие дела войдут в цель.');pickList(free.map(x=>({key:x.id,title:x.title,src:listName(x.list)})),{multi:true,custom:true,doneLabel:'Готово'},ch=>{ch.forEach(it=>it.key==='new'?T.g.fresh.push(it.title):T.g.tasks.push(it.key));G4n()})}],['Придумаем новые',G4n]])}
    G4n()}
  function G4n(){const n=gCount();
    if(n>=8)return G5();
    say(n===0?'Цель — это несколько дел, одно за другим, хотя бы три. Какое первое? Лучше маленькое, чтобы начать было легко.':n<3?pick(['Какое следующее?','А после него?']):pick(['Что дальше? Если это всё — так и скажи.','Ещё одно дело или это всё?']));
    textInput(n?'Следующее дело':'Первое дело',v=>{if(!v)return G5();T.g.fresh.push(v);G4n()},n>=3?'Это все дела':null)}
  // the deadline is required: without it the plant cannot tell whether it is on time
  function G5(){say('К какому сроку? Без срока я не пойму, успеваем ли мы.');
    const set=days=>{T.g.due=dayKey(now()+days*D);G5b()};
    buttons([['Через месяц',()=>set(30)],['Через два месяца',()=>set(60)],['Через три месяца',()=>set(91)],['Выберу дату',()=>{
      box().innerHTML=`<form class="inline"><input type="date" min="${dayKey(now()+D)}" aria-label="Срок цели"><button type="submit">Готово</button></form>`;
      const f=box().querySelector('form');f.onsubmit=e=>{e.preventDefault();const v=f.querySelector('input').value;if(!v)return;me(fmtDay(v));clearBox();T.g.due=v;setTimeout(G5b,250)}}]])}
  // the pace: more than about one task a week sounds heavy — the owl asks gently, without insisting
  function G5b(){const n=gCount(),wk=Math.max(1,Math.round(dayDiff(T.g.due,now())/7));
    if(n/wk>1.5){say(`Это ${cnt(n,'дело','дела','дел')} за ${cnt(wk,'неделю','недели','недель')} — больше одного в неделю. Посильно?`);
      return buttons([['Да, справлюсь',G6],['Дай больше времени',()=>{T.g.due=dayKey(keyToTime(T.g.due)+30*D);say(`Хорошо, срок — ${fmtDay(T.g.due)}. Так спокойнее.`);later(G6,700)}]])}
    say(n>=wk||Math.round(wk/n)<2?'Примерно по делу в неделю. Спокойный темп.':`Примерно по делу в ${cnt(Math.round(wk/n),'неделю','недели','недель')}. Можно не спешить.`);later(G6,700)}
  function G6(){
    const linked=[...new Set(T.g.tasks)].map(id=>S.tasks.find(x=>x.id===id)).filter(x=>x&&!x.repeat&&!x.goal);
    const fresh=T.g.fresh.map(newTask);
    const missing=[...linked,...fresh].filter(x=>!x.due);
    const dates=new Map();
    function ask(i){
      if(i>=missing.length)return saveGoal();
      const task=missing[i];say(`К какой дате выполнить «${task.title}»?`);
      box().innerHTML=`<form class="inline"><input type="date" aria-label="Срок дела" required><button type="submit">Готово</button></form>
        <button type="button" class="link">К сроку цели · ${fmtDay(T.g.due)}</button>`;
      const accept=v=>{if(!v||dates.has(task.id))return;dates.set(task.id,v);me(fmtDay(v));clearBox();ask(i+1)};
      box().querySelector('form').onsubmit=e=>{e.preventDefault();accept(box().querySelector('input').value)};
      box().querySelector('.link').onclick=()=>accept(T.g.due);
    }
    ask(0);
    function saveGoal(){
    const g={id:uid(),title:T.g.title,why:T.g.why||null,doneWhen:T.g.doneWhen||null,due:T.g.due,created:now(),doneAt:null,plant:null};S.goals.push(g);T.goal=g;
    for(const x of [...linked,...fresh]){x.goal=g.id;x.goalDueRequired=true;if(!x.due)x.due=dates.get(x.id)}
    S.tasks.push(...fresh);save();
    say(`Цель «${g.title}» есть: ${cnt(goalTasks(g).length,'дело','дела','дел')} до ${fmtDay(g.due)}.`);later(G7,700)}}
  function G7(){const g=T.goal,ks=seedKinds();
    if(sillGoals().length>=POTS){say('На подоконнике три цели. Эту можно посадить вместо другой — в её карточке. А дела можно делать уже сейчас.');return later(G8,700)}
    if(!ks.length){say('Чтобы цель росла на подоконнике, нужно семечко. Его продаёт Марс в лавке. Заглянем?');
      return buttons([['В лавку',()=>{closeTalk(false);marsSay='Семечко для цели? Прошу, выбирайте, сударыня.';go('shop')}],['Потом',G8]])}
    if(ks.length===1){plantGoal(g,ks[0]);say(`Посадила! ${PLANTS[g.plant]} уже в горшке.`);return later(G8,700)}
    say('Какое семечко посадим?');buttons(ks.map(k=>[PLANTS[k],()=>{plantGoal(g,k);say(`Посадила! ${PLANTS[k]} уже в горшке.`);later(G8,600)}]))}
  function G8(){const g=T.goal,x=goalTasks(g).find(y=>!y.done&&!y.repeat&&y.planned!==planDay());
    if(!x)return G9();
    say(`Первое дело — «${x.title}». Возьмём его ${closed()?'на завтра':'на сегодня'}?`);buttons([['Да',()=>{stepToToday(g,x);G9()}],['Не сейчас',G9]])}
  function G9(){say(FRUITS.includes(T.goal.plant)?'Сделай все дела и сорви плод. Получишь звезду!':T.goal.plant?'Росток растёт, когда ты делаешь дела этой цели. Отстанем от срока — подвянет. Сделаешь все — за окном загорится звезда.':'Каждое сделанное дело приближает цель. Все сделаешь — загорится звезда за окном.');finishBtn('Готово')}
  // Цель достигнута (Ж1–Ж2)
  function H1(){const g=T.goal;if(FRUITS.includes(g.plant))say('Плод созрел! Как ты себя чувствуешь?');else say(`Все дела сделаны${g.plant?', '+(BLOOM[g.plant]||'росток вырос'):''}! Цель «${g.title}» достигнута. Как ты себя чувствуешь?`);
    const talk=T,h=()=>{if(T!==talk)return;if(FRUITS.includes(g.plant))return fruitPrompt(g);H2()};buttons([['Горжусь собой',h],['Рада, что получилось',h],['Хочу новую цель',h],['Своё…',()=>textInput('Как ты себя чувствуешь',h)]])}
  function H2(){owlFace('love');const g=T.goal,bonus=5*goalSteps(g).length+(SEEDS[g.plant]&&SEEDS[g.plant].hard?HARD_BONUS:0);g.doneAt=now();gain(bonus);S.wins.push({day:today(),text:'Цель: '+g.title});save();
    say(skyGoals().includes(g)?'За окном зажглась твоя звезда!':'Новая звезда ждёт в разделе «Выбрать звёзды».');finishBtn(`Посмотреть · +${lv(20+bonus)}`)}
  // Разговор о цели (К1–К3), раз в месяц или по желанию
  function K1(){const g=T.goal;say(`«${g.title}». Эта цель всё ещё твоя?`);
    buttons([['Да, иду дальше',K2],['Разобрать подробнее',()=>{closeTalk(false);coachGo(g.id)}],['Уже неважна',K3]])} // v49: the deep talk in the chat replaces «поменять дела или срок» — the coach does exactly that
  function K2(){const g=T.goal,s=goalTasks(g).find(y=>!y.done&&!y.repeat&&y.planned!==planDay());
    if(!s){say(goalDone(g)?'Все дела сделаны — пора зажигать звезду! Нажми на горшок у окна.':'Все дела цели уже в плане. Так держать!');return finishBtnNo('Хорошо')}
    say(`Следующее дело — «${s.title}». Возьмём ${closed()?'на завтра':'на сегодня'}?`);
    buttons([['Да',()=>{stepToToday(g,s);say('Добавила. Росток ждёт!');finishBtnNo('Закрыть')}],['Не сейчас',()=>{say('Хорошо. Цель подождёт.');finishBtnNo('Закрыть')}]])}
  function K3(){const g=T.goal;say('Бывает, цели меняются, и это нормально. Убрать её?');
    buttons([['Убрать',()=>{dropGoal(g);save();say('Убрала. Её дела остались в списках.');finishBtnNo('Закрыть')}],['Оставить',()=>{say('Оставим. Может, ещё прорастёт.');finishBtnNo('Закрыть')}]])}
  const finishBtnNo=label=>{box().innerHTML=`<button class="primary" type="button">${esc(label)}</button>`;box().querySelector('button').onclick=()=>closeTalk(false)};
  function Cbye(){say(pick(['Пока! Я рядом.','Ух-ху, до встречи!']));finishBtn('Закрыть')}
