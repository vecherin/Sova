  // Утро
  function U1(){say(pick(['Доброе утро! Как сегодня с силами?','Привет! Сколько сегодня сил?','Доброе утро! Сил сегодня много или не очень?']));
    const setE=e=>{S.today.energy=e;S.energy=S.energy||{};S.energy[today()]=e};
    buttons([['Мало',()=>{setE('low');lowStreak()>=3?U2h():U2()}],['Средне',()=>{setE('mid');U4()}],['Много',()=>{setE('high');U4()}]])}
  function lowStreak(){let n=0;for(let i=0;i<14;i++){if((S.energy||{})[dayKey(now()-i*D)]==='low')n++;else break}return n}
  function healthList(){return S.lists.find(l=>/здоров/i.test(l.name))||null}
  function U2h(){const n=lowStreak();say(`Уже ${n}-й день подряд сил мало. Я за тебя переживаю.`);
    later(()=>{const hl=healthList();say(hl?`Давай заглянем в список «${hl.name}»? Может, там есть то, что вернёт силы.`:'Давай подумаем, что могло бы вернуть силы? Сон, прогулка, врач?');
      buttons([['Давай',U2h2],['Не сейчас',U2]])},700)}
  function U2h2(){const hl=healthList();const items=hl?S.tasks.filter(x=>x.list===hl.id&&!x.done&&!x.repeat).map(x=>({key:x.id,title:x.title})):[];
    say(items.length?'Что из этого возьмём сегодня? Одного хватит.':'Напиши одно маленькое дело для себя на сегодня.');
    pickList(items,{multi:false,custom:true},ch=>{const it=ch[0];if(it.key==='new'){S.tasks.push({id:uid(),title:it.title,list:hl?hl.id:'inbox',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:planDay(),done:false,doneAt:null,created:now()})}else applyChoice(it);
      S.today.minimal=true;say('Хорошо. Сегодня только это, и это уже забота о себе.');later(U9,700)})}
  function U2(){say(pick(['Понимаю. Тогда сегодня лёгкий день: одно дело, и этого достаточно.','Такое бывает. Давай возьмём одно дело. Больше сегодня и не нужно.']));
    buttons([['Давай',U3],['Нет, возьму больше',U4],['Сегодня отдохну',R1]])}
  function U3(){const c=candidates();say(c.length?'Какое одно дело возьмём?':'Напиши одно маленькое дело на сегодня.');pickList(c,{multi:false,custom:true,extra:['Сегодня без дел',R1]},ch=>{applyChoice(ch[0]);S.today.minimal=true;U9()})}
  function U4(){
    const y=dayKey(now()-D),yd=S.tasks.filter(x=>x.done&&x.planned===y);
    if(yd.length)say(pick([`Вчера ты сделала ${cnt(yd.length,'дело','дела','дел')}, в том числе «${yd[0].title}». Здорово!`,`Вчера у тебя получилось ${cnt(yd.length,'дело','дела','дел')}. Я это запомнила.`]));
    later(()=>U4t(()=>todayTasks().filter(x=>!x.repeat).length?U5():U6()),yd.length?700:0);
  }
  // the evening was skipped: yesterday's undone tasks went quietly to the calendar — offer them now
  function U4t(next){const tl=S.tails&&S.tails.day===today()?S.tails.ids.map(id=>S.tasks.find(x=>x.id===id)).filter(x=>x&&!x.done&&!x.planned):[];S.tails=null;
    if(!tl.length)return next();
    say(tl.length===1?`Вчера не успели «${tl[0].title}». Возьмём сегодня?`:`Вчера не успели: ${tl.map(x=>'«'+x.title+'»').join(', ')}. Что-то возьмём сегодня?`);
    if(tl.length===1)return buttons([['Да',()=>{tl[0].planned=planDay();next()}],['Не сегодня',next]]);
    pickList(tl.map(x=>({key:x.id,title:x.title})),{multi:true,doneLabel:'Взять',extra:['Не сегодня',next]},ch=>{ch.forEach(applyChoice);next()})
  }
  function U5(){say(`Вчера вечером ты уже выбрала на сегодня: ${todayTasks().filter(x=>!x.repeat).map(x=>'«'+x.title+'»').join(', ')}. Оставляем так?`);buttons([['Да',U7],['Поменять',U6],['Сегодня без дел',R1]])}
  function U6(){const c=candidates(),lim=dayLimit()===2?'двух':'трёх';
    say(!c.length?'Что хочешь сделать сегодня? Напиши одно дело, можно совсем маленькое.':pick([`Что берём на сегодня? Отметь самое главное, лучше не больше ${lim}.`,`Что важного сегодня? Выбери до ${lim} дел.`]));
    pickList(c,{multi:true,custom:true,doneLabel:'Готово',extra:['Сегодня без дел',R1]},ch=>{ch.forEach(applyChoice);todayTasks().filter(x=>!x.repeat).length>dayLimit()?U6a():U7()})}
  const light=()=>S.lightUntil&&now()<S.lightUntil;
  function dayLimit(){return S.today.energy==='low'?1:light()?2:3}
  function U6a(){const n=todayTasks().filter(x=>!x.repeat).length;say(S.today.energy==='low'?`Сил сегодня мало, а дел уже ${n}. Давай оставим одно, самое важное? Остальные подождут в списке.`:(dayLimit()===2?'Мы договорились на эту неделю брать по два дела. Какие два самые важные?':'Многовато для одного дня. Какие три самые важные? Остальные останутся в списке.'));
    const items=todayTasks().filter(x=>!x.repeat).map(x=>({key:x.id,title:x.title}));
    pickList(items,{multi:true,doneLabel:'Оставить эти'},ch=>{const keep=new Set(ch.map(c=>c.key));items.forEach(it=>{if(!keep.has(it.key)){const x=S.tasks.find(y=>y.id===it.key);if(x)x.planned=null}});U7()})}
  function U7(){
    const t=now(),pd=planDay();
    const soon=S.tasks.filter(x=>!x.done&&!x.repeat&&x.list!=='inbox'&&x.planned!==pd&&x.due&&dayDiff(x.due,t)<=2).sort((a,b)=>a.due.localeCompare(b.due))[0];
    if(S.today.energy!=='low'&&soon){const dd=dayDiff(soon.due,t),lg=new Date(keyToTime(soon.due)).toLocaleDateString('ru-RU',{day:'numeric',month:'long'}),dl=dd<0?'прошёл '+lg:dd===0?'сегодня':dd===1?'завтра':'до '+lg;
      say(`У «${soon.title}» срок ${dl}. Возьмём сегодня?`);buttons([['Да',()=>{soon.planned=pd;U7g()}],['Не сегодня',U7g]])}
    else U7g();
  }
  function U7g(){const pd=planDay();
    const g=S.today.energy!=='low'&&sillGoals().find(g=>wiltOf(g)&&!goalTasks(g).some(x=>!x.done&&x.planned===pd)),x=g&&goalTasks(g).find(y=>!y.done&&!y.repeat&&y.planned!==pd);
    if(!x)return U9();
    say(`Росток «${short(g.title,24)}» ${wiltOf(g)===2?'чахнет':'подвял'}. Возьмём для него «${x.title}»?`);
    buttons([['Да',()=>{x.planned=pd;say('Ух-ху! Росток ждёт.');later(U9,600)}],['Не сегодня',U9]])
  }
  // a day off: one gentle reminder about overdue tasks, then the owl lets her rest (Ilya, 18.11)
  function R1(){const pd=planDay(),t=now();
    const x=S.tasks.filter(y=>!y.done&&!y.repeat&&y.list!=='inbox'&&y.planned!==pd&&y.due&&dayDiff(y.due,t)<=0).sort((a,b)=>a.due.localeCompare(b.due))[0];
    if(!x)return R2();
    const dd=dayDiff(x.due,t),when=dd===0?'сегодня':'прошёл '+new Date(keyToTime(x.due)).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
    say(`У «${short(x.title,28)}» срок ${when}. Может, только его?`);
    buttons([['Возьму его',()=>{x.planned=pd;S.today.minimal=true;U9()}],['Сегодня отдыхаю',R2]])}
  function R2(){S.rest=S.rest||{};S.rest[today()]=true;
    S.tasks.forEach(x=>{if(!x.repeat&&!x.done&&x.planned===today()){x.planned=null;unseeToday(x)}}); // chosen yesterday evening: back to their lists, quietly
    say(pick(['Хорошо, отдыхай. Отдых — тоже забота о себе.','Договорились: сегодня выходной. Отдыхай!']));
    later(()=>{say('Я буду ждать завтра. Одно маленькое дело — и мне будет чем перекусить.');finishBtn('Завершить · +3 листа')},800)}
  function U9(){say(S.today.minimal?'Одно дело — тоже полноценный день. Я рядом.':pick(['План готов. Я в тебя верю!','Отлично, я рядом весь день. Ух-ху!','Договорились. Удачного дня!']));finishBtn('Завершить · +3 листа')}
