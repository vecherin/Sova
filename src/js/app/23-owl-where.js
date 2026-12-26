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
    if(view==='home'&&pane===0&&S.toured)return false;
    if(!libOn()||tourOn||!S.onboarded||S.owlFound===today())return false;
    const t=now(),h=hourOf(t);if(h<18||h>=23||!owlAwayDay(t))return false;
    return owlCalm(status());
  }
