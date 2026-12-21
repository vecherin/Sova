  /* ---------- v58: one owl — where she is ----------
     By default she is in the living room, and the library armchair is empty: a plaid, an open book, her glasses.
     Sometimes, on a calm evening (18–23, about one evening in four or five, fed and in a good mood), she goes off to read: the room is empty,
     a note lies on the floor, the round door glows. Sofia finds her by the fire; after that she comes home with Sofia.
     When Sofia does something in the library, a fed and calm owl comes in. Hungry, sad, sick or sulky — she stays home,
     she needs care there, so the library owl is always calm and no mood has to be carried over. At night she sleeps at home. */
  // v59.4 (Sofia): on «Пуховые дни» reading by the fire is rest too — she may go there in her plaid
  const owlCalm=st=>(S.pause&&S.pause.kind==='sick')||(st.hz==='green'&&!S.sick&&['ok','happy'].includes(st.mood));
  // about one evening in four or five, never two days running
  const owlDayRaw=t=>{const d=new Date(t);let x=Math.round(new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()/D)*7919+13;x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15;x=Math.imul(x,0x846ca68b);x^=x>>>16;return (x>>>0)%5<2};
  const owlAwayDay=t=>owlDayRaw(t)&&!owlDayRaw(t-D);
  function owlAway(){
    if(view==='home'&&pane===0&&S.toured&&!classicRoom)return false;
    if(!libOn()||tourOn||!S.onboarded||S.owlFound===today())return false;
    const t=now(),h=hourOf(t);if(h<18||h>=23||!owlAwayDay(t))return false;
    return owlCalm(status());
  }
  let libOwlCome=false,libOwlTimer=null,prevView='home';
  const libOwlHere=()=>status().mood!=='sleep'&&(libOwlCome&&owlCalm(status()));
  // called from render(): entering and leaving the library
  function owlWhere(){
    if(view===prevView)return;const was=prevView;prevView=view;
    if(view==='library'){
      clearTimeout(libOwlTimer);
      if(owlAway()){S.owlFound=today();libOwlCome=true;libSayNow=pick(['Ты меня нашла! Я тут читаю у камина.','Ух-ху! Нашла. Посидим у огня?']);save();return}
      libOwlCome=false;libOwlTimer=setTimeout(()=>libOwlArrive(),3200);
    }else if(was==='library'){clearTimeout(libOwlTimer);libOwlCome=false}
  }
  // she comes in a little after Sofia, or at once when Sofia does something here
  function libOwlArrive(){
    if(view!=='library'||libOwlCome||!owlCalm(status())||status().mood==='sleep')return;
    clearTimeout(libOwlTimer);libOwlCome=true;libSayNow=pick(['Ух-ху, я тоже почитаю!','Пришла к огоньку. Что читаем?','А вот и я. Можно рядом?']);render();
    const sc=$('libScene');if(!calm()){sc.classList.remove('owl-arrive');void sc.offsetWidth;sc.classList.add('owl-arrive');setTimeout(()=>sc.classList.remove('owl-arrive'),900)}
  }
  // the empty armchair explains where she is
  function libEmptyLine(st){
    if(S.pause&&S.pause.kind==='trip')return 'Кресло пустое. Сова в гостях у тётушки в еловом лесу.';
    if(st.mood==='sleep')return 'Кресло пустое. Сова спит в гостиной.';
    if(S.sick)return 'Кресло пустое. Сова болеет — ей сейчас не до книг.';
    if(st.hz!=='green')return 'Кресло пустое. Сова в гостиной — думает о мышке.';
    if(st.mood==='sad'||st.mood==='sulky')return 'Кресло пустое. Сове грустно в гостиной — загляни к ней.';
    return 'Кресло пустое. Сова скоро придёт — она любит читать рядом с тобой.';
  }

