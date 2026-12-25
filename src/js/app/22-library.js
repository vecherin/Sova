  /* ---------- v55: the library behind the round door ----------
     S.lib = {key, shelves, books:[{id,title,author,kind:'paper'|'ebook',pages,pos,status:'reading'|'want'|'done',added,doneAt}],
              norm (pages a day), log:{day:pages}, paidDay, ready (day whose log waits on the hearth), extraDay, extraN,
              logs (woodpile, up to 5), fireDay (last day the fire was lit), streak, free (the first book is Mars's gift)}
     S.medals = {tasks:[n…], read:[n…]} — once each, for streaks of days.
     Reading feeds the owl only through leaves: +4 for the daily norm (like one task), +15 for a finished book; a book costs 10.
     The fire is not the lantern: it never touches the owl's mood. */
  const BOOK_PRICE=5,BOOK_DONE=10,NORM_LEAVES=4,PILE_MAX=5,SHELF_MAX=4,LIBSHELF={name:'Полка в библиотеку',kind:'Ещё одна полка в книжный шкаф',price:20};
  const MEDAL_STEPS=[1,5,10,20,30,40,50,100,200,300,400,500,1000];
  const SPINES=['#6B4E3A','#4F7A6A','#B5462E','#8C6A8E','#C9A24A','#6E8E9D','#9A3B3B','#D48A9A','#5E6B8C','#7A2E3A','#3E3A4E','#7FA36A','#C0654A','#5E8C8A'];
  const hashOf=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))%100003;return h};
  const libOn=()=>!!(S.lib&&S.lib.key);
  const libBooks=st=>(S.lib&&S.lib.books||[]).filter(b=>!st||b.status===st);
  const pagesOf=b=>b.kind==='paper'?b.pages:(b.pages||300);
  const yday=()=>dayKey(now()-D);
  const readToday=()=>S.lib&&S.lib.log&&S.lib.log[today()]||0;
  const fireState=()=>!S.lib?'out':S.lib.fireDay===today()?'lit':S.lib.fireDay===yday()&&S.lib.streak?'ember':'out';
  const pg=n=>cnt(n,'страница','страницы','страниц');
  function libOpen(){
    S.lib=Object.assign({key:now(),shelves:2,books:[],norm:null,log:{},logs:0,fireDay:null,streak:0,free:true},S.lib||{});S.lib.key=S.lib.key||now();
    S.doorNew=true;
  }
  // midnight: a log left on the hearth still counts for its day; a day without fire puts it out
  function libTick(){
    const tk=today();
    if(S.onboarded&&!S.lib&&S.startDay&&S.startDay!==tk&&!S.letters.some(l=>l.kind==='mars')&&!tourOn){S.letters.push({id:uid(),kind:'mars',day:tk,read:false});S.marsNote=true}
    if(!S.lib)return;const L=S.lib;
    if(L.ready&&L.ready!==tk){if(L.fireDay!==L.ready)fireFor(L.ready);L.ready=null}
    if(L.streak&&L.fireDay&&L.fireDay!==tk&&L.fireDay!==yday()&&!S.pause){if(L.streak>=2)L.outDay=tk;L.streak=0}
    Object.keys(L.log||{}).forEach(k=>{if(keyToTime(k)<now()-90*D)delete L.log[k]});
  }
  function fireFor(day){const L=S.lib,prev=dayKey(keyToTime(day)-D+H*3);L.streak=L.fireDay===prev?(L.streak||0)+1:1;L.fireDay=day}
  // the daily norm: a log for the fire and four leaves; every +50% over it — a spare log for the woodpile (two a day at most)
  function normCheck(){
    const L=S.lib,n=L.norm,p=readToday(),tk=today(),said=[];if(!n)return said;
    // v58 (Ilya): the norm's log flies into the fire by itself — Sofia sees it, and never forgets to throw it
    if(p>=n&&L.paidDay!==tk){L.paidDay=tk;gain(NORM_LEAVES);if(L.fireDay!==tk){fireFor(tk);L.blaze=tk;said.push('Норма есть! Полено само полетело в камин.')}else said.push('Норма на сегодня есть!')}
    if(L.extraDay!==tk){L.extraDay=tk;L.extraN=0}
    const earned=p>n?Math.min(2,Math.floor((p-n)/(n*.5))):0,add=earned-L.extraN;
    if(add>0){const room=PILE_MAX-(L.logs||0),put=Math.min(add,room);L.logs=(L.logs||0)+put;L.extraN=earned;
      said.push(put?`Ещё ${cnt(put,'полено','полена','поленьев')} в поленницу — про запас.`:'Поленница полная. Запаса хватит надолго!')}
    return said;
  }
  // progress: paper books — the page she reached; e-books — percent (counted in pages by the book's rough size)
  function setProgress(b,v){
    const L=S.lib,old=b.pos||0;let val=Math.max(0,Math.round(v));
    if(b.kind==='paper')val=Math.min(val,b.pages);else val=Math.min(val,100);
    const delta=b.kind==='paper'?val-old:Math.round((val-old)/100*pagesOf(b));
    b.pos=val;if(b.status==='want'&&val>0)b.status='reading';
    if(val!==old)readingClock.recordProgress(b,old,val);
    const tk=today();L.log=L.log||{};L.log[tk]=Math.max(0,(L.log[tk]||0)+delta);
    const said=[];
    if(delta>0)said.push(`+${pg(delta)} сегодня.`);
    if(b.status!=='done'&&((b.kind==='paper'&&val>=b.pages)||(b.kind!=='paper'&&val>=100)))said.push(finishBook(b));
    return said.concat(normCheck()).join(' ');
  }
  function finishBook(b){const goal=b.kind==='paper'?b.pages:100;if((b.pos||0)!==goal)readingClock.recordProgress(b,b.pos||0,goal);owlFace('love');S.lib.finale={title:b.title}; // v59.6: shown in the library — the fire flares, the book flies to the shelf
    b.status='done';b.doneAt=now();b.pos=b.kind==='paper'?b.pages:100;gain(BOOK_DONE);
    return `«${short(b.title,28)}» дочитана! +${lv(BOOK_DONE)}. Ставлю на полку прочитанных.`}
  // the medals: one for each step of a streak, for tasks (the lantern) and for reading (the fire)
  function medalCheck(){
    if(!libOn())return; // medals live in the library: they start with Mars's key, counting the streak she already has
    S.medals=S.medals||{tasks:[],read:[]};const fresh=[];
    [['tasks',S.streak||0],['read',S.lib&&S.lib.streak||0]].forEach(([k,s])=>MEDAL_STEPS.forEach(n=>{if(n<=s&&!S.medals[k].includes(n)){S.medals[k].push(n);fresh.push([k,n])}}));
    if(!fresh.length||tourOn)return;
    owlFace('love');
    const top=fresh[fresh.length-1],what=top[0]==='tasks'?'за дела':'за чтение';
    const txt=fresh.length===1?`Новая медаль ${what}: ${cnt(top[1],'день','дня','дней')} подряд! Она в библиотеке.`:`Новые медали: ${fresh.map(f=>f[1]).join(', ')} дней подряд! Они в библиотеке.`;
    if(view==='library')libSayNow=libSayNow?libSayNow+' '+txt:txt;else sayOverride=sayOverride?sayOverride+' '+txt:txt;
  }
  /* ---------- drawing ---------- */
  const SHELF_W=300; // v57: shelves scroll like a feed; a book is as thick as in life: ~1 px for 18 pages, 112–134 px tall
  const thick=b=>Math.max(6,Math.min(40,Math.round(pagesOf(b)*.042))); // 300 pages ≈ 13 px for a 125 px tall book — about 1:10, as in life
  function spine(b){
    const t=thick(b),h=110+hashOf(b.id)%26,col=b.color||SPINES[hashOf(b.title+b.author)%SPINES.length];
    return `<button class="bk${b.status==='reading'?' reading':''}${t<11?' thin':''}" type="button" data-act="book" data-id="${b.id}" style="width:${t}px;height:${h}px;background-color:${col}" aria-label="«${esc(b.title)}»${b.author?', '+esc(b.author):''}${b.status==='reading'?', читаю сейчас':''}"><span>${esc(b.title)}</span>${b.status==='reading'?'<i class="rb"></i>':''}</button>`;
  }
  function layoutShelves(){
    const L=S.lib,rows=[];let r=0,x=0;const order=libBooks('done').concat(libBooks('reading'),libBooks('want'));let over=0;
    for(let i=0;i<L.shelves;i++)rows.push([]);
    order.forEach(b=>{const t=thick(b)+2;
      while(r<L.shelves&&x+t>SHELF_W){r++;x=0}
      if(r>=L.shelves){over++;return}rows[r].push([b,x]);x+=t});
    return {rows,over};
  }
  function renderLibrary(){
    if(!libOn())return;const L=S.lib,sc=$('libScene'),st=status(),fs=fireState();
    const here=libOwlHere();sc.dataset.owl=here?'1':'0';
    sc.dataset.fire=L.blaze===today()?'out':fs;sc.dataset.ready='0';sc.dataset.night=isDark(now())?'1':'0';sc.dataset.sleep=st.mood==='sleep'?'1':'0';
    $('woodLogs').innerHTML=[[136,233],[148,233],[160,233],[142,224.5],[154,224.5]].slice(0,L.logs||0).map(([x,y])=>`<g><rect x="${x-8}" y="${y-4.5}" width="15" height="9" rx="4.5" fill="#7A5236" transform="rotate(${(x%3)-1} ${x} ${y})"/><circle cx="${x+5}" cy="${y}" r="4.2" fill="#C69C6D"/><circle cx="${x+5}" cy="${y}" r="2" fill="none" stroke="#8C6A48" stroke-width=".8"/></g>`).join('')
      +(!(L.logs)?'<text x="148" y="252" text-anchor="middle" font-size="7" font-family="Nunito,sans-serif" font-weight="700" fill="var(--wood-dark)" opacity=".7">пусто</text>':'');
    const {rows,over}=layoutShelves();
    // shelves she has hold her books (the shelf scrolls up and down); the others still keep the old owner's things
    const OLD=['<svg viewBox="0 0 120 70" aria-hidden="true"><rect x="22" y="64" width="22" height="6" rx="2" fill="#8C6A48"/><circle cx="33" cy="38" r="24" fill="#6E8E9D"/><path d="M18 26 q10 8 8 24 M38 18 q9 12 4 28" stroke="#9FB49A" stroke-width="5" fill="none"/><circle cx="33" cy="38" r="24" fill="none" stroke="#C9A24A" stroke-width="2.4"/><path d="M76 70 h26 M76 22 h26 M80 70 l18 -48 M98 70 l-18 -48" stroke="#8C6A48" stroke-width="3" fill="none"/><path d="M82 26 h14 l-7 16Z M82 66 h14 l-7 -12Z" fill="#E8C9A0"/></svg>',
      '<svg viewBox="0 0 120 70" aria-hidden="true"><rect x="10" y="58" width="72" height="12" rx="2" fill="#6A5A4E"/><rect x="16" y="46" width="62" height="12" rx="2" fill="#857360"/><rect x="22" y="36" width="50" height="10" rx="2" fill="#7A6A5A"/><circle cx="98" cy="58" r="10" fill="none" stroke="#C9A24A" stroke-width="2.4"/><path d="M98 48 v-14" stroke="#C9A24A" stroke-width="2"/></svg>'];
    $('libShelves').innerHTML=[0,1,2,3].map(i=>i<L.shelves
      ?`<div class="bc-shelf">${rows[i].map(([b])=>spine(b)).join('')||'<span class="bc-empty">'+(i===0?'Здесь встанут твои книги':'')+'</span>'}</div>`
      :`<div class="bc-shelf old">${OLD[(i-L.shelves)%2]}<span class="bc-old">Полка у Марса · ${lv(LIBSHELF.price)}</span></div>`).join('');
    $('libWho').textContent=here?S.owlName||'Сова':'Библиотека';
    if(L.blaze===today())setTimeout(libBlazeShow,250);
    else if(L.finale)setTimeout(libFinaleShow,350);
    const lp=$('libPager');document.querySelectorAll('#libDots .rdot').forEach((d,i)=>d.classList.toggle('on',i===libPane));
    $('libSay').textContent=libSayNow||(here?libLine(st,over):libEmptyLine(st));libSayNow=null;
    // today
    const n=L.norm,p=readToday();
    $('libStreak').textContent=L.streak?`камин горит ${cnt(L.streak,'день','дня','дней')}`:'';
    $('libToday').innerHTML=!n?`<div class="empty">Задай норму на день — сколько страниц хочешь читать. Выполнила — камин разгорается.<button class="primary" type="button" data-act="normSet">Задать норму</button></div>`
      :`<div class="lib-norm"><div class="lib-norm-top"><b>${pg(p)}</b><span>из ${n}</span><button class="link" type="button" data-act="normSet">изменить норму</button></div>
        <span class="pbar"><b style="width:${Math.min(100,Math.round(p/n*100))}%"></b></span>
        <p class="note">${fs==='lit'?`Камин горит. Ещё ${cnt(Math.max(0,Math.ceil(n*1.5)-p),'страница','страницы','страниц')} — и полено в поленницу.`.replace(/Ещё 0 страниц — и полено в поленницу\./,'Сегодня всё прочитано с запасом!'):`До нормы ${pg(Math.max(0,n-p))}.`} В поленнице: ${L.logs||0} из ${PILE_MAX}.</p></div>`;
    const row=b=>{const pct=b.kind==='paper'?Math.round((b.pos||0)/b.pages*100):(b.pos||0),col=b.color||SPINES[hashOf(b.title+b.author)%SPINES.length];
      const prog=b.status==='done'?`дочитана ${new Date(b.doneAt).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}`:b.kind==='paper'?`стр. ${b.pos||0} из ${b.pages}`:`${b.pos||0}%${b.pages?` · около ${b.pages} стр.`:''}`;
      return `<li class="brow"><i class="bspine" style="background:${col}" aria-hidden="true"></i><button class="rbody" type="button" data-act="book" data-id="${b.id}"><div class="rtitle">${esc(b.title)}</div><div class="rmeta"><span>${b.author?esc(b.author)+' · ':''}${prog}</span></div>${b.status==='reading'?`<span class="pbar"><b style="width:${pct}%"></b></span>`:''}</button>
        ${b.status==='reading'?`<button class="plus" type="button" data-act="bookLog" data-id="${b.id}" aria-label="Записать прочитанное: ${esc(b.title)}">+</button>`:'<span></span>'}</li>`};
    const rd=libBooks('reading'),wt=libBooks('want'),dn=libBooks('done').sort((a,b)=>b.doneAt-a.doneAt);
    $('libReading').innerHTML=rd.length?rd.map(row).join(''):'<li class="note" style="padding:14px">Сейчас ничего не читаешь. Добавь книгу — она встанет на полку.</li>';
    $('libWantSec').hidden=!wt.length;$('libWant').innerHTML=wt.map(row).join('');
    $('libDoneSec').hidden=!dn.length;$('libDoneN').textContent=dn.length||'';$('libDone').innerHTML=dn.map(row).join('');
    document.querySelector('.lib-add').textContent=L.free?'+ Добавить книгу · первая — подарок Марса':`+ Добавить книгу · ${lv(BOOK_PRICE)}`;
    $('medals').innerHTML=['tasks','read'].map(k=>`<div class="medal-row">${MEDAL_STEPS.map(n=>medalSvg(n,k,(S.medals&&S.medals[k]||[]).includes(n))).join('')}</div>`).join('');
  }
  let libSayNow=null,libOwlN=0,libPane=0;
  function libShow(i,smooth){libPane=i;const lp=$('libPager');lp.scrollTo({left:i*lp.clientWidth,behavior:smooth&&!calm()?'smooth':'auto'});document.querySelectorAll('#libDots .rdot').forEach((d,k)=>d.classList.toggle('on',k===i))}
  function libLine(st,over){
    const L=S.lib,n=L.norm,p=readToday(),fs=fireState();
    if(st.mood==='sleep')return 'Хр-р… Задремала над книжкой.';
    if(L.outDay===today()&&!p)return 'Камин погас за ночь. Почитаем — и разожжём его снова?';
    if(!L.books.length)return 'Полки пустые. Поставим твою первую книгу?';
    if(over)return `Полки заполнены: ещё ${cnt(over,'книга','книги','книг')} не поместилась. Новая полка — у Марса.`;
    if(!n)return 'Сколько страниц в день хочешь читать? Задай норму — и камин будет гореть.';
    if(fs==='lit')return L.streak>1?`Камин горит ${cnt(L.streak,'день','дня','дней')} подряд. Как уютно!`:'Камин горит. Как уютно читать у огня!';
    if(fs==='ember')return `Камин тлеет. До нормы ${pg(Math.max(0,n-p))}.`;
    return p?`Уже ${pg(p)}. До нормы ${pg(Math.max(0,n-p))} — и разожжём камин.`:'Камин пока не горит. Почитаем немножко?';
  }
  const LIB_OWL=['Ух-ху! Не отвлекай, тут самое интересное.','Совы читают медленно — зато всё запоминают.','В очках я похожа на прежнего хозяина. Правда?','Люблю шорох страниц. И треск дров.','Знаешь, как пахнут старые книги? Ванилью и пылью.'];
  const MEDAL_MAT=n=>n>=1000?['#6A5ACD','#C9C1F5','#2A2270','#2A2A5A']:n>=300?['#C9962A','#F2CC5C','#5A3F06','#B03030']:n>=100?['#8E959C','#DFE3E7','#3A4046','#5A4A8A']:n>=20?['#9C6B2F','#CF9A52','#3E2A0E','#3F6FB0']:n>=5?['#B8643A','#E08F5F','#4A2210','#C0504D']:['#B07A4A','#D9A46C','#5A3A1C','#7A9A5A'];
  function renderRewards(){
    $('rewardLanternStatus').textContent=lanternTalk(true);
    for(const k of ['tasks','read']){
      const earned=S.medals?.[k]||[];$('rewardCount'+k).textContent=earned.length+' из '+MEDAL_STEPS.length;
      $('rewardMedals'+k).innerHTML=MEDAL_STEPS.map(n=>medalSvg(n,k,earned.includes(n))).join('');
    }
  }
  function medalSvg(n,kind,on){
    const [o,i,ink,rib]=MEDAL_MAT(n),emb=kind==='tasks'
      ?`<path d="M27 25 q3 -4 6 0" stroke="${ink}" stroke-width="1.3" fill="none"/><rect x="25.5" y="25" width="9" height="11" rx="1.5" fill="none" stroke="${ink}" stroke-width="1.3"/><path d="M30 28 C31.5 30 31.5 32 30 33 C28.5 32 28.5 30 30 28Z" fill="${ink}"/>`
      :`<path d="M22 27 L30 29 L38 27 V36 L30 38 L22 36Z" fill="none" stroke="${ink}" stroke-width="1.3" stroke-linejoin="round"/><path d="M30 29 V38" stroke="${ink}" stroke-width="1.1"/><path d="M24.5 30 l3.5 1 M24.5 32.5 l3.5 1 M32 31 l3.5 -1 M32 33.5 l3.5 -1" stroke="${ink}" stroke-width=".8"/>`;
    return `<div class="medal ${on?'':'off'}" title="${on?'':'Ещё не получена: '}${cnt(n,'день','дня','дней')} подряд"><svg viewBox="0 0 60 66" aria-hidden="true">
      <path d="M22 2 h8 l-4 18 h-8Z" fill="${on?rib:'var(--line)'}"/><path d="M38 2 h-8 l4 18 h8Z" fill="${on?rib:'var(--line)'}" opacity=".8"/>
      ${n>=1000?`<polygon points="30,14 46,24 50,40 30,56 10,40 14,24" fill="${on?o:'var(--line)'}"/>`:`<circle cx="30" cy="34" r="18" fill="${on?o:'var(--line)'}"/>`}
      <circle cx="30" cy="34" r="13.5" fill="${on?i:'var(--surface)'}" stroke="${on?ink:'var(--line)'}" stroke-width=".8" ${on?'':'stroke-dasharray="2 2"'}/>
      <g opacity="${on?1:.5}">${emb.replaceAll(ink,on?ink:'var(--muted)')}</g></svg><span>${n}</span></div>`;
  }
  /* ---------- the sheet: new book, a book, the norm ---------- */
  let libEl=null,bookDel=null,newKind='paper',newStatus='reading';
  function libSheet(mode,id){
    if(!libEl){libEl=$('libSheet');libEl.addEventListener('click',libSheetClick);libEl.addEventListener('submit',e=>{e.preventDefault();const f=e.target.closest('form');if(f)libSheetSubmit(f.dataset.f)})}
    const b=id&&S.lib.books.find(x=>x.id===id);let body;
    if(mode==='new'){newKind='paper';newStatus='reading';body=newBookForm()}
    else if(b&&mode==='edit'){newKind=b.kind;newStatus=b.status;body=newBookForm(b)}
    else if(b&&mode==='notes')body=notesView(b);
    else if(mode==='norm')body=`<h3>Норма на день</h3><p class="gmeta">Сколько страниц хочешь читать в день? Электронные книги я считаю по примерному числу страниц.</p>
      <form data-f="norm" class="lib-form"><div class="chips">${[10,20,30,50].map(v=>`<button type="button" class="chip" data-norm="${v}">${v}</button>`).join('')}</div>
      <label>Страниц в день<input id="normIn" type="number" inputmode="numeric" min="1" max="1000" value="${S.lib.norm||20}"></label><button class="primary" type="submit">Сохранить</button></form>`;
    else if(b&&mode==='log')body=`<h3>${esc(b.title)}</h3><p class="gmeta">${b.kind==='paper'?`До какой страницы дочитала? Сейчас — ${b.pos||0} из ${b.pages}.`:`Сколько процентов прочитано? Сейчас — ${b.pos||0}%.`}</p>
      <form data-f="log" data-id="${b.id}" class="lib-form"><label>${b.kind==='paper'?'Страница':'Процент'}<input id="logIn" type="number" inputmode="numeric" min="0" max="${b.kind==='paper'?b.pages:100}" value="${b.pos||''}" placeholder="${b.pos||0}"></label>
      <button class="primary" type="submit">Записать</button><button class="secondary" type="button" data-b="finish" data-id="${b.id}">Дочитала книгу!</button></form>`;
    else if(b)body=`<h3>${esc(b.title)}</h3><p class="gmeta">${b.author?esc(b.author)+' · ':''}${b.kind==='paper'?`бумажная, ${b.pages} стр.`:`электронная${b.pages?`, около ${b.pages} стр.`:''}`}</p>
      ${b.status==='done'?`<p class="gmeta">Дочитана ${new Date(b.doneAt).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})}.</p>`
       :`<p class="gmeta">${b.kind==='paper'?`Страница ${b.pos||0} из ${b.pages}`:`Прочитано ${b.pos||0}%`}.</p><div class="actions"><button class="primary" type="button" data-b="read" data-id="${b.id}">Читать</button><button type="button" class="secondary" data-b="log" data-id="${b.id}">Внести данные</button>${b.status==='reading'?`<button class="secondary" type="button" data-b="pause" data-id="${b.id}">Отложить в «Хочу прочитать»</button>`:''}</div>`}
      <div class="actions"><button class="secondary" type="button" data-b="readHistory" data-id="${b.id}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/></svg>Календарь чтения</button><button class="secondary" type="button" data-b="notes" data-id="${b.id}">Цитаты и заметки${(b.notes||[]).length?` · ${b.notes.length}`:''}</button><button class="secondary" type="button" data-b="edit" data-id="${b.id}">Исправить</button></div>
      <button class="link danger" type="button" data-b="del" data-id="${b.id}">${bookDel===b.id?'Точно убрать? Нажми ещё раз':'Убрать с полки'}</button>`;
    if(!body)return;
    libEl.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="Библиотека"><div class="ed-top"><span></span><span class="grab"></span><button class="primary ed-save" type="button" data-b="close">Готово</button></div>${body}</div>`;
    sheetShow(libEl);document.body.style.overflow='hidden';
    const f=libEl.querySelector('#logIn')||(mode==='new'&&libEl.querySelector('#bkTitle'));if(f)setTimeout(()=>f.focus(),60);
  }
  function newBookForm(e){
    if(e)return `<h3>Исправить книгу</h3><form data-f="edit" data-id="${e.id}" class="lib-form">
      <label>Название<input id="bkTitle" autocomplete="off" maxlength="80" value="${esc(e.title)}"></label>
      <label>Автор<input id="bkAuthor" autocomplete="off" maxlength="60" value="${esc(e.author||'')}" placeholder="можно не писать"></label>
      <div class="seg" role="group" aria-label="Какая книга"><button type="button" data-kind="paper" aria-pressed="${newKind==='paper'}">Бумажная</button><button type="button" data-kind="ebook" aria-pressed="${newKind==='ebook'}">Электронная</button></div>
      <label id="bkPagesL">${newKind==='paper'?'Сколько страниц':'Примерно страниц — можно не писать'}<input id="bkPages" type="number" inputmode="numeric" min="1" max="5000" value="${e.pages||''}" placeholder="${newKind==='paper'?'320':'для толщины на полке'}"></label>
      <label>${newKind==='paper'?'Где ты сейчас — страница':'Сколько прочитано, %'}<input id="bkPos" type="number" inputmode="numeric" min="0" value="${e.pos||0}"></label>
      <p class="gmeta" id="bkErr" hidden></p><p class="gmeta">Исправление не меняет, сколько прочитано сегодня.</p>
      <button class="primary" type="submit">Сохранить</button></form>`;
    const cost=S.lib.free?'Первая книга — подарок Марса.':S.feathers>=BOOK_PRICE?`Книга стоит ${lv(BOOK_PRICE)}. Дочитаешь — вернётся ${BOOK_DONE}.`:`Книга стоит ${lv(BOOK_PRICE)}, а у тебя ${lv(Math.floor(S.feathers))}. Сделай пару дел — и поставим.`;
    return `<h3>Новая книга</h3><form data-f="new" class="lib-form">
      <label>Название<input id="bkTitle" autocomplete="off" maxlength="80" placeholder="Например, «Три товарища»"></label>
      <label>Автор<input id="bkAuthor" autocomplete="off" maxlength="60" placeholder="можно не писать"></label>
      <div class="seg" role="group" aria-label="Какая книга"><button type="button" data-kind="paper" aria-pressed="${newKind==='paper'}">Бумажная</button><button type="button" data-kind="ebook" aria-pressed="${newKind==='ebook'}">Электронная</button></div>
      <label id="bkPagesL">${newKind==='paper'?'Сколько страниц':'Примерно страниц — можно не писать'}<input id="bkPages" type="number" inputmode="numeric" min="1" max="5000" placeholder="${newKind==='paper'?'320':'для толщины на полке'}"></label>
      <div class="seg" role="group" aria-label="Куда поставить"><button type="button" data-st="reading" aria-pressed="${newStatus==='reading'}">Читаю сейчас</button><button type="button" data-st="want" aria-pressed="${newStatus==='want'}">Хочу прочитать</button></div>
      <p class="gmeta" id="bkErr" hidden></p><p class="gmeta">${cost}</p>
      <button class="primary" type="submit">Поставить на полку</button></form>`;
  }
  // v58 (Sofia): quotes and thoughts for each book — paste a fragment, add a thought; newest first
  let noteKind='quote';
  function notesView(b){
    const ns=(b.notes||[]).slice().sort((x,y)=>y.at-x.at);
    return `<h3>${esc(b.title)}</h3><p class="gmeta">Цитаты и заметки</p>
      <form data-f="note" data-id="${b.id}" class="lib-form"><div class="seg" role="group" aria-label="Что это"><button type="button" data-nk="quote" aria-pressed="${noteKind==='quote'}">Цитата</button><button type="button" data-nk="note" aria-pressed="${noteKind==='note'}">Мысль</button></div>
      <textarea id="noteIn" rows="4" maxlength="3000" placeholder="Вставь фрагмент или запиши, что подумала"></textarea>
      <label>Страница — можно не писать<input id="notePg" type="number" inputmode="numeric" min="0" placeholder="${b.kind==='paper'?b.pos||'':''}"></label>
      <button class="primary" type="submit">Сохранить</button></form>
      <ul class="notes">${ns.map(n=>`<li class="${n.kind}"><p>${esc(n.text).replace(/\n/g,'<br>')}</p><div class="nmeta"><span>${n.kind==='quote'?'Цитата':'Мысль'}${n.page?` · стр. ${n.page}`:''} · ${new Date(n.at).toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}</span><button class="link" type="button" data-b="ncopy" data-id="${b.id}" data-n="${n.id}">Копировать</button><button class="link danger" type="button" data-b="ndel" data-id="${b.id}" data-n="${n.id}">Удалить</button></div></li>`).join('')||'<li class="note">Пока пусто. Выдели в книге фрагмент, скопируй и вставь сюда.</li>'}</ul>`;
  }
  function libClose(){sheetHide(libEl);document.body.style.overflow='';bookDel=null}
  function libSheetClick(e){
    if(e.target===libEl)return libClose();
    const k=e.target.closest('[data-kind]');if(k){newKind=k.dataset.kind;libEl.querySelectorAll('[data-kind]').forEach(x=>x.setAttribute('aria-pressed',x===k));
      $('bkPagesL').firstChild.textContent=newKind==='paper'?'Сколько страниц':'Примерно страниц — можно не писать';$('bkPages').placeholder=newKind==='paper'?'320':'для толщины на полке';return}
    const s=e.target.closest('[data-st]');if(s){newStatus=s.dataset.st;libEl.querySelectorAll('[data-st]').forEach(x=>x.setAttribute('aria-pressed',x===s));return}
    const nk=e.target.closest('[data-nk]');if(nk){noteKind=nk.dataset.nk;libEl.querySelectorAll('[data-nk]').forEach(x=>x.setAttribute('aria-pressed',x===nk));return}
    const nb=e.target.closest('[data-norm]');if(nb){$('normIn').value=nb.dataset.norm;return}
    const b=e.target.closest('[data-b]');if(!b)return;const a=b.dataset.b,x=b.dataset.id&&S.lib.books.find(y=>y.id===b.dataset.id);
    if(a==='close')return libClose();
    if(a==="read"&&x){libClose();return openHomeReading(x.id)}
    if(a==='log'&&x){libClose();return openHomeProgress(x.id)}
    if(a==='edit'&&x)return libSheet('edit',x.id);
    if(a==='readHistory'&&x){libClose();return openHomeHistory(x.id)}
    if(a==='notes'&&x)return libSheet('notes',x.id);
    if(a==='ndel'&&x){x.notes=(x.notes||[]).filter(n=>n.id!==b.dataset.n);save();return libSheet('notes',x.id)}
    if(a==='ncopy'&&x){const n=(x.notes||[]).find(y=>y.id===b.dataset.n);if(n&&navigator.clipboard)navigator.clipboard.writeText(n.text+(n.kind==='quote'?`\n— ${x.author?x.author+', ':''}«${x.title}»`:'')).then(()=>{b.textContent='Скопировано'},()=>{});return}
    if(a==='pause'&&x){x.status='want';save();libClose();libSayNow=`«${short(x.title,26)}» подождёт в «Хочу прочитать».`;return render()}
    if(a==='finish'&&x){libSayNow=finishBook(x);libClose();save();return render()}
    if(a==='del'&&x){if(bookDel!==x.id){bookDel=x.id;return libSheet('book',x.id)}S.lib.books=S.lib.books.filter(y=>y.id!==x.id);libClose();libSayNow=`Убрала «${short(x.title,26)}» с полки.`;save();return render()}
  }
  function libSheetSubmit(f){
    if(f==='norm'){const v=parseInt($('normIn').value,10);if(!(v>0))return;S.lib.norm=Math.min(1000,v);const said=normCheck();libClose();libSayNow=[`Норма — ${pg(S.lib.norm)} в день. Камин будет ждать!`].concat(said).join(' ');save();return render()}
    if(f==='log'){const form=libEl.querySelector('form'),x=S.lib.books.find(y=>y.id===form.dataset.id),v=parseInt($('logIn').value,10);if(!x||isNaN(v))return;
      const said=setProgress(x,v);libClose();libSayNow=said||'Записала.';save();render();return}
    if(f==='note'){const form=libEl.querySelector('form'),x=S.lib.books.find(y=>y.id===form.dataset.id),txt=$('noteIn').value.trim(),pgn=parseInt($('notePg').value,10);if(!x||!txt)return;
      x.notes=(x.notes||[]).concat({id:uid(),kind:noteKind,text:txt.slice(0,3000),page:pgn>0?pgn:null,at:now()});save();return libSheet('notes',x.id)}
    if(f==='edit'){const form=libEl.querySelector('form'),x=S.lib.books.find(y=>y.id===form.dataset.id);if(!x)return;
      const t=$('bkTitle').value.trim(),au=$('bkAuthor').value.trim(),pgs=parseInt($('bkPages').value,10),ps=parseInt($('bkPos').value,10),err=$('bkErr');
      const fail=m=>{err.textContent=m;err.hidden=false};
      if(!t)return fail('Напиши название книги.');
      if(newKind==='paper'&&!(pgs>0))return fail('Сколько в ней страниц?');
      // switching paper ↔ e-book keeps where she is: pages become percent and back
      let pos=isNaN(ps)?x.pos||0:Math.max(0,ps);
      if(x.kind!==newKind&&isNaN(ps)===false&&ps===(x.pos||0)){pos=newKind==='paper'?Math.round((x.pos||0)/100*(pgs||pagesOf(x))):Math.round((x.pos||0)/(x.pages||pagesOf(x))*100)}
      x.title=t.slice(0,80);x.author=au.slice(0,60);x.kind=newKind;x.pages=pgs>0?Math.min(5000,pgs):null;
      x.pos=Math.min(pos,newKind==='paper'?x.pages:100);
      libClose();libSayNow=`Исправила «${short(x.title,28)}».`;save();return render()}
    if(f==='new'){const t=$('bkTitle').value.trim(),au=$('bkAuthor').value.trim(),pgs=parseInt($('bkPages').value,10),err=$('bkErr');
      const fail=m=>{err.textContent=m;err.hidden=false};
      if(!t)return fail('Напиши название книги.');
      if(newKind==='paper'&&!(pgs>0))return fail('Сколько в ней страниц? Без этого не посчитать, где ты.');
      if(!S.lib.free&&S.feathers<BOOK_PRICE)return fail(`Не хватает листьев: книга стоит ${lv(BOOK_PRICE)}.`);
      const b={id:uid(),title:t.slice(0,80),author:au.slice(0,60),kind:newKind,pages:pgs>0?Math.min(5000,pgs):null,pos:0,status:newStatus,added:now(),doneAt:null};
      const gift=S.lib.free;if(gift)S.lib.free=false;else S.feathers-=BOOK_PRICE;
      S.lib.books.push(b);libClose();libSayNow=(gift?'Подарок Марса! ':'')+`«${short(t,28)}» на полке.`+(S.lib.norm?'':' Теперь задай норму на день.');
      if(layoutShelves().over)libSayNow+=' Ой, полки заполнены — новую продаёт Марс.';
      save();return render()}
  }
  // the hearth and the woodpile
  function fireTap(){
    const L=S.lib,sc=$('libScene');
    if(L.ready===today()&&L.fireDay!==today()){L.ready=null;fireFor(today());save();
      if(calm()){libSayNow='Пш-ш! Огонь разгорелся.';return render()}
      sc.dataset.ready='1';sc.classList.add('throw');setTimeout(()=>{sc.classList.remove('throw');libSayNow=L.streak>1?`Пш-ш! Огонь разгорелся. Камин горит ${cnt(L.streak,'день','дня','дней')} подряд!`:'Пш-ш! Огонь разгорелся.';render();
        sc.classList.remove('blaze');void sc.offsetWidth;sc.classList.add('blaze');setTimeout(()=>sc.classList.remove('blaze'),1500)},580);return}
    if(fireState()==='lit'){libSayNow=pick(['Тепло… Ух-ху.','Огонь горит. Можно читать дальше.','Слышишь, как трещат дрова?']);return render()}
    if((L.logs||0)>0){libSayNow=`Камин ещё не горит. Подбросить полено из поленницы? Там ${L.logs}.`;render();
      return peekSay(`Подбросить полено из поленницы? Там ${L.logs}.`,'',[['Подбросить',pileThrow,true],['Не надо']])}
    libSayNow=L.norm?`Камин разгорится, когда прочитаешь ${pg(Math.max(0,L.norm-readToday()))}.`:'Задай норму на день — и камин будет гореть в дни чтения.';render();
  }
  // v59.6 (Ilya, Sofia): a book finished — the fire pane, a flare of the fire and sparks, the closed book flies onto the wall shelf
  const FIN_LINES=['Ух-ху! Последняя страница! Как тебе концовка?','«%» — прочитано! Горжусь тобой.','Ещё одна история теперь живёт в тебе.','Поставлю её на почётное место.','Эту книгу я буду помнить вместе с тобой.'];
  function libFinaleShow(){const L=S.lib,sc=$('libScene');if(!L.finale||view!=='library')return;const t=L.finale.title;L.finale=null;save();
    libShow(0,true);
    $('libSay').textContent=pick(FIN_LINES).replace('%',short(t,26));
    if(calm())return;
    sc.classList.remove('finale','blaze');void sc.offsetWidth;sc.classList.add('finale','blaze');
    setTimeout(()=>sc.classList.remove('blaze'),1500);setTimeout(()=>sc.classList.remove('finale'),3800)}
  // the log that flew in by itself: shown the first time she sees the library after the norm — the fire pane, the log drops,
  // flies into the fire, a flash and sparks
  function libBlazeShow(){const L=S.lib,sc=$('libScene');if(L.blaze!==today()||view!=='library')return;L.blaze=null;save();libShow(0,true);if(calm()){sc.dataset.fire='lit';return}
    sc.dataset.ready='1';sc.classList.remove('ready-new','throw','blaze');void sc.offsetWidth;sc.classList.add('ready-new');
    setTimeout(()=>{sc.classList.remove('ready-new');sc.classList.add('throw');
      setTimeout(()=>{sc.classList.remove('throw');sc.dataset.ready='0';sc.dataset.fire='lit';sc.classList.add('blaze');setTimeout(()=>sc.classList.remove('blaze'),1500)},580)},1100)}
  function pileThrow(){const L=S.lib;if(!(L.logs>0)||L.fireDay===today())return;L.logs--;fireFor(today());save();
    libSayNow=`Полено из поленницы — в огонь. Камин горит ${cnt(L.streak,'день','дня','дней')}. В запасе ${L.logs}.`;render();
    const sc=$('libScene');if(!calm()&&view==='library'){sc.classList.remove('blaze');void sc.offsetWidth;sc.classList.add('blaze');setTimeout(()=>sc.classList.remove('blaze'),1500)}}
  /* ---------- Mars's note: the story of the house and the key (shown once, to Sofia too) ---------- */
  function Mr1(){$('chatSub').textContent='кот Марс';
    say('Сударыня, простите за беспокойство. Это Марс, из лавки.');
    later(()=>{say('Позвольте рассказать про этот дом. Он старый. Прежде здесь жил филин-книжник, а я служил у него много лет.');
      buttons([['Расскажите!',Mr2],['Вот как? Интересно',Mr2]])},700)}
  function Mr2(){say('Хозяин уехал путешествовать, а комнаты так и стоят запертые. Пыль, тишина… Ключи остались у меня.');
    later(()=>{say('Самая дорогая мне комната — библиотека. Книги хозяина разъехались по свету, полки пустые. Думаю, им пора наполниться вашими книгами.');
      buttons([['Библиотека? Как здорово!',Mr3]])},900)}
  function Mr3(){say('Примите ключ — подарок на новоселье. Книги найдёте в шкафу рядом с совой. Камин в гостиной горит в дни, когда вы читаете.');
    later(()=>{say('Если понадобятся новые вещи для уюта — загляните в мою лавку. О, замурчательно!');finishBtn('Взять ключ')},900)}
  // the two library screens: swipe or dots, like the owl's room
  $('libDots').addEventListener('click',e=>{const d=e.target.closest('[data-lpane]');if(d)libShow(+d.dataset.lpane,true)});
  $('libPager').addEventListener('scroll',()=>{const lp=$('libPager'),i=Math.round(lp.scrollLeft/Math.max(1,lp.clientWidth));if(i!==libPane){libPane=i;document.querySelectorAll('#libDots .rdot').forEach((d,k)=>d.classList.toggle('on',k===i))}},{passive:true});

