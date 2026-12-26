  /* ---------- actions ---------- */
  function toggleDone(x,row){
    if(skippedDate(x,today())&&!x.done)return;
    if(counted(x)){
      if(!canCheck(x))return render();
      const k=today(),days=hits(x);
      x.goalDays=x.done?days.filter(d=>d!==k):days.concat(k);
    }
    x.done=!x.done;x.doneAt=x.done?now():null;
    if(x.done)jarAdd(x);else jarDrop(x);
    const g=x.goal&&S.goals.find(y=>y.id===x.goal);
    if(x.done){if(!x.planned)x.planned=today();gain(4);
      if((S.missStreak||0)>0){S.missStreak=0;sayOverride=pick(['Ты вернулась! Я больше не дуюсь.','Ух-ху! Я оттаяла. Так держать!'])}
      else if(counted(x)&&!finished(x))sayOverride=`${hitLabel(x)} · ${short(x.title,26)}. Ещё немного ближе к цели!`;
      else if(g&&!legacyRepeat(x))sayOverride=goalDone(g)?`«${short(g.title,22)}»: все дела сделаны! Загляни к окну.`:g.plant?`Ух-ху! Росток «${short(g.title,26)}» подрос.`:`Ух-ху! Цель «${short(g.title,24)}» стала ближе.`;
      if(row)row.classList.add('done','leaving');
      const all=x.planned===today()&&status().allDone;
      save();owlReact(all);setTimeout(render,750);return}
    if(repeatPaused(x)||(counted(x)&&!repeatsOn(x,today())))x.planned=null;
    gain(-4);render();
  }
  // swipe a today row: right — done, left — tomorrow
  let sw=null,swClick=false,trayId=null,daySkipsOpen=false;
  function closeRepeatTray(){
    trayId=null;document.querySelectorAll('.repeat-swipe.tray-open').forEach(li=>{li.classList.remove('tray-open');li.querySelector('.row').style.transform='';li.querySelector('.repeat-tray').inert=true});
  }
  function openRepeatTray(li,focus){
    if(!li||!li.classList.contains('repeat-swipe'))return;
    if(trayId!==li.dataset.id)closeRepeatTray();trayId=li.dataset.id;
    li.classList.add('tray-open');li.querySelector('.row').style.transform='';
    const tray=li.querySelector('.repeat-tray');tray.inert=false;if(focus)tray.querySelector('[data-act="edit"]').focus({preventScroll:true});
  }
  function changeRepeatDate(x,k,restore){
    if(!x||!x.repeat||x.done||k!==today()||closed()||S.day!==k)return false;
    const days=Array.isArray(x.skippedDates)?x.skippedDates:[];
    if(restore){if(!days.includes(k))return false;
      const remaining=days.filter(d=>d!==k);if(remaining.length)x.skippedDates=remaining;else delete x.skippedDates;
    }else{if(x.planned!==k||!repeatAllowed(x,k))return false;
      x.skippedDates=days.concat(k);x.planned=null;daySkipsOpen=true;
    }
    closeRepeatTray();save();return true;
  }
  // Some touch browsers deliver pointerup inside a just-revealed tray without
  // a compatibility click. Activate only an explicit tap, never the reveal swipe.
  // The keyboard/mouse path remains the native click. Consume only this touch's optional ghost.
  let actionTouch=null,actionGhost=null;
  const touchActions='.repeat-tray button,.day-skips [data-act="restoreDate"],.day-action [data-ed]';
  document.addEventListener('pointerdown',e=>{actionGhost=null;actionTouch=null;
    const b=e.target.closest(touchActions);if(!b||!e.isPrimary||(e.pointerType!=='touch'&&e.pointerType!=='pen'))return;
    actionTouch={id:e.pointerId,b,x:e.clientX,y:e.clientY};
  },true);
  document.addEventListener('pointermove',e=>{const a=actionTouch;if(a&&e.pointerId===a.id&&Math.hypot(e.clientX-a.x,e.clientY-a.y)>10)actionTouch=null},true);
  document.addEventListener('pointercancel',()=>{actionTouch=null},true);
  document.addEventListener('pointerup',e=>{const a=actionTouch;actionTouch=null;
    if(!a||e.pointerId!==a.id||Math.hypot(e.clientX-a.x,e.clientY-a.y)>10||!a.b.isConnected||
       document.elementFromPoint(e.clientX,e.clientY)?.closest(touchActions)!==a.b)return;
    actionGhost={x:e.clientX,y:e.clientY,t:performance.now()};a.b.click();
  },true);
  document.addEventListener('click',e=>{const g=actionGhost;
    if(g&&e.isTrusted&&e.detail!==0&&performance.now()-g.t<800&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<15){
      actionGhost=null;e.preventDefault();e.stopImmediatePropagation()}
  },true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeRepeatTray()});
  document.addEventListener('pointerdown',e=>{if(trayId&&!e.target.closest('.repeat-swipe.tray-open'))closeRepeatTray()},true);
  document.addEventListener('pointerdown',e=>{const r=e.target.closest('.swipe .row');if(!r||e.button>0)return;if(r.parentElement.classList.contains('tray-open')){closeRepeatTray();swClick=true;setTimeout(()=>swClick=false,250);return}sw={el:r,li:r.parentElement,x:e.clientX,y:e.clientY,dx:0,on:false}});
  document.addEventListener('pointermove',e=>{if(!sw)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;
    if(!sw.on){if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.3){sw.on=true;sw.li.classList.add('dragging');try{sw.el.setPointerCapture(e.pointerId)}catch(_){}}else if(Math.abs(dy)>12){sw=null;return}else return}
    const x=S.tasks.find(y=>y.id===sw.li.dataset.id);sw.dx=(x&&x.repeat)?Math.max(-172,dx):dx;
    sw.el.style.transform=`translateX(${sw.dx}px)`;sw.li.dataset.dir=sw.dx>=0?'r':'l';sw.li.classList.toggle('armed',Math.abs(sw.dx)>90)});
  const swEnd=()=>{if(!sw)return;const s=sw;sw=null;if(!s.on)return;swClick=true;setTimeout(()=>swClick=false,80);s.li.classList.remove('dragging');
    const x=S.tasks.find(y=>y.id===s.li.dataset.id);
    if(x&&x.repeat&&s.dx<-104){S.swiped=true;openRepeatTray(s.li,true)}
    else if(x&&s.dx>90){S.swiped=true;s.el.style.transform='translateX(105%)';setTimeout(()=>toggleDone(x,null),160)}
    else if(x&&!x.repeat&&s.dx<-90){S.swiped=true;s.el.style.transform='translateX(-105%)';x.planned=dayKey(now()+D);save();setTimeout(()=>{sayOverride=pick(['Хорошо, перенесла на завтра.','Ладно, завтра так завтра.']);render()},160)}
    else s.el.style.transform=''};
  document.addEventListener('pointerup',swEnd);document.addEventListener('pointercancel',()=>{if(sw){sw.el.style.transform='';sw.li.classList.remove('dragging');sw=null}});
  // care panel: tap the owl to see mood and hunger, feed right here
  let careFeedOpen=false;
  let careQuiet=0;
  function openCare(feed){if(view!=='home')go('home');if(pane)showPane(0);careFeedOpen=!!feed;$('care').hidden=false;renderCare();careY=scrollY;if(feed&&scrollY>0){careQuiet=Date.now()+900;careY=0;window.scrollTo({top:0,behavior:'smooth'})}}
  function closeCare(){$('care').hidden=true;careFeedOpen=false}
  function renderCare(){
    const st=status(),mood=$('scene').dataset.mood||preview||st.mood;
    renderTags(mood);
    const f=$('careFeed');
    if(S.pause){f.innerHTML=`<button class="care-btn" type="button" data-care="better">Мне лучше</button>`;return}
    if(!careFeedOpen){f.innerHTML=`<button class="care-btn" type="button" data-care="open"><svg aria-hidden="true"><use href="#${S.sick?'f-pill':'i-bowl'}"/></svg>${S.sick?'Вылечить':'Покормить'}</button>`;return}
    const items=[];
    if(S.sick)items.push(stock('pill')?`<button class="pan" type="button" data-care="pill" aria-label="Дать лекарство"><svg aria-hidden="true"><use href="#f-pill"/></svg>×${stock('pill')}</button>`:'');
    Object.keys(FOOD).forEach(k=>{if(stock(k))items.push(`<button class="pan" type="button" data-care="${k}" aria-label="Дать: ${FOOD[k].name}" ${S.hunger>=95?'disabled':''}><svg aria-hidden="true"><use href="#f-${k}"/></svg>×${stock(k)}</button>`)});
    const any=items.some(Boolean)||FRUITS.some(fruitCount);
    f.innerHTML=(any?items.join(''):`<span class="care-empty">${S.sick?'Лекарства нет.':'Запасы пусты.'}</span>`)+`<button class="pan shop" type="button" data-care="shop">Лавка ›</button>`+fruitFood();
  }
  $('care').addEventListener('click',e=>{const b=e.target.closest('[data-care]');if(!b||b.disabled)return;e.stopPropagation();const k=b.dataset.care;
    if(k==='open'){const has=S.sick?stock('pill'):FRUITS.some(fruitCount)||Object.keys(FOOD).some(f=>stock(f));
      if(!has)return offerShop(S.sick?'Лекарства в запасах нет. Марс продаёт его в лавке. Заглянем?':'Запасы пусты, а я бы перекусила. Заглянем к Марсу в лавку?');
      careFeedOpen=true;return renderCare()}
    if(k==='fruitOffer')return offerFruit(b.dataset.fruit);
    if(k==='shop'){closeCare();return go('shop')}
    if(k==='pause'){closeCare();return openPause()}
    if(k==='better'){closeCare();return pauseBetter()}
    feedWith(k)});
  $('hudHunger').addEventListener('click',e=>{e.stopPropagation();openCare(true)});
  document.addEventListener('click',e=>{if($('care').hidden)return;if(e.target.closest('#care')||e.target.closest('#owlSvg')||e.target.closest('#hudHunger'))return;closeCare()},true);
  let careY=0;addEventListener('scroll',()=>{if(!$('care').hidden&&Date.now()>careQuiet&&Math.abs(scrollY-careY)>40)closeCare()},{passive:true});
  document.addEventListener('click',e=>{
    if(swClick&&(e.isTrusted||!e.target.closest(touchActions))){e.stopPropagation();e.preventDefault();return}
    if(e.target.closest('#editor')||e.target.closest('#chat .answers'))return;
    const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
    const a=b.dataset.act,id=b.dataset.id,x=id?S.tasks.find(y=>y.id===id):null;
    if(a==='fruitSell')return fruitAction(b);
    if(a==='pickBranch')return collectBranch(id);
    if(a==='fruitShop'){go('shop');$('fruitMarket').scrollIntoView({block:'center'});return}
    if(a==='go')return go(b.dataset.view,b.dataset.list);
    if(a==='pauseEnd')return pauseEnd(false);
    if(a==='pauseBetter')return pauseBetter();
    if(a==='pauseOpen'){if(S.pause){go('home');return setTimeout(pauseBetter,300)}return openPause()}
    if(a==='pauseStay')return pauseStay();
    if(a==='jar')return openJar();
    if(a==='new')return openEditor(null);
    if(a==='cancelTray'){const row=b.closest('.repeat-swipe');closeRepeatTray();row.querySelector('.moreRep')?.focus({preventScroll:true});return}if(a==='tray')return openRepeatTray(b.closest('.repeat-swipe'),true);
    if(a==='edit'){const rep=b.closest('.repeat-tray');closeRepeatTray();openEditor(id);if(rep){E.pop='rep';drawEditor()}return}
    if(a==='skipDate'||a==='restoreDate'){changeRepeatDate(x,b.dataset.day,a==='restoreDate');render();return}
    if(a==='done'&&x){return toggleDone(x,b.closest('.row'))}
    else if(a==='togglePlan'&&x){if(x.planned===planDay())unseeToday(x);x.planned=x.planned===planDay()?null:planDay();const n=todayTasks().filter(y=>!y.repeat).length;if(x.planned&&!closed()){if(S.today.energy==='low'&&n>1)sayOverride=`Сил сегодня мало, а в дне уже ${cnt(n,'дело','дела','дел')}. Может, хватит одного?`;else if(n>3)sayOverride=`Уже ${cnt(n,'дело','дела','дел')} на сегодня. Может, что-то на завтра?`}}
    else if(a==='unplan'&&x){x.planned=null;unseeToday(x)}
    else if(a==='delete'){S.tasks=S.tasks.filter(y=>y.id!==id)}
    else if(a==='toggleDone'){showDone=!showDone}
    else if(a==='toggleDoneRepeats'){S.hideDoneRepeats=!S.hideDoneRepeats;save()}
    else if(a==='toggleListDone'){showListDone=!showListDone}
    else if(a==='listMenu'){listMenu=listMenu?false:true;confirmDel=null;gatherSel=[]}
    else if(a==='renameList'){listMenu='rename'}
    else if(a==='colorList'){listMenu='color'}
    else if(a==='gatherList'){listMenu='gather';gatherSel=[]}
    else if(a==='gatherPick'){gatherSel=gatherSel.includes(id)?gatherSel.filter(y=>y!==id):gatherSel.concat(id)}
    else if(a==='gatherGo'){const ids=gatherSel;listMenu=false;gatherSel=[];render();return startPlant(null,ids)}
    else if(a==='listColor'){const l=S.lists.find(y=>y.id===openList);if(l)l.color=b.dataset.c;listMenu=false}
    else if(a==='addList'){const f=$('newListForm');f.hidden=false;$('newListInput').focus();return}
    else if(a==='askDel'){confirmDel=b.dataset.list;listMenu=false}
    else if(a==='cancelDel'){confirmDel=null}
    else if(a==='delList'){const lid=b.dataset.list;S.tasks.forEach(x=>{if(x.list===lid)x.list='inbox'});S.lists=S.lists.filter(l=>l.id!==lid);confirmDel=null;view='lists'}
    else if(a==='newGoal'){startPlant();return}
    else if(a==='coach'){coachGo();return}
    else if(a==='coachCall'){coachCall();return}
    else if(a==='pastePlan'){planDraft=null;openPlanSheet();return}
    else if(a==='goals'){if(view!=='home'){go('home');showPane(1)}else showPane(1,true);window.scrollTo({top:0,behavior:'auto'});return}
    else if(a==='homeOwl'){if(view!=='home')go('home');else{window.scrollTo({top:0,behavior:calm()?'auto':'smooth'});showPane(0,true)}return}
    else if(a==='sky'){sayOverride=S.goals.some(g=>g.doneAt)?'Звёзды в небе — твои достигнутые цели.':'Здесь будут загораться звёзды — твои достигнутые цели.'}
    else if(a==='lights'){S.lightsOff=!S.lightsOff;const sl=status().mood==='sleep';
      sayOverride=S.lightsOff?(sl?'М-м… Спасибо. В темноте спится слаще.':'Гирлянда погасла. Нажми на неё ещё раз — зажжётся.'):(sl?'Ой… Кто зажёг свет? Я же сплю.':'Гирлянда горит. Так уютнее!')}
    else if(a==='buy'){buy(b.dataset.food)}
    else if(a==='mars'){marsPoke();return}
    else if(a==='bell'){marsBell();return}
    else if(a==='lantern'){sayOverride=lanternTalk()}
    else if(a==='door'){if(!DEMO.render)return openHomeLibrary();S.doorNew=false;return go('hall')}
    else if(a==='lockedDoor'){$('hallSay').textContent=pick(['Заперто. Ключ — у Марса в лавке.','Дёргаю ручку… заперто. Марс говорит, там пыльно.','За этой дверью тихо. Ключ — у Марса.']);return}
    else if(a==='outside'){$('hallSay').textContent=pick(['Дверь на улицу. Погуляем, когда потеплеет?','За дверью — сад и тропинка. Сова пока домоседка.']);return}
    else if(a==='xmasTree'){$('hallSay').textContent=pick(['Ёлка! Пахнет хвоей и мандаринами.','Скоро Новый год! Как нарядим ёлку?','Огоньки мигают — как звёзды за окном.']);openTree();return}
    else if(a==='wardrobe'){$('hallSay').textContent=pick(['Пальто, шляпа и шарф прежнего хозяина. Марс их бережёт.','Сапоги у двери — на случай дождя.']);return}
    else if(a==='fire'){libOwlArrive();return fireTap()}
    else if(a==='woodpile'){const n=S.lib.logs||0;libSayNow=n?`В поленнице ${cnt(n,'полено','полена','поленьев')}. Они спасут камин в день без чтения.`:'Поленница пустая. Прочитаешь на половину нормы больше — появится полено про запас.';return render()}
    else if(a==='libOwl'&&!libOwlHere()){libOwlArrive();return}
    else if(a==='libOwl'){libSayNow=status().mood==='sleep'?'Хр-р… (сова спит над книжкой)':LIB_OWL[libOwlN++%LIB_OWL.length];return render()}
    else if(a==='portrait'){libSayNow='Это прежний хозяин дома, старый филин-книжник. Марс говорит, он прочитал все книги в городе.';return render()}
    else if(a==='bookNew'){setTimeout(libOwlArrive,900);return libSheet('new')}
    else if(a==='book'){setTimeout(libOwlArrive,900);return libSheet('book',id)}
    else if(a==='bookLog'){return openHomeProgress(id)}
    else if(a==='normSet'){setTimeout(libOwlArrive,900);return libSheet('norm')}
    else if(a==='owlNote'){return go('library')}
    else if(a==='yarn'){if(view!=='home'||pane!==0)return;$('say').textContent=yarnPlay();return}
    else if(a==='shelf'){const bs=myBooks(),r=bs.find(b=>b.status==='reading');sayOverride=!bs.length?(libOn()?'Полочка пока пустая. Здесь будут книги, которые ты читаешь, — их ставим в библиотеке.':'Полочка пока пустая.'):r?`Ты сейчас читаешь «${short(r.title,26)}». Мне тоже интересно!`:`На полочке ${cnt(bs.length,'книга','книги','книг')}. Остальные — в библиотеке.`}
    else if(a==='feed'){return openCare(true)}
    else if(a==='goal'){return openGoal(id)}
    else if(a==='plant'){return startPlant()}
    else if(a==='star'){const g=S.goals.find(y=>y.id===id);if(g)sayOverride=`«${g.title}» — достигнута ${new Date(g.doneAt).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}.`}
    else if(a==='openLetter'){return openTalk(b.dataset.kind)}
    else if(a==='chatClose'){return closeTalk(!!(T&&T.atEnd))}
    else if(DEMO.actions[a]){if(DEMO.actions[a](b)==='stop')return}
    render();
  });
  let pokeN=0,tickleN=0;
  const TICKLE=['Ой, щекотно! Хи-хи-хи!','Ух-ху-ху! Перестань, щекотно!','Хи-хи! Я же плюшевая, мне щекотно.'];
  function pokeLine(){
    const st=status(),mood=preview||st.mood,items=st.items,next=items.find(x=>!x.done),left=items.filter(x=>!x.done).length;
    if(S.pause&&!tourOn)return pauseLine(); // v59.2: on a pause the owl only keeps her company, no talk of tasks
    const ctx=[];
    if(st.hz==='yellow'&&mood!=='sleep')ctx.push(pick(['Хочу кушать…','Хочу кушать. Может, рыбку?']));
    if(mood==='sulky')ctx.push(pick(['Хм. Я всё ещё дуюсь. Сделай одно дело, и я оттаю.','Я нахохлилась… Сделай что-нибудь, и перестану.']));
    else if(mood==='angry')ctx.push(pick(['Я голодная и злая! Покорми меня.','Есть хочу! Прямо сейчас!']));
    else if(mood==='sick')ctx.push(pick(['Апчхи… Мне нужно лекарство из лавки.','Мне плохо. Дела меня не вылечат, только лекарство.']));
    else if(mood==='sleep')ctx.push('Сплю… Давай тихонечко.');
    else if(mood==='sleep')ctx.push(pick(['Сплю… Ух… Завтра поговорим.','Тс-с, я сплю. Дела на завтра можно выбрать в календаре.']));
    else if(mood==='sad')ctx.push(pick(['Мне немножко грустно. Давай начнём с самого маленького дела?','Я скучаю по сделанным делам. Возьмёмся за одно?']));
    if(letter('morning')&&mood!=='sleep')ctx.push('На почте письмо от меня. Прочитаешь?');
    if(st.allDone)ctx.push('Сегодня всё сделано. Можно гордиться собой!');
    else if(next&&mood!=='sleep')ctx.push(left===1?`Осталось одно дело: «${next.title}». Справимся!`:`Осталось ${cnt(left,'дело','дела','дел')}. Может, начнём с «${next.title}»?`);
    else if(!items.length&&!closed())ctx.push('День пока пустой. Выберем вместе, что сделать?');
    if(S.streak>=2)ctx.push(`У нас уже ${cnt(S.streak,'день','дня','дней')} подряд. Я считаю!`);
    const gs2=nextGoalStep();if(gs2&&!closed())ctx.push(`Возьмём «${short(gs2[1].title,26)}» для цели?`);
    ctx.push(pick(['Ух-ху! Просто захотелось поздороваться.','Щекотно!','А ты знала, что совы вертят головой почти по кругу?','Мы летаем бесшумно: у наших перьев мягкие края.']));
    return ctx[pokeN++%ctx.length];
  }
  function pokeOwlForCare(){
    const tickled=owlPoke();
    $('say').textContent=tickled?TICKLE[tickleN++%TICKLE.length]:pokeLine();
    if($('care').hidden)openCare(false);
  }
  $('owlSvg').addEventListener('click',e=>{e.stopPropagation();pokeOwlForCare()});
  $('careDismiss').onclick=e=>{e.preventDefault();e.stopPropagation();closeCare()};
  $('care').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeCare()}});
  $('bubble').addEventListener('click',()=>pane===2?marsPoke():owlAway()?go('library'):openTalk('chat'));
  $('bubble').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pane===2?marsPoke():openTalk('chat')}});
  $('newListForm').addEventListener('submit',e=>{e.preventDefault();const v=$('newListInput').value.trim();if(!v)return;S.lists.push({id:uid(),name:v});$('newListInput').value='';$('newListForm').hidden=true;render()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('goalSheet').hidden&&openGoalId)closeGoal();else if(E)closeEditor();else if(T)closeTalk(!!T.atEnd)}});

  // swipe from the left edge on any other screen: back to the owl (the portrait left the shelf in v30)
  {let es=null;
   document.addEventListener('pointerdown',e=>{es=(view!=='home'&&e.clientX<28&&!document.querySelector('.sheet.open, #chat:not([hidden])'))?{x:e.clientX,y:e.clientY}:null},{passive:true});
   document.addEventListener('pointermove',e=>{if(!es)return;const dx=e.clientX-es.x,dy=Math.abs(e.clientY-es.y);if(dy>40){es=null;return}if(dx>70){es=null;go('home')}},{passive:true});
   document.addEventListener('pointerup',()=>{es=null},{passive:true})}
