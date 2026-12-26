  // The room is a view. Only the planner owns persistent data and rewards.
  let classicRoom=false,roomSignature='',roomBookAfterProgress=null,roomBookRequest=false,roomProgressRequest=null,roomCalendarRequest=null;
  function openHomeLibrary(full=false){
    if(!libOn())return go('shop');
    roomBookRequest=full?'full':'shelf';classicRoom=false;
    if(view!=='home')go('home');else if(pane!==0)showPane(0);else render();
    if(window.SovaHome?.showBookcase&&$('homeRoom').contentWindow?.document?.readyState==='complete'){
      roomBookRequest=false;window.SovaHome.showBookcase(full);
    }
  }
  function openHomeReading(bookId){
    if(view!=='home')go('home');if(pane!==0)showPane(0);
    classicRoom=false;render();
    if(window.SovaHome?.startBook&&window.SovaHome.startBook(bookId))return;
    openHearth(bookId,true);
  }
  function openHomeProgress(bookId){
    roomProgressRequest=bookId;classicRoom=false;
    if(view!=='home')go('home');else if(pane!==0)showPane(0);else render();
    if(window.SovaHome?.showProgress&&$('homeRoom').contentWindow?.document?.readyState==='complete'){
      if(window.SovaHome.showProgress(bookId))roomProgressRequest=null;
    }
  }
  function openHomeHistory(bookId){
    roomCalendarRequest=bookId;classicRoom=false;
    if(view!=='home')go('home');else if(pane!==0)showPane(0);else render();
    if(window.SovaHome?.showHistoryFor&&$('homeRoom').contentWindow?.document?.readyState==='complete'){
      if(window.SovaHome.showHistoryFor(bookId))roomCalendarRequest=null;
    }
  }
  function coveredScene(except=null){
    return Array.from(document.querySelectorAll('dialog[open],.veil:not([hidden]),#chat:not([hidden]),#gone:not([hidden]),#coach:not([hidden])')).some(n=>n!==except);
  }
  function parkScene(el,park){
    if(!el||el.classList.contains('motionParked')===park)return;
    el.classList.toggle('motionParked',park);
    if(el.id==='classicRoomWrap')return; // panes own their own SMIL state
    for(const svg of el.querySelectorAll('svg'))if(svg.querySelector('animate,animateTransform,animateMotion,set')){if(park)svg.pauseAnimations?.();else svg.unpauseAnimations?.()}
  }
  function syncScenery(){
    const frame=$('homeRoom'), covered=coveredScene()||frame.classList.contains('libraryOpen'),sleep=document.hidden||covered;
    parkScene($('classicRoomWrap'),sleep||view!=='home'||!frame.hidden);
    // Pause inactive classic panes separately; unpark only when their parent is visible.
    const allPark=sleep||view!=='home'||!frame.hidden;
    for(const [id,index] of [['paneOwl',0],['paneWin',1],['paneShop',2]])parkScene($(id),allPark||pane!==index);
    parkScene($('hallScene'),sleep||view!=='hall');
    window.SovaHome?.wake?.();window.SovaRoom?.wake?.();
    if(faceLater&&!sleep)queueFaceCheck();
  }
  document.addEventListener('visibilitychange',syncScenery);
  new MutationObserver(syncScenery).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden']});
  new MutationObserver(syncScenery).observe($('homeRoom'),{attributes:true,attributeFilter:['class']});
  // Audio is deliberately owned by the outer page: changing a dialog or
  // rebuilding the room must never start another stream. No autoplay on reload.
  let fireAudio=null,fireSoundWanted=false;
  function notifyFireSound(){window.SovaHome?.soundChanged?.();window.SovaRoom?.soundChanged?.()}
  function stopFireSound(){fireSoundWanted=false;if(fireAudio){fireAudio.pause();fireAudio.currentTime=0}notifyFireSound()}
  function obtainFireAudio(){
    if(fireAudio)return fireAudio;
    const a=fireAudio=document.createElement('audio');a.id='readingFireSound';a.src=new URL('Sova-kamin.mp3',location.href).href;a.preload='none';a.loop=true;
    document.body.append(a);
    a.addEventListener('play',()=>{if(navigator.mediaSession)navigator.mediaSession.playbackState='playing';notifyFireSound()});
    a.addEventListener('pause',()=>{if(navigator.mediaSession)navigator.mediaSession.playbackState='paused';notifyFireSound()});
    a.addEventListener('error',()=>{fireSoundWanted=false;notifyFireSound()});
    if(navigator.mediaSession){
      try{navigator.mediaSession.metadata=new MediaMetadata({title:'Камин · Сова',artist:'Чтение'});navigator.mediaSession.setActionHandler('play',()=>{if(readingClock.state()){fireSoundWanted=true;a.play().catch(()=>{fireSoundWanted=false;notifyFireSound()})}});navigator.mediaSession.setActionHandler('pause',()=>{fireSoundWanted=false;a.pause();notifyFireSound()});navigator.mediaSession.setActionHandler('stop',stopFireSound)}catch{}
    }
    return a;
  }
  async function toggleFireSound(){
    if(!readingClock.state())return false;
    if(fireSoundWanted){stopFireSound();return false}
    const a=obtainFireAudio();fireSoundWanted=true;
    try{await a.play();return true}catch{fireSoundWanted=false;notifyFireSound();return false}
  }
  const homeRoomSignature=()=>JSON.stringify([libOn(),libBooks(),S.lib?.logs,fireState(),S.goals,FRUITS.map(fruitCount),sillGoals().map(stageOf)]);
  function syncHomeRoom(){
    const frame=$('homeRoom');
    const active=view==='home'&&pane===0&&S.toured&&!tourOn;
    $('hearthLaunch').hidden=!active||!classicRoom;
    frame.hidden=!active||classicRoom;
    $('homeWallet').hidden=frame.hidden;
    $('homeLeaves').textContent=Math.round(S.feathers);
    $('homeWallet').setAttribute('aria-label','Листья · '+Math.round(S.feathers)+'. Открыть лавку');
    const host=frame.hidden?$('classicRoomWrap'):$('homeCareLayer');
    $('homeCareLayer').hidden=frame.hidden;
    if($('care').parentNode!==host)host.appendChild($('care'));
    syncScenery();
    if(frame.hidden)return;
    const sig=homeRoomSignature();
    window.SovaHome?.refresh?.();
    window.SovaHome?.wake?.();
    if(sig===roomSignature)return;
    roomSignature=sig;
    openHearth(null,true);
  }
  // Fireplace opens a read-only card. Only the explicit button consumes a log.
  let roomFireFlight=null;
  function hearthMenuState(){
    const L=S.lib;
    if(!L)return {days:0,stock:0,ready:false,lit:false,canThrow:false,note:'Задай норму чтения.'};
    const lit=L.fireDay===today(),ready=!lit&&L.ready===today(),stock=L.logs||0;
    return {days:L.streak||0,stock,ready,lit,canThrow:!lit&&(ready||stock>0),
      note:lit?'Камин уже горит сегодня.':ready?'Полено за сегодняшнюю норму готово.':stock?'Одно полено из запаса поддержит серию.':L.norm?`До нормы чтения ${pg(Math.max(0,L.norm-readToday()))}.`:'Задай норму на день — камин будет гореть в дни чтения.'};
  }
  function hearthMenuThrow(){
    const L=S.lib,m=hearthMenuState();if(!libOn()||!m.canThrow)return false;
    const old={ready:L.ready,logs:L.logs,streak:L.streak,fireDay:L.fireDay},oldSig=homeRoomSignature();
    // Same transitions as the original fireTap()/pileThrow(), without touching retired scene DOM.
    if(m.ready)L.ready=null;else L.logs--;
    fireFor(today());
    if(!save()){Object.assign(L,old);return false}
    const flight={stock:m.ready?0:m.stock};
    if(roomSignature===oldSig&&window.SovaHome?.animateFireLog){roomSignature=homeRoomSignature();window.SovaHome.animateFireLog(flight)}else roomFireFlight=flight;
    sayOverride=m.ready?(L.streak>1?`Пш-ш! Огонь разгорелся. Камин горит ${cnt(L.streak,'день','дня','дней')} подряд!`:'Пш-ш! Огонь разгорелся.'):`Полено из поленницы — в огонь. Камин горит ${cnt(L.streak,'день','дня','дней')}. В запасе ${L.logs}.`;
    render();return true;
  }
  function openHearth(bookId,inline=false){
    if(!inline&&!libOn())return;
    const frame=$(inline?'homeRoom':'hearthFrame');
    const dialog=inline?{get open(){return !frame.hidden&&view==='home'},close(){},showModal(){}}:$('hearthDialog');
    if(!inline&&dialog.open)return;
    const books=libBooks(),plants=sillGoals(),keys=['mandarin','avocado','mango','lemon','cactus'];
    const crop=g=>({title:g.title,k:keys.indexOf(g.plant),label:PLANTS[g.plant]||'Растение'});
    let yarnSceneReply=null;
    window[inline?'SovaHome':'SovaRoom']={
      get active(){return dialog.open&&(!inline||pane===0)},
      get graphicsVisible(){return !document.hidden&&!coveredScene(inline?null:$('hearthDialog'))},
      fireSoundOn(){return fireSoundWanted},fireSoundToggle:toggleFireSound,
      get weather(){
 const d=new Date(Date.now()+10800000);
 const t=new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),d.getUTCHours(),d.getUTCMinutes()).getTime();
 return {night:isDark(t),snow:snowDay(t),winter:seasonOf(t)==='winter'}
},
get mouseThought(){return $('scene').dataset.food==='think'},
get readingMouseThought(){const sc=$('scene');return !S.pause&&!S.sick&&!S.gone&&sc.dataset.mood!=='sleep'&&(sc.dataset.food==='think'||sc.dataset.mood==='hungry')},
get mood(){return $('scene').dataset.mood||'ok'},
      care(){
        if(inline&&dialog.open&&pane===0&&!tourOn&&!S.gone&&S.pause?.kind!=='trip')pokeOwlForCare();
      },
      dismissCare(){if(inline&&!$('care').hidden)closeCare()},
      get taskStreak(){return S.streak||0},
      get taskStreakState(){return lanternState()},
      get taskStreakLabel(){return 'Серия дел: '+cnt(S.streak||0,'день','дня','дней')+'. Нажми, чтобы узнать подробнее.'},
      taskStreakInfo(){if(inline&&dialog.open&&pane===0&&!tourOn&&!this.atWindow&&this.graphicsVisible)$('say').textContent=lanternTalk()},
      get scarf(){return !!S.scarf},
      get hasYarn(){return !!(inline&&S.decor?.yarn&&!S.pause&&!S.gone)},
      yarn(sceneMs=0){
        if(!this.hasYarn||!dialog.open||pane!==0||tourOn)return '';
        $('say').textContent=yarnPlay(sceneMs);
        if(sceneMs){
          const kind=['sleep','sick','sulky'].includes(this.mood)?'nudge':'scene';
          yarnSceneReply=kind==='scene'?$('say').textContent:null;
          return kind;
        }
        return document.querySelector('.decor-yarn')?.classList.contains('roll')?'roll':'nudge';
      },
      // Speech only: the new clip calls this after its THIRD completed game.
      // Keep the older v55 wording, without reviving the old tangle animation.
      yarnAllPlayed(){
        if(inline&&window.SovaHome===this&&dialog.open&&pane===0&&!tourOn&&!this.atWindow&&this.graphicsVisible&&this.hasYarn&&yarnSceneReply!==null&&$('say').textContent===yarnSceneReply)
          $('say').textContent='Уууух, наигралась!';
        yarnSceneReply=null;
      },
      get dark(){return !!S.lightsOff},
      get season(){return xmasOn(now())},
      get ornaments(){return treeOn()},
      get mode(){return S.xmas?.mode||'blink'},
      lights(){
        const prev=S.lightsOff;S.lightsOff=!prev;
        if(!save()){S.lightsOff=prev;return}
        $('scene').dataset.lights=S.lightsOff?'0':'1';
        // Same four replies as the original data-act="lights" interaction.
        const sl=status().mood==='sleep';
        $('say').textContent=S.lightsOff?(sl?'М-м… Спасибо. В темноте спится слаще.':'Гирлянда погасла. Нажми на неё ещё раз — зажжётся.'):(sl?'Ой… Кто зажёг свет? Я же сплю.':'Гирлянда горит. Так уютнее!');
        window.SovaHome?.refresh?.();window.SovaRoom?.refresh?.();
      },
      tree(){if(inline)openTree()},
      get jarCount(){return jarToday().length},
      jar(){if(dialog.open&&inline&&pane===0&&!tourOn)openJar()},

      atWindow:false,
      windowState(on){this.atWindow=on;setDots();if(this.active){$('goalsSec').hidden=!on;$('todaySec').hidden=on}},
      inline,locked:!libOn(),
      get fire(){return fireState()},get logs(){return S.lib?.logs||0},initial:books.findIndex(b=>b.id===bookId),
      fireMenuState:hearthMenuState,
      throwFireLog(){return this.active&&dialog.open&&!tourOn&&hearthMenuThrow()},
      takeFireFlight(){if(!inline)return null;const p=roomFireFlight;roomFireFlight=null;return p},
      books:books.map((b,id)=>({id,key:b.id,name:b.title,author:b.author||'',state:['want','reading','done'].indexOf(b.status),page:b.pos||0,total:pagesOf(b),digital:b.kind!=='paper'})),
      archive:reachedGoals().map(g=>({...crop(g),date:new Date(g.doneAt).toLocaleDateString('ru-RU'),steps:goalSteps(g).map(x=>x.title)})),
      plants:plants.map(g=>({...crop(g),ready:stageOf(g)===4&&FRUITS.includes(g.plant)})),
      basket:keys.slice(0,4).map(fruitCount),
      begin(i){
        const b=books[i];
        if(!dialog.open||!libBooks().includes(b)||b.status==='done')return false;
        if(b.status==='want'){b.status='reading';if(!save()){b.status='want';return false}}
        return true;
      },
      clockState(){const s=readingClock.state();return s?{...s,index:books.findIndex(b=>b.id===s.bookId)}:null},
      clockEdit(op,i){
        if(!dialog.open)return false;
        const prior=readingClock.state();
        if(!readingClock.edit(op,books[i]))return false;
        if(op==='finish'||(op==='start'&&prior&&prior.bookId!==books[i]?.id))stopFireSound();
        else if(op==='pause'&&fireAudio)fireAudio.pause();
        else if(op==='start'&&fireAudio&&fireSoundWanted)fireAudio.play().catch(()=>{fireSoundWanted=false;notifyFireSound()});
        return true;
      },
      clockReport(id){return readingClock.report(id)},
      clockManual(entry){return dialog.open&&readingClock.manual(entry)},
      clockCalendar(month){return readingClock.calendar(month)},
      get showRequestedBookcase(){if(!inline||!roomBookRequest)return false;const target=roomBookRequest;roomBookRequest=false;return target},
      get requestedBookAfterProgress(){if(!inline||!roomBookAfterProgress)return null;const p=roomBookAfterProgress;roomBookAfterProgress=null;return p},
      get requestedHistoryBook(){if(!inline||!roomCalendarRequest)return null;const id=roomCalendarRequest;roomCalendarRequest=null;return id},
      get requestedProgressBook(){if(!inline||!roomProgressRequest)return null;const id=roomProgressRequest;roomProgressRequest=null;return id},
      clockProgress(i,v,finished=true){
        const b=books[i];if(!dialog.open||!libBooks().includes(b)||!Number.isInteger(v))return false;
        const old=b.pos||0,max=b.kind==='paper'?b.pages:100;if(v<0||v>max||(finished&&v<old))return false;
        if(v===old)return true;
        const prev=JSON.parse(JSON.stringify(S));const said=setProgress(b,v);
        if(!save()){S=prev;return false}
        libSayNow=said||'Записала.';
        if(inline){roomBookAfterProgress={k:b.id,message:'Прогресс сохранён · '+(b.kind==='paper'?b.pos+' из '+b.pages+' стр.':b.pos+'%')};setTimeout(()=>render(),0)}
        return true;
      },

      action(mode,i){
        if(!dialog.open)return;
        dialog.close();
        if(mode==='back')return; // installed home is the root, never a route to the retired house
        if(mode==='shop')return go('shop');
        if(!libOn()&&!['harvest','goal','basket'].includes(mode))return go('shop');
        if(['harvest','goal','basket'].includes(mode)){
          go('home');showPane(1);
          const g=plants[i];
          if(mode==='basket')return $('fruitShelf').scrollIntoView({block:'center'});
          if(!sillGoals().includes(g))return;
          if(mode==='goal')return openGoal(g.id);
          return finishFruit(g,false);
        }
        // All library tools use the existing paper sheet over the modern room,
        // never navigate to the retired standalone hearth/library scene.
        if(view!=='home')go('home');
        if(mode==='wood'){const n=S.lib.logs||0;$('say').textContent=n?('В поленнице '+cnt(n,'полено','полена','поленьев')+'. Они спасут камин в день без чтения.'):'Поленница пуста. Почитаешь больше нормы — появится полено про запас.';return}
        if(mode==='fire'){const res=fireTap();if(libSayNow){$('say').textContent=libSayNow;libSayNow=null}return res}
        if(mode==='library')return openHomeLibrary();
        if(mode==='rewards')return go('rewards');
        if(['new','norm'].includes(mode)||books[i])libSheet(mode,books[i]?.id);
      }
    };
    dialog.onclose=()=>{if(!dialog.open){frame.removeAttribute('srcdoc');delete window.SovaRoom;if(!inline)render()}};
    frame.srcdoc=$('hearthTemplate').content.textContent;
    dialog.showModal();
  }
  $('hearthLaunch').onclick=()=>{classicRoom=false;lastKey='';render()};
