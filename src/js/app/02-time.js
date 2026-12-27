  /* ---------- time passing ---------- */
  let pending=[];
  function hungerLoss(a,b){let loss=0;for(let day=at(a,0);day<b;day=at(day,0,1)){[[0,8,HUNGER_NIGHT],[8,18,HUNGER_DAY],[18,24,HUNGER_EVE]].forEach(([h1,h2,r])=>{const s1=Math.max(a,day+h1*H),e1=Math.min(b,day+h2*H);if(e1>s1)loss+=r*(e1-s1)/H})}return loss}
  function tick(){
    // Also cover a restored pre-migration backup before the first task reconciliation.
    workCalendarUI.migrateLegacyWork();
    const t=now();if(t<S.lastTick)S.lastTick=t;
    // v59: «Пуховые дни» — while Sofia rests, hunger and every clock that could hurt the owl stand still
    if(S.pause){const dt=t-S.lastTick;S.lastFed+=dt;if(S.sick)S.sick.since+=dt}
    else S.hunger=Math.max(0,S.hunger-hungerLoss(S.lastTick,t));
    S.lastTick=t;
    const tk=dayKey(t);
    if(S.day!==tk){
      const prev=S.day;
      const active=S.streakDay===prev; // the lantern counted yesterday (see streakCheck)
      const gap=Math.max(1,Math.round((keyToTime(tk)-keyToTime(prev))/D));
      if(((!active&&!restDay(prev))||gap>1)&&!S.pause){if(S.streak>=2)S.lanternOut=tk;S.streak=0}
      // Duolingo effect: count days in a row with nothing done (chosen tasks left undone, or no visit at all)
      if(S.pause||(S.onboarded&&restDay(prev)&&gap===1)){} // a day off (or a pause) neither adds to the missed days nor wipes them
      else if(S.onboarded&&prev!==S.startDay){
        const bad=!S.tasks.some(x=>x.done&&x.planned===prev);
        S.missStreak=bad?(S.missStreak||0)+gap:gap-1;
      }else S.missStreak=0;
      const skipped=!S.evenings.some(e=>e.day===prev&&!e.soft),tails=[];
      S.tasks.forEach(x=>{
        if(x.repeat){if(finished(x))return;if(x.planned!==tk&&x.planned!==dayKey(t+D)){x.planned=null;x.done=false;x.doneAt=null}return}
        if(!x.done&&x.planned&&x.planned!==tk&&x.planned!==dayKey(t+D)){S.missed.push({id:uid(),title:x.title});if(skipped&&x.planned===prev)tails.push(x.id);x.planned=null}
      });
      S.tails=gap===1&&tails.length?{day:tk,ids:tails}:null;
      S.today={energy:null,minimal:false,plan:null}; // Keep the manually chosen garland state across midnight.
      S.letters=S.letters.filter(l=>(l.kind==='week'||l.kind==='mars')&&!l.read);
      if(S.rest)Object.keys(S.rest).forEach(k=>{if(keyToTime(k)<t-14*D)delete S.rest[k]});
      S.day=tk;
      if(S.pause){pauseDay(tk);if(S.pause.until&&tk>S.pause.until)pauseEnd(true)}
    }
    // planned is a cached occurrence, not an override of a recurring rule.
    // Reconcile loaded saves and tomorrow's closed-day preview as well as today's plan.
    // Completed occurrences, goal hit dates and the underlying templates are never removed.
    const pd=planDay(),open=!closed()&&!S.pause;
    S.tasks.forEach(x=>{
      if(!x.repeat||finished(x))return;
      if(open&&counted(x)&&hits(x).includes(tk)){x.done=true;x.planned=tk;return}
      if(x.done)return;
      if(repeatPaused(x)){x.planned=null;return}
      if((x.planned===tk||x.planned===pd)&&!repeatAllowed(x,x.planned))x.planned=null;
      if(open&&!x.planned&&repeatAllowed(x,tk))x.planned=tk
    });
    if(!S.onboarded)return;
    if(S.pause){pauseEvening(t,tk);S.tasks.forEach(x=>{if(!repeatPaused(x)&&x.reminder&&!skippedDate(x,tk)&&!skippedDate(x,dayKey(x.reminder))&&!x.reminded&&!x.done&&x.reminder<=t){x.reminded=true;pending.push(`Напоминание: «${x.title}»`)}});return} // no letters, no illness, no moved tasks — only her own reminders
    // health: the second evening in a row with nothing done — the owl falls ill
    if(!S.gone&&!tourOn){
      const m=S.missStreak||0;
      if(!S.sick&&!restDay(tk)&&(m>=2||(m>=1&&doneToday()===0&&hourOf(t)>=19))){S.sick={since:t};pending.push('Сова заболела. Дела её не вылечат, нужно лекарство из лавки.')}
      if(S.sick&&t>S.sick.since+(S.scarf?5:3)*D)S.gone='sick';
      else if(t-S.lastFed>3*D)S.gone='hungry';
      if(S.gone)return;
    }
    // v50 (Ilya): a task due today moves into today by itself in the morning, and the owl says so (once a day, from 6:00)
    if(hourOf(t)>=6&&S.onboarded&&S.dueMoved!==tk){S.dueMoved=tk;
      const xs=S.tasks.filter(x=>!x.done&&!x.repeat&&x.due===tk&&!x.planned);xs.forEach(x=>{x.planned=tk});
      if(xs.length)sayOverride=xs.length===1?`Перенесла в сегодня «${short(xs[0].title,26)}»: срок сегодня.`:`Перенесла в сегодня ${cnt(xs.length,'дело','дела','дел')} со сроком сегодня.`}
    // the owl's morning letter: 6:00–18:00 only. Later in the day choosing tasks makes no sense — the evening letter (20:00) plans tomorrow;
    // an unread morning letter is retired at 18:00, so the first evening never brings two letters (Ilya, 18.11)
    if(hourOf(t)>=6&&hourOf(t)<MORNING_END&&!S.letters.some(l=>l.kind==='morning'&&l.day===tk)){S.letters.push({id:uid(),kind:'morning',day:tk,read:false});0}
    if(hourOf(t)>=MORNING_END&&S.letters.some(l=>l.kind==='morning'&&!l.read))S.letters=S.letters.filter(l=>!(l.kind==='morning'&&!l.read));
    if(S.week.due<=t&&!S.letters.some(l=>l.kind==='week'&&!l.read)){S.letters.push({id:uid(),kind:'week',day:tk,read:false});0}
    // the owl's evening letter: from 20:00, once a day; an unread morning letter is retired.
    // v51: it comes on a week-review evening too — an unopened review used to hold back every evening letter (Sofia, 22.11)
    if(hourOf(t)>=EVE&&!S.letters.some(l=>l.kind==='evening'&&l.day===tk)){
      S.letters=S.letters.filter(l=>!(l.kind==='morning'&&!l.read));S.letters.push({id:uid(),kind:'evening',day:tk,read:false})}
    // reminders
    S.tasks.forEach(x=>{if(!repeatPaused(x)&&x.reminder&&!skippedDate(x,tk)&&!skippedDate(x,dayKey(x.reminder))&&!x.reminded&&!x.done&&x.reminder<=t){x.reminded=true;pending.push(`Напоминание: «${x.title}»`)}});
  }
  const repeatAllowed=(x,k)=>!skippedDate(x,k)&&!restDay(k)&&repeatsOn(x,k);
  const todayTasks=()=>{const k=planDay();return S.tasks.filter(x=>x.planned===k&&(!x.repeat||x.done||repeatAllowed(x,k)))};
  // a declared day off («Сегодня без дел» in the morning talk): the owl is not sad or ill, the lantern waits; hunger still runs (Ilya, 18.11)
  const restDay=k=>!!(S.rest&&S.rest[k])||!!(S.pause&&k>=S.pause.from);
  const doneToday=()=>S.tasks.filter(x=>x.done&&x.planned===today()).length;
  /* ---------- the streak (the lantern by the owl) ----------
     A day counts when at least one task is done and every other task of the day has a fate:
     done, moved to tomorrow, back to the calendar or removed. Repeating tasks count as done but never block.
     The morning talk alone no longer counts. Unchecking the last done task takes the day back.
     «Full»: everything that was ever planned for the day is done — nothing moved (removing with × while planning is fine). */
  const dayPending=()=>{const tk=today();return S.tasks.filter(x=>x.planned===tk&&!x.done&&!x.repeat)};
  function streakCheck(){
    const tk=today(),done=doneToday();S.today=S.today||{};
    const seen=S.today.seen=S.today.seen||[];S.tasks.forEach(x=>{if(x.planned===tk&&!x.repeat&&!seen.includes(x.id))seen.push(x.id)});
    if(S.streakDay===tk){if(!done){S.streak=Math.max(0,S.streak-1);S.streakDay=S.streakPrev||null;S.today.full=false}}
    else if(done&&!dayPending().length){S.streakPrev=S.streakDay;S.streak++;S.streakDay=tk;S.today.litAt=now()}
    S.today.full=S.streakDay===tk&&seen.every(id=>{const x=S.tasks.find(y=>y.id===id);return !x||x.done})&&S.tasks.every(x=>!skippedDate(x,tk)&&!(x.repeat&&x.planned===tk&&!x.done));
  }
  // a task leaves today by planning (the × or the star in its card): it was never really «today», so it does not stop the golden flame
  const unseeToday=x=>{if(S.today&&S.today.seen)S.today.seen=S.today.seen.filter(id=>id!==x.id)};
  const lanternState=()=>S.streakDay===today()?(S.today&&S.today.full?'full':'on'):S.streak?'wait':'off';
