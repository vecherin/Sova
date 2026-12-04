  /* ---------- Mars, the gentleman cat who keeps the shop ---------- */
  // He is a shopkeeper, not a second pet: no hunger, no mood from tasks. He speaks formally («вы»), up to ~60 characters.
  let marsSay=null,marsN=0,marsTimer;
  const MARS={
    hello:['Добрый день, сударыня. Чем могу служить?','Рад вас видеть. Выбирайте, я не тороплю.','Мышки нынче отменные, смею заверить.','К вашим услугам, сударыня.'],
    evening:['Добрый вечер, сударыня. Лавка открыта.','Вечер добрый. Сове на ужин — рыбку?'],
    late:['Поздний час, но для вас лавка открыта.','Доброй ночи, сударыня. Чем могу служить?'],
    back:['Прошу прощения! Не заметил, как вы вошли.','Ах, простите! Разбирал гербарий. Чем служить?','Виноват, сударыня! Отлучился на минутку.'],
    bell:['Динь-динь! Я здесь, сударыня, к вашим услугам.','Слышу, слышу! Чем могу служить?'],
    buy:['О, замурчательно!','Превосходный выбор, сударыня.','Мур-р. Заверну в лучшую бумагу.','Благодарю вас. Сова будет в восторге.','О, замурчательно! Заходите ещё.'],
    seed:['Семечко! У вас большие планы, сударыня.','О, замурчательно! Пусть цель растёт.'],
    book:['Книга! У вас отменный вкус, сударыня.','О, замурчательно! Сова оценит.'],
    cure:['Скорейшего выздоровления вашей сове.'],
    lack:['Отложу для вас. Загляните, как накопите листья.','Немного не хватает. Я придержу, не беспокойтесь.','Не спешите, сударыня. Товар вас дождётся.'],
    fact:['Известно ли вам, сударыня: кошки спят до шестнадцати часов в сутки. Это не лень, это служба.','Мяукаем мы в основном для людей. Между собой кошки почти не мяукают — к чему слова?','Мурлычем мы не только от удовольствия. Порой так кошка себя успокаивает. Мур-р.','Усы, сударыня, — прибор. Ими я чувствую ветерок и знаю, пролезу ли в щель.','В каждом моём ухе около тридцати мышц. Слышу, как вы подходите к лавке.','Сладкого мы не чувствуем вовсе. Пирожные, увы, не по моей части.','В темноте кошка видит в несколько раз лучше человека. Удобно для ночной торговли.','Узор на кошачьем носу неповторим, как отпечаток пальца. Мой — особенно.','Медленно моргнуть — по-кошачьи значит улыбнуться. Позвольте… Вот так.','Потеем мы лишь подушечками лап. Джентльмен не потеет, сударыня, он слегка влажен.','Когти я точу не из озорства: так снимается старый слой. Маникюр, знаете ли.','Хвост трубой означает: «Рад вас видеть». Как сейчас, например.','Ходим мы, как верблюды: сначала обе правые лапы, потом обе левые. Изящно, не правда ли?','Если кошка трётся о вас, она оставляет свой запах. Это значит: вы — свой человек.','Кошка прыгает в высоту раз в пять выше собственного роста. Цилиндр при этом держится.','Котята рождаются с голубыми глазами. Свой цвет появляется месяца через два-три.','Почти всегда приземляемся на лапы: в полёте кошка переворачивается сама. Сноровка!','Язык у кошки в крошечных крючках. Это и расчёска, и щётка. Очень практично.','Лакаем мы так изящно, что язык едва касается воды. Ни капли на манишку.','В Древнем Египте кошек почитали. Не скажу, что мы против.','В Британии и Японии чёрный кот — к удаче. Как джентльмен в чёрном, подтверждаю.','В 1963 году кошка Фелисетт летала в космос. Достойнейшая особа.','На Даунинг-стрит с 2011 года служит кот Ларри — главный мышелов премьер-министра. Коллега.','Голос хозяйки кошки узнают отлично. А откликаться или нет — дело чести.'],
    poke:['Мур-р. Благодарю, это весьма приятно.','Листья я собираю в гербарий. Слабость, знаете ли.','Моё имя Марс. К вашим услугам.','Усы — гордость джентльмена.','За ушком, если вас не затруднит… Мур-р.','Цилиндр не снимаю даже во сне. Привычка.']
  };
  // v58 (Sofia): Mars sleeps in the evening and at night, curled up on the counter. A tap opens one eye and he mumbles;
  // the third tap wakes him for a few minutes. Buying something wakes him too.
  MARS.mumble=['Мр-р… мнь… пять минуточек…','Хр-р… сударыня?.. мр…','Ммф… гербарий… листики…','Мр-р-р… мур… (сопит)'];
  MARS.wake=['Простите, сударыня, задремал-с. Чем могу служить?','Вы знаете, что котам положено спать двадцать часов в сутки? Но для вас — проснусь.','Ах! Я вовсе не спал, сударыня. Я… размышлял.'];
  MARS.sleepHi=['Хр-р… (Марс спит на прилавке)','Мр-р… (Марс сладко спит)'];
  let marsWoke=0,marsSleepN=0,marsSleepT=0;
  const marsAsleep=()=>{const h=hourOf(now());return !tourOn&&!!S.onboarded&&(h>=21||h<7)&&now()-marsWoke>4*M};
  function marsWake(){if(marsAsleep()){marsWoke=now();$('scene').dataset.marsSleep='0'}}
  function marsSleepTap(){
    const sc=$('scene'),t=performance.now();if(t-marsSleepT>6000)marsSleepN=0;marsSleepT=t;marsSleepN++;
    if(marsSleepN>=3){marsSleepN=0;marsWoke=now();sc.dataset.marsSleep='0';sc.classList.remove('mars-peek');marsSay=pick(MARS.wake);$('marsSay').textContent=marsSay;marsPurr();return}
    sc.classList.remove('mars-stir');void sc.offsetWidth;sc.classList.add('mars-stir','mars-peek');clearTimeout(sc._mp);sc._mp=setTimeout(()=>sc.classList.remove('mars-peek','mars-stir'),1800);
    marsSay=MARS.mumble[(marsSleepN-1+Math.floor(Math.random()*2))%MARS.mumble.length];$('marsSay').textContent=marsSay;
  }
  const marsLine=kind=>{const a=MARS[kind];return kind==='buy'||kind==='poke'?a[marsN++%a.length]:pick(a)};
  function marsHello(){if(marsAsleep())return pick(MARS.sleepHi);if(S.pause)return S.pause.kind==='trip'?pick(['Сова улетела к тётушке? Я присмотрю за домом, сударыня.','Счастливого пути, сударыня! Дом под моим присмотром.']):pick(['Сударыня, поправляйтесь. Лавка подождёт.','Тише-тише… У нас пуховые дни. Чаю?','Я повесил табличку. Никакой суеты, сударыня.']);const h=hourOf(now());return pick(h>=23||h<6?MARS.late:h>=18?MARS.evening:MARS.hello)}
  function marsAct(cls,ms){const sc=$('scene');clearTimeout(marsTimer);sc.classList.remove('mars-purr','mars-shrug');void sc.offsetWidth;sc.classList.add(cls);marsTimer=setTimeout(()=>sc.classList.remove(cls),ms)}
  const marsPurr=()=>marsAct('mars-purr',1700);
  const marsShrug=()=>marsAct('mars-shrug',900);
  let marsPokes=0,marsFactN=Math.floor(Math.random()*24);
  function marsPoke(){if(pane!==2)return;if(marsAsleep())return marsSleepTap();marsSay=marsPokes++%2?MARS.fact[marsFactN++%MARS.fact.length]:marsLine('poke');$('marsSay').textContent=marsSay;marsPurr()}
  // sometimes, on coming into the shop, Mars is out back; the bell on the counter calls him
  let marsAway=false;
  function marsMaybeAway(){$('scene').dataset.marsSleep=marsAsleep()?'1':'0';marsAway=!marsAsleep()&&!tourOn&&!!S.onboarded&&!marsSay&&Math.random()<.3;$('scene').dataset.mars=marsAway?'away':'here';return marsAway}
  function marsBack(){marsAway=false;$('scene').dataset.mars='here'}
  function marsBell(){
    if(pane!==2)return;const sc=$('scene');if(marsAsleep()){sc.classList.remove('bell-ring');void sc.offsetWidth;sc.classList.add('bell-ring');setTimeout(()=>sc.classList.remove('bell-ring'),950);return marsSleepTap()}sc.classList.remove('bell-ring');void sc.offsetWidth;sc.classList.add('bell-ring');setTimeout(()=>sc.classList.remove('bell-ring'),950);
    if(marsAway){setTimeout(()=>{marsBack();marsSay=pick(MARS.back);$('owlName').textContent='Марс';$('marsSay').textContent=marsSay},380)}
    else{marsSay=pick(MARS.bell);$('marsSay').textContent=marsSay;marsPurr()}
  }

