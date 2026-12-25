  /* ---------- effects ---------- */
  function gain(n){
    S.feathers=Math.max(0,S.feathers+n);
    if(n>0&&view==='home'){const g=document.createElement('div');g.className='gain';g.textContent='+'+n;$('scene').appendChild(g);setTimeout(()=>g.remove(),1500)}
    if(n>0){const c=$('walletChip');c.classList.remove('pulse');void c.offsetWidth;c.classList.add('pulse')}
  }
  function cheer(){
    if(view!=='home')return;
    const sc=$('scene');sc.classList.remove('cheer');void sc.offsetWidth;sc.classList.add('cheer');setTimeout(()=>sc.classList.remove('cheer'),950);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const r=sc.getBoundingClientRect();
    for(let i=0;i<7;i++){const f=document.createElement('div');f.className='feather';f.innerHTML='<svg width="18" height="18"><use href="#i-leaf"/></svg>';
      f.style.left=(r.width/2-7+(Math.random()*80-40))+'px';f.style.top=(r.height*.28)+'px';f.style.setProperty('--dx',(Math.random()*160-80)+'px');f.style.setProperty('--rot',(Math.random()*360-180)+'deg');f.style.animationDelay=(i*40)+'ms';sc.appendChild(f);setTimeout(()=>f.remove(),1600)}
  }
  let peekTimer;
  function closeCareSafe(){const c=$('care');if(c){c.hidden=true;careFeedOpen=false}}
  function roomVisible(){const r=$('scene').getBoundingClientRect();return view==='home'&&!pane&&r.bottom>140&&r.top<innerHeight-120}
  function peekSay(text,gainTxt,acts){
    if(tourOn)return;
    $('peekTxt').textContent=text;$('peekGain').textContent=gainTxt||'';
    const p=$('peek'),a=$('peekActs');a.innerHTML='';
    (acts||[]).forEach(([label,fn,main])=>{const b=document.createElement('button');b.type='button';b.className=main?'pk-main':'';b.textContent=label;b.onclick=e=>{e.stopPropagation();p.classList.remove('on');fn&&fn()};a.appendChild(b)});
    p.classList.toggle('act',!!(acts&&acts.length));
    p.classList.remove('on');void p.offsetWidth;p.classList.add('on');
    clearTimeout(peekTimer);peekTimer=setTimeout(()=>p.classList.remove('on'),acts&&acts.length?9000:Math.min(7000,2200+text.length*45));
  }
  // nothing in stock: the owl peeks out and offers to go to Mars's shop
  function offerShop(text){closeCareSafe();peekSay(text,'',[['В лавку',()=>go('shop'),true],['Не сейчас']])}
  function owlReact(allDone){
    const rv=roomVisible();
    if(allDone){
      sayOverride=null;
      if(!rv){window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});setTimeout(()=>{cheer();owlFace('love')},650)}else{cheer();owlFace('love')}
      return;
    }
    if(rv){cheer();owlFace('spark');return}
    owlFace('spark');
    peekSay(pick(['Ух-ху! Молодец!','Одно есть! Так держать.','Отлично! Я тобой горжусь.','Есть! Ещё на шаг ближе.']),'+4 листа');
  }
  let pushTimer;
  function push(text){
    document.querySelectorAll('.push').forEach(p=>p.remove());
    const p=document.createElement('div');p.className='push';p.setAttribute('role','status');
    p.innerHTML=`<svg aria-hidden="true"><use href="#i-owl"/></svg><div><b>Сова · уведомление</b><p>${esc(text)}</p></div>`;
    p.onclick=()=>{p.remove();if(/письм/.test(text))go('mail')};
    document.body.appendChild(p);clearTimeout(pushTimer);pushTimer=setTimeout(()=>p.remove(),5000);
  }

  // tapping the lantern: first where the day stands, then the owl's advice about planning, one tip per tap
  const LANTERN_TIPS=['Главное дело может быть одно. Этого хватит.','Не бери больше трёх дел. Лучше меньше, но сделать.',
    'Не успела — перенеси на завтра. Это тоже честно.','Большое дело разбей на шаги. Первый — совсем маленький.',
    'Сил мало? Возьми одно дело — моему фонарику хватит.','Трудное дело — с утра, пока силы свежие.',
    'Утром выбери дела, вечером подведи день.','Сделаешь всё, что выбрала, — огонёк станет золотым.'];
  let lanternN=0,lanternTip=0,lanternWas='';
  function lanternTalk(statusOnly=false){
    const st=lanternState(),n=S.streak,days=cnt(n,'день','дня','дней'),left=dayPending().length,done=doneToday();
    if(S.pause&&!tourOn)return S.pause.kind==='trip'?'Фонарик ждёт нас. Пока мы в отъезде, он не погаснет.':'Фонарик тихо светит. В пуховые дни он не гаснет.';
    if(!statusOnly){if(st!==lanternWas){lanternWas=st;lanternN=0}
    if(lanternN++)return LANTERN_TIPS[lanternTip++%LANTERN_TIPS.length];}
    if(st==='full')return `Всё сделано! Мой фонарик горит золотом уже ${days}. Спасибо!`;
    if(st==='on')return `Мой фонарик горит ${days} подряд. Сегодня он не погаснет — спасибо тебе!`;
    if(!done&&restDay(today()))return 'Сегодня мы отдыхаем. Фонарик подождёт до завтра.';
    if(done&&left)return `Почти зажгли! Ещё ${cnt(left,'дело','дела','дел')}: сделай или перенеси на завтра.`;
    if(st==='wait')return `Мой фонарик горит ${days} подряд. Поможешь ему сегодня? Без него мне темно.`;
    return 'Мой фонарик погас, и мне немножко темно. Поможешь зажечь? Нужно одно дело, а остальные — перенести.';
  }
  // sheets and the talk window slide in and out smoothly; with «reduce motion» they simply appear
  const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sheetShow(el){
    if(!el.hidden&&!el.classList.contains('closing'))return;
    clearTimeout(el._t);el.classList.remove('closing');el.hidden=false;if(calm())return;
    el.classList.remove('opening');void el.offsetWidth;el.classList.add('opening');el._t=setTimeout(()=>el.classList.remove('opening'),480);
  }
  function sheetHide(el){
    if(el.hidden)return;clearTimeout(el._t);el.classList.remove('opening');
    if(calm()){el.hidden=true;return}
    el.classList.add('closing');el._t=setTimeout(()=>{el.hidden=true;el.classList.remove('closing')},260);
  }

