  /* ---------- the owl's small life: things she does on her own, how she answers a tap or food ---------- */
  // Own generator: idle acts must never touch Math.random, so phrases stay predictable in tests.
  let lifeSeed=(Date.now()^0x9E3779B9)>>>0;
  const lifeRnd=()=>{lifeSeed=(Math.imul(lifeSeed,1664525)+1013904223)>>>0;return lifeSeed/4294967296};
  const calmMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  // what she may do in each mood: [class on #scene, how long it stays]
  const ACTS={ok:[['i-twitch',800],['i-shuffle',900],['i-peek',2600],['i-blink2',700]],happy:[['i-twitch',800],['i-blink2',700]],
    sad:[['i-sniff',900]],sulky:[['i-glance',2400]],hungry:[['i-bowl',2200]],sick:[['i-sneeze',900]],sleep:[['i-twitch',800],['i-snore',2400]],angry:[]};
  const ACT_CLS=['poke','tickle','eat','heal','play','tangle','yarn-scene','spark','love','fed','yawn','stretch','depart','arrive'].concat(...Object.values(ACTS).map(a=>a.map(x=>x[0])));
  let actTimer=null,actUntil=0;
  function owlAct(cls,ms,detail){
    const sc=$('scene');sc.classList.remove(...ACT_CLS);void sc.offsetWidth;sc.classList.add(cls);
    // The visible new room receives the same event, never a parallel action.
    if(window.SovaHome?.active)window.SovaHome.react?.(cls,ms,detail);
    actUntil=performance.now()+ms;clearTimeout(actTimer);actTimer=setTimeout(()=>sc.classList.remove(cls),ms);
  }
  function idleLoop(){
    setTimeout(()=>{idleLoop();
      const sc=$('scene');
      if(document.hidden||view!=='home'||pane||tourOn||T||E||!$('care').hidden||sc.classList.contains('cheer')||performance.now()<actUntil+1500||!roomVisible())return;
      const list=ACTS[sc.dataset.mood]||[];if(!list.length)return;
      const a=list[Math.floor(lifeRnd()*list.length)];owlAct(a[0],a[1]);
    },4500+lifeRnd()*6500);
  }
  if(!calmMotion())idleLoop();
  // v59: moments of joy in her eyes — spark (a task done, a purchase), love (the whole day, a goal, a book finished, a medal).
  // If the room is not in sight, the moment waits until Sofia comes back to the owl.
  let faceLater=null;
  const FACE_MS={spark:2400,love:3200};
  let faceRetry=null;
  function faceReady(){
    if(document.hidden||view!=='home'||pane||!roomVisible()||T||E||tourOn||S.gone||S.pause?.kind==='trip'||coveredScene())return false;
    const frame=$('homeRoom');return !frame.hidden&&!!window.SovaHome?.canShowFace?.();
  }
  function queueFaceCheck(){
    if(faceRetry!==null||!faceLater||document.hidden||view!=='home'||pane||coveredScene()||$('homeRoom').classList.contains('libraryOpen')||window.SovaHome?.atWindow||S.gone||S.pause?.kind==='trip'||window.SovaHome?.clockState?.())return;
    faceRetry=setTimeout(()=>{faceRetry=null;faceCheck()},400);
  }
  function owlFace(k){
    if(k==='love'||!faceLater)faceLater=k;
    faceCheck();
  }
  function faceCheck(){
    if(owlArriveLater&&view==='home'&&!pane&&roomVisible()){
      owlArriveLater=false;setTimeout(()=>{owlAct('arrive',2200);queueFaceCheck()},300);return
    }
    if(!faceLater)return;
    if(!faceReady()){queueFaceCheck();return}
    const k=faceLater;faceLater=null;
    if(faceRetry!==null){clearTimeout(faceRetry);faceRetry=null}
    owlAct(k,FACE_MS[k]);
  }
  // a tap: three quick ones tickle a calm or happy owl
  let pokeTimes=[];
  function owlPoke(){
    const sc=$('scene'),mood=sc.dataset.mood,t=performance.now();
    pokeTimes=pokeTimes.filter(x=>t-x<1800);pokeTimes.push(t);
    if(pokeTimes.length>=3&&(mood==='ok'||mood==='happy')){pokeTimes=[];owlAct('tickle',950);return true}
    owlAct('poke',mood==='sleep'?1900:mood==='sad'?1200:900);return false;
  }
  // the yarn: a tap rolls it and the owl plays; the third tap in a row — she has had enough
  let yarnN=0,yarnT=0,yarnK=0;
  function yarnRoll(kind){const y=document.querySelector('.decor-yarn');if(!y)return;y.classList.remove('roll','nudge');void y.getBoundingClientRect();y.classList.add(kind);
    clearTimeout(y._t);y._t=setTimeout(()=>y.classList.remove(kind),1200)}
  function yarnPlay(sceneMs=0){
    const mood=$('scene').dataset.mood,t=performance.now();
    if(t-yarnT>5000)yarnN=0;yarnT=t;
    if(mood==='sleep'){yarnRoll('nudge');return 'Хр-р… Поиграем утром.'}
    if(mood==='sick'){yarnRoll('nudge');return 'Сейчас не до игр… Апчхи!'}
    if(mood==='sulky'){yarnRoll('nudge');return 'Не хочу играть. Я обиделась.'}
    yarnN++;
    // the third tap in a row: she gets tangled in the thread and flops down (Ilya, v55: play like a cat)
    if(!sceneMs&&yarnN>=3){yarnN=0;yarnRoll('nudge');owlAct('tangle',2400);return 'Уууух, наигралась!'}
    if(sceneMs){yarnN=0;owlAct('yarn-scene',sceneMs)}else{yarnRoll('roll');owlAct('play',1100)}
    if(mood==='hungry')return 'Поиграла бы ещё, но живот урчит…';
    if(mood==='sad')return yarnN===1?'Ну… разве что чуть-чуть.':'Немного легче стало.';
    return ['Лови!','Ух-ху, покатился!','Ещё разок!','Тыц!'][yarnK++%4];
  }
  // Iframe geometry must be translated into parent viewport coordinates.
  function homeOwlRect(){
    const frame=$('homeRoom');if(!frame||frame.hidden)return null;
    const bird=frame.contentDocument?.getElementById('bird');if(!bird)return null;
    const r=bird.getBoundingClientRect(),f=frame.getBoundingClientRect();
    return {left:f.left+frame.clientLeft+r.left,top:f.top+frame.clientTop+r.top,right:f.left+frame.clientLeft+r.right,bottom:f.top+frame.clientTop+r.bottom,width:r.width,height:r.height};
  }
  function heartPop(n){
    if(calmMotion()||view!=='home')return;
    const sc=$('scene'),r=homeOwlRect();if(!r||!r.height)return;
    const s=sc.getBoundingClientRect();
    for(let i=0;i<(n||1);i++){const h=document.createElement('div');h.className='heart';h.innerHTML='<svg width="26" height="26"><use href="#i-heart"/></svg>';
      h.style.left=(r.left-s.left+r.width*(.36+.1*i)+lifeRnd()*r.width*.06)+'px';h.style.top=(r.top-s.top+r.height*.16-i*8)+'px';h.style.animationDelay=(i*180)+'ms';
      sc.appendChild(h);setTimeout(()=>h.remove(),1500+i*180)}
  }
  // food flies to the beak (munch), she watches it come, snaps and chews; then a heart
  function owlEat(k){if(!window.SovaHome?.active)munch(k);owlAct('eat',2300,k);setTimeout(()=>{if($('scene').dataset.mood!=='sleep')owlAct('fed',2600)},2300);setTimeout(()=>heartPop(k==='fish'?3:k==='mouse'?2:1),1750)}
  function owlHeal(){owlAct('heal',950);setTimeout(()=>heartPop(2),350)}
