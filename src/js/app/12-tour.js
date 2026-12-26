  // Знакомство прямо на главном экране: подсветка элемента и объяснение совы
  let tourOn=false,tourI=0,tourLists=null;
  const TOUR=[
    {t:'#scene',text:()=>'Привет! Я сова, и теперь я живу здесь, рядом с тобой. Как ты меня назовёшь?',ui:'name'},
    {t:'#scene',text:()=>(S.owlName?`${S.owlName}… Мне нравится! `:'Хорошо, я просто Сова. ')+'По мне сразу видно, как идут дела. Нажми на меня — увидишь настроение и сытость, там же можно покормить. Нажмёшь на мои слова — поговорим.'},
    {t:'#homeWallet',text:()=>'Наверху твои листья. Я дарю их за сделанные дела, а в лавке на них покупается еда: к вечеру я проголодаюсь. А фонарик рядом — мой ночник. Он горит, когда за день сделано хоть одно дело, а остальные перенесены. Без него мне темно, так что иногда я буду просить о помощи!'},
    {t:'.today',text:()=>'Здесь дела на сегодня, и только они. Сделала — отметь кружком или смахни вправо. Не успеваешь — смахни влево, перенесу на завтра.'},
    {t:'#diaryThing',text:()=>'Слева на полке — дневник. Вечером я спрошу, что было важного за день, а здесь всё сохранится.'},
    {t:'#mailThing',text:()=>'На почту я кладу письма: утром мы собираем день, вечером подводим итог и выбираем дела на завтра. Во «Входящих» остаются дела без плана и списка.'},
    {t:'.dk[data-view="calendar"]',text:()=>'В календаре все дела по срокам. Плюсиком оттуда выбираешь, что делать сегодня. Число на календаре — сколько дел уже просрочено.'},
    {t:'.dk[data-view="lists"]',text:()=>S.lists.length?'В списках дела по темам: дом, работа, учёба. Я уже разложила туда примеры.':'Здесь будут твои списки. Давай заведём первые: выбери подходящие или напиши свои.',ui:()=>S.lists.length?'next':'lists'},
    {t:'.dk-plus',round:true,text:()=>'Кнопка «+» — чтобы быстро записать дело или мысль.'},
    {t:'.room-wrap',pane:1,text:()=>'Проведи по комнате справа налево — откроется окно. Цель — это несколько дел к одному сроку: нажми «+» и выбери «Цель». Семечко для неё продаёт Марс в лавке, и цель вырастет на подоконнике. Делай её дела — и росток растёт. Отстанешь от срока — подвянет, сделаешь все — загорится звезда.'},
    {t:'.room-wrap',pane:2,text:()=>'Из гостиной проведи слева направо — откроется лавка. В ней торгует мой друг, кот Марс. У него еда для меня, семена для целей и вещи для комнаты. Всё покупается за листья.'},
    {t:'.dk[data-view="lists"]',text:()=>'Если заболеешь или уедешь — открой «Списки»: в самом низу есть «Пауза». Я подожду, не проголодаюсь, и фонарик не погаснет.'},
    {t:null,text:()=>'И последнее. Если дела стоят, я грущу, а на второй вечер подряд могу заболеть — поможет только лекарство. Когда хочу есть, думаю о мышке. Держи двенадцать листьев: хватит на мышку, а после утреннего разговора — и на семечко для первой цели.',ui:'final'}
  ];
  function startTour(){
    if(T)closeTalk(false);if(E)closeEditor();
    view='home';render();tourOn=true;tourI=0;tourLists=null;$('coach').hidden=false;showStep();
  }
  function placeSpot(){
    const sp=$('coachSpot'),card=$('coachCard'),st=TOUR[tourI];
    const el=st&&st.t?document.querySelector(st.t):null;
    if(!el){sp.classList.add('none');Object.assign(sp.style,{left:'50%',top:'45%',width:'0px',height:'0px'});placeCard('bottom');coachOwl();return}
    sp.classList.remove('none');
    const r=el.getBoundingClientRect(),pad=st.round?6:8;
    Object.assign(sp.style,{left:(r.left-pad)+'px',top:(r.top-pad)+'px',width:(r.width+pad*2)+'px',height:(r.height+pad*2)+'px',borderRadius:st.round?'50%':'24px'});
    placeCard((r.top+r.height/2)>innerHeight*.5?'top':'bottom');coachOwl();
  }
  /* v32: one owl, not two. The side owl joins the tour card only when the owl in the room is out of sight
     (another pane, scrolled away or under the card) — and then it is the live peeking owl (Илья). */
  let coachOwlStep=-1;
  function coachOwl(){
    const card=$('coachCard'),o=homeOwlRect(),c=card.getBoundingClientRect();
    const inView=!!o&&!pane&&view==='home'&&o.height>0&&o.bottom>o.height*.4&&o.top<innerHeight-o.height*.4;
    const covered=inView&&c.top<o.top+o.height*.6&&c.bottom>o.top+o.height*.4;
    const need=!inView||covered;
    card.classList.toggle('with-owl',need);
    if(need&&coachOwlStep!==tourI){coachOwlStep=tourI;card.classList.remove('on');void card.offsetWidth;card.classList.add('on')}
    if(!need)coachOwlStep=-1;
  }
  // the card is always placed in visual-viewport coordinates (iOS shifts it after the keyboard or a scroll):
  // at the top of what is visible, or just above the bottom shelf; with the keyboard open, just above the keyboard
  function placeCard(where){
    const card=$('coachCard'),vv=window.visualViewport,vh=(vv?vv.height:innerHeight)-(window.__hostCut?window.__hostCut():0),vt=vv?vv.offsetTop:0;
    const typing=document.activeElement&&document.activeElement.tagName==='INPUT'&&card.contains(document.activeElement);
    const kb=typing&&innerHeight-(vv?vv.height:innerHeight)>120,ch=card.offsetHeight;
    const safeTop=parseFloat(getComputedStyle(document.documentElement).paddingTop)||0;
    let top;
    if(kb)top=vt+vh-ch-10;
    else if(where==='top')top=vt+Math.max(14,safeTop+8);
    else{const dock=$('dock').getBoundingClientRect(),floor=Math.min(vt+vh,dock.top>0?dock.top:vt+vh);top=floor-ch-12}
    top=Math.max(vt+8,Math.min(top,vt+vh-ch-8));
    card.style.bottom='';card.style.top=top+'px';
  }
  const inFixed=el=>{for(let e=el;e&&e!==document.body;e=e.parentElement)if(getComputedStyle(e).position==='fixed')return true;return false};
  const OWL_NAMES=['Ушастик','Пушинка','Филя','Буся','Пёрышко','Луна','Звёздочка','Угуша','Тиша','Сонька','Глазастик','Ночка','Ухти','Шуршик','Нюша','Кнопка','Морошка','Ириска','Кеша','Совуня'];
  let nameI=0;
  function showStep(){
    const st=TOUR[tourI];
    render();
    if(pane!==(st.pane||0))showPane(st.pane||0);
    $('coachWho').textContent=S.owlName||'Сова';
    $('coachText').textContent=st.text();
    $('coachStep').textContent=`${tourI+1} из ${TOUR.length}`;
    const el=st.t?document.querySelector(st.t):null;
    if(el&&!inFixed(el)){
      const r=el.getBoundingClientRect(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
      // scroll so the element sits in the half of the screen the card does not cover
      const want=r.height>innerHeight*.55?r.top+scrollY-16:r.top+scrollY+r.height/2-innerHeight*.36;
      window.scrollTo({top:Math.max(0,want),behavior:reduce?'auto':'smooth'});
    }
    placeSpot();setTimeout(placeSpot,380);setTimeout(placeSpot,700);
    const ui=typeof st.ui==='function'?st.ui():st.ui,box=$('coachUi');
    const next=()=>{tourI++;tourI<TOUR.length?showStep():endTour(true)};
    if(ui==='name'){
      box.innerHTML=`<form class="name-row" id="coachName"><input id="coachNameIn" placeholder="Имя совы" aria-label="Имя совы" autocomplete="off" maxlength="24" value="${esc(S.owlName||'')}"><button class="secondary" type="button" id="coachSuggest">Предложить</button></form><button class="primary" type="submit" form="coachName">Готово</button>`;
      const settle=()=>{document.activeElement&&document.activeElement.blur&&document.activeElement.blur();setTimeout(()=>{window.scrollTo(0,0);placeSpot()},250)};
      $('coachName').onsubmit=e=>{e.preventDefault();const v=$('coachNameIn').value.trim();S.owlName=v?v.slice(0,24):null;save();settle();next()};
      $('coachSuggest').onclick=()=>{$('coachNameIn').value=OWL_NAMES[nameI%OWL_NAMES.length];nameI++};
      $('coachNameIn').onfocus=()=>setTimeout(placeSpot,300);$('coachNameIn').onblur=()=>setTimeout(()=>{if(tourOn){window.scrollTo(0,0);placeSpot()}},250);
    }else if(ui==='lists'){
      tourLists=tourLists||new Set();
      const pre=['Дом','Работа','Учёба','Здоровье','Хобби','Финансы'];
      box.innerHTML=`<div class="row2">${pre.map(n=>`<button type="button" class="chipsel" data-n="${n}" aria-pressed="${tourLists.has(n)}">${n}</button>`).join('')}</div>
        <form class="row2" id="coachList"><input id="coachListIn" placeholder="Свой список" aria-label="Свой список" autocomplete="off"><button class="secondary" type="submit">Добавить</button></form>
        <div class="row2"><button class="primary" type="button" id="coachMake" ${tourLists.size?'':'disabled'}>Создать${tourLists.size?' · '+tourLists.size:''}</button><button class="secondary" type="button" id="coachLater">Потом</button></div>`;
      box.querySelectorAll('.chipsel').forEach(b=>b.onclick=()=>{const n=b.dataset.n;tourLists.has(n)?tourLists.delete(n):tourLists.add(n);showStep()});
      $('coachList').onsubmit=e=>{e.preventDefault();const v=$('coachListIn').value.trim();if(!v)return;tourLists.add(v);showStep()};
      $('coachMake').onclick=()=>{tourLists.forEach(n=>{if(!S.lists.some(l=>l.name===n))S.lists.push({id:uid(),name:n})});save();next()};
      $('coachLater').onclick=next;
    }else if(ui==='final'){
      box.innerHTML='<button class="primary" type="button" id="coachGo">Начнём!</button>';$('coachGo').onclick=()=>endTour(true);
    }else{
      box.innerHTML='<button class="primary" type="button" id="coachNext">Дальше</button>';$('coachNext').onclick=next;
    }
    $('coachSkip').hidden=ui==='final';
  }
  function endTour(finished){
    tourOn=false;$('coach').hidden=true;lastKey='';
    S.onboarded=true;S.toured=true;S.pauseHint=now();if(!S.startDay)S.startDay=today();
    window.scrollTo({top:0});showPane(0);
    if(finished){gain(12);setTimeout(cheer,250)}
    render();
  }
  $('coachSkip').onclick=()=>endTour(false);
  $('coach').addEventListener('click',e=>{if(!$('coachCard').contains(e.target)){const a=document.activeElement;if(a&&a.blur&&a.tagName==='INPUT')a.blur();setTimeout(placeSpot,60)}});
  $('homeRoom').addEventListener('load',()=>{if(tourOn)placeSpot()});
  addEventListener('scroll',()=>{if(tourOn)placeSpot()},{passive:true});
  addEventListener('resize',()=>{if(tourOn)placeSpot()});
  if(window.visualViewport){visualViewport.addEventListener('resize',()=>{if(tourOn)placeSpot()});visualViewport.addEventListener('scroll',()=>{if(tourOn)placeSpot()})}
