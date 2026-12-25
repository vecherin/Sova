  /* ---------- v59: the jar of fireflies — a quiet piggy bank of things done ----------
     S.jar = [{id (the task), title, at}], newest last, up to JAR_MAX. A task done → a firefly; undone the same day → it flies away.
     v59.2 (Ilya): the jar holds only TODAY's fireflies — at night they fly off to the forest, the morning jar is empty (S.jar keeps the history).
     Tapping the jar opens it close up: the fireflies fly about inside; tap one — the owl says what it was for. */
  const JAR_MAX=1000,JAR_SHOW=26;
  let jarTap=0,jarNew=false;
  function jarInit(){if(S.jar)return;if(S.onboarded&&!tourOn){sayOverride=S.toured&&!classicRoom?'Нажми на банку светлячков на отдельной полочке. За дело — светлячок!':'Смотри: на полочке банка светлячков! Каждое сделанное сегодня дело — светлячок. Нажми на неё.';S.jarHi=now()}S.jar=S.tasks.filter(x=>x.done&&x.doneAt).sort((a,b)=>a.doneAt-b.doneAt).map(x=>({id:x.id,title:x.title,at:x.doneAt}))}
  function jarAdd(x){jarInit();S.jar.push({id:x.id,title:x.title,at:now()});if(S.jar.length>JAR_MAX)S.jar.splice(0,S.jar.length-JAR_MAX);jarNew=true}
  function jarDrop(x){jarInit();for(let i=S.jar.length-1;i>=0;i--)if(S.jar[i].id===x.id&&dayKey(S.jar[i].at)===today()){S.jar.splice(i,1);return}}
  // fixed places inside the glass, so the jar looks the same each time; the newest ones are on top
  function jarSpot(i){const r=(i*7919)%1000/1000,q=(i*104729)%1000/1000,row=Math.floor(i/5);return [312+r*24,124-Math.min(30,row*6)-q*5]}
  const jarToday=()=>{jarInit();const tk=today();return S.jar.filter(f=>dayKey(f.at)===tk)};
  const jarTime=f=>new Date(f.at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
  function renderJar(){
    jarInit();
    if(S.onboarded&&!tourOn&&!S.pauseHint&&!sayOverride&&!S.pause&&(!S.jarHi||now()-S.jarHi>5*60e3)){S.pauseHint=now();
      sayOverride='Если заболеешь или уедешь — открой «Списки»: в самом низу есть «Пауза». Я подожду и не проголодаюсь.'}
    const fl=jarToday(),n=fl.length,show=Math.min(JAR_SHOW,n);
    let h='';for(let i=0;i<show;i++){const [x,y]=jarSpot(i);h+=`<circle class="fly" style="--d:${(-(i*0.53)%4).toFixed(2)}s;--s:${(3+(i%5)*.6).toFixed(1)}s" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.7"/>`}
    $('jarFlies').innerHTML=h;
    $('jar').setAttribute('aria-label',n?`Банка светлячков: сегодня ${cnt(n,'светлячок','светлячка','светлячков')}`:'Банка светлячков: сегодня пока пусто');
    $('scene').dataset.jar=n?'1':'0';
    if(jarNew){jarNew=false;const j=$('jar');j.classList.remove('new');void j.getBoundingClientRect();j.classList.add('new');setTimeout(()=>j.classList.remove('new'),1600)}
    if(!$('jarSheet').hidden)drawJarBig();
  }
  // the jar close up: a big glass, the fireflies fly about inside; tap one — what it was for
  let jarPick=null;
  function drawJarBig(){
    const fl=jarToday(),n=fl.length,rnd=k=>((k*9301+49297)%233280)/233280;
    const flies=fl.slice(-40).map((f,i)=>{const k=i+1,x=60+rnd(k*3)*80,y=95+rnd(k*7)*120,m=v=>((rnd(k*v)-.5)*50).toFixed(0);
      return `<g class="bfly${jarPick===i?' on':''}" data-jf="${i}" style="--a:${m(11)}px;--b:${m(13)}px;--c:${m(17)}px;--e:${m(19)}px;--f:${m(23)}px;--g:${m(29)}px;--s:${(6+rnd(k*31)*5).toFixed(1)}s;--d:${(-rnd(k*37)*8).toFixed(1)}s">
        <circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="14" fill="transparent"/><circle class="bglow" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="9"/><circle class="bdot" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3.4"/></g>`}).join('');
    const f=jarPick!=null&&fl.slice(-40)[jarPick];
    const cap=f?`Этот — за «${esc(short(f.title,40))}». Сегодня в ${jarTime(f)}.`
      :n?`Сегодня ${cnt(n,'светлячок','светлячка','светлячков')}. Нажми на любого — скажу, за что.`
      :'Пока пусто. Сделаешь дело — прилетит первый светлячок.';
    $('jarSheet').innerHTML=`<div class="sheet jar-sheet" role="dialog" aria-modal="true" aria-label="Банка светлячков"><div class="ed-top"><span></span><span class="grab"></span><button class="primary ed-save" type="button" data-jf="close">Готово</button></div>
      <h3>Банка светлячков</h3>
      <svg class="jar-big" viewBox="0 0 200 260" role="img" aria-label="${n?`В банке ${cnt(n,'светлячок','светлячка','светлячков')}`:'Банка пустая'}">
        <defs><radialGradient id="jbGlow"><stop offset="0" stop-color="#E9FF9A" stop-opacity=".5"/><stop offset="1" stop-color="#E9FF9A" stop-opacity="0"/></radialGradient></defs>
        <ellipse cx="100" cy="160" rx="${n?95:0}" ry="${n?100:0}" fill="url(#jbGlow)"/>
        <path d="M58 48 Q40 54 40 76 L40 226 Q40 244 60 244 L140 244 Q160 244 160 226 L160 76 Q160 54 142 48 Z" fill="#DCEFF0" fill-opacity=".22" stroke="#9FB8BC" stroke-width="3"/>
        <g class="bflies">${flies}</g>
        <path d="M54 80 L54 224" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35"/><path d="M146 96 L146 140" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".25"/>
        <rect x="56" y="28" width="88" height="24" rx="6" fill="#C9A26A"/><path d="M56 40 h88" stroke="#8C6A3E" stroke-width="2" opacity=".6"/><path d="M62 28 q38 -22 76 0" fill="none" stroke="#8C6A3E" stroke-width="3"/>
      </svg>
      <p class="jar-cap">${cap}</p>
      <p class="gmeta">Ночью светлячки улетают в лес, а утром банка снова ждёт.</p></div>`;
  }
  function openJar(){jarPick=null;drawJarBig();sheetShow($('jarSheet'));document.body.style.overflow='hidden'}
  function closeJar(){sheetHide($('jarSheet'));document.body.style.overflow=''}
  $('jarSheet').addEventListener('click',e=>{
    if(e.target===$('jarSheet'))return closeJar();
    const b=e.target.closest('[data-jf]');if(!b)return;
    if(b.dataset.jf==='close')return closeJar();
    jarPick=+b.dataset.jf;drawJarBig();
  });
