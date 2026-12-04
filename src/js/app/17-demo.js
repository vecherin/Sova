  /* ---------- demo panel (dev build only) ---------- */
  // test data: lists with tasks, three tasks for today, a week of history, goals, inbox, feathers
  const SAMPLE={
    'Дом':[['Разобрать шкаф с одеждой',5,['Вынуть всё с одной полки','Отложить то, что не ношу','Отнести пакет на благотворительность']],['Заказать фильтр для воды',-2],['Полить цветы',null,null,'repeat'],['Повесить полку в коридоре',12],['Купить лампочки в ванную',null]],
    'Работа':[['Подготовить отчёт за месяц',1,['Собрать цифры','Написать выводы','Отправить руководителю']],['Ответить на письма',0],['Обновить резюме',null],['Записаться на курс по Excel',20]],
    'Учёба':[['Дочитать главу по психологии',3],['Сделать конспект лекции',-1],['Повторить английские слова',null],['Выбрать тему эссе',9,['Посмотреть список тем','Выбрать две','Спросить совета у преподавателя']]],
    'Здоровье':[['Записаться к стоматологу',2],['Гулять по полчаса три раза в неделю',null],['Купить витамины',null],['Найти студию йоги рядом',14]],
    'Хобби':[['Закончить рисунок акварелью',null,['Доделать фон','Прорисовать детали']],['Выбрать книгу на месяц',6],['Разобрать фото с поездки',null]],
    'Финансы':[['Оплатить интернет',1],['Записать траты за неделю',4],['Отложить деньги на отпуск',null],['Сравнить тарифы связи',null]]
  };
  const GENERIC=[['Подумать, с чего начать',null],['Записать первые три шага',2],['Найти полезный совет',null],['Сделать одно маленькое дело',5]];
  function seedSample(st){
    const n=Date.now()+(st.offset||0),dk=k=>dayKey(at(n,12,k));
    if(!st.lists.length)Object.keys(SAMPLE).forEach(name=>st.lists.push({id:uid(),name}));
    st.lists.forEach(l=>{
      const rows=SAMPLE[Object.keys(SAMPLE).find(k=>k.toLowerCase()===String(l.name).trim().toLowerCase())]||GENERIC;
      rows.forEach(([title,due,steps,rep])=>{if(st.tasks.some(x=>x.title===title&&x.list===l.id))return;
        st.tasks.push({id:uid(),title,list:l.id,due:due==null?null:dk(due),reminder:null,reminded:false,repeat:rep==='repeat',
          steps:(steps||[]).map((t,i)=>({id:uid(),title:t,done:i===0&&steps.length>2})),planned:null,done:false,doneAt:null,created:n});});
    });
    [['Позвонить маме',null],['Придумать подарок другу на день рождения',null],['Узнать расписание бассейна',null]].forEach(([title])=>{
      if(!st.tasks.some(x=>x.title===title))st.tasks.push({id:uid(),title,list:'inbox',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:null,done:false,doneAt:null,created:n})});
  }
  const HISTORY=[[1,'Дом','Сходить в магазин за продуктами'],[1,'Финансы','Позвонить в банк'],[2,'Учёба','Прочитать статью для эссе'],[3,'Здоровье','Погулять в парке полчаса'],[4,'Работа','Разобрать рабочую почту'],[5,'Хобби','Купить новые кисти'],[6,'Дом','Вынести старые коробки']];
  const TODAY_PICK=['Ответить на письма','Подготовить отчёт за месяц','Купить витамины'];
  function fillTest(st){
    const n=Date.now()+(st.offset||0),pd=closed()?dayKey(n+D):dayKey(n);
    if(!st.onboarded){st.onboarded=true}
    st.startDay=dayKey(n-7*D);
    seedSample(st);
    const listId=name=>{const l=st.lists.find(x=>x.name.toLowerCase()===name.toLowerCase());return l?l.id:(st.lists[0]?st.lists[0].id:'inbox')};
    HISTORY.forEach(([ago,list,title])=>{if(st.tasks.some(x=>x.title===title))return;const dk=dayKey(n-ago*D);
      st.tasks.push({id:uid(),title,list:listId(list),due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:dk,done:true,doneAt:at(n,15,-ago),created:n-8*D})});
    if(!st.tasks.some(x=>x.planned===pd&&!x.repeat)){
      let picked=TODAY_PICK.map(t=>st.tasks.find(x=>x.title===t&&!x.done)).filter(Boolean);
      if(picked.length<3)picked=picked.concat(st.tasks.filter(x=>!x.done&&!x.repeat&&x.list!=='inbox'&&!picked.includes(x)).slice(0,3-picked.length));
      picked.forEach(x=>x.planned=pd);
      const vit=st.tasks.find(x=>x.title==='Купить витамины');if(vit&&!vit.reminder){vit.reminder=n+H;vit.reminded=false}
    }
    const shelf=st.tasks.find(x=>x.title==='Повесить полку в коридоре');
    if(shelf&&!st.missed.some(m=>m.title===shelf.title))st.missed.push({id:uid(),title:shelf.title});
    st.goals=st.goals||[];
    if(!st.goals.length){
      const gk=k=>dayKey(at(n,12,k));
      // goals are groups of real tasks: one growing well, one behind (it droops), one waiting for a place, one reached
      const mk=(title,plant,why,doneWhen,ago,dueIn,tasks,done,doneAt)=>{const g={id:uid(),title,plant,why,doneWhen,created:n-ago*D,due:gk(dueIn),doneAt:doneAt||null};
        tasks.forEach((t,i)=>{const [tt,due]=Array.isArray(t)?t:[t,null];st.tasks.push({id:uid(),title:tt,list:'goals',due:due==null?null:gk(due),reminder:null,reminded:false,repeat:false,steps:[],planned:null,done:i<done,doneAt:i<done?n-(ago-3*i)*D:null,created:n-ago*D,goal:g.id})});return g};
      st.goals.push(mk('Пробежать 5 км','geranium','Для здоровья','Пробегу 5 км без остановки',20,64,['Купить кроссовки','Пробежать 1 км','Пробежать 2 км','Пробежать 3 км','Пробежать 5 км'],2));
      st.goals.push(mk('Разобрать фотографии','cactus','Для радости','Альбомы по годам готовы',30,12,['Собрать всё в одну папку',['Удалить дубли',-2],'Разложить по годам','Сделать альбом лета'],1));
      st.goals.push(mk('Выучить 300 английских слов',null,'Для работы или денег','Читаю статью без словаря',2,80,['Скачать карточки','Первые 100 слов','Ещё 100 слов','Последние 100 слов'],0));
      st.goals.push(mk('Прочитать 4 книги','cactus','Для радости','Четыре книги прочитаны',60,-5,['Первая книга','Вторая книга','Третья книга','Четвёртая книга'],4,n-10*D));
      st.goals.push(mk('Сделать ремонт в ванной','lemon','Чтобы гордиться собой','Ванная готова',90,-30,['Выбрать плитку','Найти мастера','Закончить ремонт'],3,n-40*D))}
    // a week of evenings and mornings for «неделя в картинках» (v36)
    st.evenings=st.evenings||[];st.energy=st.energy||{};
    [['good','high'],['ok','mid'],['tired','low'],[null,'mid'],['sad','low'],['ok','mid'],['good','high']].forEach(([m,e],i)=>{const k=dayKey(n-(7-i)*D);
      if(m&&!st.evenings.some(x=>x.day===k))st.evenings.push({day:k,total:3,done:m==='sad'?0:2,mood:m,sat:null,why:m==='tired'?'energy':null,note:null});if(!st.energy[k])st.energy[k]=e});
    st.feathers=Math.max(st.feathers,15);
    st.pantry=st.pantry||{};if(!Object.values(st.pantry).some(Boolean)){st.pantry.bug=2;st.pantry.mouse=1}
    st.lastFed=n;st.sick=null;st.gone=null;
    st.streak=Math.max(st.streak,3);st.streakDay=dayKey(n-D);st.missStreak=0;
    if(st.hunger<90)st.hunger=90;
  }
  Object.assign(PREVIEW,{ok:'Так я выгляжу, когда всё спокойно.',happy:'Так я радуюсь сделанным делам.',sad:'Так я грущу: утро прошло, а мы ещё не начали.',hungry:'Так я прошу есть: сытость упала до жёлтой зоны.',angry:'А так я злюсь от голода: сытость в красной зоне.',sick:'Так я болею. Дела меня не вылечат, нужно лекарство из лавки.',sulky:'А так я нахохлилась: выбранные дела стоят весь день или мы пропустили пару дней.',sleep:'Так я сплю, когда день закрыт.'});
  DEMO.render=t=>{$('clock').textContent=new Date(t).toLocaleDateString('ru-RU',{weekday:'short'})+', '+fmtTime(t)};
  // the prototype opens with test data when there are no tasks at all
  DEMO.boot=()=>{if(!S.tasks.length){fillTest(S);if(!S.toured)S.onboarded=true}};
  Object.assign(DEMO.actions,{
    tour:b=>{view='home';render();startTour();return 'stop'},
    starve:b=>{S.hunger=Number(b.dataset.h);S.lastFed=now()-D},
    sicken:b=>{S.sick={since:now()}},
    rich:b=>{gain(20)},
    rich500:b=>{S.feathers+=500;sayOverride='+500 листьев для теста. Можно скупить всю лавку!'},
    marsAway:b=>{go('shop');setTimeout(()=>{marsAway=true;$('scene').dataset.mars='away';paneUI()},350)},
    blooms:b=>{potDemo=!potDemo;view='home';window.scrollTo({top:0});setTimeout(()=>showPane(1,true),50)},
    preview:b=>{preview=b.dataset.mood||null;window.scrollTo({top:0,behavior:'smooth'})},
    ff:b=>{S.offset+=Number(b.dataset.h)*H},
    nextMorning:b=>{const t=now();S.offset+=at(t,8,1)-t},
    weekNow:b=>{S.week.due=now()},
    eveningNow:b=>{const t=now();if(hourOf(t)<EVE)S.offset+=at(t,EVE,0)+30*M-t;const tk=today();
      S.letters=S.letters.filter(l=>!(l.kind==='evening'&&l.day===tk)&&!(l.kind==='morning'&&!l.read));S.letters.push({id:uid(),kind:'evening',day:tk,read:false});if(S.week.lastDay===tk)S.week.lastDay=null},
    resetAll:b=>{S=fresh();view='home';render();startTour();return 'stop'},
    fillSample:b=>{fillTest(S);sayOverride='Готово: дела, цель в горшке и неделя истории для теста.'},
  });

