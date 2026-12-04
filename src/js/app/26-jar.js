  /* ---------- v59: the jar of fireflies — a quiet piggy bank of things done ----------
     S.jar = [{id (the task), title, at}], newest last, up to JAR_MAX. A task done → a firefly; undone the same day → it flies away.
     The jar shows up to JAR_SHOW fireflies; tapping it, the owl remembers what one of them was for. First start: filled from tasks already done. */
  const JAR_MAX=1000,JAR_SHOW=26;
  let jarTap=0,jarNew=false;
  function jarInit(){if(S.jar)return;if(S.onboarded&&!tourOn){sayOverride='Смотри: на полочке банка светлячков! Каждое сделанное дело — светлячок. Нажми на неё.';S.jarHi=now()}S.jar=S.tasks.filter(x=>x.done&&x.doneAt).sort((a,b)=>a.doneAt-b.doneAt).map(x=>({id:x.id,title:x.title,at:x.doneAt}))}
  function jarAdd(x){jarInit();S.jar.push({id:x.id,title:x.title,at:now()});if(S.jar.length>JAR_MAX)S.jar.splice(0,S.jar.length-JAR_MAX);jarNew=true}
  function jarDrop(x){jarInit();for(let i=S.jar.length-1;i>=0;i--)if(S.jar[i].id===x.id&&dayKey(S.jar[i].at)===today()){S.jar.splice(i,1);return}}
  // fixed places inside the glass, so the jar looks the same each time; the newest ones are on top
  function jarSpot(i){const r=(i*7919)%1000/1000,q=(i*104729)%1000/1000,row=Math.floor(i/5);return [312+r*24,124-Math.min(30,row*6)-q*5]}
  function renderJar(){
    jarInit();
    if(S.onboarded&&!tourOn&&!S.pauseHint&&!sayOverride&&!S.pause&&(!S.jarHi||now()-S.jarHi>5*60e3)){S.pauseHint=now();
      sayOverride='Если заболеешь или уедешь — открой «Списки»: в самом низу есть «Пауза». Я подожду и не проголодаюсь.'}const n=S.jar.length,show=Math.min(JAR_SHOW,n);
    let h='';for(let i=0;i<show;i++){const [x,y]=jarSpot(i);h+=`<circle class="fly" style="--d:${(-(i*0.53)%4).toFixed(2)}s;--s:${(3+(i%5)*.6).toFixed(1)}s" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.7"/>`}
    $('jarFlies').innerHTML=h;
    $('jar').setAttribute('aria-label',n?`Банка светлячков: ${cnt(n,'светлячок','светлячка','светлячков')} — столько дел сделано`:'Пустая банка для светлячков');
    $('scene').dataset.jar=n?'1':'0';
    if(jarNew){jarNew=false;const j=$('jar');j.classList.remove('new');void j.getBoundingClientRect();j.classList.add('new');setTimeout(()=>j.classList.remove('new'),1600)}
  }
  function jarTalk(){
    jarInit();const n=S.jar.length;
    if(!n)return 'Это банка для светлячков. Сделаешь дело — прилетит первый.';
    if(jarTap++%4===0)return `В банке ${cnt(n,'светлячок','светлячка','светлячков')}. Каждый — сделанное дело. Нажми ещё — расскажу, за что.`;
    const pickI=n<=3?Math.floor(Math.random()*n):n-1-Math.floor(Math.random()*Math.min(n,60)),f=S.jar[pickI];
    const d=new Date(f.at).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
    return pick([`Этот светлячок — за «${short(f.title,30)}». Это было ${d}.`,`Вот этот прилетел ${d}: «${short(f.title,30)}». Помнишь?`,`«${short(f.title,30)}» — ${d}. Ты молодец.`]);
  }
