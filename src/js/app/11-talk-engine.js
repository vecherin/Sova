  /* ---------- conversations (mirror the «Сценарии» sheet) ---------- */
  const TALKS={card:{title:'Открытка',reward:0},pread:{title:'Вечер у камина',reward:0},morning:{title:'Утренний разговор',reward:3},evening:{title:'Вечерний разговор',reward:3},week:{title:'Обзор недели',reward:15},intro:{title:'Знакомство',reward:12},chat:{title:'Разговор с совой',reward:0},goal:{title:'Новая цель',reward:0},harvest:{title:'Цель достигнута',reward:20},goalcheck:{title:'Разговор о цели',reward:0},mars:{title:'Записка от Марса',reward:0}};
  let T=null;
  const box=()=>$('answers');
  /* v37: smooth talk (Илья: the screen jumped on every answer). The answers panel keeps its height while it is empty,
     then glides to the height of the new choices; messages fade in; the chat scrolls softly. */
  const toEnd=()=>{const m=$('msgs');calm()?m.scrollTop=1e9:m.scrollTo({top:m.scrollHeight,behavior:'smooth'})};
  let boxTimer=0,boxFresh=false;
  function clearBox(){const b=box();if(!b.firstChild)return;
    if(calm()){b.innerHTML='';return}
    b.style.height=b.offsetHeight+'px';b.innerHTML='';boxFresh=true;
    clearTimeout(boxTimer);boxTimer=setTimeout(()=>{if(!b.firstChild){b.style.height=b.offsetHeight+'px';void b.offsetHeight;b.style.height='0px';b.addEventListener('transitionend',()=>{if(!b.firstChild)b.style.height=''},{once:true})}},2200)}
  function boxReset(){const b=box();clearTimeout(boxTimer);b.innerHTML='';b.style.height='';boxFresh=false}
  // new choices arrived: glide from the held height to the natural one and let them fade in
  new MutationObserver(()=>{const b=box();if(!b.firstChild||!boxFresh){requestAnimationFrame(toEnd);return}
    boxFresh=false;clearTimeout(boxTimer);
    const from=b.offsetHeight;b.style.height='auto';const to=b.offsetHeight;b.style.height=from+'px';void b.offsetHeight;
    b.classList.remove('enter');void b.offsetWidth;b.classList.add('enter');b.style.height=to+'px';
    b.addEventListener('transitionend',e=>{if(e.target===b&&e.propertyName==='height')b.style.height=''},{once:true});
    setTimeout(()=>{if(b.style.height===to+'px')b.style.height=''},400);
    requestAnimationFrame(toEnd)}).observe($('answers'),{childList:true});
  new ResizeObserver(toEnd).observe($('msgs'));
  function say(text){const d=document.createElement('div');d.className='msg owl';d.textContent=text;$('msgs').appendChild(d);toEnd()}
  function me(text){const d=document.createElement('div');d.className='msg me';d.textContent=text;$('msgs').appendChild(d);toEnd()}
  function buttons(opts){
    box().innerHTML='<div class="opts">'+opts.map((o,i)=>`<button class="opt" type="button" data-i="${i}">${esc(o[0])}</button>`).join('')+'</div>';
    box().querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const o=opts[+b.dataset.i];me(o[0]);clearBox();if(T?.kind==='evening'&&/^(Всё на завтра|На завтра)$/.test(o[0]))o[1](o[0]);else setTimeout(()=>o[1](o[0]),250)});
  }
  function textInput(ph,onDone,skip){
    box().innerHTML=`<form class="inline"><input placeholder="${esc(ph)}" aria-label="${esc(ph)}" autocomplete="off"><button type="submit">Готово</button></form>${skip?`<div class="opts"><button class="opt" type="button">${esc(skip)}</button></div>`:''}`;
    const f=box().querySelector('form'),inp=f.querySelector('input');setTimeout(()=>inp.focus(),50);
    f.onsubmit=e=>{e.preventDefault();const v=inp.value.trim();if(!v)return;me(v);clearBox();setTimeout(()=>onDone(v),250)};
    if(skip)box().querySelector('.opt').onclick=()=>{me(skip);clearBox();setTimeout(()=>onDone(null),250)};
  }
  // v38: a long list is a wall — show the seven nearest (lists are sorted by urgency) and the rest on request
  const PICK_SHOW=7;
  function pickList(items,{multi,custom,doneLabel,extra,ph,add},onDone){
    let sel=new Set(),all=items.length<=PICK_SHOW+2;
    const draw=()=>{
      const vis=items.map((it,i)=>[it,i]).filter(([it,i])=>all||i<PICK_SHOW||sel.has(i));
      box().innerHTML=`<div class="picks">${vis.map(([it,i])=>`<button type="button" class="pick" data-i="${i}" aria-pressed="${sel.has(i)}"><span class="box">${ic('i-check')}</span><span>${esc(it.title)}</span>${it.src?`<span class="src">${esc(it.src)}</span>`:''}</button>`).join('')}${all?'':`<button type="button" class="pick-more" id="pickMore">Показать все · ещё ${items.length-vis.length}</button>`}</div>
        ${custom?`<form class="inline"><input placeholder="${esc(ph||'Своё дело')}" aria-label="${esc(ph||'Своё дело')}" autocomplete="off"><button type="submit">${esc(add||'Добавить')}</button></form>`:''}
        ${multi?`<button class="primary" type="button" id="pickDone" ${sel.size?'':'disabled'}>${esc(doneLabel||'Готово')}${sel.size?' · '+sel.size:''}</button>`:''}
        ${extra?`<div class="opts"><button class="opt" type="button" id="pickExtra">${esc(extra[0])}</button></div>`:''}`;
      const pm=$('pickMore');if(pm)pm.onclick=()=>{all=true;draw()};
      box().querySelectorAll('.pick').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;
        if(!multi){me(items[i].title);clearBox();setTimeout(()=>onDone([items[i]]),250);return}
        sel.has(i)?sel.delete(i):sel.add(i);draw()});
      if(custom){const f=box().querySelector('form');f.onsubmit=e=>{e.preventDefault();const v=f.querySelector('input').value.trim();if(!v)return;items.push({key:'new',title:v,src:'новое'});
        if(!multi){me(v);clearBox();setTimeout(()=>onDone([items[items.length-1]]),250);return}sel.add(items.length-1);draw()}}
      const d=$('pickDone');if(d)d.onclick=()=>{const ch=[...sel].map(i=>items[i]);me(ch.map(c=>c.title).join(', '));clearBox();if(T?.kind==='evening')onDone(ch);else setTimeout(()=>onDone(ch),250)};
      if(extra)$('pickExtra').onclick=()=>{me(extra[0]);clearBox();setTimeout(extra[1],250)};
    };
    draw();
  }
  function scale(onDone){
    box().innerHTML='<div class="scale">'+[1,2,3,4,5].map(n=>`<button class="opt" type="button">${n}</button>`).join('')+'</div>';
    box().querySelectorAll('.opt').forEach(b=>b.onclick=()=>{me(b.textContent);clearBox();setTimeout(()=>onDone(+b.textContent),250)});
  }
  function candidates(){
    const t=now(),pd=planDay();
    return S.tasks.filter(x=>!x.done&&x.planned!==pd&&!x.repeat)
      .sort((a,b)=>(a.list==='inbox')-(b.list==='inbox')||(a.due||'9').localeCompare(b.due||'9'))
      .map(x=>({key:x.id,title:x.title,src:x.list==='inbox'?'входящие':(x.due?dueLabel(x.due,t).txt:listName(x.list))}));
  }
  function applyChoice(it){const pd=planDay();if(it.key==='new'){S.tasks.push({id:uid(),title:it.title,list:'inbox',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:pd,done:false,doneAt:null,created:now()});return}
    const x=S.tasks.find(y=>y.id===it.key);if(x)x.planned=pd}
  function openTalk(kind,goal){
    if(!letter(kind)&&kind==='morning'){S.letters.push({id:uid(),kind,day:today(),read:false})}
    T={kind,goal,free:(kind==='week'&&!letter('week'))||kind==='card'||kind==='pread'};$('chatTitle').textContent=TALKS[kind].title;$('chatSub').textContent=kind==='intro'?'сова рассказывает, как тут всё устроено':(S.owlName||'');
    $('msgs').innerHTML='';boxReset();sheetShow($('chat'));document.body.style.overflow='hidden';
    kind==='morning'?U1():kind==='evening'?V1():kind==='week'?N1():kind==='goal'?G1():kind==='harvest'?H1():kind==='goalcheck'?K1():kind==='mars'?Mr1():kind==='card'?Pc1():kind==='pread'?Pr1():C1();
  }
  function closeTalk(finished){
    if(!T)return;
    if(finished){
      if(!T.free)gain(TALKS[T.kind].reward);
      const l=letter(T.kind);if(l)l.read=true;
      if(T.kind==='intro'){S.onboarded=true;S.startDay=today()}
      else if(T.kind==='morning'){} // the morning talk gives leaves, but no longer lights the lantern
      else if(T.kind==='mars'){libOpen();sayOverride='Марс подарил ключ! Пойдём посмотрим библиотеку — нажми на книжный шкаф в гостиной.'}
      else if(T.kind==='week'){S.week.due=at(now(),19,7);S.week.postponed=0;S.missed=[];S.week.lastDay=today()}
      const toWin=T.kind==='goal'||T.kind==='harvest';view='home';if(toWin)setTimeout(()=>{if(view!=='home'||T)return;$('roomDots').querySelector('[data-pane="1"]').click();$('goalsSec').scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'})},80);else{setTimeout(()=>showPane(0),0);if(T.kind!=='chat'&&T.kind!=='goalcheck')setTimeout(cheer,250)}
    }
    if(T&&T.kind==='intro'&&!finished){S.onboarded=true;S.startDay=today()}
    sheetHide($('chat'));document.body.style.overflow='';T=null;render();
  }
  const finishBtn=label=>{if(T)T.atEnd=true; // the talk is over: closing it with ✕ now counts as finished (v45: the evening letter came back)
    box().innerHTML=`<button class="primary" type="button">${esc(label)}</button>`;box().querySelector('button').onclick=()=>closeTalk(true)};
  const later=(fn,ms)=>setTimeout(fn,ms||450);
