/* Sofia's build: on iPhone in Safari, first ask to put the owl on the Home Screen (Safari and the Home Screen app keep separate data) */
window.SOVA_KEY='sova-sofia-v1'; // her own storage, apart from the prototype
// before the first run of a new version, keep the data as it was — «Вернуть из копии» → «Как было до обновления»
(function(){try{const K=window.SOVA_KEY,B='59a7b2da',raw=localStorage.getItem(K),was=localStorage.getItem(K+'-build');
  if(was!==B){if(raw)localStorage.setItem(K+'-prev',JSON.stringify({app:'sova',saved:new Date().toISOString(),why:'update',data:JSON.parse(raw)}));localStorage.setItem(K+'-build',B)}
}catch(e){}})();
(function(){
  try{
    const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    const app=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
    if(ios&&!app&&!sessionStorage.getItem('sova-browser')){
      document.addEventListener('DOMContentLoaded',()=>{
        const g=document.getElementById('install');if(!g)return;g.hidden=false;
        g.querySelector('[data-skip]').onclick=()=>{sessionStorage.setItem('sova-browser','1');g.hidden=true};
      });
    }
  }catch(e){}
  if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{}));
})();


(function(){
  // Hunger per hour by time of day: 8–18 loses 2/3 of a full belly, 18–24 the last third, 0–8 slower (an evening meal is half gone by morning)
  const HUNGER_DAY=20/3, HUNGER_EVE=50/9, HUNGER_NIGHT=3.5;
  const KEY=window.SOVA_KEY||'sova-proto-v7', H=3600e3, M=60e3, D=24*H, CLOSE=23, EVE=20, MORNING_END=18;
  // hunger zones (v44, Ilya): five fish on the tag, 20% each. 3–5 fish — fed; 1–2 fish — the owl keeps her mood and only thinks
  // of a mouse (bubble over her head); 0 fish — truly hungry: huge eyes, open beak
  const HUNGRY_YELLOW=40;
  const $=id=>document.getElementById(id);
  const uid=()=>Math.random().toString(36).slice(2,9);
  const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const ic=(id,cls='')=>`<svg class="${cls}"><use href="#${id}"/></svg>`;
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  function plural(n,a,b,c){n=Math.abs(Math.round(n));const m10=n%10,m100=n%100;if(m10===1&&m100!==11)return a;if(m10>=2&&m10<=4&&(m100<10||m100>=20))return b;return c}
  const cnt=(n,a,b,c)=>n+' '+plural(n,a,b,c);
  const lv=n=>cnt(n,'лист','листа','листьев'); // the currency: leaves (the state field is still called feathers)
  const pad=n=>String(n).padStart(2,'0');
  const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
  const keyToTime=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d).getTime()};
  const fmtTime=t=>new Date(t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
  const hourOf=t=>new Date(t).getHours();
  const at=(t,h,add)=>{const d=new Date(t);d.setDate(d.getDate()+(add||0));d.setHours(h,0,0,0);return d.getTime()};
  const dayDiff=(k,t)=>Math.round((keyToTime(k)-keyToTime(dayKey(t)))/D);
  function dueLabel(k,t){
    const d=dayDiff(k,t);
    if(d<0)return {txt:'срок прошёл '+new Date(keyToTime(k)).toLocaleDateString('ru-RU',{day:'numeric',month:'short'}),cls:'past'};
    if(d===0)return {txt:'срок сегодня',cls:'soon'};
    if(d===1)return {txt:'срок завтра',cls:'soon'};
    return {txt:'до '+new Date(keyToTime(k)).toLocaleDateString('ru-RU',{day:'numeric',month:'short'}),cls:''};
  }
  const LIST_COLORS=['var(--calm)','var(--accent)','var(--ok)','var(--red)','var(--owl)'];

  /* ---------- state ---------- */
  function fresh(){
    const n=Date.now();
    return {v:7,offset:0,lastTick:n,day:dayKey(n),feathers:0,streak:0,streakDay:null,hunger:80,lastFed:n,pantry:{},sick:null,scarf:false,gone:null,goals:[],lists:[],tasks:[],wins:[],missed:[],
      today:{energy:null,minimal:false,plan:null},energy:{},letters:[],onboarded:false,owlName:null,
      week:{due:at(n,19,((7-new Date(n).getDay())%7)||7),postponed:0,score:[]}};
  }
  let S;
  // build hooks: the demo file fills them in the dev build, 97-sofia.js (backup) in Sofia's build
  const DEMO={actions:{}};
  function load(){
    try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.v===7){S=s;return}}catch(e){}
    S=fresh();
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){return false}}
  const now=()=>Date.now()+S.offset;
  const today=()=>dayKey(now());
  const closed=()=>hourOf(now())>=CLOSE;
  const planDay=()=>closed()?dayKey(now()+D):today();
  const unresolved=x=>x.list==='inbox'&&!x.done&&!x.planned&&!x.repeat;
  const listName=id=>id==='goals'?'Цели':id==='inbox'?'Входящие':((S.lists.find(l=>l.id===id)||{}).name||'Без списка');
  const listColor=id=>{const i=S.lists.findIndex(l=>l.id===id),l=S.lists[i];return l&&l.color?l.color:LIST_COLORS[Math.max(0,i)%LIST_COLORS.length]};
  // a list's own colour, chosen in the list's «⋯» menu
  const PALETTE=[['#6E8E9D','Синий'],['#5E8C8A','Бирюзовый'],['#7FA36A','Зелёный'],['#C98A3E','Медовый'],['#C0654A','Терракотовый'],['#D48A9A','Розовый'],['#8C6A8E','Сливовый'],['#9A7B5B','Ореховый']];
  // repeating tasks: every day, or on chosen weekdays (x.days holds getDay() numbers, Sunday is 0)
  const WD=['вс','пн','вт','ср','чт','пт','сб'],WEEK_ORDER=[1,2,3,4,5,6,0];
  // v46: or by her shift schedule (2/2 and the like): S.shift={on,off,start}, x.shift='work'|'off' — one schedule for all tasks
  // v52 (Ilya): the window follows the year. Winter Nov–Mar (sometimes snow), spring Apr–May, summer Jun–Aug, autumn Sep–Oct.
  // It gets dark by the month — around Moscow and Riga: 16:00 in November, 22:00 in June; light again in the morning.
  // The evening letter stays at 20:00 and the owl still sleeps 23–6: only the light in the room and the sky follow the season.
  const SEASON=['winter','winter','winter','spring','spring','summer','summer','summer','autumn','autumn','winter','winter'];
  const DUSK=[990,1050,1110,1200,1260,1320,1290,1230,1140,1050,960,945], DAWN=[540,480,420,360,300,240,270,330,390,450,510,540]; // minutes
  const seasonOf=t=>SEASON[new Date(t).getMonth()];
  const isDark=t=>{const d=new Date(t),m=d.getHours()*60+d.getMinutes(),i=d.getMonth();return m>=DUSK[i]||m<DAWN[i]};
  // v58: the old hash gave snow in clumps — 4 days with, a week without. Now ~45% of winter days, spread out, and never more than 3 dry days in a row.
  const snowRaw=t=>{const d=new Date(t);let x=d.getFullYear()*400+d.getMonth()*32+d.getDate();x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)%100<45};
  const snowDay=t=>{if(seasonOf(t)!=='winter')return false;let dry=0,r=false;for(let i=40;i>=0;i--){r=snowRaw(t-i*864e5)||dry>=3;dry=r?0:dry+1}return r};
  const shiftDay=k=>{const s=S.shift;if(!s)return null;const n=s.on+s.off,i=((Math.round((keyToTime(k)-keyToTime(s.start))/D)%n)+n)%n;return i<s.on?'work':'off'};
  const repeatPaused=x=>!!x.repeat&&x.repeatPaused===true;
  // The recurring template stays intact. Only planned local dates earn credit.
  // done is today's occurrence; stepDone is the lasting state of a goal step.
  const counted=x=>!!(x.goal&&x.repeat&&Number.isSafeInteger(x.goalTarget)&&x.goalTarget>0&&x.due);
  const hits=x=>Array.isArray(x.goalDays)?[...new Set(x.goalDays)]:[];
  const legacyRepeat=x=>!!(x.goal&&x.repeat&&!counted(x));
  const finished=x=>counted(x)&&hits(x).length>=x.goalTarget;
  const stepDone=x=>x.repeat?finished(x):!!x.done;
  const amount=x=>counted(x)?Math.min(1,hits(x).length/x.goalTarget):Number(stepDone(x));
  const hitLabel=x=>`${hits(x).length} из ${x.goalTarget}`;
  const skippedDate=(x,k)=>!!x.repeat&&Array.isArray(x.skippedDates)&&x.skippedDates.includes(k);
  const canCheck=x=>!(skippedDate(x,today())&&!x.done)&&(!counted(x)||(!S.goals.find(g=>g.id===x.goal)?.doneAt&&(
    x.done?hits(x).includes(today()):!closed()&&!S.pause&&!finished(x)&&x.planned===today()&&repeatsOn(x,today())&&!hits(x).includes(today()))));
  const repeatsOn=(x,k)=>!!x.repeat&&!repeatPaused(x)&&!finished(x)&&(x.shift?(x.shiftShared?workCalendarUI.sharedDay(k):x.shiftSchedule?workCalendarUI.state(x.shiftSchedule,k):shiftDay(k))===x.shift:(!x.days||!x.days.length||x.days.includes(new Date(keyToTime(k)).getDay())));
  function repeatLabel(x){if(x.shift)return x.shift==='work'?'рабочие дни по графику':'выходные по графику';const d=x.days&&x.days.length?[...x.days].sort((a,b)=>WEEK_ORDER.indexOf(a)-WEEK_ORDER.indexOf(b)):null;
    if(!d||d.length===7)return 'каждый день';const k=d.join();if(k==='1,2,3,4,5')return 'по будням';if(k==='6,0')return 'по выходным';return d.map(i=>WD[i]).join(', ')}
  const letter=kind=>S.letters.find(l=>l.kind===kind&&!l.read);
  const unreadLetters=()=>S.letters.filter(l=>!l.read);

  /* ---------- time passing ---------- */
  let pending=[];
  function hungerLoss(a,b){let loss=0;for(let day=at(a,0);day<b;day=at(day,0,1)){[[0,8,HUNGER_NIGHT],[8,18,HUNGER_DAY],[18,24,HUNGER_EVE]].forEach(([h1,h2,r])=>{const s1=Math.max(a,day+h1*H),e1=Math.min(b,day+h2*H);if(e1>s1)loss+=r*(e1-s1)/H})}return loss}
  function tick(){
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
      S.today={energy:null,minimal:false,plan:null};S.lightsOff=false;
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

  /* ---------- mood ---------- */
  function status(){
    const t=now(),h=hourOf(t),items=todayTasks(),cl=closed(),done=doneToday();
    const first=S.startDay===today();
    const morningLate=!!letter('morning')&&h>=12&&!cl&&!first;
    const weekLate=!!letter('week')&&S.week.due<t-6*H&&done===0;
    const allDone=items.length>0&&items.every(x=>x.done)&&!cl;
    // Duolingo effect inside the day: chosen tasks with nothing done — waits, then grieves, then sulks
    const noneDone=!cl&&items.length>0&&done===0;
    const waitLvl=noneDone?(h>=19?2:h>=14?1:0):0;
    const emptyLvl=!cl&&!first&&S.onboarded&&items.length===0?(h>=19?2:h>=13?1:0):0;
    // after 23:00: chosen for today and nothing done
    const todays=S.tasks.filter(x=>x.planned===today());
    const failed=cl&&!first&&S.onboarded&&todays.length>0&&done===0;
    const miss=done>0||restDay(today())?0:(S.missStreak||0);
    const base=Math.max(waitLvl,emptyLvl,failed?2:0,Math.min(miss,2));
    const level=base||(morningLate?1:0);
    const partial=!cl&&items.length>0&&done>0&&!allDone&&h>=20;
    const hz=S.hunger<=0?'red':S.hunger<=HUNGRY_YELLOW?'yellow':'green'; // the same edges as the fish on the tag
    let mood='ok';
    if(S.pause&&!tourOn)return {t,h,hz,items,morningLate:false,weekLate:false,waitLvl:0,emptyLvl:0,failed:false,miss:0,partial:false,allDone:false,mood:S.pause.kind==='trip'?'trip':cl||h<6||h>=23?'sleep':'cozy',idle:false};
    if(S.sick)mood='sick';else if(hz==='red')mood='hungry';else if(cl||h<6)mood='sleep';else if(level>=2)mood='sulky';else if(level===1)mood='sad'; /* v51: at night she sleeps even when sad — only illness or real hunger keep her up */else if(allDone||done>0)mood='happy';
    return {t,h,hz,items,morningLate,weekLate,waitLvl,emptyLvl,failed,miss,partial,allDone,mood,idle:waitLvl>0};
  }
  const MOOD={trip:'в гостях',cozy:'отдыхает',ok:'спокойна',happy:'счастлива',sad:'грустит',hungry:'хочет есть',angry:'злится',sulky:'нахохлилась',sick:'болеет',sleep:'спит'};
  /* v32: mood and hunger tags — the same shape: icon, word, five pips */
  const MOOD_LV={trip:5,cozy:5,happy:5,ok:4,sleep:4,hungry:3,sad:2,sulky:2,angry:1,sick:1};
  const FACE={ // little owl faces for the mood tag, drawn with the tag's colour
    happy:'<path d="M6 11q2-3 4 0M14 11q2-3 4 0"/><path d="M9 15q3 3 6 0"/>',
    cozy:'<path d="M6 11q2-2 4 0M14 11q2-2 4 0"/><path d="M10 15q2 1.500 4 0"/>',
    ok:'<circle cx="8" cy="10.500" r="1.400" fill="currentColor" stroke="none"/><circle cx="16" cy="10.500" r="1.400" fill="currentColor" stroke="none"/><path d="M10 15.500q2 1.200 4 0"/>',
    sleep:'<path d="M6 11q2 2 4 0M14 11q2 2 4 0"/><path d="M11 16h2"/>',
    hungry:'<circle cx="8" cy="10.500" r="1.400" fill="currentColor" stroke="none"/><circle cx="16" cy="10.500" r="1.400" fill="currentColor" stroke="none"/><ellipse cx="12" cy="16" rx="1.800" ry="1.400"/>',
    sad:'<path d="M6 11l3-1.500M18 11l-3-1.500"/><path d="M9.500 16.500q2.500-2 5 0"/>',
    sulky:'<path d="M6 10h4M14 10h4"/><path d="M10 16h4"/>',
    angry:'<path d="M6 8.500l4 2M18 8.500l-4 2"/><path d="M9.500 16.500q2.500-2.200 5 0"/>',
    sick:'<path d="M6.500 9l3 3M9.500 9l-3 3M14.500 9l3 3M17.500 9l-3 3"/><path d="M9.500 16q1.200-1 2.500 0t2.500 0"/>'};
  const pipsHtml=(n,icon)=>Array.from({length:5},(_,i)=>`<svg class="${i<n?'on':''}"><use href="#${icon}"/></svg>`).join('');
  function renderTags(mood){
    const ml=MOOD_LV[mood]||4,hl=Math.max(0,Math.min(5,Math.ceil(S.hunger/20)));
    const name=MOOD[mood]||'';$('moodName').textContent=name.charAt(0).toUpperCase()+name.slice(1);
    $('moodTag').dataset.lv=ml;$('moodIco').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${FACE[mood]||FACE.ok}</svg>`;
    $('moodPips').innerHTML=pipsHtml(ml,'i-heart');$('moodTag').setAttribute('aria-label',`Настроение: ${name}, ${ml} из 5`);
    $('hungerTxt').textContent=hungerWord();$('hungerTag').dataset.lv=hl>=3?Math.max(hl,4):hl>0?3:0; // colour by zone: 3+ fish green, 1–2 amber, none red
    $('hungerPips').innerHTML=pipsHtml(hl,'i-fishpip');$('hungerTag').setAttribute('aria-label',`Сытость: ${hungerWord().toLowerCase()}, ${hl} из 5`);
  }
  const PREVIEW={}; // texts for the demo mood preview
  function phrase(st){
    const next=st.items.find(x=>!x.done);
    // v59.5 (Ilya): asleep, she says nothing by herself — only when Sofia taps her (owlPoke has the sleepy answers)
    if(st.mood==='sleep'&&!tourOn)return S.pause&&S.pause.kind==='sick'?'Хр-р… (сова спит под пледом)':'Хр-р… (сова сладко спит, спрятав клюв в перья)'; // like Mars: «(Марс спит на прилавке)»
    if(S.pause&&!tourOn)return pauseLine();
    if(st.mood==='sick')return pick(['Апчхи… Я заболела. Мне нужно лекарство из лавки.','Мне плохо… Лекарство продаётся в лавке.']);
    if(st.mood==='angry')return pick(['Я голодная и злая! Покорми меня, пожалуйста.','Ух! Я так проголодалась, что уже злюсь.']);
    if(st.mood==='sulky'){
      if(st.failed)return 'Из выбранного ничего не сделано. Я нахохлилась…';
      if(st.miss>=2&&!st.waitLvl&&!st.emptyLvl)return pick([`Уже ${cnt(st.miss,'день','дня','дней')} без дел. Я нахохлилась.`,`${cnt(st.miss,'день','дня','дней')} подряд без дел… Одно дело, и я оттаю.`]);
      if(st.waitLvl&&next)return `Вечер, а «${short(next.title,22)}» всё ждёт. Я нахохлилась.`;
      if(st.emptyLvl)return 'Вечер, а дел на сегодня нет. Я нахохлилась.';
      return 'Я нахохлилась. Сделай хоть одно дело, и я оттаю.';
    }
    if(closed()){
      if(st.mood==='hungry')return 'Хочу кушать, не могу уснуть… Покормишь?';
      if(st.mood==='sad')return 'Сегодня мы ничего не сделали. Я грущу.';
      return doneToday()?pick(['Я сплю. Ты сегодня молодец, отдыхай.','Сплю и вижу сны про мышек. Ты сегодня молодец.']):'Я сплю. Если хочешь, выбери в календаре дела на завтра.';
    }
    if(st.allDone)return pick(['Всё сделано! Я самая счастливая сова в лесу.','Ух-ху! План на день выполнен. Отдыхай.']);
    if(st.mood==='hungry')return pick(['Хочу кушать… Покормишь?','Животик урчит. Покормишь меня?']);
    if(S.lanternOut===today()&&!doneToday()&&!st.waitLvl)return pick(['Ночью мой фонарик погас. Зажжём его снова?','У меня погас фонарик, и стало темновато. Поможешь?']);
    if(st.miss===1&&!st.waitLvl)return 'Вчера мы ничего не сделали. Давай сегодня одно?';
    if(st.waitLvl===1&&next)return pick([`Я жду, когда мы начнём. Может, «${short(next.title,24)}»?`,`Мы ещё не начали. Может, «${short(next.title,26)}»?`]);
    if(st.morningLate)return 'Я ждала тебя утром… Письмо всё ещё ждёт.';
    if(st.weekLate)return 'Пора обсудить неделю. На почте письмо.';
    if(letter('evening'))return pick(['Добрый вечер! На почте письмо: подведём день.','Я написала тебе вечернее письмо. Заглянешь?']);
    if(letter('morning'))return pick(['Доброе утро! На почте письмо от меня.','Привет! Я оставила тебе письмо на почте.']);
    if(letter('week'))return 'На почте письмо: пора оглянуться на неделю.';
    const gstep=nextGoalStep();
    const wg=!closed()&&sillGoals().find(g=>wiltOf(g)&&!todayTasks().some(x=>x.goal===g.id&&!x.done));
    if(wg)return wiltOf(wg)===2?`Росток «${short(wg.title,18)}» чахнет. Возьмёмся за его дело?`:`Росток «${short(wg.title,18)}» подвял. Сделаем дело для него?`;
    if(!st.items.length)return gstep?`День пока пустой. Возьмём «${short(gstep[1].title,22)}» для цели?`:S.tasks.some(x=>!x.done&&!x.repeat)?'День пока пустой. Выберем дела в календаре?':'Запишем первое дело? Нажми «+» внизу.';
    if(st.partial&&next)return `Осталось «${next.title}». Успеем до 23:00?`;
    if(doneToday())return next?`Ух-ху! Дальше «${next.title}».`:'Горжусь тобой!';
    return next?`Начнём с «${next.title}»? Я рядом.`:'Я рядом.';
  }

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

  /* ---------- render ---------- */
  let view='home',openList=null,showDone=false,sayOverride=null,lastKey='',preview=null;
  // The home speech card speaks once on entering a hunger zone (not at every render).
  // Never interrupt a specific action, a conversation, a tour, sleep or illness.
  let announcedMealZone='';
  const hungerWord=()=>S.hunger>HUNGRY_YELLOW?'Сытая':S.hunger>0?'Хочет есть':'Голодная';
  function go(v,arg){if(v==='hall'&&!DEMO.render)v='home';if(v==='fullLibrary'||v==='library')return openHomeLibrary(v==='fullLibrary');if(v==='shop'){closeCareSafe();const ms=marsSay,was=view;if(view!=='home'){view='home';render()}marsSay=ms;window.scrollTo(0,0);return showPane(2,was==='home')}
    if(v===view&&v!=='home'&&!arg)v='home';closeCareSafe();$('peek').classList.remove('on');const wasHome=view==='home';view=v;if(arg)openList=arg;listMenu=false;confirmDel=null;showListDone=false;window.scrollTo(0,0);render();if(v==='home'&&!wasHome)showPane(0)}
  function taskRow(x,t,opts){
    const o=opts||{};const dl=x.due?dueLabel(x.due,t):null;if(dl&&o.soft&&dl.cls==='past')dl.cls='muted-past';
    const g=x.goal&&S.goals?S.goals.find(y=>y.id===x.goal):null;
    const steps=x.steps.length?`<span>${ic('i-steps','mi')}${x.steps.filter(s=>s.done).length}/${x.steps.length}</span>`:'';
    const meta=[o.source&&x.planned&&!x.done?`<span>${x.planned===today()?'Сегодня':x.planned===tomKey()?'Завтра':esc(x.planned)}</span>`:'',o.showList&&x.list!=='inbox'?`<span><i class="ldot" style="width:8px;height:8px;background:${listColor(x.list)}"></i>${esc(listName(x.list))}</span>`:'',dl&&(!x.done||counted(x))?`<span class="${dl.cls}">${ic('i-flag','mi')}${dl.txt}</span>`:'',steps,x.reminder&&!x.done&&!repeatPaused(x)?`<span>${ic('i-bell','mi')}${fmtTime(x.reminder)}</span>`:'',x.repeat?`<span>${ic('i-repeat','mi')}${repeatPaused(x)?'На паузе · ':''}${repeatLabel(x)}${counted(x)?' · '+hitLabel(x):''}</span>`:'',g?`<span>${ic('i-sprout','mi')}${esc(g.title)}</span>`:''].join('');
    const right=o.plus&&x.planned&&x.planned!==planDay()?`<button class="plus on" type="button" data-act="unplan" data-id="${x.id}" aria-label="Снять с плана: ${esc(x.title)}">✓</button>`:o.plus?`<button class="plus ${x.planned===planDay()?'on':''}" type="button" data-act="togglePlan" data-id="${x.id}" aria-label="${x.planned===planDay()?'Убрать из':'Добавить в'} ${closed()?'завтра':'сегодня'}: ${esc(x.title)}">${x.planned===planDay()?'✓':'+'}</button>`
      :(o.unplan&&!x.done&&!x.repeat?`<button class="del" type="button" data-act="unplan" data-id="${x.id}" aria-label="Убрать из ${closed()?'завтра':'сегодня'}">${ic('i-x')}</button>`:'<span></span>');
    const inner=`
      <button class="check" type="button" data-act="done" data-id="${x.id}" ${o.lock||!canCheck(x)?'disabled':''} aria-label="${x.done?'Вернуть':'Отметить'}: ${esc(x.title)}">${ic('i-check')}</button>
      <button class="rbody" type="button" data-act="edit" data-id="${x.id}"><div class="rtitle">${esc(x.title)}</div>${meta?`<div class="rmeta">${meta}</div>`:''}</button>
      ${right}`;
    if(o.swipe&&x.repeat&&x.planned===today()&&!closed())return `<li class="swipe repeat-swipe" data-id="${x.id}">
      <div class="swipe-bg" aria-hidden="true"><span class="l">✓ Сделано</span><span class="r">Действия</span></div>
      <div class="repeat-tray" role="group" aria-label="Действия с повтором" inert>
        <button type="button" data-act="edit" data-id="${x.id}">Настроить<br>повтор</button>
        <button type="button" data-act="skipDate" data-id="${x.id}" data-day="${today()}">Удалить<br>сегодня</button>
      </div><div class="row">${inner}</div></li>`;
    if(o.swipe)return `<li class="swipe" data-id="${x.id}"><div class="swipe-bg" aria-hidden="true"><span class="l">✓ Сделано</span><span class="r">На завтра →</span></div><div class="row">${inner}</div></li>`;
    return `<li class="row ${x.done?'done':''}">${inner}</li>`;
  }
  function render(){
    tick();
    libTick();
    owlWhere();
    streakCheck();
    medalCheck();
    const st=status(),t=st.t,isClosed=closed(),said=sayOverride;
    ['home','calendar','mail','lists','list','diary','hall','library','rewards'].forEach(v=>$('v-'+v).hidden=view!==v);
    $('feathers').textContent=Math.round(S.feathers);
    document.querySelectorAll('.dk[data-view]').forEach(d=>{if(d.dataset.view===view||(view==='list'&&d.dataset.view==='lists'))d.setAttribute('aria-current','page');else d.removeAttribute('aria-current')});
    if(view!=='home')classicRoom=false;
    if(view==='home')renderHome(st,t,isClosed);
    if(view==='calendar')renderCalendar(t,isClosed);
    if(view==='mail')renderMail(t);
    if(view==='lists')renderLists();
    if(view==='diary')renderDiary(t);
    if(view==='list')renderList(t);
    if(view==='library')renderLibrary();
    if(view==='rewards')renderRewards();
    if(view==='hall'){$('hallScene').dataset.night=isDark(t)?'1':'0';$('hallScene').dataset.xmas=xmasOn(t)?'1':'0';$('hallScene').dataset.orn=treeOn().join(' ');$('hallScene').dataset.gmode=(S.xmas&&S.xmas.mode)||'blink'}
    renderGone();
    syncScenery();
    faceCheck(); // v59: a moment of joy that happened while the owl was out of sight
    if(DEMO.after)DEMO.after(); // build hook: the backup reminder in Sofia's build
    save();
    // the owl speaks where Sofia is looking: in the room, or peeking from the side
    if(said&&!roomVisible()&&!(view==='home'&&pane!==0)){peekSay(said);if(view!=='home')sayOverride=null}
    if(pending.length){const p=pending.pop();pending=[];if(!tourOn&&S.toured)push(p)}
  }
  function renderHome(st,t,isClosed){
    $('date').textContent=new Date(t).toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
    if(DEMO.render)DEMO.render(t);
    renderWindow();renderJar();
    const sc=$('scene');const mood=tourOn?(tourI===0?'happy':'ok'):(preview||st.mood);sc.dataset.mood=mood;sc.dataset.food=!tourOn&&!preview&&st.hz==='yellow'?'think':'';sc.dataset.night=isDark(t)?'1':'0';sc.dataset.season=seasonOf(t);sc.dataset.snow=snowDay(t)?'1':'0'; /* v52: dusk and weather follow the season */sc.dataset.all=st.allDone&&!tourOn?'1':'0';
    if(!$('care').hidden)renderTags(mood);
    sc.dataset.pause=S.pause&&!tourOn?(S.pause.kind==='trip'?'trip':'1'):'0';sc.dataset.scarf=S.scarf?'1':'0';sc.dataset.lights=S.lightsOff?'0':'1';sc.dataset.bed=S.decor&&S.decor.bed?'1':'0';sc.dataset.yarn=S.decor&&S.decor.yarn?'1':'0';sc.dataset.shelf=S.decor&&S.decor.shelf?'1':'0';sc.dataset.shelf2=S.decor&&S.decor.shelf2?'1':'0';const away=owlAway();sc.dataset.away=away?'1':'0';sc.dataset.door=libOn()?'1':'0';sc.dataset.doorNew=S.doorNew&&!away?'1':'0';renderShelf();
    // the lantern by the owl is the streak: lit today, waiting for today's first task, or out
    const ls=lanternState();if(sc.dataset.streak&&sc.dataset.streak!=='on'&&sc.dataset.streak!=='full'&&(ls==='on'||ls==='full')){sc.classList.add('lantern-lit');setTimeout(()=>sc.classList.remove('lantern-lit'),1300)}
    sc.dataset.streak=ls;$('streak').textContent=S.streak||'';
    $('lantern').setAttribute('aria-label',(S.streak?`Фонарик серии: ${cnt(S.streak,'день','дня','дней')} подряд`:'Фонарик серии не горит')+(ls==='full'?', сегодня всё сделано':'')+'. Нажми — сова подскажет');

    $('owlName').textContent=S.owlName||'Сова';
    const hh=$('hudHunger');hh.hidden=!(S.sick||st.hz!=='green');hh.classList.toggle('mid',!S.sick&&st.hz==='yellow');$('hudHungerTxt').textContent=S.sick?'Болеет':st.hz==='red'?'Голодная':'Хочет есть';
    if(!$('care').hidden)renderCare();
    const mealZone=!tourOn&&!preview&&!S.pause&&!S.sick&&!S.gone&&mood!=='sleep'&&st.hz!=='green'?st.hz:'';
    if(!mealZone)announcedMealZone='';
    const announce=mealZone&&mealZone!==announcedMealZone&&!sayOverride&&pane===0&&!T&&!E&&!owlAway();
    const key=[mood,st.hz,st.items.length,doneToday(),unreadLetters().length,isClosed,st.morningLate,st.allDone].join('|');
    $('bubble').hidden=tourOn&&tourI===0;
    if(tourOn){$('say').textContent='Нажми на мои слова — и мы поговорим.';lastKey=''}
    else if(pane===2){if(key!==lastKey)$('say').textContent=(preview&&PREVIEW[preview])||phrase(st)}
    else if(owlAway()&&!sayOverride){$('owlName').textContent='Комната';$('say').textContent='Сова, наверное, читает у камина. Загляни на книжную полку.'}
    else if(announce){$('say').textContent=mealZone==='yellow'?'Я проголодалась. Покормишь меня?':'Хочу кушать… Покормишь?';announcedMealZone=mealZone}
    else if(sayOverride||key!==lastKey)$('say').textContent=sayOverride||(preview&&PREVIEW[preview])||phrase(st);
    lastKey=key;if(pane!==2||tourOn)sayOverride=null; // in the shop Mars does the talking; the owl's words wait for her room
    paneUI();
    // calendar art
    const d=new Date(t);$('calMonth').textContent=d.toLocaleDateString('ru-RU',{month:'short'}).replace('.','').toUpperCase();$('calDay').textContent=d.getDate();
    const ml=$('mailThing');ml.dataset.letter=unreadLetters().length?'1':'0';
    const inboxN=S.tasks.filter(unresolved).length;
    {const late=S.tasks.filter(x=>!stepDone(x)&&!legacyRepeat(x)&&x.due&&dayDiff(x.due,t)<0).length,cb=$('calBadge');cb.hidden=!late;cb.textContent=late;
     $('calThing').setAttribute('aria-label','Календарь: все дела по срокам'+(late?`, просрочено ${cnt(late,'дело','дела','дел')}`:''))}
    const badge=$('mailBadge');badge.hidden=!unreadLetters().length;badge.textContent=unreadLetters().length;
    ml.setAttribute('aria-label',`Почта${unreadLetters().length?': есть письмо от совы':''}, во «Входящих» ${cnt(inboxN,'запись','записи','записей')}`);
    // today
    $('todayH').textContent=isClosed?'Завтра':'Сегодня';
    const pc=S.pause&&!tourOn?pauseCard():'';
    const items=st.items;
    $('todayCount').textContent=items.length&&!st.allDone?`${items.filter(x=>x.done).length} из ${items.length}`:'';
    let h='';
    if(isClosed){
      h=items.length?`<ul class="list">${items.map(x=>taskRow(x,t,{lock:true,unplan:true})).join('')}</ul><p class="note" style="margin-top:8px">День закрыт. Это дела, которые ты выбрала на завтра.</p>`
        :`<div class="empty">День закрыт. Хочешь заранее выбрать дела на завтра?<button class="secondary" type="button" data-act="go" data-view="calendar">Открыть календарь</button></div>`;
    }else if(st.allDone){
      h=`<div class="celebrate"><b>Всё на сегодня сделано!</b><span class="muted" style="font-weight:700">${cnt(items.length,'дело','дела','дел')} из ${items.length}. Можно отдыхать.</span>
        <button class="link" type="button" data-act="toggleDone">${showDone?'Скрыть сделанное':'Показать сделанное'}</button></div>
        ${showDone?`${repeatFilter(items)}<ul class="list done-list">${items.filter(x=>!S.hideDoneRepeats||!x.repeat).map(x=>taskRow(x,t,{})).join('')}</ul>`:''}`;
    }else if(items.length){
      h=`<ul class="list">${items.sort((a,b)=>a.done-b.done).map(x=>taskRow(x,t,{showList:true,soft:true,swipe:!x.done})).join('')}</ul>`;
      if(!S.swiped)h+=`<p class="swipe-hint">Вправо: готово. Влево: разовое дело на завтра, у повтора длинный свайп открывает действия.</p>`;
    }else if(S.pause&&!tourOn){h='';
    }else{
      h=letter('morning')?`<div class="empty">День пока пустой. Сова оставила письмо, давай вместе выберем дела.<button class="primary" type="button" data-act="openLetter" data-kind="morning">Открыть письмо</button></div>`
        :`<div class="empty">День пока пустой. Выбери в календаре, что сделать сегодня.<button class="secondary" type="button" data-act="go" data-view="calendar">Открыть календарь</button></div>`;
    }
    if(!isClosed){
      const k=today(),skips=S.tasks.filter(x=>skippedDate(x,k));
      if(skips.length)h+=`<details class="day-skips"${daySkipsOpen?' open':''}><summary>Убрано на сегодня: ${skips.length}</summary>${skips.map(x=>`<div><span>${esc(x.title)}</span><button type="button" class="link" data-act="restoreDate" data-id="${x.id}" data-day="${k}" aria-label="Вернуть сегодня: ${esc(x.title)}">Вернуть</button></div>`).join('')}</details>`;
    }
    $('todayBody').innerHTML=pc+h;
    const ds=$('todayBody').querySelector('.day-skips');if(ds)ds.ontoggle=()=>{if(ds.isConnected)daySkipsOpen=ds.open};
    const trayRow=trayId&&Array.from($('todayBody').querySelectorAll('li.repeat-swipe')).find(li=>li.dataset.id===trayId);
    if(trayRow)openRepeatTray(trayRow,false);else trayId=null;
  }
  function renderCalendar(t,isClosed){
    $('calNote').textContent=isClosed?'День закрыт. Плюсиком выбирай дела на завтра.':'Все дела по срокам. Плюсиком бери то, что хочешь сделать сегодня.';
    const open=S.tasks.filter(x=>!x.done&&!x.repeat); // v53: «Входящие» too — a task without a list must be findable
    const g={past:[],today:[],tomorrow:[],week:[],later:[],none:[]};
    open.forEach(x=>{if(!x.due)return g.none.push(x);const d=dayDiff(x.due,t);if(d<0)g.past.push(x);else if(d===0)g.today.push(x);else if(d===1)g.tomorrow.push(x);else if(d<=7)g.week.push(x);else g.later.push(x)});
    const by=(a,b)=>(a.due||'9').localeCompare(b.due||'9');
    const sec=(title,arr)=>arr.length?`<div class="group"><h3>${title}</h3><ul class="list">${arr.sort(by).map(x=>taskRow(x,t,{plus:true,showList:true,lock:isClosed})).join('')}</ul></div>`:'';
    const out=sec('Срок прошёл',g.past)+sec('Срок сегодня',g.today)+sec('Срок завтра',g.tomorrow)+sec('На этой неделе',g.week)+sec('Позже',g.later)+sec('Без срока',g.none);
    const series=S.tasks.filter(x=>x.list==='inbox'&&x.repeat&&!x.done);
    const repeats=series.length?'<div class="group"><h3>Повторы без списка</h3><ul class="list">'+series.map(x=>taskRow(x,t,{source:true,lock:isClosed})).join('')+'</ul></div>':'';
    $('calBody').innerHTML=(out+repeats)||'<div class="empty">Дел пока нет. Добавь первое кнопкой «+».</div>';
  }
  const LETTER_NAME={morning:['Письмо от совы','Поговорим про сегодня'],evening:['Вечернее письмо','Как прошёл день и что завтра'],week:['Письмо: обзор недели','Оглянемся на неделю'],mars:['Записка от Марса','Про старый дом и один ключ'],card:['Открытка от совы','Из елового леса'],pread:['Вечер у камина','Один вопрос: читала сегодня?']};
  function renderMail(t){
    const lt=unreadLetters();
    $('letterBox').innerHTML=lt.length?lt.map(l=>`<div class="letter"><svg aria-hidden="true"><use href="#i-env"/></svg><div><b>${LETTER_NAME[l.kind][0]}</b><p>${LETTER_NAME[l.kind][1]}</p></div>
        <button class="primary" type="button" data-act="openLetter" data-kind="${l.kind}">Прочитать</button></div>`).join('')
      :`<div class="letter read"><svg aria-hidden="true"><use href="#i-env"/></svg><div><b>Писем нет</b><p>${hourOf(t)<EVE&&!closed()&&!S.letters.some(l=>l.kind==='evening'&&l.day===today())?'Вечером придёт письмо: подведём день.':'Новое письмо от совы придёт завтра утром.'}</p></div></div>`;
    const inbox=S.tasks.filter(unresolved);
    $('inboxCount').textContent=inbox.length?cnt(inbox.length,'запись','записи','записей'):'';
    $('inboxList').innerHTML=inbox.length?inbox.map(x=>taskRow(x,t,{plus:!x.repeat,lock:closed(),source:true})).join('')
      :'<li class="note">Пусто. Кнопка «+» внизу добавляет сюда новые записи.</li>';
  }
  function renderLists(){
    const pz=S.pause;
    $('pauseNote').textContent=pz?(pz.kind==='trip'?'Сейчас отпуск: сова в гостях у тётушки.':'Сейчас пуховые дни: сова рядом, под пледом.')
      :'Заболела или уезжаешь? Сова подождёт: не проголодается, фонарик не погаснет, сроки целей подвинутся.';
    $('pauseBtn').textContent=pz?(pz.kind==='trip'?'Я вернулась':'Мне лучше'):'Поставить на паузу';
    const inN=S.tasks.filter(unresolved).length;
    const inboxRow=`<li><button class="lrow" type="button" data-act="go" data-view="list" data-list="inbox"><i class="lic" style="background:var(--muted)">${ic('i-env')}</i><b>Входящие</b><span>${inN||''}</span>${ic('i-chev','chev')}</button></li>`;
    const rows=inboxRow+S.lists.map(l=>{const n=S.tasks.filter(x=>x.list===l.id&&!x.done).length;
      return `<li><button class="lrow" type="button" data-act="go" data-view="list" data-list="${l.id}"><i class="lic" style="background:${listColor(l.id)}">${ic('i-list')}</i><b>${esc(l.name)}</b><span>${n||''}</span>${ic('i-chev','chev')}</button></li>`}).join('');
    $('listCards').innerHTML=(rows||'<li class="note" style="padding:14px">Списков пока нет. Придумай первый: например, «Дом» или «Учёба».</li>')
      +`<li><button class="lrow add" type="button" data-act="addList"><i class="lic">${ic('i-plus')}</i>Новый список</button></li>`;
  }

  const FOOD={bug:{name:'Жучок',kind:'Перекус: сытость чуть-чуть подрастёт',price:2,fill:20,say:'Хрум! Вкусный жучок, спасибо.'},
    mouse:{name:'Мышка',kind:'Обед: сытость вырастет наполовину',price:5,fill:50,say:'Мышка! Ням-ням, спасибо.'},
    fish:{name:'Рыбка',kind:'Сытный ужин: наестся досыта',price:8,fill:100,say:'Рыбка! Вот это ужин. Теперь я совсем сытая.'}};
  const PILL={name:'Лекарство',kind:'Банка таблеток. Вылечит сову сразу',price:15};
  const SCARF={name:'Шарф',kind:'Тёплый. Если сова заболеет, даст ей ещё два дня',price:20};
  // v58 (Sofia): toys for the New Year tree in the hall — sold 1 Dec – 14 Jan; each one appears on the tree at once
  const ORN={orn_red:{name:'Красные шары',kind:'Пять шаров на ёлку в зале',price:6},orn_gold:{name:'Золотые шары',kind:'Пять блестящих шаров',price:6},
    orn_tangerine:{name:'Мандарины на ниточках',kind:'Пахнут Новым годом',price:6},orn_cone:{name:'Шишки с инеем',kind:'Как из зимнего леса',price:6},
    orn_ginger:{name:'Пряничные человечки',kind:'Сова обещает их не есть',price:6},orn_icicle:{name:'Стеклянные сосульки',kind:'Звенят, если тронуть',price:6},
    orn_star:{name:'Звезда на макушку',kind:'Главная игрушка ёлки',price:12},
    // v59 (Sofia): garlands — a wire wound round the tree; tap the tree to switch how they shine or to take toys off
    gar_warm:{name:'Тёплая гирлянда',kind:'Янтарные огоньки по спирали',price:15},gar_multi:{name:'Разноцветная гирлянда',kind:'Красные, зелёные, синие и жёлтые огоньки',price:15}};
  // what hangs on the tree: the small lights it came with, plus the toys bought; Sofia can take any of them off (S.xmas.hide)
  const TREE_LIGHTS={name:'Маленькие огоньки',kind:'Были на ёлке с самого начала'};
  const treeOwned=()=>['lights'].concat((S.xmas&&S.xmas.orn)||[]);
  const treeOn=()=>treeOwned().filter(k=>!((S.xmas&&S.xmas.hide)||[]).includes(k));
  const GMODES=[['blink','Мигают'],['chase','Бегут'],['steady','Горят ровно'],['off','Выключены']];
  const xmasOn=t=>{const d=new Date(t);return d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=14)};
  const DECOR={yarn:{name:'Клубок',kind:'Играть, когда скучно. Будет лежать в комнате',price:15},bed:{name:'Вязаная лежанка',kind:'Мягкое место для совы',price:30},
    shelf:{name:'Книжная полочка',kind:'Повесим на стену рядом с совой. На неё встанут книги',price:25},
    shelf2:{name:'Вторая полочка',kind:'Висит над первой, ещё на восемь книг',price:25,needs:'shelf'}};
  // v55: the shop's book catalogue is gone — her own books live in the library. A shelf bought before stays in the room
  // and shows what she reads now and the latest finished books.
  const BOOK={perShelf:8};
  const myBooks=()=>{const bs=(S.lib&&S.lib.books)||[];return bs.filter(b=>b.status==='reading').concat(bs.filter(b=>b.status==='done').sort((a,b)=>b.doneAt-a.doneAt))};
  function renderShelf(){
    const bs=myBooks().map(b=>({title:b.title,author:b.author,color:b.color||SPINES[hashOf(b.title+b.author)%SPINES.length],h:19+hashOf(b.id)%9})),draw=(list,base)=>{let x=14;return list.map(b=>{const r=`<g><title>«${esc(b.title)}»${b.author?', '+esc(b.author):''}</title><rect x="${x}" y="${base-b.h}" width="6.600" height="${b.h}" rx="1.400" fill="${b.color}"/><rect x="${x+1.400}" y="${base-b.h+5}" width="3.800" height="1.600" rx=".8" fill="#FFFBF2" opacity=".75"/><rect x="${x+1.400}" y="${base-6}" width="3.800" height="1" fill="#FFFBF2" opacity=".5"/></g>`;x+=7.6;return r}).join('')};
    const n1=(S.decor&&S.decor.shelf)?BOOK.perShelf:0,n2=(S.decor&&S.decor.shelf2)?BOOK.perShelf:0;
    $('shelfBooks').innerHTML=draw(bs.slice(0,n1),150);
    $('shelfBooks2').innerHTML=draw(bs.slice(n1,n1+n2),110);
  }
  const stock=k=>(S.pantry&&S.pantry[k])||0;
  function renderShop(){
    const st=status();
    $('shopHunger').innerHTML=`<span>${S.sick?'Сова болеет':'Сова '+hungerWord().toLowerCase()}</span><span class="bar ${st.hz==='red'?'low':st.hz==='yellow'?'mid':''}"><b style="width:${Math.round(S.hunger)}%"></b></span>`;
    // a price the purse cannot cover stays tappable: Mars answers politely instead of a dead button
    const row=(k,icon,it,extra)=>{const lack=Math.max(0,it.price-Math.floor(S.feathers));
      return `<li class="food"><svg class="fi" aria-hidden="true"><use href="#${icon}"/></svg><div><b>${it.name}</b><small>${it.kind}</small>${extra||''}${lack?`<small>Не хватает ${cnt(lack,'листа','листьев','листьев')}</small>`:''}</div>
        <button class="buy ${lack?'lack':''}" type="button" data-act="buy" data-food="${k}" aria-label="Купить: ${it.name}, ${lv(it.price)}${lack?'. Листьев пока не хватает':''}">${it.price}${ic('i-leaf','fea')}</button></li>`};
    const got=(icon,it,tag)=>`<li class="food"><svg class="fi" aria-hidden="true"><use href="#${icon}"/></svg><div><b>${it.name}</b><small>${it.kind}</small></div><span class="soon-tag">${tag}</span></li>`;
    $('shopFood').innerHTML=Object.entries(FOOD).map(([k,f])=>row(k,'f-'+k,f,stock(k)?`<small class="stock">В запасах: ${stock(k)}</small>`:'')).join('');
    $('seedNote').textContent=sillGoals().length>=POTS?'На подоконнике уже три цели. Семечко пригодится, когда место освободится.':seedKinds().length?'Семечко есть. Чтобы посадить цель, нажми «+» и выбери «Цель».':'Из семечка на подоконнике вырастет твоя большая цель.';
    $('shopSeeds').innerHTML=Object.entries(SEEDS).map(([k,sd])=>row('seed_'+k,'f-seed',Object.assign({},sd,{name:sd.hard?sd.name+' · для трудной цели':sd.name}),stock('seed_'+k)?`<small class="stock">В запасах: ${stock('seed_'+k)}</small>`:'')).join('');
    $('shopCare').innerHTML=row('pill','f-pill',PILL,stock('pill')?`<small class="stock">В запасах: ${stock('pill')}</small>`:'')
      +(S.scarf?got('f-scarf',SCARF,'куплен'):row('scarf','f-scarf',SCARF));
    S.decor=S.decor||{};
    $('shopSoon').innerHTML=Object.entries(DECOR).map(([k,d])=>S.decor[k]?got('f-'+(k==='shelf2'?'shelf':k),d,k.startsWith('shelf')?'куплена':'куплен'):k.startsWith('shelf')||(d.needs&&!S.decor[d.needs])?'':row(k,'f-'+k,d)).join(''); // v55: room shelves are no longer sold
    // v58: toys for the tree
    S.xmas=S.xmas||{orn:[]};const xo=xmasOn(now());$('shopXmasH').hidden=!xo;
    $('shopXmas').innerHTML=!xo?'':Object.entries(ORN).map(([k,o])=>S.xmas.orn.includes(k)?got('f-'+k,o,'на ёлке'):row(k,'f-'+k,o)).join('');
    // v55: for the library — shelves for the bookcase (two come with the key)
    $('shopBooksH').hidden=!libOn();
    $('shopBooks').innerHTML=!libOn()?'':S.lib.shelves>=SHELF_MAX?got('f-shelf',LIBSHELF,'все полки на месте'):row('libshelf','f-shelf',Object.assign({},LIBSHELF,{kind:`${LIBSHELF.kind}. Сейчас полок: ${S.lib.shelves} из ${SHELF_MAX}`}));
  }
  function buy(k){
    const seed=k.startsWith('seed_')?k.slice(5):null;
    const it=FOOD[k]||(k==='pill'?PILL:k==='scarf'?SCARF:k==='libshelf'?LIBSHELF:ORN[k]?ORN[k]:seed&&SEEDS[seed]?{price:seedPrice(seed)}:DECOR[k]||null);if(!it)return;
    if(k==='libshelf'&&(!libOn()||S.lib.shelves>=SHELF_MAX))return;
    if(ORN[k]&&(!xmasOn(now())||(S.xmas&&S.xmas.orn.includes(k))))return;
    if(DECOR[k]&&DECOR[k].needs&&!(S.decor&&S.decor[DECOR[k].needs]))return;
    if(marsAway)marsBack();
    if(S.feathers<it.price){marsSay=marsLine('lack');return marsShrug()}
    S.feathers-=it.price;marsWake();marsSay=marsLine(seed?'seed':k==='pill'&&S.sick?'cure':'buy');marsPurr();owlFace('spark');
    if(seed){S.pantry[k]=stock(k)+1;sayOverride=sillGoals().length>=POTS?'Семечко в запасах. Посадим, когда на подоконнике будет место.':waitingGoals().length?'Семечко есть! Посадим ждущую цель у окна?':'Семечко есть! Нажми «+» и выбери «Цель».';return}
    if(ORN[k]){S.xmas=S.xmas||{orn:[]};S.xmas.orn.push(k);sayOverride=k==='orn_star'?'Звезда! Повешу её на самую макушку ёлки в гостиной.':k.startsWith('gar_')?'Гирлянда! Обмотаю ёлку. Нажми на ёлку — выберешь, как ей гореть.':pick(['Повешу на ёлку! Она стоит у окна в гостиной.','Ой, какая красота! Бегу наряжать ёлку.','На ёлку! Загляни в гостиную — посмотри, как висит.']);return}
    if(k==='libshelf'){S.lib.shelves++;sayOverride='Новая полка в библиотеке! Места для книг стало больше.';return}
    if(DECOR[k]){S.decor=S.decor||{};S.decor[k]=true;sayOverride=k==='yarn'?'Клубок! Буду гонять его по комнате.':k==='shelf'?'Полочка! Осталось поставить на неё книги.':k==='shelf2'?'Вторая полочка! Места хватит на целую библиотеку.':'Лежанка! Какая мягкая, спасибо.';return}
    if(k==='scarf'){S.scarf=true;sayOverride='Какой тёплый шарф! Спасибо, теперь мне ничего не страшно.';return}
    if(k==='pill'&&S.sick){S.sick=null;S.missStreak=0;sayOverride='Ой, сразу полегчало! Спасибо, что вылечила меня.';return}
    S.pantry[k]=stock(k)+1;
    sayOverride=k==='pill'?'Лекарство в запасах. Пригодится, если я заболею.':`${it.name} в запасах. Покормишь меня, когда захочешь.`;
  }
  function feedWith(k){
    if(!stock(k))return;S.pantry[k]--;
    if(k==='pill'){S.sick=null;S.missStreak=0;sayOverride='Ой, сразу полегчало! Спасибо, что вылечила меня.'}
    else{S.hunger=Math.min(100,S.hunger+FOOD[k].fill);S.lastFed=now();sayOverride=FOOD[k].say}
    preview=null;careFeedOpen=false;closeCareSafe();if(view!=='home')go('home');else render();
    setTimeout(()=>k==='pill'?owlHeal():owlEat(k),150);
  }
  // the owl flew away or did not recover — offer a new one, on a promise
  let goneShown=null;
  function renderGone(){
    const g=$('gone');g.hidden=!S.gone;if(!S.gone){goneShown=null;return}
    if(goneShown===S.gone)return;goneShown=S.gone;
    const nm=S.owlName?`«${S.owlName}»`:'Сова';
    $('goneTitle').textContent=S.gone==='hungry'?'Сова улетела':'Сова не выздоровела';
    $('goneText').textContent=S.gone==='hungry'?`${nm} три дня ничего не ела и улетела в лес искать еду. Твои дела и списки на месте.`:`${nm} долго болела, а лекарства так и не было. Её больше нет с нами. Твои дела и списки на месте.`;
    $('gonePromise').textContent=S.gone==='hungry'?'Обещаю кормить новую сову каждый день':'Обещаю заботиться о новой сове и лечить её';
    $('goneOk').checked=false;$('goneBtn').disabled=true;$('goneName').value='';
  }
  $('goneOk').addEventListener('change',e=>{$('goneBtn').disabled=!e.target.checked});
  $('goneForm').addEventListener('submit',e=>{e.preventDefault();if(!$('goneOk').checked)return;
    const v=$('goneName').value.trim();S.owlName=v?v.slice(0,24):null;
    Object.assign(S,{gone:null,sick:null,scarf:false,hunger:100,lastFed:now(),streak:0,missStreak:0});
    preview=null;view='home';sayOverride=(S.owlName?`Привет! Я ${S.owlName}.`:'Привет! Я новая сова.')+' Буду жить здесь, рядом с тобой.';render();setTimeout(cheer,300)});

  // ---------- goals: a pot on the windowsill for a goal, a star in the sky for every goal reached ----------
  // Plants for the sill. Sold: Sofia's favourite fruits (mandarin, avocado, mango — all grow from a seed or a pit at home),
  // and two «prickly» seeds for hard goals, the ones you do not want to start (eat the frog): cactus and lemon.
  // Geranium and amaryllis are no longer sold, but goals planted with them keep growing.
  const PLANTS={mandarin:'Мандарин',avocado:'Авокадо',mango:'Манго',cactus:'Кактус',lemon:'Лимон',geranium:'Герань',amaryllis:'Амариллис'};
  const SEEDS={mandarin:{name:'Косточка мандарина',kind:'Деревце с оранжевыми мандаринами',price:10},
    avocado:{name:'Косточка авокадо',kind:'Деревце с крупными листьями и плодами авокадо',price:10},
    mango:{name:'Косточка манго',kind:'Деревце с длинными листьями и сладкими манго',price:10},
    cactus:{name:'Семена кактуса',kind:'Для колючей цели, за которую не хочется браться',price:15,hard:true},
    lemon:{name:'Косточка лимона',kind:'Для кислой цели: трудной, но полезной',price:15,hard:true}};
  const HARD_BONUS=10; // a star from a hard goal brings Mars's extra leaves
  const SEED_PRICE=10,POTS=3; // SEED_PRICE — the cheapest seed, for the owl's words
  const seedPrice=k=>(SEEDS[k]&&SEEDS[k].price)||SEED_PRICE;
  const BLOOM={geranium:'герань расцвела',cactus:'кактус зацвёл',lemon:'лимоны созрели',amaryllis:'амариллис расцвёл',mandarin:'мандарины созрели',avocado:'авокадо созрели',mango:'манго созрели'};
  const STAGE=['Только посажено','Росток','Подрастает','Набирает силу','Все дела сделаны!'];
  const STAR_D='M0.0 -9.0 L2.2 -3.1 L8.6 -2.8 L3.6 1.2 L5.3 7.3 L0.0 3.8 L-5.3 7.3 L-3.6 1.2 L-8.6 -2.8 L-2.2 -3.1Z';
  const WIN_STARS=[[130,72],[230,62],[156,44],[112,112],[250,112],[204,92],[142,104],[224,134]];
  /* A goal is a group of real tasks (each may have its own steps), with a deadline.
     Tasks join a goal through x.goal. Up to three goals grow on the windowsill (they need a seed);
     the rest wait for a place. A plant wilts when the goal falls behind, but never dies. */
  const activeGoals=()=>S.goals.filter(g=>!g.doneAt);
  const sillGoals=()=>activeGoals().filter(g=>g.plant).slice(0,POTS);
  const waitingGoals=()=>activeGoals().filter(g=>!g.plant);
  const goalTasks=g=>S.tasks.filter(x=>x.goal===g.id);
  const short=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
  const seedKinds=()=>Object.keys(SEEDS).filter(k=>stock('seed_'+k));
  // a plant grows from done tasks only: steps would fill its five stages too fast (Илья, 17 ноября)
  const goalSteps=g=>goalTasks(g).filter(x=>!legacyRepeat(x));
  function goalProg(g){const ts=goalSteps(g);return ts.length?ts.reduce((n,x)=>n+amount(x),0)/ts.length:0}
  const goalDone=g=>{const ts=goalSteps(g);return ts.length>0&&ts.every(stepDone)};
  function stageOf(g){
    if(goalDone(g))return 4;
    const p=goalProg(g);
    if(goalSteps(g).some(counted))return Math.min(3,Math.floor(4*p));
    return p<=0?0:1+Math.min(2,Math.floor(3*p))
  }
  // 0 — fine, 1 — droops (a task is overdue or the goal is behind its pace), 2 — wilts (badly behind or past the deadline)
  function wiltOf(g){
    if(!g||g.doneAt||!g.plant||potDemo||goalDone(g)||S.pause)return 0;const t=now(),ts=goalSteps(g);
    const late=ts.filter(x=>!stepDone(x)&&!repeatPaused(x)&&x.due&&dayDiff(x.due,t)<0),worst=late.reduce((m,x)=>Math.max(m,-dayDiff(x.due,t)),0);
    let behind=0;if(g.due){const total=keyToTime(g.due)-g.created,el=t-g.created;if(total>0)behind=Math.min(1,el/total)-goalProg(g)}
    if((g.due&&dayDiff(g.due,t)<0)||behind>.5||worst>=3)return 2;
    return late.length||behind>.25?1:0;
  }
  const wiltWord=(g,l)=>l===2?'чахнет':g.plant==='geranium'?'подвяла':g.plant==='avocado'||g.plant==='mango'?'подвяло':'подвял';
  const lateTask=g=>goalTasks(g).filter(x=>!x.done&&!x.repeat&&x.due&&dayDiff(x.due,now())<0).sort((a,b)=>a.due.localeCompare(b.due))[0]||goalTasks(g).find(x=>!x.done&&!x.repeat);
  const fmtDay=k=>new Date(keyToTime(k)).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
  const dueLeft=k=>{const d=dayDiff(k,now());return d<0?'срок прошёл':d===0?'срок сегодня':d<14?'осталось '+cnt(d,'день','дня','дней'):'осталось '+cnt(Math.round(d/7),'неделя','недели','недель')};
  // a plant at one of five stages; the origin is the middle of the soil, up is negative
  function plantSVG(k,s,singleFruit=false){
    const G='#6FA35A',GD='#4F8443';
    const leaf=(x,y,r,rot,c)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r*0.5).toFixed(1)}" fill="${c||G}" transform="rotate(${rot} ${x} ${y})"/>`;
    if(s===0)return k==='amaryllis'?`<path d="M-9 1 Q-9 -10 0 -11 Q9 -10 9 1Z" fill="#B98A5E"/><path d="M0 -10 q-2 -6 0 -9 q2 3 0 9Z" fill="${G}"/>`
      :`<path d="M-11 1 Q0 -7 11 1Z" fill="#6B4A33"/><path d="M0 -4 v-6" stroke="${GD}" stroke-width="2" stroke-linecap="round"/><ellipse cx="2.5" cy="-10.5" rx="3.2" ry="1.9" fill="${G}"/>`;
    if(k==='cactus'){
      const h=[0,9,20,28,28][s],w=[0,7,11,13,13][s];
      let o=`<ellipse cx="0" cy="${-h}" rx="${w}" ry="${h}" fill="#6E9F6B"/><path d="M0 ${-2*h+3} V-2 M${-w*0.5} ${-2*h+7} Q${-w*0.62} ${-h} ${-w*0.5} -3 M${w*0.5} ${-2*h+7} Q${w*0.62} ${-h} ${w*0.5} -3" stroke="#4F7F52" stroke-width="1.3" fill="none"/>`;
      o+=`<g fill="#F4EBD5">${[...Array(s+2)].map((_,i)=>{const y=-3-i*(2*h-8)/(s+1);return `<circle cx="${-w*0.78}" cy="${y.toFixed(1)}" r="1.1"/><circle cx="${w*0.78}" cy="${(y-2).toFixed(1)}" r="1.1"/>`}).join('')}</g>`;
      if(s>=3)o=`<path d="M11 -22 q13 0 12 -15" stroke="#6E9F6B" stroke-width="11" fill="none" stroke-linecap="round"/>`+o;
      if(s===3)o+=`<ellipse cx="0" cy="-58" rx="3.6" ry="5" fill="#E889A8"/><ellipse cx="23" cy="-41" rx="2.6" ry="3.6" fill="#E889A8"/>`;
      if(s===4){const fl=(x,y,r)=>`<g transform="translate(${x} ${y})">${[...Array(7)].map((_,i)=>`<ellipse cx="0" cy="${-r*0.62}" rx="${r*0.34}" ry="${r*0.62}" fill="#EE7FA6" transform="rotate(${i*51.4})"/>`).join('')}<circle r="${r*0.3}" fill="#F7D35A"/></g>`;o+=fl(0,-61,11)+fl(24,-43,7)}
      return o}
    if(s===1)return `<path d="M0 0 V-12" stroke="${GD}" stroke-width="2.4" stroke-linecap="round"/>${leaf(-5,-13,5.5,-30)}${leaf(5,-13,5.5,30)}`;
    if(k==='geranium'){
      const top=[0,0,34,46,48][s],r=s===2?9:10.5;
      const st=[[-13,-top*0.7],[1,-top],[14,-top*0.62]],lf=(x,y)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${G}"/><circle cx="${x}" cy="${y}" r="${(r*0.5).toFixed(1)}" fill="none" stroke="${GD}" stroke-width="1.6" opacity=".7"/>`;
      let o=st.map(([x,y])=>`<path d="M0 0 Q${x*0.3} ${y*0.6} ${x} ${y}" stroke="${GD}" stroke-width="2.6" fill="none"/>`).join('')+lf(-13,-top*0.7)+lf(14,-top*0.62)+lf(1,-top);
      if(s>=3)o+=lf(-6,-top*0.36)+lf(8,-top*0.3);
      const heads=[[-9,-top-22],[11,-top-14],[1,-top-34]];
      if(s===3)o+=heads.slice(0,2).map(([x,y])=>`<path d="M${x*0.4} ${-top+4} L${x} ${y+12}" stroke="${GD}" stroke-width="1.8"/><g fill="#C96A5A"><circle cx="${x-2.5}" cy="${y+10}" r="2.6"/><circle cx="${x+2.5}" cy="${y+10}" r="2.6"/><circle cx="${x}" cy="${y+6.5}" r="2.6"/></g>`).join('');
      if(s===4)o+=heads.map(([x,y])=>`<path d="M${x*0.4} ${-top+4} L${x} ${y+6}" stroke="${GD}" stroke-width="1.8"/><g transform="translate(${x} ${y})">${[...Array(6)].map((_,i)=>`<circle cx="${(6.5*Math.cos(i*1.047)).toFixed(1)}" cy="${(6.5*Math.sin(i*1.047)).toFixed(1)}" r="4.6" fill="${i%2?'#D9463E':'#E8655A'}"/>`).join('')}<circle r="4.6" fill="#EE7B6C"/></g>`).join('');
      return o}
    if(k==='avocado'){
      const h=[0,0,28,44,52][s],L=(x,y,rot,r)=>`<ellipse cx="${x}" cy="${y}" rx="${r||12}" ry="${((r||12)*.42).toFixed(1)}" fill="${G}" transform="rotate(${rot} ${x} ${y})"/><path d="M${x} ${y} l${(Math.cos(rot*Math.PI/180)*(r||12)*.8).toFixed(1)} ${(Math.sin(rot*Math.PI/180)*(r||12)*.8).toFixed(1)}" stroke="${GD}" stroke-width=".9"/>`;
      let o=`<ellipse cx="0" cy="-2" rx="6" ry="5" fill="#7A4E2E"/><path d="M0 -3 Q1.500 ${-h*0.5} 0 ${-h}" stroke="#6E8A4A" stroke-width="${s===2?2.400:3.200}" fill="none" stroke-linecap="round"/>`;
      if(s===2)return o+L(-9,-h+4,-150,11)+L(9,-h+2,-30,11)+L(0,-h-6,-90,8);
      o+=L(-11,-h*0.55,-160)+L(11,-h*0.6,-20)+L(-11,-h+2,-145,13)+L(11,-h,-35,13)+L(-4,-h-9,-110,11)+L(5,-h-10,-70,11);
      if(s===4&&!singleFruit)o+=[[-12,-h*0.55+8],[12,-h*0.6+9]].map(([x,y])=>`<path d="M${x} ${y-6} v3" stroke="${GD}" stroke-width="1.200"/><path d="M${x} ${y-3} c-4 0 -6 5 -6 9 a6 6 0 0 0 12 0 c0 -4 -2 -9 -6 -9Z" fill="#3F6B2E"/><ellipse cx="${x-2}" cy="${y+3}" rx="1.600" ry="2.600" fill="#6E9A4E"/>`).join('');
      return o}
    if(k==='mango'){
      const h=[0,0,26,42,50][s],R='#B5533C',L=(x,y,rot,c,r)=>`<ellipse cx="${x}" cy="${y}" rx="${r||13}" ry="${((r||13)*.26).toFixed(1)}" fill="${c||GD}" transform="rotate(${rot} ${x} ${y})"/>`;
      let o=`<path d="M0 0 Q-1.500 ${-h*0.5} 0 ${-h}" stroke="#7A5A3E" stroke-width="${s===2?2.600:3.800}" fill="none" stroke-linecap="round"/>`;
      if(s===2)return o+L(-8,-h+2,-150,R,10)+L(8,-h+1,-30,R,10)+L(-3,-h-6,-105,'#C9744E',8)+L(4,-h-6,-75,'#C9744E',8);
      o+=L(-12,-h+4,-165)+L(12,-h+3,-15)+L(-10,-h-4,-140)+L(10,-h-5,-40)+L(-4,-h-10,-110,G)+L(5,-h-10,-70,G)+L(-12,-h*0.55,-160,G,11)+L(12,-h*0.58,-20,G,11);
      if(s===3)o+=L(0,-h-14,-90,R,8);
      if(s===4&&!singleFruit)o+=`<defs><radialGradient id="mgB" cx=".72" cy=".18" r=".95"><stop offset="0" stop-color="#E4553A"/><stop offset=".4" stop-color="#F0913A"/><stop offset=".72" stop-color="#F6BF46"/><stop offset="1" stop-color="#B9C255"/></radialGradient></defs>`+[[-10,-h+13,-12],[11,-h+15,10]].map(([x,y,r])=>`<g transform="rotate(${r} ${x} ${y})"><path d="M${x} ${y-14} V${y-7}" stroke="#7A5A3E" stroke-width="1.100"/><path d="M${x} ${y-8} c4.500 0 6.500 4 6 9 c-.500 5 -3.500 7.500 -6.500 7.500 c-3.500 0 -5.500 -3 -5 -8 c.400 -4.500 2 -8.500 5.500 -8.500Z" fill="url(#mgB)"/><ellipse cx="${x-2}" cy="${y-2}" rx="1.200" ry="2.400" fill="#FFE7A0" opacity=".8"/></g>`).join('');
      return o}
    if(k==='lemon'||k==='mandarin'){
      const md=k==='mandarin',LG=md?'#4A7A3A':G,LD=md?'#3A6330':GD;
      const h=[0,0,30,46,52][s],cr=[0,0,0,17,21][s];
      let o=`<path d="M0 0 Q2 ${-h*0.5} 0 ${-h}" stroke="#7A5A3E" stroke-width="${s===2?3:4.2}" fill="none" stroke-linecap="round"/>`;
      if(s===2)return o+leaf(-8,-14,7,-25,GD)+leaf(8,-20,7,25,GD)+leaf(-7,-27,7,-35,G)+leaf(6,-33,7,35,G)+leaf(0,-36,6,-90,G);
      o+=`<circle cx="${-cr*0.55}" cy="${-h-cr*0.35}" r="${cr*0.72}" fill="${LD}"/><circle cx="${cr*0.6}" cy="${-h-cr*0.3}" r="${cr*0.7}" fill="${LD}"/><circle cx="0" cy="${-h-cr*0.75}" r="${cr}" fill="${LG}"/>`;
      if(s===3)o+=[[-9,-h-8],[8,-h-18],[1,-h-4],[-3,-h-24],[12,-h-4]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.6" fill="#FFFDF5"/><circle cx="${x}" cy="${y}" r="1" fill="#F2CE3A"/>`).join('');
      if(s===4&&!singleFruit)o+=[[-13,-h-4],[10,-h-22],[2,-h-2],[-5,-h-27],[16,-h-5]].map(([x,y])=>md?`<circle cx="${x}" cy="${y}" r="5.400" fill="#F08A24"/><ellipse cx="${x-1.600}" cy="${y-1.800}" rx="1.600" ry="1.200" fill="#FFC27A"/><circle cx="${x}" cy="${y-5}" r=".9" fill="${LD}"/>`:`<path d="M${x} ${y-8} q1.400 1 1.300 1.800 c3 1.200 4 3.500 4 6.200 s-1 5 -4 6.200 q.100 .800 -1.300 1.800 q-1.400 -1 -1.300 -1.800 c-3 -1.200 -4 -3.500 -4 -6.200 s1 -5 4 -6.200 q-.100 -.800 1.300 -1.800Z" fill="#F4D23C"/><ellipse cx="${x-1.600}" cy="${y-2}" rx="1.400" ry="2.600" fill="#FCEB94"/>`).join('');
      return o}
    // amaryllis
    const strap=(x,y,bend)=>`<path d="M0 0 Q${bend} ${y*0.55} ${x} ${y}" stroke="${G}" stroke-width="6.5" fill="none" stroke-linecap="round"/>`;
    let o=`<path d="M-8 1 Q-8 -8 0 -9 Q8 -8 8 1Z" fill="#B98A5E"/>`;
    if(s===2)return o+strap(-19,-38,-2)+strap(20,-34,3)+strap(3,-46,-3);
    o+=strap(-23,-40,-3)+strap(24,-36,4)+`<path d="M0 -6 V${s===3?-66:-70}" stroke="${GD}" stroke-width="5" stroke-linecap="round"/>`;
    if(s===3)return o+`<path d="M0 -62 q-7 -10 0 -24 q7 14 0 24Z" fill="#C9584A"/><path d="M0 -62 q-3 -6 -5 -8 M0 -62 q3 -6 5 -8" stroke="${GD}" stroke-width="2" fill="none"/>`;
    const fl=(x,y,rot)=>`<g transform="translate(${x} ${y}) rotate(${rot})">${[...Array(6)].map((_,i)=>`<path d="M0 0 Q-6.5 -9 0 -17 Q6.5 -9 0 0Z" fill="${i%2?'#C8322F':'#DE4A40'}" transform="rotate(${i*60})"/>`).join('')}<circle r="3.2" fill="#F7D35A"/></g>`;
    return o+fl(-13,-76,-20)+fl(13,-76,20)+fl(0,-90,0);
  }
  // the goal list shows the fruit (or flower) a goal grows toward: a tasty reason to open it
  const FRUIT_BG={mandarin:'#FCE3C6',lemon:'#FBF0B8',mango:'#FDE2C4',avocado:'#E2EDC8',cactus:'#FADDE6',geranium:'#E4EED8',amaryllis:'#F9D9D3'};
  function fruitSVG(k){
    const lf=(x,y,rot)=>`<path d="M${x} ${y} c3 -6 9 -8 14 -7 c-2 5 -8 8 -14 7Z" fill="#5E9150" transform="rotate(${rot} ${x} ${y})"/><path d="M${x} ${y} l11 -5.500" stroke="#43703A" stroke-width=".9" transform="rotate(${rot} ${x} ${y})"/>`;
    if(k==='mandarin')return `<circle cx="0" cy="3" r="13" fill="#F28A24"/><circle cx="0" cy="3" r="13" fill="none" stroke="#D96E14" stroke-width="1"/><ellipse cx="-5" cy="-2" rx="4" ry="2.600" fill="#FFC27A" transform="rotate(-30 -5 -2)"/><g fill="#E0791A">${[[4,6],[7,1],[-2,10],[5,11],[-7,6]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".7"/>`).join('')}</g><circle cx="0" cy="-10" r="1.600" fill="#6B4A2E"/>${lf(0,-10,-10)}`;
    if(k==='lemon')return `<g transform="rotate(-28 -3 -2)"><ellipse cx="-3" cy="-2" rx="12.500" ry="9.500" fill="#F4D23C"/><ellipse cx="-16" cy="-2" rx="2.400" ry="2" fill="#F4D23C"/><ellipse cx="10" cy="-2" rx="2.400" ry="2" fill="#F4D23C"/><ellipse cx="-6" cy="-6" rx="5" ry="2" fill="#FCEB94"/></g><g transform="translate(9 9)"><circle r="8.500" fill="#E9BE2A"/><circle r="7.300" fill="#FBF3C4"/><circle r="6.300" fill="#F7DE5C"/><g stroke="#FBF3C4" stroke-width="1">${[...Array(8)].map((_,i)=>`<path d="M0 0 L${(6.300*Math.cos(i*.785)).toFixed(1)} ${(6.300*Math.sin(i*.785)).toFixed(1)}"/>`).join('')}</g><circle r="1.200" fill="#FBF3C4"/></g>${lf(-4,-11,-40)}`;
    if(k==='mango')return `<defs><radialGradient id="mgB" cx=".72" cy=".18" r=".95"><stop offset="0" stop-color="#E4553A"/><stop offset=".4" stop-color="#F0913A"/><stop offset=".72" stop-color="#F6BF46"/><stop offset="1" stop-color="#B9C255"/></radialGradient></defs><path d="M-1 -12 c9 0 14 7 13 16 c-1 9 -7 13 -13 13 c-7 0 -11 -6 -10 -14 c1 -9 4 -15 10 -15Z" fill="url(#mgB)"/><ellipse cx="-4" cy="-3" rx="2.200" ry="4.500" fill="#FFE7A0" opacity=".8" transform="rotate(15 -4 -3)"/><path d="M-1 -12 v-3" stroke="#6B4A2E" stroke-width="1.600" stroke-linecap="round"/>${lf(-1,-14,-20)}`;
    if(k==='avocado')return `<path d="M0 -14 c5 0 7 6 8 10 c3 3 6 7 6 11 c0 7 -6 11 -14 11 s-14 -4 -14 -11 c0 -4 3 -8 6 -11 c1 -4 3 -10 8 -10Z" fill="#3F6B2E"/><path d="M0 -11.500 c3.500 0 5 5 6 8.500 c2.500 2.500 5.500 6 5.500 9.500 c0 5.500 -5 9 -11.500 9 s-11.500 -3.500 -11.500 -9 c0 -3.500 3 -7 5.500 -9.500 c1 -3.500 2.500 -8.500 6 -8.500Z" fill="#DDE7A0"/><path d="M0 -8 c2.500 0 3.500 4 4.500 7 c2 2 4.500 5 4.500 8 c0 4 -4 7 -9 7 s-9 -3 -9 -7 c0 -3 2.500 -6 4.500 -8 c1 -3 2 -7 4.500 -7Z" fill="#C3D77A"/><circle cx="0" cy="7" r="6" fill="#8A5530"/><ellipse cx="-2" cy="5" rx="1.800" ry="1.200" fill="#B07A50"/>`;
    // geranium: a cap of small five-petal florets above a round scalloped leaf (v32: no longer a red copy of the cactus flower)
    if(k==='geranium'){const fl=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">${[...Array(5)].map((_,i)=>`<circle cx="0" cy="-3.200" r="3" fill="${i%2?'#E3504A':'#F0675C'}" transform="rotate(${i*72})"/>`).join('')}<circle r="1.500" fill="#FBE3A0"/></g>`;
      return `<path d="M0 6 C-5 2 -13 4 -14 10 C-15 16 -9 20 -4 18 C-2 21 2 21 4 18 C9 20 15 16 14 10 C13 4 5 2 0 6Z" fill="#5E9150"/><path d="M0 7 C-4 5 -10 7 -10 11 C-10 15 -6 17 -2 15 Q0 17 2 15 C6 17 10 15 10 11 C10 7 4 5 0 7Z" fill="none" stroke="#8DB872" stroke-width="1.300"/><path d="M0 6 V-4" stroke="#4E7D42" stroke-width="1.600"/>${fl(-6,-8,1)}${fl(6,-8,1)}${fl(0,-13,1.05)}${fl(-1,-4,.95)}${fl(8,-14,.8)}${fl(-8,-15,.8)}`}
    // amaryllis: one big six-pointed trumpet flower on a thick stem
    if(k==='amaryllis')return `<path d="M3 21 Q2 10 -1 2" stroke="#5E9150" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M5 21 q8 -10 12 -14 q-4 9 -9 14Z" fill="#6E9F6B"/><g transform="translate(-2 -4) rotate(-15)">${[...Array(6)].map((_,i)=>`<path d="M0 0 C-4 -5 -3 -13 0 -16 C3 -13 4 -5 0 0Z" fill="${i%2?'#B8242C':'#D33A3A'}" transform="rotate(${i*60})"/>`).join('')}${[...Array(6)].map((_,i)=>`<path d="M0 -2 L0 -10" stroke="#F6C9C2" stroke-width=".9" stroke-linecap="round" transform="rotate(${i*60+30})"/>`).join('')}<circle r="3.300" fill="#7FA35A"/><g fill="#F4D23C">${[...Array(5)].map((_,i)=>`<circle cx="${(6*Math.cos(i*1.26)).toFixed(1)}" cy="${(6*Math.sin(i*1.26)).toFixed(1)}" r="1"/>`).join('')}</g></g>`;
    const pet=['#EE7FA6','#F59BBB'];
    return `${k==='cactus'?'<path d="M-9 18 q0 -12 9 -12 q9 0 9 12Z" fill="#6E9F6B"/><g fill="#F4EBD5"><circle cx="-5" cy="13" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="0" cy="16" r="1"/></g>':lf(-2,14,-60)}<g transform="translate(0 -2)">${[...Array(8)].map((_,i)=>`<ellipse cx="0" cy="-7.500" rx="4" ry="7.500" fill="${pet[i%2]}" transform="rotate(${i*45})"/>`).join('')}<circle r="4" fill="#F7D35A"/><g fill="#E8A92E"><circle cx="-1.500" cy="-1" r=".8"/><circle cx="1.500" cy=".5" r=".8"/><circle cx="0" cy="1.800" r=".8"/></g></g>`;
  }
  const starsSVG=(pos,glow)=>skyGoals().map((g,i)=>{const p=pos[i];
    return `<g class="goal-star" data-act="star" data-id="${g.id}" role="button" aria-label="Достигнутая цель: ${esc(g.title)}" transform="translate(${p[0]} ${p[1]})"><circle class="sglow" r="18" fill="url(#${glow})"/><path d="${STAR_D}" fill="#FFE29A" stroke="#F0B43C" stroke-width="1.2"/></g>`}).join('');
  // the windowsill: a pot per goal, up to three; a pot appears when a goal is planted (through «+» → «Цель»)
  function renderWindow(){
    const act=potDemo?Object.keys(SEEDS).map(k=>({id:'',title:PLANTS[k],plant:k,demo:true})):sillGoals();
    const slots=act,n=slots.length,xs=n===1?[140]:n===2?[122,238]:n===3?[98,180,262]:n===4?[88,150,212,274]:n===5?[66,123,180,237,294]:[],sc=n===1?1.15:n===2?1:n===3?.86:n===4?.8:.68,tw=n===3?90:n===4?66:n===5?56:104; // a single pot stands left of the window bar, so stems do not merge with it
    $('pots').innerHTML=xs.map((cx,i)=>{const g=slots[i],st=g?(g.demo?4:stageOf(g)):0,wl=g&&!g.demo?wiltOf(g):0,have=seedKinds().length;
      return `<g class="pot" data-act="${g?'goal':'plant'}"${g?` data-id="${g.id}"`:''} role="button" aria-label="${g?'Цель: '+esc(g.title)+'. '+PLANTS[g.plant]+', '+(wl?wiltWord(g,wl):STAGE[st].toLowerCase()):'Пустой горшок: посадить цель'}" transform="translate(${cx} 227) scale(${sc})">
        <rect x="-46" y="-150" width="92" height="192" fill="transparent"/>
        <ellipse cx="0" cy="1" rx="30" ry="4" fill="#000" opacity=".16"/>
        <path d="M-21 -34 L-17 -2 Q0 3 17 -2 L21 -34Z" fill="#BF6F4D"/><path d="M-21 -34 L-17 -2 Q-12 0 -8 .6 L-11 -34Z" fill="#fff" opacity=".12"/>
        <rect x="-25" y="-43" width="50" height="11" rx="3.5" fill="#CF8160"/><ellipse cx="0" cy="-42" rx="21" ry="3.2" fill="#4E3626"/>
        ${g?`<g transform="translate(0 -42) scale(1.13)"><g class="wilt${wl}"${wl?` filter="url(#wilt${wl})" transform="rotate(${wl===1?5:9}) skewX(${wl===1?-5:-10})"`:''}>${plantSVG(g.plant,st,!g.demo)}</g></g>${wl===2?'<g fill="#B08A4E" opacity=".9"><ellipse cx="-30" cy="-1" rx="5" ry="2.200" transform="rotate(-18 -30 -1)"/><ellipse cx="31" cy="0" rx="4.500" ry="2" transform="rotate(22 31 0)"/></g>':''}${wl?'<g class="droop"><circle cx="-36" cy="-58" r="10" fill="#E9F1F5" stroke="#7FA4B8"/><path d="M-36 -64 q-5 6 -5 8 a5 5 0 0 0 10 0 q0 -2 -5 -8Z" fill="#7FA4B8"/></g>':''}`:''}
        <g transform="translate(0 30)"><rect x="${-tw/2}" y="-10" width="${tw}" height="20" rx="5" fill="#FFFBF2" stroke="#C49A6C"/><text x="0" y="5" text-anchor="middle" font-family="Caveat,cursive" font-weight="700" font-size="14" fill="#5A4130"${(g?g.title.length:14)>(n===3?10:n===4?7:13)?` textLength="${tw-10}" lengthAdjust="spacingAndGlyphs"`:''}>${g?esc(short(g.title,n===3?14:17)):have?'+ Посадить цель':'Нужно семечко'}</text></g>
        ${st===4?'<g class="ripe"><circle cx="40" cy="-58" r="10" fill="#FFE29A" stroke="#F5C24A"/><text x="40" y="-53.5" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="13" fill="#7A4E2A">!</text></g>':''}
      </g>${st===4&&g&&!g.demo&&FRUITS.includes(g.plant)?fruitOnBranch(g,cx,sc,i):''}`}).join('');
    $('winStars').innerHTML=starsSVG(WIN_STARS,'starR');
    renderGoalsSec();
  }
  // under the window: every goal — growing on the sill, waiting for a place, reached
  function renderGoalsSec(){
    renderFruit();
    const t=now(),gs=activeGoals(),stars=S.goals.filter(g=>g.doneAt).length;
    const row=g=>{const ts=goalSteps(g),d=ts.filter(stepDone).length,wl=wiltOf(g),st=stageOf(g);
      return `<li><button class="grow" type="button" data-act="goal" data-id="${g.id}"><svg class="gi${g.plant?'':' gseed'}" viewBox="-22 -22 44 44" aria-hidden="true"${g.plant?` style="background:${FRUIT_BG[g.plant]||'var(--paper)'}"`:''}>${g.plant?`<g${wl?` filter="url(#wilt${wl})"`:''}>${fruitSVG(g.plant)}</g>`:'<use href="#f-seed" x="-17" y="-17" width="34" height="34"/>'}</svg>
        <span class="gt"><b>${esc(g.title)}</b><small>${d} из ${cnt(ts.length,'дела','дел','дел')} · ${g.due?(dayDiff(g.due,t)<0?'срок прошёл':'до '+fmtDay(g.due)):''}</small>${!g.plant?`<small class="gw">${sillGoals().length>=POTS?'Ждёт места на подоконнике':'Ждёт семечка'}</small>`:wl?`<small class="gw">${wl===2?'Растение чахнет':'Растение подвяло'}</small>`:''}</span>${ic('i-chev','chev')}</button></li>`};
    $('goalsList').innerHTML=gs.length?gs.map(row).join(''):'<li class="empty">Целей пока нет. Цель — несколько дел к одному сроку, ради чего-то большого.</li>';
    $('chooseStars').hidden=!stars;
    $('goalsStars').textContent=stars?`На небе ${skyGoals().length} из ${stars}`:'';
  }
  // a new goal starts from «+» → «Цель»: a seed is needed first, and it costs feathers; what was typed becomes the goal's name
  let goalPre=null,potDemo=false; // potDemo: the demo panel shows every plant in bloom
  function startPlant(title,taskIds){goalPre={title:title||null,tasks:taskIds||[]};openTalk('goal')}
  // plant a goal that waits: a seed and a free place on the sill are needed
  // a goal taken off the sill loses its plant: to come back it needs a new seed (Ilya, 17 Nov).
  // On a full sill a goal can take the place of another one (swap); that one's plant is gone too.
  function plantGoal(g,kind,swapWith){
    const sw=swapWith&&S.goals.find(y=>y.id===swapWith);
    if(sillGoals().length>=POTS&&!sw){sayOverride='На подоконнике уже три цели. Выбери, вместо какой.';return false}
    const ks=seedKinds();kind=kind||(ks.length===1?ks[0]:null);if(!kind||!stock('seed_'+kind))return false;S.pantry['seed_'+kind]=Math.max(0,stock('seed_'+kind)-1);
    if(sw)unpot(sw);
    g.plant=kind;g.planted=now();return true;
  }
  function unpot(g){g.plant=null;delete g.plantOff;delete g.planted}
  const canPlant=g=>seedKinds().length>0;
  // the room has three screens side by side: Mars's shop, the owl, the window; a swipe moves between them.
  // pane: 0 — the owl (home), 1 — the window, 2 — the shop; on screen the order is shop · owl · window
  let pane=0,paneEnter=false;const PANE_ORDER=[2,0,1],panePos=i=>PANE_ORDER.indexOf(i);
  // what lives under the room depends on the screen: today's tasks, or the goods under Mars
  function paneUI(){
    const shop=pane===2&&view==='home';
    const win=view==='home'&&(pane===1||!!(pane===0&&window.SovaHome?.atWindow));
    $('shopSec').hidden=!shop;$('goalsSec').hidden=!win;$('todaySec').hidden=shop||win;
    $('say').hidden=shop;$('marsSay').hidden=!shop;$('owlName').textContent=shop?'Марс':owlAway()?'Комната':(S.owlName||'Сова');
    if(shop){renderShop();$('scene').dataset.marsSleep=marsAsleep()?'1':'0';if(paneEnter&&sessionStorage.marsVisited)marsMaybeAway();if(paneEnter)sessionStorage.marsVisited="1";if(marsAway){$('owlName').textContent='Лавка';$('marsSay').textContent='В лавке никого. На прилавке звонок.'}else{if(!marsSay)marsSay=marsHello();$('marsSay').textContent=marsSay}}
    else{marsSay=null;if(pane===0&&sayOverride&&!tourOn){$('say').textContent=sayOverride;sayOverride=null}}
    syncHomeRoom();
    paneEnter=false;
  }
  function setDots(){document.querySelectorAll('.rdot').forEach(d=>{const on=+d.dataset.pane===(pane===0&&window.SovaHome?.atWindow?1:pane);d.classList.toggle('on',on);on?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current')});const gt=$('goalsThing');if(gt){view==='home'&&pane===1?gt.setAttribute('aria-current','page'):gt.removeAttribute('aria-current')}}
  let paneLock=0;
  function showPane(i,smooth){const p=$('pager'),was=pane;pane=i;if(was!==i&&i===2)paneEnter=true;paneLock=Date.now()+700;setDots();if(i)closeCareSafe();if(was!==i||i===2)paneUI();if(!i&&was!==i)setTimeout(faceCheck,500);
    p.scrollTo({left:panePos(i)*p.clientWidth,behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'auto'})}
  // follow the swipe at once; while showPane() is scrolling by itself, wait until the room has settled
  let paneT;
  function paneSync(){const p=$('pager');if(!p.clientWidth||view!=='home')return;const i=PANE_ORDER[Math.round(p.scrollLeft/p.clientWidth)];if(i!==undefined&&i!==pane){if(i===2)paneEnter=true;pane=i;setDots();if(i)closeCareSafe();paneUI();if(!i)faceCheck()}}
  $('pager').addEventListener('scroll',()=>{if(Date.now()>paneLock)paneSync();clearTimeout(paneT);paneT=setTimeout(paneSync,160)},{passive:true});
  $('roomDots').addEventListener('click',e=>{const b=e.target.closest('.rdot');if(!b)return;
    const dest=+b.dataset.pane,room=window.SovaHome;
    if(room?.visitWindow&&!classicRoom&&dest!==2){
      if(pane!==0)showPane(0,true);
      window.SovaHome?.visitWindow?.(dest===1)
    }else{if(room?.atWindow)room.visitWindow(false);showPane(dest,true)}});
  addEventListener('resize',()=>{if(view==='home')showPane(pane)});
  // the next task of a goal on the sill that is not in a plan yet (late ones first)
  const nextGoalStep=()=>sillGoals().map(g=>[g,goalTasks(g).filter(x=>!x.done&&!x.planned&&!x.repeat).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'))[0]]).find(p=>p[1]);
  function stepToToday(g,x){if(!x.repeat)x.planned=planDay()}
  let openGoalId=null,goalDel=null,goalPick=null,goalSeed=false,goalSwap=false,goalDist=false,goalUnpot=false;
  function openGoal(id){
    const g=S.goals.find(x=>x.id===id);if(!g)return closeGoal();if(openGoalId!==id){goalPick=null;goalSeed=false;goalDel=null;goalSwap=false;goalDist=false;goalUnpot=false}openGoalId=id;
    const st=stageOf(g),ts=goalTasks(g).sort((a,b)=>Number(stepDone(a))-Number(stepDone(b))||(a.due||'9').localeCompare(b.due||'9')),d=ts.filter(stepDone).length,wl=wiltOf(g),t=now(),lt=wl?lateTask(g):null;
    const taskRowG=x=>`<li class="gstep ${stepDone(x)?'done':''}"><button class="box" type="button" data-g="done" aria-pressed="${!!x.done}" ${canCheck(x)?'':'disabled'} data-v="${x.id}" aria-label="${x.done?'Вернуть':'Отметить'}: ${esc(x.title)}">${ic('i-check')}</button>
      <div class="goal-task"><button class="gtitle" type="button" data-g="edit" data-v="${x.id}"><span>${esc(x.title)}</span>${x.steps.length&&!x.done?`<small>${x.steps.length?`${ic('i-steps','mi')}${x.steps.filter(y=>y.done).length}/${x.steps.length} `:''}</small>`:''}</button>
        ${counted(x)?`<small class="goal-hits">${hitLabel(x)} · ${repeatLabel(x)}</small>`:legacyRepeat(x)?'<small class="goal-hits">Без лимита · не входит в прогресс</small>':''}
        ${x.done&&!counted(x)?'':`<button class="link task-due"  type="button" data-g="due" data-v="${x.id}" aria-label="Срок дела «${esc(x.title)}»: ${x.due?dueLabel(x.due,t).txt:'не задан'}">${ic('i-flag','mi')}${counted(x)?(finished(x)?'до '+fmtDay(x.due):dayDiff(x.due,t)<0?'Срок прошёл · '+fmtDay(x.due):'до '+fmtDay(x.due)):x.due?dueLabel(x.due,t).txt:'Задать срок'}</button>`}</div>
      ${x.repeat?`<span class="gtag">${finished(x)?'Готово':repeatPaused(x)?'На паузе':x.done?'Сегодня ✓':x.planned===today()?'Сегодня':'По графику'}</span>`:x.done?'':repeatPaused(x)?'<span class="gtag">На паузе</span>':x.planned===planDay()?`<span class="gtag">в плане</span>`:`<button class="gtoday" type="button" data-g="today" data-v="${x.id}">${closed()?'На завтра':'В сегодня'}</button>`}</li>`;
    const pickable=S.tasks.filter(x=>!x.done&&!x.goal);
    const full=sillGoals().length>=POTS;
    const sill=g.plant?(goalUnpot?`<div class="gnote"><span>Убрать «${esc(short(g.title,24))}» с подоконника? Растение не сохранится. Чтобы посадить цель снова, понадобится новое семечко.</span><div class="actions"><button class="secondary" type="button" data-g="unpot">Да, убрать</button><button class="secondary" type="button" data-g="unpotno">Оставить</button></div></div>`:`<p class="gmeta water">Росток растёт, когда ты делаешь дела этой цели.</p>`)
      :!canPlant(g)?`<div class="gnote"><span>${full?'На подоконнике три цели. ':''}Чтобы цель росла на подоконнике, нужно семечко.</span><button class="secondary" type="button" data-g="shop">В лавку</button></div>`
      :goalSeed?`<div class="gnote"><span>Какое семечко посадим?</span><div class="actions">${seedKinds().map(k=>`<button class="secondary" type="button" data-g="seed" data-v="${k}">${PLANTS[k]}</button>`).join('')}</div></div>`
      :goalSwap?`<div class="gnote"><span>Вместо какой цели? Она останется в целях, а её растение уйдёт с подоконника. Посадить её снова можно будет новым семечком.</span><div class="actions">${sillGoals().map(y=>`<button class="secondary" type="button" data-g="swap" data-v="${y.id}">${esc(short(y.title,22))}</button>`).join('')}<button class="secondary" type="button" data-g="swapno">Отмена</button></div></div>`
      :full?`<div class="gnote"><span>На подоконнике уже три цели.</span><button class="primary" type="button" data-g="swapstart">Посадить вместо другой</button></div>`
      :`<button class="primary" type="button" data-g="plant">Посадить на подоконник</button>`;
    const lists=[{id:'inbox',name:'Входящие'},...S.lists];
    const distRow=x=>`<li class="gstep"><span class="gtitle"><span>${esc(x.title)}</span></span><select data-dist="${x.id}" aria-label="Куда перенести «${esc(x.title)}»"><option value="">в цели</option>${lists.map(l=>`<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select></li>`;
    $('goalSheet').innerHTML=`<div class="sheet goal-sheet" role="dialog" aria-modal="true" aria-label="Цель: ${esc(g.title)}">
      <div class="ed-top"><span></span><span class="grab"></span><button class="primary ed-save" type="button" data-g="close">Готово</button></div>
      <div class="goal-head"><svg class="gi${g.plant?'':' gseed'}" viewBox="-22 -22 44 44" aria-hidden="true"${g.plant?` style="background:${FRUIT_BG[g.plant]||'var(--paper)'}"`:''}>${g.plant?`<g${wl?` filter="url(#wilt${wl})"`:''}>${fruitSVG(g.plant)}</g>`:'<use href="#f-seed" x="-17" y="-17" width="34" height="34"/>'}</svg><div><small>${g.plant?PLANTS[g.plant]+' · '+(wl?wiltWord(g,wl):STAGE[st]):'Не на подоконнике'}</small><h2>${esc(g.title)}</h2></div></div>
      <label class="gdue">${ic('i-flag','mi')}<span>Срок: <b>${g.due?fmtDay(g.due):'не задан'}</b>${g.due?` · ${dueLeft(g.due)}`:''}</span><input type="date" id="gDue" value="${g.due||''}" aria-label="Срок цели"></label>
      ${wl&&lt?`<div class="gnote warn"><span>${wl===2?'Растение чахнет':'Растение подвяло'}: «${esc(short(lt.title,40))}» ${lt.due&&dayDiff(lt.due,t)<0?'ждёт с '+fmtDay(lt.due):'ждёт своей очереди'}.</span>${lt.planned===planDay()?'':`<button class="secondary" type="button" data-g="today" data-v="${lt.id}">${closed()?'На завтра':'В сегодня'}</button>`}</div>`:''}
      ${g.why?`<p class="gmeta"><b>Зачем:</b> ${esc(g.why)}</p>`:''}${g.doneWhen?`<p class="gmeta"><b>Как пойму:</b> ${esc(g.doneWhen)}</p>`:''}
      <div class="sec-head"><h3>Дела</h3><span class="count">${d} из ${goalSteps(g).length}</span></div>
      ${ts.some(counted)?`<progress class="goal-meter" max="1" value="${goalProg(g)}" aria-label="Прогресс цели"></progress>`:''}
      ${goalDist?`<p class="gmeta">Куда перенести каждое дело? Перенесённое уходит из цели.</p><ul class="lgroup">${ts.filter(x=>!x.done).map(distRow).join('')}</ul><button class="secondary" type="button" data-g="distno">Готово</button>`:`<ul class="lgroup">${ts.map(taskRowG).join('')}</ul>`}
      ${goalDist?'':goalPick?`<div class="gpick"><p class="gmeta">Какие дела добавить в цель?</p><ul class="lgroup">${pickable.map(x=>`<li><button class="pick" type="button" data-g="${x.repeat?'linkRepeat':'pick'}" data-v="${x.id}" aria-pressed="${goalPick.includes(x.id)}"><span class="box">${ic('i-check')}</span><span>${esc(x.title)}</span><span class="src">${x.repeat?repeatLabel(x):esc(listName(x.list))}</span></button></li>`).join('')}</ul>
        ${goalPick.some(v=>!S.tasks.find(y=>y.id===v)?.due)?'<label class="gdue"><span>Срок для дел без даты</span><input type="date" id="pickDue" required></label>':''}
        <div class="actions"><button class="primary" type="button" data-g="pickdone"  ${goalPick.length?'':'disabled'}>Добавить${goalPick.length?' · '+goalPick.length:''}</button><button class="secondary" type="button" data-g="pickno">Отмена</button></div></div>`
       :`<form id="gAdd"><div class="inline"><input id="gAddIn" placeholder="Новое дело для цели" aria-label="Новое дело цели" autocomplete="off"><button type="submit">Добавить</button></div>
        <label class="gdue">${ic('i-flag','mi')}<span>Срок дела</span><input type="date" id="gAddDue" aria-label="Срок нового дела" required></label>
        <small class="gmeta" id="gDueHelp" role="status">Для дела в цели нужен срок.</small>
        <button class="secondary" type="button" data-g="newRepeat">Добавить повторяющееся дело</button></form>
      <div class="glinks">${pickable.length?'<button class="link" type="button" data-g="pickstart">+ Взять дела из списков</button>':''}${ts.some(x=>!x.done)?'<button class="link" type="button" data-g="dist">Разложить дела по спискам</button>':''}</div>`}
      ${sill}
      ${st===4?'<button class="primary" type="button" data-g="harvest">'+(FRUITS.includes(g.plant)?'Собрать урожай':'Зажечь звезду')+'</button>':'<button class="secondary" type="button" data-g="talk">Поговорить о цели</button><div class="glinks"><button class="link" type="button" data-g="paste">Вставить план</button></div>'}
      ${g.plant&&!goalUnpot?'<button class="link" type="button" data-g="unpotask" style="align-self:flex-start">Убрать с подоконника</button>':''}
      ${goalDel===g.id?`<div class="empty" style="text-align:left;align-items:flex-start">Удалить цель? Её дела останутся в списках.<div class="actions"><button class="secondary" type="button" data-g="del">Да, удалить</button><button class="secondary" type="button" data-g="keep">Оставить</button></div></div>`:'<button class="danger" type="button" data-g="askdel" style="align-self:flex-start">Удалить цель</button>'}
    </div>`;
    sheetShow($('goalSheet'));document.body.style.overflow='hidden';
    if($('gAdd')){
      $('gAddDue').oninvalid=()=>{$('gDueHelp').textContent='Укажи, к какой дате выполнить дело.'};
      $('gAdd').onsubmit=e=>{
        e.preventDefault();const title=$('gAddIn').value.trim(),due=$('gAddDue').value;
        if(!title||!due)return $(!title?'gAddIn':'gAddDue').focus();
        S.tasks.push({...newTask(title),goal:g.id,due,goalDueRequired:true});
        save();openGoal(id);render();setTimeout(()=>$('gAddIn')?.focus(),30)
      };
    }
    $('goalSheet').querySelectorAll('select[data-dist]').forEach(sel=>sel.onchange=()=>{const y=S.tasks.find(z=>z.id===sel.dataset.dist);if(!y||!sel.value)return;y.list=sel.value;delete y.goal;save();openGoal(id);render()});
    $('gDue').onchange=e=>{if(e.target.value){g.due=e.target.value;save();openGoal(id);render()}};
  }
  function closeGoal(){sheetHide($('goalSheet'));document.body.style.overflow='';openGoalId=null;goalDel=null;goalPick=null;goalSeed=false;goalSwap=false;goalDist=false;goalUnpot=false}
  function dropGoal(g){S.tasks.forEach(x=>{if(x.goal===g.id){
    // Removing the pot must not restart a completed series.
    if(finished(x))x.repeat=false;
    delete x.goal;if(x.list==='goals')x.list='inbox'
  }});S.goals=S.goals.filter(x=>x!==g)}
  $('goalSheet').addEventListener('click',e=>{
    if(e.target===$('goalSheet'))return closeGoal();
    if(e.target.closest('[data-g="close"]'))return closeGoal(); // v46: a way out on iPhone — the strip above the sheet hid under the clock
    const b=e.target.closest('[data-g]');if(!b||b.tagName==='LABEL')return;const g=S.goals.find(x=>x.id===openGoalId);if(!g)return;const a=b.dataset.g,x=S.tasks.find(y=>y.id===b.dataset.v);
    if(a==='done'&&x){toggleDone(x,null);return openGoal(g.id)}
    else if(a==='newRepeat'||(a==='linkRepeat'&&x?.repeat&&!x.goal)||((a==='edit'||a==='due')&&x)){
      const scroll=$('goalSheet').querySelector('.sheet').scrollTop;
      const draft=$('gAdd')?{title:$('gAddIn').value,due:$('gAddDue').value}:null;
      closeGoal();
      if(a==='newRepeat')openEditor(null,{title:draft?.title||'',due:draft?.due||null,goal:g.id,list:'goals',repeat:true});
      else openEditor(x.id);
      E.backToGoal={id:g.id,scroll,draft};
      if(a==='newRepeat')E.fromGoal=true;
      if(a==='linkRepeat'){E.linkFromPicker=true;E.pendingGoal=g.id}
      if(a==='due')E.pop='due';
      drawEditor();
      return;
    }
    else if(a==='today'&&x){stepToToday(g,x);sayOverride=closed()?'Добавила это дело на завтра.':'Добавила это дело на сегодня.'}
    else if(a==='pickstart')goalPick=[];else if(a==='pickno')goalPick=null;
    else if(a==='pick'){const v=b.dataset.v;goalPick=goalPick.includes(v)?goalPick.filter(y=>y!==v):goalPick.concat(v)}
    else if(a==='pickdone'){
      const picked=S.tasks.filter(y=>goalPick.includes(y.id)&&!y.goal&&!y.repeat&&!y.done);
      const due=$('pickDue');
      if(picked.some(y=>!y.due)&&!due?.value){due?.reportValidity();return}
      picked.forEach(y=>{y.goal=g.id;y.goalDueRequired=true;if(!y.due)y.due=due.value});goalPick=null
    }
    else if(a==='dist')goalDist=true;else if(a==='distno')goalDist=false;
    else if(a==='swapstart')goalSwap=true;else if(a==='swapno')goalSwap=false;
    else if(a==='swap'){const was=S.goals.find(y=>y.id===b.dataset.v);if(seedKinds().length>1){goalSwap=b.dataset.v;goalSeed=true}
      else if(plantGoal(g,null,b.dataset.v)){closeGoal();sayOverride=`Посадила «${short(g.title,20)}» вместо «${short(was.title,16)}».`;save();render();return showPane(1,true)}}
    else if(a==='unpotask')goalUnpot=true;else if(a==='unpotno')goalUnpot=false;
    else if(a==='unpot'){unpot(g);closeGoal();sayOverride=`Убрала «${short(g.title,24)}» с подоконника. Цель осталась в списке целей.`;save();render();return}
    else if(a==='plant'){if(seedKinds().length>1)goalSeed=true;else if(plantGoal(g)){closeGoal();sayOverride=`Посадила! ${PLANTS[g.plant]} «${short(g.title,24)}» на подоконнике.`;save();render();return showPane(1,true)}}
    else if(a==='seed'){const swId=typeof goalSwap==='string'?goalSwap:null,was=swId&&S.goals.find(z=>z.id===swId);if(plantGoal(g,b.dataset.v,swId)){closeGoal();sayOverride=was?`Посадила ${PLANTS[g.plant].toLowerCase()} «${short(g.title,20)}» вместо «${short(was.title,16)}».`:`Посадила! ${PLANTS[g.plant]} «${short(g.title,24)}» на подоконнике.`;save();render();return showPane(1,true)}}
    else if(a==='shop'){closeGoal();marsSay='Семечко для цели? Прошу, выбирайте, сударыня.';return go('shop')}
    else if(a==='harvest'&&goalDone(g)){closeGoal();return openTalk('harvest',g)}
    else if(a==='talk'){closeGoal();return openTalk('goalcheck',g)}
    else if(a==='coach'){return coachGo(g.id)}
    else if(a==='paste'){closeGoal();planDraft=null;return openPlanSheet()}
    else if(a==='askdel')goalDel=g.id;else if(a==='keep')goalDel=null;
    else if(a==='del'){dropGoal(g);closeGoal();sayOverride='Убрала цель. Её дела остались в списках.';save();return render()}
    save();openGoal(g.id);render();
  });
  function munch(k){
    const room=document.querySelector('.room');if(!room||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const r=room.getBoundingClientRect(),sc=$('scene').getBoundingClientRect();
    const m=document.createElement('div');m.className='munch';m.innerHTML=`<svg width="42" height="42"><use href="#f-${k}"/></svg>`;
    m.style.left=(r.left-sc.left+r.width*.5-21)+'px';m.style.top=(r.top-sc.top+r.height*.56-21)+'px';
    $('scene').appendChild(m);setTimeout(()=>m.remove(),1200);
  }

  let listMenu=false,showListDone=false,gatherSel=[];
    function repeatFilter(done){return done.some(x=>x.repeat)?`<button type="button" class="link repeatFilter" aria-pressed="${!!S.hideDoneRepeats}" data-act="toggleDoneRepeats">${S.hideDoneRepeats?'Показать повторяющиеся':'Скрыть повторяющиеся'} (${done.filter(x=>x.repeat).length})</button>`:'';}
  function renderList(t){
    const inbox=openList==='inbox',l=inbox?{id:'inbox',name:'Входящие'}:S.lists.find(x=>x.id===openList);if(!l){go('lists');return}
    workCalendarUI.renderCard(l);
    {const mb=document.querySelector('#v-list [data-act="listMenu"]');if(mb)mb.hidden=inbox}
    $('listTitle').innerHTML=`<i class="ldot" style="background:${inbox?'var(--muted)':listColor(l.id)}" aria-hidden="true"></i>${esc(l.name)}`;
    const open=S.tasks.filter(x=>inbox?unresolved(x):x.list===l.id&&!x.done).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));
    const done=S.tasks.filter(x=>x.list===l.id&&x.done);
    $('listTasks').innerHTML=open.length?open.map(x=>taskRow(x,t,{plus:!x.repeat,lock:closed(),source:true})).join(''):(inbox?'<li class="empty">Всё разобрано. Новые записи можно добавить кнопкой «+».</li>':'<li class="empty">В списке пока ничего нет. Добавь дело кнопкой «+».</li>');
    const shown=S.hideDoneRepeats?done.filter(x=>!x.repeat):done;
    const filter=repeatFilter(done);

    $('listDone').innerHTML=done.length?`<button class="link" type="button" data-act="toggleListDone" aria-expanded="${showListDone}">${showListDone?'Скрыть сделанные':'Показать сделанные'} (${shown.length})</button>${showListDone?`${filter}<ul class="list" style="margin-top:10px">${shown.map(x=>taskRow(x,t,{})).join('')||'<li class="note">Все повторяющиеся дела скрыты.</li>'}</ul>`:''}`:'';

    $('listDanger').innerHTML=confirmDel===l.id?`<div class="empty" style="text-align:left;align-items:flex-start">Удалить список «${esc(l.name)}»? Его дела переедут во «Входящие».<div class="actions"><button class="secondary" type="button" data-act="delList" data-list="${l.id}">Да, удалить</button><button class="secondary" type="button" data-act="cancelDel">Оставить</button></div></div>`
      :listMenu==='rename'?`<form class="inline" id="renameForm"><input id="renameInput" value="${esc(l.name)}" aria-label="Новое название списка" autocomplete="off"><button type="submit">Сохранить</button></form>`
      :listMenu==='gather'?(()=>{const free=open.filter(x=>!x.goal&&!x.repeat);return `<div class="gpick menu"><p class="gmeta">Отметь дела, которые станут одной целью.</p><ul class="lgroup">${free.map(x=>`<li><button class="pick" type="button" data-act="gatherPick" data-id="${x.id}" aria-pressed="${gatherSel.includes(x.id)}"><span class="box">${ic('i-check')}</span><span>${esc(x.title)}</span></button></li>`).join('')||'<li class="note">Свободных дел нет: все уже в целях.</li>'}</ul>
        <div class="actions"><button class="primary" type="button" data-act="gatherGo" ${gatherSel.length?'':'disabled'}>Собрать в цель${gatherSel.length?' · '+gatherSel.length:''}</button><button class="secondary" type="button" data-act="listMenu">Отмена</button></div></div>`})()
      :listMenu==='color'?`<div class="menu"><div class="swatches" role="group" aria-label="Цвет списка">${PALETTE.map(([c,n])=>`<button class="sw" type="button" data-act="listColor" data-c="${c}" style="background:${c}" aria-label="${n}" aria-pressed="${listColor(l.id)===c}"></button>`).join('')}</div></div>`
      :listMenu?`<div class="menu"><button class="po" type="button" data-act="renameList">Переименовать</button><button class="po" type="button" data-act="gatherList">Собрать дела в цель</button><button class="po" type="button" data-act="colorList"><span>Цвет</span><i class="ldot" style="background:${listColor(l.id)}"></i></button><button class="po dangerous" type="button" data-act="askDel" data-list="${l.id}">Удалить список</button></div>`:'';
    const rf=$('renameForm');if(rf){const i=$('renameInput');i.focus();i.select();rf.onsubmit=e=>{e.preventDefault();const v=i.value.trim();if(v)l.name=v;listMenu=false;render()}}
  }
  let confirmDel=null;

  // A list's shift calendar is independent of S.shift and the task scheduler.
  const workCalendarUI=(()=>{
    const card=$('workSchedule'),veil=$('workSheet');
    let draft=null;
    const valid=k=>typeof k==='string'&&/^[1-9]\d{3}-\d\d-\d\d$/.test(k)&&dayKey(keyToTime(k))===k;
    const long=k=>new Date(keyToTime(k)).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
    const label=k=>new Date(keyToTime(k)).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
    // Compare civil dates, independent of DST or the local time of day.
    const ordinal=k=>Date.parse(k+'T00:00:00Z')/D;
    const state=(cfg,k)=>{
      if(cfg.mode==='custom')return (cfg.dates instanceof Set?cfg.dates.has(k):cfg.dates.includes(k))?'work':'off';
      if(!cfg.start||k<cfg.start)return 'before';
      return (ordinal(k)-ordinal(cfg.start))%(cfg.on+cfg.off)<cfg.on?'work':'off'
    };
    const pair=s=>s&&Number.isInteger(s.on)&&s.on>0&&Number.isInteger(s.off)&&s.off>0;
    const preset=s=>s.on===s.off&&(s.on===2||s.on===3);
    const read=s=>{
      const {on,off}=pair(s)?s:{on:2,off:2};
      const start=valid(s.start)?s.start:'';
      const other=pair(s.other)?{on:s.other.on,off:s.other.off,start:valid(s.other.start)?s.other.start:start}:!preset({on,off})?{on,off,start}:null;
      return {on,off,other,presetStart:valid(s.presetStart)?s.presetStart:start,mode:s.mode==='custom'?'custom':'cycle',start,
        dates:new Set(Array.isArray(s.dates)?s.dates.filter(valid):[])}
    };
    const cycleName=s=>`${s.on} через ${s.off}`;
    const name=s=>s.mode==='custom'?'Свои даты':cycleName(s);
    // The configured Work list is the shared schedule. Personal and older global schedules keep their existing meaning.
    const shared=()=>S.lists.find(l=>l.workSchedule&&l.name.trim().toLocaleLowerCase('ru-RU')==='работа')?.workSchedule
      ||S.lists.find(l=>l.workSchedule)?.workSchedule;
    const sharedDay=k=>{const schedule=shared();return schedule?state(schedule,k):null};
    const forTask=d=>E.shiftDraft||d.shiftSchedule||(d.shift?S.shift:null)||null;
    const dayName={work:'Рабочий день',off:'Выходной',before:'До начала графика'};
    function summary(l){
      if(!l.workSchedule)return '<span class="work-sub">Настроить смены</span>';
      const cfg=read(l.workSchedule),tk=today(),first=state(cfg,tk);
      const sub=cfg.mode==='custom'?'Свои даты · '+cnt(cfg.dates.size,'смена','смены','смен'):cycleName(cfg)+' · с '+label(cfg.start);
      let week='';
      for(let i=0;i<7;i++){
        const d=new Date(at(now(),12,i)),k=dayKey(d),s=state(cfg,k);
        week+=`<span class="work-cell" data-kind="${s}" aria-label="${long(k)} · ${dayName[s]}"><small>${WD[d.getDay()]}</small><b>${d.getDate()}</b></span>`
      }
      return `<span class="work-sub">${sub}</span><span class="work-week">${week}</span>
        <span class="work-note">${first==='before'?'Начало · '+long(cfg.start):'Сегодня · '+dayName[first].toLowerCase()}</span>`
    }
    const savedViews=new Map();
    function selectedMonth(settings){
      if(valid(settings.month+'-01'))return settings.month;
      const dates=[...read(settings).dates].sort(),tk=today();
      return (dates.find(d=>d>=tk)||dates.at(-1)||tk).slice(0,7)
    }
    function adjacent(ym,dir){
      const [y,m]=ym.split('-').map(Number);
      return dayKey(new Date(y,m-1+(dir==='prev'?-1:1),1,12)).slice(0,7)
    }
    function compact(settings,ym=selectedMonth(settings),nav=false){
      return `<div class="work-compact" role="group" aria-label="Выбранные смены">${calendar(read(settings),ym,false,nav)}</div>`
    }
    function renderCard(l){
      card.hidden=!l.workSchedule&&l.name.trim().toLocaleLowerCase('ru-RU')!=='работа';
      if(card.hidden){card.innerHTML='';return}
      const cfg=l.workSchedule,manual=cfg?.mode==='custom';
      const openButton='<button type="button" class="work-open" aria-haspopup="dialog" aria-controls="workSheet">';
      const content=manual?`<section class="work-saved">${openButton}
        <span class="work-title">Рабочий график<span class="work-edit">Изменить</span></span>
        <span class="work-sub">Свои даты · ${cnt(cfg.dates.length,'смена','смены','смен')}</span></button>
        ${compact(cfg,savedViews.get(l.id)||selectedMonth(cfg),true)}</section>`:
        `${openButton}<span class="work-title">Рабочий график${ic('i-chev')}</span>${summary(l)}</button>`;
      if(card._content!==content||!card.firstChild){card.innerHTML=content;card._content=content}
    }
    card.onclick=e=>{
      const list=S.lists.find(l=>l.id===openList);if(!list||card.hidden)return;
      const dir=e.target.closest('[data-browse]')?.dataset.browse;
      if(dir){
        savedViews.set(list.id,adjacent(savedViews.get(list.id)||selectedMonth(list.workSchedule),dir));
        renderCard(list);
        card.querySelector(`[data-browse="${dir}"]`)?.focus({preventScroll:true});return
      }
      const day=e.target.closest('button[data-saved-date]')?.dataset.savedDate;
      if(day||e.target.closest('.work-open'))open(list.workSchedule||S.shift||{},list.id,day)
    };
    function open(settings,id,day){
      const cfg=read(settings),tk=today();
      draft={...cfg,id,expanded:true,
        cycleMonth:(cfg.start&&cfg.start>tk?cfg.start:tk).slice(0,7),
        customMonth:day?day.slice(0,7):savedViews.get(id)||selectedMonth(settings)};
      veil.innerHTML=`<section class="sheet work-sheet" role="dialog" aria-modal="true" aria-labelledby="workTitle">
        <div class="ed-top"><button type="button" class="work-cancel" data-work="cancel">Отмена</button>
          <span class="grab"></span><button class="primary" data-work="save" type="button">Сохранить график</button></div>
        <h2 id="workTitle">${id?'Рабочий график':'Мой график'}</h2>
        <div role="group" class="work-modes" aria-label="Режим графика">
          <button type="button" class="segb" data-mode="2">2 через 2</button>
          <button type="button" class="segb" data-mode="3">3 через 3</button>
          <button type="button" class="segb" data-mode="custom" aria-controls="workCalendar">Выбрать дни</button>
          ${cfg.other?`<button type="button" class="segb" data-mode="other">Свой цикл · ${cycleName(cfg.other)}</button>`:''}
        </div>
        <div id="workAnchor"></div>
        <p class="note" id="workHint"></p>
        <p class="note" role="alert" id="workError" hidden></p>
        <button type="button" class="work-toggle" data-work="expand" aria-controls="workCalendar"></button>
        <div id="workCalendar"></div>
        <div class="work-done" id="workDone" hidden><output id="workCount"></output>
          <button type="button" class="primary" data-work="save">Готово</button></div>
        <p class="note">${id?'Смены видны в этом списке. Расписание дел останется прежним.':'Этот график будет только у выбранного дела. Подтверди его в карточке дела.'}</p>
      </section>`;
      refresh();sheetShow(veil);document.body.style.overflow='hidden';
      const cell=day&&veil.querySelector(`button[data-date="${day}"]`);
      if(cell){
        toggleDay(cell,$('workCalendar'));
        cell.focus({preventScroll:true})
      }else veil.querySelector('[data-mode].on').focus({preventScroll:true})
    };
    function refresh(){
      const custom=draft.mode==='custom',ym=custom?draft.customMonth:draft.cycleMonth;
      $('workError').hidden=true;
      for(const b of veil.querySelectorAll('[data-mode]')){
        const on=b.dataset.mode===(custom?'custom':preset(draft)?String(draft.on):'other');b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))
      }
      const anchor=$('workAnchor');
      anchor.hidden=custom;
      anchor.innerHTML=custom?'':`<button class="work-date" type="button" data-work="start" aria-controls="workCalendar" aria-expanded="${!!draft.pickingStart}"><span>Первый рабочий день</span><span>${draft.start?long(draft.start):'Выбрать дату'}</span></button>`;
      $('workHint').textContent=custom?'Нажми на рабочие дни. Ещё одно нажатие снимет отметку. Можно выбрать даты в разных месяцах.':
        `${cnt(draft.on,'рабочий день','рабочих дня','рабочих дней')}, затем ${cnt(draft.off,'выходной','выходных','выходных')}. Цикл повторяется.`+(draft.pickingStart?'':' Тап по дате откроет ручной выбор.');
      const toggle=veil.querySelector('[data-work="expand"]'),cal=$('workCalendar');
      toggle.hidden=!custom;toggle.setAttribute('aria-expanded',String(draft.expanded));
      toggle.innerHTML=`<span>${draft.expanded?'Свернуть календарь':'Раскрыть календарь'}</span><b>Всего · ${draft.dates.size}</b>`;
      $('workDone').hidden=!custom||!draft.expanded;
      cal.hidden=custom?!draft.expanded:!draft.start&&!draft.pickingStart;if(cal.hidden)return;
      cal.innerHTML=calendar(draft,ym,true,true);
      if(custom){
        $('workDone').hidden=false;
        $('workCount').textContent='Выбрано: '+draft.dates.size;
        for(const button of cal.querySelectorAll('button[data-date]')){
          button.addEventListener('click',()=>toggleDay(button,cal))
        }
      }
    }
    function toggleDay(button,cal){
      if(draft?.mode!=='custom')return;
      const date=button.dataset.date,on=!draft.dates.has(date);
      if(on)draft.dates.add(date);else draft.dates.delete(date);
      button.dataset.kind=on?'work':'off';
      button.setAttribute('aria-pressed',String(on));
      button.setAttribute('aria-label',long(date)+' · '+dayName[button.dataset.kind]);
      const count=cal.querySelectorAll('[aria-pressed="true"]').length;
      cal.querySelector('[role=status]').textContent=cnt(count,'смена','смены','смен')+' за месяц';
      veil.querySelector('.work-toggle b').textContent='Всего · '+draft.dates.size;
      $('workCount').textContent='Выбрано: '+draft.dates.size;
      $('workError').hidden=true
    }
    function calendar(cfg,ym,editable,nav){
      const control=cfg===draft?'data-work':'data-browse';
      const [y,m]=ym.split('-').map(Number),first=new Date(y,m-1,1,12),days=new Date(y,m,0,12).getDate();
      const month=first.toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
      let cells='<span></span>'.repeat((first.getDay()+6)%7),n=0;
      for(let i=1;i<=days;i++){
        const k=ym+'-'+pad(i),kind=state(cfg,k),on=cfg.pickingStart?k===cfg.start:kind==='work';if(kind==='work')n++;
        const attr=`class="work-day" ${cfg===draft?'data-date':'data-saved-date'}="${k}" data-kind="${cfg.pickingStart?(on?'work':'off'):kind}" aria-label="${long(k)} · ${cfg.pickingStart?(on?'Текущая дата начала':'Выбрать первым рабочим днём'):dayName[kind]}" ${k===today()?'aria-current="date"':''}`;
        const preview=cfg!==draft&&cfg.mode==='custom';
        cells+=editable||preview?`<button type="button" ${attr} ${cfg===draft&&cfg.mode==='cycle'&&!cfg.pickingStart?'':'aria-pressed="'+on+'"'}>${i}</button>`:`<span ${attr} role="img">${i}</span>`
      }
      return `<div class="work-month">
        <button type="button" ${nav?"":"hidden"} ${control}="prev" aria-label="Предыдущий месяц" ${ym==='1000-01'?'disabled':''}>${ic('i-back')}</button>
        <b aria-live="polite">${month}</b>
        <button type="button" ${nav?"":"hidden"} ${control}="next" aria-label="Следующий месяц" ${ym==='9999-12'?'disabled':''}>${ic('i-chev')}</button>
        </div><div class="work-grid">${WEEK_ORDER.map(i=>`<small>${WD[i]}</small>`).join('')}${cells}</div>
        <div class="work-key"><span>${cfg.pickingStart?'Выбери один первый рабочий день':'Рабочие дни'}</span><b role="status">${cfg.pickingStart?'':cnt(n,'смена','смены','смен')+' за месяц'}</b></div>`
    }
    function close(){
      const inEditor=!draft.id;
      draft=null;sheetHide(veil);document.body.style.overflow=inEditor?'hidden':'';
      const back=inEditor?$('editor').querySelector('[data-ed="shiftedit"]'):card.firstElementChild;
      back?.focus({preventScroll:true})
    }
    function commit(){
      const list=S.lists.find(l=>l.id===draft.id);
      if(!list&&draft.id)return close();
      const warn=text=>{$('workError').textContent=text;$('workError').hidden=false};
      if(draft.mode==='cycle'&&!draft.start){warn('Выбери первый рабочий день.');veil.querySelector('[data-work=start]').focus();return}
      const config={mode:draft.mode,on:draft.on,off:draft.off,start:draft.start||null,dates:[...draft.dates].sort()};
      if(draft.mode==='custom'||config.dates.length)config.month=draft.customMonth;
      if(draft.other){config.other={...draft.other};config.presetStart=draft.presetStart}
      if(!draft.id){
        E.shiftDraft=config;
        if(E.draft.shift&&!E.draft.shiftShared)E.draft.shiftSchedule=config;
        E.pop='rep';drawEditor();close();return
      }
      const prev=list.workSchedule;
      list.workSchedule=config;
      if(save()===false){
        if(prev)list.workSchedule=prev;else delete list.workSchedule;
        warn('Не удалось сохранить график. Проверь доступ к памяти браузера и попробуй снова.');return
      }
      savedViews.delete(list.id);
      renderCard(list);close();
      if(config.mode==='custom')requestAnimationFrame(()=>{
        const bounds=card.getBoundingClientRect(),dock=document.querySelector('.dock');
        if(bounds.top<0||bounds.bottom>(dock?.getBoundingClientRect().top??innerHeight)-8)
          card.scrollIntoView({block:'center'})
      })
    }
    veil.addEventListener('click',e=>{
      if(!draft)return;if(e.target===veil)return close();
      const btn=e.target.closest('button');if(!btn)return;
      const {work,mode,date}=btn.dataset;
      if(work==='cancel')return close();
      if(work==='save')return commit();
      if(mode){
        draft.pickingStart=false;
        if(mode==='custom'){draft.expanded=true;draft.mode='custom'}
        else{
          draft.mode='cycle';
          const previous=draft.start;
          if(mode==='other')Object.assign(draft,draft.other);
          else{draft.on=draft.off=Number(mode);draft.start=draft.presetStart}
          if(previous!==draft.start){
            if(draft.start)draft.cycleMonth=draft.start.slice(0,7)
          }
        }
      }
      else if(work==='start'){
        draft.pickingStart=!draft.pickingStart;
        refresh();
        veil.querySelector(draft.pickingStart?'#workCalendar button[data-date]':'[data-work=start]')?.focus({preventScroll:true});
        return
      }
      else if(date&&draft.mode==='cycle'&&draft.pickingStart){
        draft.start=date;
        if(preset(draft))draft.presetStart=date;else draft.other.start=date;
        draft.pickingStart=false;
        refresh();
        veil.querySelector('[data-work=start]').focus({preventScroll:true});
        return
      }
      else if(date&&draft.mode==='cycle'){
        // Keep previously entered manual dates. Calculated shifts are never copied.
        draft.mode='custom';draft.expanded=true;draft.customMonth=date.slice(0,7);
        refresh();
        const cell=veil.querySelector(`button[data-date="${date}"]`);
        if(!draft.dates.has(date))toggleDay(cell,$('workCalendar'));
        cell.focus({preventScroll:true});
        return
      }
      else if(work==='expand')draft.expanded=!draft.expanded;
      else if(work==='prev'||work==='next'){
        const prop=draft.mode+'Month';draft[prop]=adjacent(draft[prop],work)
      }else return;
      refresh();
      if(work==='prev'||work==='next')veil.querySelector(`[data-work="${work}"]`)?.focus({preventScroll:true})
    });
    veil.addEventListener('keydown',e=>{
      if(!draft)return;
      if(e.key==='Escape'){e.stopPropagation();close()}
      if(e.key==='Tab'){
        const widgets=[...veil.querySelectorAll('button:not(:disabled),input')].filter(el=>el.getClientRects().length);
        const first=widgets[0],last=widgets.at(-1);
        if(e.shiftKey&&e.target===first){e.preventDefault();last.focus()}
        else if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus()}
      }
    });
    return {renderCard,state,shared,sharedDay,forTask,name,compact,openTask:day=>open(forTask(E.draft)||{},null,day)};
  })();

  /* ---------- editor ---------- */
  let E=null; // {id|null, draft}
  function openEditor(id,preset){
    const x=id?S.tasks.find(y=>y.id===id):null;
    E={id,draft:x?JSON.parse(JSON.stringify(x)):Object.assign({id:uid(),title:'',list:view==='list'&&openList?openList:'inbox',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:null,done:false,doneAt:null,created:now()},preset||{})};
    E.anim=true;drawEditor();sheetShow($('editor'));document.body.style.overflow='hidden';
    setTimeout(()=>{const i=$('edTitle');if(i&&!id)i.focus()},60);
  }
  function closeEditor(){
    const back=E&&E.backToGoal;
    sheetHide($('editor'));document.body.style.overflow='';E=null;render();
    if(back){
      openGoal(back.id);
      if(back.draft&&$('gAdd')){$('gAddIn').value=back.draft.title;$('gAddDue').value=back.draft.due}
      $('goalSheet').querySelector('.sheet').scrollTop=back.scroll;
    }
  }
  const fmtDue=k=>{const d=dayDiff(k,now());if(d===0)return 'сегодня';if(d===1)return 'завтра';if(d===-1)return 'вчера';return new Date(keyToTime(k)).toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'long'})};
  const fmtRem=ms=>{const k=dayKey(ms),d=dayDiff(k,now());const day=d===0?'сегодня':d===1?'завтра':new Date(ms).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});return day+' в '+fmtTime(ms)};
  const toLocal=ms=>{const r=new Date(ms);return `${r.getFullYear()}-${pad(r.getMonth()+1)}-${pad(r.getDate())}T${pad(r.getHours())}:${pad(r.getMinutes())}`};
  const oldDraft=()=>E.id&&S.tasks.find(y=>y.id===E.id);
  const oldUnlimited=(d,old)=>old&&old.goal===d.goal&&legacyRepeat(old)&&d.repeat;
  const needsDate=(d,old)=>!!d.goal&&(!old||old.goal!==d.goal||old.goalDueRequired||counted(old)||d.repeat&&!oldUnlimited(d,old));
  function drawEditor(){
    const d=E.draft,isNew=!E.id,t=now(),pd=planDay(),cl=closed(),P=E.pop;
    if(E.pendingGoal){
      $('editor').innerHTML=`<div role="dialog" class="sheet ed" aria-label="Повтор в цели">
        <h3>${esc(d.title)}</h3><p>Для цели нужен конечный результат. Укажи, сколько раз выполнить дело и к какой дате</p>
        <p class="gmeta">График останется прежним · ${repeatLabel(d)}. После последней отметки повтор остановится.</p>
        <div class="actions"><button type="button" class="primary" data-ed="linkYes">Продолжить</button><button type="button" class="secondary" data-ed="linkNo">Отмена</button></div></div>`;
      return;
    }
    const original=oldDraft(),required=needsDate(d,original);
    const attr=(icon,text,key,cls)=>`<div class="attr ${cls||''}"><button type="button" data-ed="open" data-v="${key}">${ic(icon,'mi')}<span>${text}</span></button><button class="x" type="button" data-ed="clear" data-v="${key}" aria-label="Убрать">${ic('i-x')}</button></div>`;
    const attrs=[
      d.planned===pd&&!d.repeat?attr('i-starf',cl?'На завтра':'На сегодня','plan'):'',
      d.due&&!required?attr('i-flag','Срок: '+fmtDue(d.due),'due',dayDiff(d.due,t)<0?'warn':''):'',
      d.repeat?attr('i-repeat',(repeatPaused(d)?'На паузе · ':'Повтор: ')+repeatLabel(d),'repeat'):'',
      d.repeat?`<button type="button" class="secondary" data-ed="pauseRepeat">${repeatPaused(d)?'Возобновить повтор':'Приостановить повтор'}</button>`:'',
      repeatPaused(d)?'<small class="gmeta">Дело останется в списке. Пока повтор на паузе, напоминаний по нему не будет.</small>':'',
      d.reminder?attr('i-bell',(repeatPaused(d)?'Отключено · ':'Напомню ')+fmtRem(d.reminder),'rem'):''].join('');
    const showSteps=d.steps.length||E.steps;
    const steps=showSteps?`<div class="steps">${d.steps.map(s=>`<div class="stepr ${s.done?'done':''}"><button class="box" type="button" data-ed="step" data-v="${s.id}" aria-label="Отметить шаг">${ic('i-check')}</button><span>${esc(s.title)}</span><button class="del" type="button" data-ed="delstep" data-v="${s.id}" aria-label="Удалить шаг">${ic('i-x')}</button></div>`).join('')}
        <form class="inline" id="edStepForm"><input id="edStep" placeholder="${d.steps.length?'Следующий шаг':'Первый шаг'}" aria-label="Новый шаг" autocomplete="off"><button type="submit">+</button></form></div>`:'';
    const po=(key,label,pressed,extra)=>`<button class="po" type="button" data-ed="${key}" ${extra||''} aria-pressed="${!!pressed}"><span>${label}</span></button>`;
    let pop='';const popNew=P!==E.popWas;E.popWas=P;
    if(P==='due'){
      const sat=(()=>{const x=new Date(t);return dayKey(t+(((6-x.getDay()+7)%7)||7)*D)})();
      const opts=[['0','Сегодня',dayKey(t)],['1','Завтра',dayKey(t+D)],['sat','В субботу',sat],['7','Через неделю',dayKey(t+7*D)]];
      pop=`<div class="pop${popNew?' fresh':''}"><h3>Крайний срок</h3>${opts.map(([v,l,k])=>`<button class="po" type="button" data-ed="dueset" data-v="${k}" aria-pressed="${d.due===k}"><span>${l}</span><small>${new Date(keyToTime(k)).toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'short'})}</small></button>`).join('')}
        <label class="po"><span>Другая дата</span><input type="date" id="edDue" value="${d.due||''}"></label>
        <button class="po" type="button" data-ed="open" data-v="repeat" aria-pressed="${d.repeat}"><span>Повторять…</span>${d.repeat?`<small>${repeatLabel(d)}</small>`:''}</button>
        ${required?'<p class="gmeta">Для дела в цели срок обязателен. Дату можно изменить.</p>':d.due?'<button class="po dangerous" type="button" data-ed="clear" data-v="due"><span>Без срока</span></button>':''}</div>`;
    }else if(P==='rep'){
      const schedule=workCalendarUI.forTask(d),shared=workCalendarUI.shared();
      const ds=d.repeat?(d.days&&d.days.length?d.days:[0,1,2,3,4,5,6]):[],same=a=>d.repeat&&!d.shift&&a.length===ds.length&&a.every(i=>ds.includes(i));
      pop=`<div class="pop${popNew?' fresh':''}"><h3>Повторять</h3>
        <button class="po" type="button" data-ed="repset" data-v="all" aria-pressed="${same([0,1,2,3,4,5,6])}"><span>Каждый день</span></button>
        <button class="po" type="button" data-ed="repset" data-v="1,2,3,4,5" aria-pressed="${same([1,2,3,4,5])}"><span>По будням</span></button>
        <button class="po" type="button" data-ed="repset" data-v="6,0" aria-pressed="${same([6,0])}"><span>По выходным</span></button>
        <div class="wdays" role="group" aria-label="Дни недели">${WEEK_ORDER.map(i=>`<button class="wd" type="button" data-ed="repday" data-v="${i}" aria-pressed="${d.repeat&&!d.shift&&ds.includes(i)}">${WD[i]}</button>`).join('')}</div>
        ${shared?`<button class="po" type="button" data-ed="shiftshared" aria-pressed="${!!d.shiftShared}"><span>По моему графику</span><small>В рабочие смены</small></button>`
          :'<p class="gmeta">Чтобы повторять дело в смены, настрой общий график один раз в «Списки → Работа → Рабочий график».</p>'}
        ${schedule?`<details class="work-personal"><summary>Личный график дела${d.shift&&!d.shiftShared?' · используется':''}</summary>
          <p class="gmeta">${workCalendarUI.name(schedule)} · <button class="link" type="button" data-ed="shiftedit">Изменить</button></p>
          ${schedule.mode==='custom'?workCalendarUI.compact(schedule):''}
          <label class="po"><span>Когда повторять</span><select data-personal-shift aria-label="Смены по личному графику">
            <option value="">Выбрать</option>
            <option value="work" ${!d.shiftShared&&d.shift==='work'?'selected':''}>В рабочие дни</option>
            <option value="off" ${!d.shiftShared&&d.shift==='off'?'selected':''}>В выходные по графику</option>
          </select></label></details>`:''}
        ${d.repeat?'<button class="po dangerous" type="button" data-ed="clear" data-v="repeat"><span>Не повторять</span></button>':''}</div>`;
    }else if(P==='goal'){
      pop=`<div class="pop${popNew?' fresh':''}"><h3>Цель</h3>${activeGoals().map(g=>`<button class="po" type="button" data-ed="goalset" data-v="${g.id}" aria-pressed="${d.goal===g.id}"><span>${esc(g.title)}</span></button>`).join('')}
        ${d.goal?'<button class="po dangerous" type="button" data-ed="goalset" data-v=""><span>Не в цели</span></button>':''}</div>`;
    }else if(P==='rem'){
      const h=hourOf(t),eve=at(t,19),morn=at(t,9,1);
      pop=`<div class="pop${popNew?' fresh':''}"><h3>Напомнить</h3>
        ${h<19?`<button class="po" type="button" data-ed="remset" data-v="${eve}" aria-pressed="${d.reminder===eve}"><span>Сегодня вечером</span><small>19:00</small></button>`:''}
        <button class="po" type="button" data-ed="remset" data-v="${morn}" aria-pressed="${d.reminder===morn}"><span>Завтра утром</span><small>9:00</small></button>
        <label class="po"><span>Другое время</span><input type="datetime-local" id="edRem" value="${d.reminder?toLocal(d.reminder):''}"></label>
        ${d.reminder?'<button class="po dangerous" type="button" data-ed="clear" data-v="rem"><span>Не напоминать</span></button>':''}</div>`;
    }else if(P==='list'){
      const lists=[{id:'inbox',name:'Входящие'},...S.lists];
      pop=`<div class="pop${popNew?' fresh':''}"><h3>Список</h3>${lists.map(l=>`<button class="po" type="button" data-ed="list" data-v="${l.id}" aria-pressed="${d.list===l.id}"><span style="display:flex;gap:10px;align-items:center"><i class="ldot" style="background:${l.id==='inbox'?'var(--muted)':listColor(l.id)}"></i>${esc(l.name)}</span></button>`).join('')}
        ${E.newList?'<form class="inline" id="edListForm"><input id="edListName" placeholder="Название списка" aria-label="Название нового списка" autocomplete="off"><button type="submit">Создать</button></form>':'<button class="po" type="button" data-ed="newlist" style="color:var(--accent-ink)"><span>+ Новый список</span></button>'}</div>`;
    }
    const tb=(key,icon,label,on)=>`<button class="tb" type="button" data-ed="${key}" aria-pressed="${!!on}">${ic(icon)}<span>${label}</span></button>`;
    $('editor').innerHTML=`<div class="sheet ed ${E.anim?'anim':''}" role="dialog" aria-modal="true" aria-label="${isNew?'Новое дело':'Дело'}">
      <div class="ed-top"><span></span><span class="grab"></span><button class="primary ed-save" type="button" data-ed="save">${isNew?'Добавить':'Готово'}</button></div>
      ${isNew&&!E.fromGoal?'<div class="seg"  role="group" aria-label="Что добавляем"><button class="segb on" type="button" aria-pressed="true">Дело</button><button class="segb" type="button" data-ed="asgoal" aria-pressed="false">Цель</button></div>':''}
      <input type="text" class="ed-title" id="edTitle" placeholder="Новое дело" aria-label="Название" value="${esc(d.title)}" autocomplete="off" enterkeyhint="done">
      ${d.goal&&d.repeat?`<label class="gdue series-field"><span>Сколько раз выполнить</span><input type="text" inputmode="numeric" id="edTarget" aria-label="Количество выполнений" value="${esc(E.target??d.goalTarget??'')}" placeholder="Например, 3"></label>
        <small class="gmeta">${counted(d)?'Выполнено '+hitLabel(d)+'. ':oldUnlimited(d,original)?'Старый повтор не учитывается в цели без количества и даты. ':'Количество и дата обязательны. '}Одна отметка за день по графику.</small>`:''}
      ${d.goal&&(required||d.repeat)?`<label class="gdue series-field"><span>Срок дела</span><input type="date" id="edGoalDate" aria-label="Срок дела" value="${esc(d.due||'')}" required></label>`:''}
      ${d.goal?'<p role="alert" class="gmeta goal-error" id="goalError" hidden></p>':''}
      ${d.goal&&!d.repeat?'<button type="button" class="secondary" data-ed="open" data-v="repeat">Повторять…</button>':''}
      ${attrs?`<div class="attrs">${attrs}</div>`:''}
      ${!isNew&&d.repeat&&!d.done&&!cl&&(skippedDate(d,today())||d.planned===today()&&repeatAllowed(d,today()))?`<section class="day-action"><b>Только сегодня</b><button type="button" class="secondary" data-ed="${skippedDate(d,today())?'restoreDate':'skipDate'}" data-day="${today()}">${skippedDate(d,today())?'Вернуть сегодня':'Удалить сегодня'}</button><small>Расписание повторов не изменится.</small></section>`:''}
      ${steps}
      <button class="listrow" type="button" data-ed="open" data-v="list"><i class="ldot" style="background:${d.list==='inbox'?'var(--muted)':listColor(d.list)}"></i><span class="lbl">Список</span><b>${esc(listName(d.list))}</b>${ic('i-chev','chev')}</button>
      ${activeGoals().length||d.goal?`<button class="listrow" type="button" data-ed="open" data-v="goal">${ic('i-sprout','mi')}<span class="lbl">Цель</span><b>${d.goal?esc(short((S.goals.find(g=>g.id===d.goal)||{title:'—'}).title,26)):'нет'}</b>${ic('i-chev','chev')}</button>`:''}
      ${pop}
      ${E.fromGoal||E.converting?'<button class="secondary" type="button" data-ed="close">Отмена</button>':isNew?'':`<button class="ed-del" type="button" data-ed="delete">${d.repeat?'Удалить всю серию':'Удалить дело'}</button>`}
      <div class="edbar">
        ${d.repeat?'':tb('plan',d.planned===pd?'i-starf':'i-star',cl?'Завтра':'Сегодня',d.planned===pd)}
        ${tb('open-due','i-flag','Срок',P==='due'||d.due)}
        ${tb('open-rem','i-bell','Напомнить',P==='rem'||d.reminder)}
        ${tb('open-steps','i-steps','Шаги',showSteps)}
      </div>
    </div>`;
    E.anim=false;
    if($('edTarget'))$('edTarget').oninput=e=>{E.target=e.target.value};
    if($('edGoalDate'))$('edGoalDate').oninput=e=>{d.due=e.target.value||null;if($('edDue'))$('edDue').value=d.due||''};
    const ti=$('edTitle');ti.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit()}};
    if($('edListForm')){$('edListName').focus();$('edListForm').onsubmit=e=>{e.preventDefault();syncFields();const v=$('edListName').value.trim();if(!v)return;const l={id:uid(),name:v};S.lists.push(l);E.draft.list=l.id;E.newList=false;E.pop=null;drawEditor()}}
    if($('edStepForm'))$('edStepForm').onsubmit=e=>{e.preventDefault();syncFields();const v=$('edStep').value.trim();if(!v)return;E.draft.steps.push({id:uid(),title:v,done:false});drawEditor();$('edStep').focus()};
    if($('edDue'))$('edDue').onchange=e=>{syncFields();E.draft.due=e.target.value||null;E.pop=null;drawEditor()};
    if($('edRem'))$('edRem').onchange=e=>{syncFields();const v=e.target.value;E.draft.reminder=v?new Date(v).getTime():null;E.draft.reminded=false;E.pop=null;drawEditor()};
    if(E.focusStep&&$('edStep')){$('edStep').focus();E.focusStep=false}
  }
  function syncFields(){if($('edTitle'))E.draft.title=$('edTitle').value.trim()}
  $('editor').addEventListener('change',e=>{
    if(!E||!e.target.matches('[data-personal-shift]')||!e.target.value)return;
    syncFields();
    const d=E.draft,schedule=workCalendarUI.forTask(d);
    if(!schedule)return;
    if(schedule!==S.shift)d.shiftSchedule=JSON.parse(JSON.stringify(schedule));else delete d.shiftSchedule;
    d.repeat=true;d.shift=e.target.value;delete d.shiftShared;delete d.days;
    E.pop=null;drawEditor()
  });
  $('editor').addEventListener('click',e=>{
    if(e.target===$('editor'))return closeEditor();
    const scheduleDay=e.target.closest('button[data-saved-date]');
    if(scheduleDay){syncFields();return workCalendarUI.openTask(scheduleDay.dataset.savedDate)}
    const b=e.target.closest('[data-ed]');if(!b)return;
    if(b.tagName==='LABEL')return;
    const a=b.dataset.ed,v=b.dataset.v,d=E.draft;
    if(a==='close')return closeEditor();
    if(a==='skipDate'||a==='restoreDate'){
      syncFields();const original=oldDraft(),dirty=original&&(JSON.stringify(E.draft)!==JSON.stringify(original)||E.target!==undefined&&String(E.target)!==String(original.goalTarget??''));
      if(!changeRepeatDate(original,b.dataset.day,a==='restoreDate'))return closeEditor();
      if(dirty){if(original.skippedDates)E.draft.skippedDates=original.skippedDates.slice();else delete E.draft.skippedDates;
        E.draft.planned=original.planned;return drawEditor()}
      return closeEditor()
    }
    if(a==='linkNo'){
      if(E.linkFromPicker)return closeEditor();
      E.pendingGoal=null;E.pop=null;return drawEditor()
    }
    if(a==='linkYes'){
      d.goal=E.pendingGoal;E.pendingGoal=null;E.pop=null;E.converting=true;
      drawEditor();$('edTarget')?.focus();return;
    }
    syncFields();
    if(a==='asgoal'){const t=E.draft.title;closeEditor();return startPlant(t)}
    if(a==='save')return commit();
    if(a==='delete'){S.tasks=S.tasks.filter(y=>y.id!==E.id);return closeEditor()}
    if(a==='open'){if(v==='plan'){d.planned=null}else if(v==='repeat'){E.pop='rep'}else E.pop=E.pop===v?null:v}
    else if(a.startsWith('open-')){const k=a.slice(5);if(k==='steps'){E.steps=true;E.focusStep=true;E.pop=null}else E.pop=E.pop===k?null:k}
    else if(a==='clear'){if(v==='due')d.due=null;else if(v==='rem'){d.reminder=null;d.reminded=false}else if(v==='repeat'){d.repeat=false;delete d.days;delete d.shift}else if(v==='plan')d.planned=null;E.pop=null}
    else if(a==='pauseRepeat'&&d.repeat){
      if(repeatPaused(d))delete d.repeatPaused;else d.repeatPaused=true;
      E.pop=null;
    }
    else if(a==='plan'){d.planned=d.planned===planDay()?null:planDay()}
    else if(a==='dueset'){d.due=v;E.pop=null}
    else if(a==='repeat'){d.repeat=!d.repeat;if(d.repeat)E.pop=null}
    else if(a==='shiftedit')return workCalendarUI.openTask()
    else if(a==='shiftshared'){
      if(!workCalendarUI.shared())return;
      d.repeat=true;d.shift='work';d.shiftShared=true;delete d.days;E.pop=null
    }
    else if(a==='repset'){d.repeat=true;delete d.shift;if(v==='all')delete d.days;else d.days=v.split(',').map(Number);E.pop=null}
    else if(a==='repday'){delete d.shift;const i=+v;let ds=d.repeat?(d.days&&d.days.length?[...d.days]:[0,1,2,3,4,5,6]):[];ds=ds.includes(i)?ds.filter(y=>y!==i):ds.concat(i);
      if(!ds.length){d.repeat=false;delete d.days}else{d.repeat=true;if(ds.length===7)delete d.days;else d.days=ds}}
    else if(a==='remset'){d.reminder=Number(v);d.reminded=false;E.pop=null}
    else if(a==='list'){d.list=v;E.pop=null}
    else if(a==='goalset'){
      if(v&&d.repeat&&v!==d.goal&&oldDraft()?.repeat&&!counted(oldDraft())){E.pendingGoal=v;drawEditor();return}
      if(v)d.goal=v;else{delete d.goal;if(d.list==='goals')d.list='inbox'}E.pop=null}
    else if(a==='newlist')E.newList=true;
    else if(a==='step'){const s=d.steps.find(y=>y.id===v);if(s){s.done=!s.done;if(E.id)gain(s.done?2:-2)}}
    else if(a==='delstep')d.steps=d.steps.filter(y=>y.id!==v);
    if(!d.repeat)delete d.repeatPaused;
    if(!d.shift)delete d.shiftShared;
    drawEditor();
  });
  function commit(){
    syncFields();const d=E.draft;if(!d.title){$('edTitle').focus();$('edTitle').placeholder='Сначала напиши, что нужно сделать';return}
    const old=oldDraft(),target=String(E.target??d.goalTarget??'').trim();
    const error=(msg,id)=>{
      const el=$('goalError');el.textContent=msg;el.hidden=false;
      el.scrollIntoView({block:'center'});if(id)$(id)?.focus();return
    };
    const convert=d.goal&&d.repeat&&(!oldUnlimited(d,old)||target);
    if((needsDate(d,old)||convert)&&!d.due)return error('Укажи, к какой дате выполнить дело. Для дела в цели срок обязателен.','edGoalDate');
    if(convert){
      if(!/^[1-9][0-9]*$/.test(target)||!Number.isSafeInteger(Number(target)))return error('Укажи целое число выполнений от 1.','edTarget');
      const days=counted(old||{})?hits(old):[];
      if(Number(target)<days.length||(!finished(old||{})&&Number(target)===days.length))return error('Уже выполнено '+days.length+'. Укажи больше, чтобы оставить следующий повтор.','edTarget');
      if(finished(old||{})&&Number(target)!==old.goalTarget)return error('Серия завершена. Для новой серии добавь другое дело.','edTarget');
      d.goalTarget=Number(target);d.goalDays=days;d.goalDueRequired=true;
    }else if(!d.repeat||!d.goal){
      if(d.goal&&old&&counted(old)&&hits(old).length)return error('У дела уже есть отметки. Оставь повтор или поставь его на паузу.');
      delete d.goalTarget;delete d.goalDays;
      if(d.goal&&needsDate(d,old))d.goalDueRequired=true;
      if(!d.goal){
        if(old&&finished(old))d.repeat=false;
        delete d.goalDueRequired;
      }
    }
    if(E.fromGoal&&E.backToGoal)E.backToGoal.draft=null;
    // Keep completed work and its date. A paused task stays in its original list.
    if(repeatPaused(d)&&!d.done)d.planned=null;
    if(old&&repeatPaused(old)&&!repeatPaused(d)&&d.reminder&&d.reminder===old.reminder&&d.reminder<=now())d.reminded=true;

    if(d.repeat&&d.planned===today()&&!d.done&&!repeatsOn(d,today()))d.planned=null;
    if(E.id){const i=S.tasks.findIndex(y=>y.id===E.id);if(i>=0){if(S.tasks[i].planned===today()&&d.planned!==today()&&!S.tasks[i].done)unseeToday(d);S.tasks[i]=d}}else{S.tasks.push(d);sayOverride=d.planned===planDay()?'Добавила в план на '+(closed()?'завтра.':'сегодня.'):d.list==='inbox'?'Записала во «Входящие» — они в «Списках».':`Добавила в список «${listName(d.list)}».`}
    closeEditor();
  }

  /* ---------- actions ---------- */
  function toggleDone(x,row){
    if(skippedDate(x,today())&&!x.done)return;
    if(counted(x)){
      if(!canCheck(x))return render();
      const k=today(),days=hits(x);
      x.goalDays=x.done?days.filter(d=>d!==k):days.concat(k);
    }
    x.done=!x.done;x.doneAt=x.done?now():null;
    if(x.done)jarAdd(x);else jarDrop(x);
    const g=x.goal&&S.goals.find(y=>y.id===x.goal);
    if(x.done){if(!x.planned)x.planned=today();gain(4);
      if((S.missStreak||0)>0){S.missStreak=0;sayOverride=pick(['Ты вернулась! Я больше не дуюсь.','Ух-ху! Я оттаяла. Так держать!'])}
      else if(counted(x)&&!finished(x))sayOverride=`${hitLabel(x)} · ${short(x.title,26)}. Ещё немного ближе к цели!`;
      else if(g&&!legacyRepeat(x))sayOverride=goalDone(g)?`«${short(g.title,22)}»: все дела сделаны! Загляни к окну.`:g.plant?`Ух-ху! Росток «${short(g.title,26)}» подрос.`:`Ух-ху! Цель «${short(g.title,24)}» стала ближе.`;
      if(row)row.classList.add('done','leaving');
      const all=x.planned===today()&&status().allDone;
      save();owlReact(all);setTimeout(render,750);return}
    if(repeatPaused(x)||(counted(x)&&!repeatsOn(x,today())))x.planned=null;
    gain(-4);render();
  }
  // swipe a today row: right — done, left — tomorrow
  let sw=null,swClick=false,trayId=null,daySkipsOpen=false;
  function closeRepeatTray(){
    trayId=null;document.querySelectorAll('.repeat-swipe.tray-open').forEach(li=>{li.classList.remove('tray-open');li.querySelector('.row').style.transform='';li.querySelector('.repeat-tray').inert=true});
  }
  function openRepeatTray(li,focus){
    if(!li||!li.classList.contains('repeat-swipe'))return;
    if(trayId!==li.dataset.id)closeRepeatTray();trayId=li.dataset.id;
    li.classList.add('tray-open');li.querySelector('.row').style.transform='';
    const tray=li.querySelector('.repeat-tray');tray.inert=false;if(focus)tray.querySelector('[data-act="skipDate"]').focus({preventScroll:true});
  }
  function changeRepeatDate(x,k,restore){
    if(!x||!x.repeat||x.done||k!==today()||closed()||S.day!==k)return false;
    const days=Array.isArray(x.skippedDates)?x.skippedDates:[];
    if(restore){if(!days.includes(k))return false;
      const remaining=days.filter(d=>d!==k);if(remaining.length)x.skippedDates=remaining;else delete x.skippedDates;
    }else{if(x.planned!==k||!repeatAllowed(x,k))return false;
      x.skippedDates=days.concat(k);x.planned=null;daySkipsOpen=true;
    }
    closeRepeatTray();save();return true;
  }
  // Some touch browsers deliver pointerup inside a just-revealed tray without
  // a compatibility click. Activate only an explicit tap, never the reveal swipe.
  // The keyboard/mouse path remains the native click. Consume only this touch's optional ghost.
  let actionTouch=null,actionGhost=null;
  const touchActions='.repeat-tray button,.day-skips [data-act="restoreDate"],.day-action [data-ed]';
  document.addEventListener('pointerdown',e=>{actionGhost=null;actionTouch=null;
    const b=e.target.closest(touchActions);if(!b||!e.isPrimary||(e.pointerType!=='touch'&&e.pointerType!=='pen'))return;
    actionTouch={id:e.pointerId,b,x:e.clientX,y:e.clientY};
  },true);
  document.addEventListener('pointermove',e=>{const a=actionTouch;if(a&&e.pointerId===a.id&&Math.hypot(e.clientX-a.x,e.clientY-a.y)>10)actionTouch=null},true);
  document.addEventListener('pointercancel',()=>{actionTouch=null},true);
  document.addEventListener('pointerup',e=>{const a=actionTouch;actionTouch=null;
    if(!a||e.pointerId!==a.id||Math.hypot(e.clientX-a.x,e.clientY-a.y)>10||!a.b.isConnected||
       document.elementFromPoint(e.clientX,e.clientY)?.closest(touchActions)!==a.b)return;
    actionGhost={x:e.clientX,y:e.clientY,t:performance.now()};a.b.click();
  },true);
  document.addEventListener('click',e=>{const g=actionGhost;
    if(g&&e.isTrusted&&e.detail!==0&&performance.now()-g.t<800&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<15){
      actionGhost=null;e.preventDefault();e.stopImmediatePropagation()}
  },true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeRepeatTray()});
  document.addEventListener('pointerdown',e=>{if(trayId&&!e.target.closest('.repeat-swipe.tray-open'))closeRepeatTray()},true);
  document.addEventListener('pointerdown',e=>{const r=e.target.closest('.swipe .row');if(!r||e.button>0)return;if(r.parentElement.classList.contains('tray-open')){closeRepeatTray();swClick=true;setTimeout(()=>swClick=false,250);return}sw={el:r,li:r.parentElement,x:e.clientX,y:e.clientY,dx:0,on:false}});
  document.addEventListener('pointermove',e=>{if(!sw)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;
    if(!sw.on){if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.3){sw.on=true;sw.li.classList.add('dragging');try{sw.el.setPointerCapture(e.pointerId)}catch(_){}}else if(Math.abs(dy)>12){sw=null;return}else return}
    const x=S.tasks.find(y=>y.id===sw.li.dataset.id);sw.dx=(x&&x.repeat)?Math.max(-172,dx):dx;
    sw.el.style.transform=`translateX(${sw.dx}px)`;sw.li.dataset.dir=sw.dx>=0?'r':'l';sw.li.classList.toggle('armed',Math.abs(sw.dx)>90)});
  const swEnd=()=>{if(!sw)return;const s=sw;sw=null;if(!s.on)return;swClick=true;setTimeout(()=>swClick=false,80);s.li.classList.remove('dragging');
    const x=S.tasks.find(y=>y.id===s.li.dataset.id);
    if(x&&x.repeat&&s.dx<-104){S.swiped=true;openRepeatTray(s.li,true)}
    else if(x&&s.dx>90){S.swiped=true;s.el.style.transform='translateX(105%)';setTimeout(()=>toggleDone(x,null),160)}
    else if(x&&!x.repeat&&s.dx<-90){S.swiped=true;s.el.style.transform='translateX(-105%)';x.planned=dayKey(now()+D);save();setTimeout(()=>{sayOverride=pick(['Хорошо, перенесла на завтра.','Ладно, завтра так завтра.']);render()},160)}
    else s.el.style.transform=''};
  document.addEventListener('pointerup',swEnd);document.addEventListener('pointercancel',()=>{if(sw){sw.el.style.transform='';sw.li.classList.remove('dragging');sw=null}});
  // care panel: tap the owl to see mood and hunger, feed right here
  let careFeedOpen=false;
  let careQuiet=0;
  function openCare(feed){if(view!=='home')go('home');if(pane)showPane(0);careFeedOpen=!!feed;$('care').hidden=false;renderCare();careY=scrollY;if(feed&&scrollY>0){careQuiet=Date.now()+900;careY=0;window.scrollTo({top:0,behavior:'smooth'})}}
  function closeCare(){$('care').hidden=true;careFeedOpen=false}
  function renderCare(){
    const st=status(),mood=$('scene').dataset.mood||preview||st.mood;
    renderTags(mood);
    const f=$('careFeed');
    if(S.pause){f.innerHTML=`<button class="care-btn" type="button" data-care="better">Мне лучше</button>`;return}
    if(!careFeedOpen){f.innerHTML=`<button class="care-btn" type="button" data-care="open"><svg aria-hidden="true"><use href="#${S.sick?'f-pill':'i-bowl'}"/></svg>${S.sick?'Вылечить':'Покормить'}</button>`;return}
    const items=[];
    if(S.sick)items.push(stock('pill')?`<button class="pan" type="button" data-care="pill" aria-label="Дать лекарство"><svg aria-hidden="true"><use href="#f-pill"/></svg>×${stock('pill')}</button>`:'');
    Object.keys(FOOD).forEach(k=>{if(stock(k))items.push(`<button class="pan" type="button" data-care="${k}" aria-label="Дать: ${FOOD[k].name}" ${S.hunger>=95?'disabled':''}><svg aria-hidden="true"><use href="#f-${k}"/></svg>×${stock(k)}</button>`)});
    const any=items.some(Boolean)||FRUITS.some(fruitCount);
    f.innerHTML=(any?items.join(''):`<span class="care-empty">${S.sick?'Лекарства нет.':'Запасы пусты.'}</span>`)+`<button class="pan shop" type="button" data-care="shop">Лавка ›</button>`+fruitFood();
  }
  $('care').addEventListener('click',e=>{const b=e.target.closest('[data-care]');if(!b||b.disabled)return;e.stopPropagation();const k=b.dataset.care;
    if(k==='open'){const has=S.sick?stock('pill'):FRUITS.some(fruitCount)||Object.keys(FOOD).some(f=>stock(f));
      if(!has)return offerShop(S.sick?'Лекарства в запасах нет. Марс продаёт его в лавке. Заглянем?':'Запасы пусты, а я бы перекусила. Заглянем к Марсу в лавку?');
      careFeedOpen=true;return renderCare()}
    if(k==='fruitOffer')return offerFruit(b.dataset.fruit);
    if(k==='shop'){closeCare();return go('shop')}
    if(k==='pause'){closeCare();return openPause()}
    if(k==='better'){closeCare();return pauseBetter()}
    feedWith(k)});
  $('hudHunger').addEventListener('click',e=>{e.stopPropagation();openCare(true)});
  document.addEventListener('click',e=>{if($('care').hidden)return;if(e.target.closest('#care')||e.target.closest('#owlSvg')||e.target.closest('#hudHunger'))return;closeCare()},true);
  let careY=0;addEventListener('scroll',()=>{if(!$('care').hidden&&Date.now()>careQuiet&&Math.abs(scrollY-careY)>40)closeCare()},{passive:true});
  document.addEventListener('click',e=>{
    if(swClick&&(e.isTrusted||!e.target.closest(touchActions))){e.stopPropagation();e.preventDefault();return}
    if(e.target.closest('#editor')||e.target.closest('#chat .answers'))return;
    const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
    const a=b.dataset.act,id=b.dataset.id,x=id?S.tasks.find(y=>y.id===id):null;
    if(a==='fruitSell')return fruitAction(b);
    if(a==='pickBranch')return collectBranch(id);
    if(a==='fruitShop'){go('shop');$('fruitMarket').scrollIntoView({block:'center'});return}
    if(a==='go')return go(b.dataset.view,b.dataset.list);
    if(a==='pauseEnd')return pauseEnd(false);
    if(a==='pauseBetter')return pauseBetter();
    if(a==='pauseOpen'){if(S.pause){go('home');return setTimeout(pauseBetter,300)}return openPause()}
    if(a==='pauseStay')return pauseStay();
    if(a==='jar')return openJar();
    if(a==='new')return openEditor(null);
    if(a==='edit'){closeRepeatTray();return openEditor(id)}
    if(a==='skipDate'||a==='restoreDate'){changeRepeatDate(x,b.dataset.day,a==='restoreDate');render();return}
    if(a==='done'&&x){return toggleDone(x,b.closest('.row'))}
    else if(a==='togglePlan'&&x){if(x.planned===planDay())unseeToday(x);x.planned=x.planned===planDay()?null:planDay();const n=todayTasks().filter(y=>!y.repeat).length;if(x.planned&&!closed()){if(S.today.energy==='low'&&n>1)sayOverride=`Сил сегодня мало, а в дне уже ${cnt(n,'дело','дела','дел')}. Может, хватит одного?`;else if(n>3)sayOverride=`Уже ${cnt(n,'дело','дела','дел')} на сегодня. Может, что-то на завтра?`}}
    else if(a==='unplan'&&x){x.planned=null;unseeToday(x)}
    else if(a==='delete'){S.tasks=S.tasks.filter(y=>y.id!==id)}
    else if(a==='toggleDone'){showDone=!showDone}
    else if(a==='toggleDoneRepeats'){S.hideDoneRepeats=!S.hideDoneRepeats;save()}
    else if(a==='toggleListDone'){showListDone=!showListDone}
    else if(a==='listMenu'){listMenu=listMenu?false:true;confirmDel=null;gatherSel=[]}
    else if(a==='renameList'){listMenu='rename'}
    else if(a==='colorList'){listMenu='color'}
    else if(a==='gatherList'){listMenu='gather';gatherSel=[]}
    else if(a==='gatherPick'){gatherSel=gatherSel.includes(id)?gatherSel.filter(y=>y!==id):gatherSel.concat(id)}
    else if(a==='gatherGo'){const ids=gatherSel;listMenu=false;gatherSel=[];render();return startPlant(null,ids)}
    else if(a==='listColor'){const l=S.lists.find(y=>y.id===openList);if(l)l.color=b.dataset.c;listMenu=false}
    else if(a==='addList'){const f=$('newListForm');f.hidden=false;$('newListInput').focus();return}
    else if(a==='askDel'){confirmDel=b.dataset.list;listMenu=false}
    else if(a==='cancelDel'){confirmDel=null}
    else if(a==='delList'){const lid=b.dataset.list;S.tasks.forEach(x=>{if(x.list===lid)x.list='inbox'});S.lists=S.lists.filter(l=>l.id!==lid);confirmDel=null;view='lists'}
    else if(a==='newGoal'){startPlant();return}
    else if(a==='coach'){coachGo();return}
    else if(a==='coachCall'){coachCall();return}
    else if(a==='pastePlan'){planDraft=null;openPlanSheet();return}
    else if(a==='goals'){if(view!=='home'){go('home');showPane(1)}else showPane(1,true);window.scrollTo({top:0,behavior:'auto'});return}
    else if(a==='homeOwl'){if(view!=='home')go('home');else{window.scrollTo({top:0,behavior:calm()?'auto':'smooth'});showPane(0,true)}return}
    else if(a==='sky'){sayOverride=S.goals.some(g=>g.doneAt)?'Звёзды в небе — твои достигнутые цели.':'Здесь будут загораться звёзды — твои достигнутые цели.'}
    else if(a==='lights'){S.lightsOff=!S.lightsOff;const sl=status().mood==='sleep';
      sayOverride=S.lightsOff?(sl?'М-м… Спасибо. В темноте спится слаще.':'Гирлянда погасла. Нажми на неё ещё раз — зажжётся.'):(sl?'Ой… Кто зажёг свет? Я же сплю.':'Гирлянда горит. Так уютнее!')}
    else if(a==='buy'){buy(b.dataset.food)}
    else if(a==='mars'){marsPoke();return}
    else if(a==='bell'){marsBell();return}
    else if(a==='lantern'){sayOverride=lanternTalk()}
    else if(a==='door'){if(!DEMO.render)return openHomeLibrary();S.doorNew=false;return go('hall')}
    else if(a==='lockedDoor'){$('hallSay').textContent=pick(['Заперто. Ключ — у Марса в лавке.','Дёргаю ручку… заперто. Марс говорит, там пыльно.','За этой дверью тихо. Ключ — у Марса.']);return}
    else if(a==='outside'){$('hallSay').textContent=pick(['Дверь на улицу. Погуляем, когда потеплеет?','За дверью — сад и тропинка. Сова пока домоседка.']);return}
    else if(a==='xmasTree'){$('hallSay').textContent=pick(['Ёлка! Пахнет хвоей и мандаринами.','Скоро Новый год! Как нарядим ёлку?','Огоньки мигают — как звёзды за окном.']);openTree();return}
    else if(a==='wardrobe'){$('hallSay').textContent=pick(['Пальто, шляпа и шарф прежнего хозяина. Марс их бережёт.','Сапоги у двери — на случай дождя.']);return}
    else if(a==='fire'){libOwlArrive();return fireTap()}
    else if(a==='woodpile'){const n=S.lib.logs||0;libSayNow=n?`В поленнице ${cnt(n,'полено','полена','поленьев')}. Они спасут камин в день без чтения.`:'Поленница пустая. Прочитаешь на половину нормы больше — появится полено про запас.';return render()}
    else if(a==='libOwl'&&!libOwlHere()){libOwlArrive();return}
    else if(a==='libOwl'){libSayNow=status().mood==='sleep'?'Хр-р… (сова спит над книжкой)':LIB_OWL[libOwlN++%LIB_OWL.length];return render()}
    else if(a==='portrait'){libSayNow='Это прежний хозяин дома, старый филин-книжник. Марс говорит, он прочитал все книги в городе.';return render()}
    else if(a==='bookNew'){setTimeout(libOwlArrive,900);return libSheet('new')}
    else if(a==='book'){setTimeout(libOwlArrive,900);return libSheet('book',id)}
    else if(a==='bookLog'){return openHomeProgress(id)}
    else if(a==='normSet'){setTimeout(libOwlArrive,900);return libSheet('norm')}
    else if(a==='owlNote'){return go('library')}
    else if(a==='yarn'){if(view!=='home'||pane!==0)return;$('say').textContent=yarnPlay();return}
    else if(a==='shelf'){const bs=myBooks(),r=bs.find(b=>b.status==='reading');sayOverride=!bs.length?(libOn()?'Полочка пока пустая. Здесь будут книги, которые ты читаешь, — их ставим в библиотеке.':'Полочка пока пустая.'):r?`Ты сейчас читаешь «${short(r.title,26)}». Мне тоже интересно!`:`На полочке ${cnt(bs.length,'книга','книги','книг')}. Остальные — в библиотеке.`}
    else if(a==='feed'){return openCare(true)}
    else if(a==='goal'){return openGoal(id)}
    else if(a==='plant'){return startPlant()}
    else if(a==='star'){const g=S.goals.find(y=>y.id===id);if(g)sayOverride=`«${g.title}» — достигнута ${new Date(g.doneAt).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}.`}
    else if(a==='openLetter'){return openTalk(b.dataset.kind)}
    else if(a==='chatClose'){return closeTalk(!!(T&&T.atEnd))}
    else if(DEMO.actions[a]){if(DEMO.actions[a](b)==='stop')return}
    render();
  });
  let pokeN=0,tickleN=0;
  const TICKLE=['Ой, щекотно! Хи-хи-хи!','Ух-ху-ху! Перестань, щекотно!','Хи-хи! Я же плюшевая, мне щекотно.'];
  function pokeLine(){
    const st=status(),mood=preview||st.mood,items=st.items,next=items.find(x=>!x.done),left=items.filter(x=>!x.done).length;
    if(S.pause&&!tourOn)return pauseLine(); // v59.2: on a pause the owl only keeps her company, no talk of tasks
    const ctx=[];
    if(st.hz==='yellow'&&mood!=='sleep')ctx.push(pick(['Хочу кушать…','Хочу кушать. Может, рыбку?']));
    if(mood==='sulky')ctx.push(pick(['Хм. Я всё ещё дуюсь. Сделай одно дело, и я оттаю.','Я нахохлилась… Сделай что-нибудь, и перестану.']));
    else if(mood==='angry')ctx.push(pick(['Я голодная и злая! Покорми меня.','Есть хочу! Прямо сейчас!']));
    else if(mood==='sick')ctx.push(pick(['Апчхи… Мне нужно лекарство из лавки.','Мне плохо. Дела меня не вылечат, только лекарство.']));
    else if(mood==='sleep')ctx.push('Сплю… Давай тихонечко.');
    else if(mood==='sleep')ctx.push(pick(['Сплю… Ух… Завтра поговорим.','Тс-с, я сплю. Дела на завтра можно выбрать в календаре.']));
    else if(mood==='sad')ctx.push(pick(['Мне немножко грустно. Давай начнём с самого маленького дела?','Я скучаю по сделанным делам. Возьмёмся за одно?']));
    if(letter('morning')&&mood!=='sleep')ctx.push('На почте письмо от меня. Прочитаешь?');
    if(st.allDone)ctx.push('Сегодня всё сделано. Можно гордиться собой!');
    else if(next&&mood!=='sleep')ctx.push(left===1?`Осталось одно дело: «${next.title}». Справимся!`:`Осталось ${cnt(left,'дело','дела','дел')}. Может, начнём с «${next.title}»?`);
    else if(!items.length&&!closed())ctx.push('День пока пустой. Выберем вместе, что сделать?');
    if(S.streak>=2)ctx.push(`У нас уже ${cnt(S.streak,'день','дня','дней')} подряд. Я считаю!`);
    const gs2=nextGoalStep();if(gs2&&!closed())ctx.push(`Возьмём «${short(gs2[1].title,26)}» для цели?`);
    ctx.push(pick(['Ух-ху! Просто захотелось поздороваться.','Щекотно!','А ты знала, что совы вертят головой почти по кругу?','Мы летаем бесшумно: у наших перьев мягкие края.']));
    return ctx[pokeN++%ctx.length];
  }
  function pokeOwlForCare(){
    const tickled=owlPoke();
    $('say').textContent=tickled?TICKLE[tickleN++%TICKLE.length]:pokeLine();
    if($('care').hidden)openCare(false);
  }
  $('owlSvg').addEventListener('click',e=>{e.stopPropagation();pokeOwlForCare()});
  $('careDismiss').onclick=e=>{e.preventDefault();e.stopPropagation();closeCare()};
  $('care').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeCare()}});
  $('bubble').addEventListener('click',()=>pane===2?marsPoke():owlAway()?go('library'):openTalk('chat'));
  $('bubble').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pane===2?marsPoke():openTalk('chat')}});
  $('newListForm').addEventListener('submit',e=>{e.preventDefault();const v=$('newListInput').value.trim();if(!v)return;S.lists.push({id:uid(),name:v});$('newListInput').value='';$('newListForm').hidden=true;render()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('goalSheet').hidden&&openGoalId)closeGoal();else if(E)closeEditor();else if(T)closeTalk(!!T.atEnd)}});

  // swipe from the left edge on any other screen: back to the owl (the portrait left the shelf in v30)
  {let es=null;
   document.addEventListener('pointerdown',e=>{es=(view!=='home'&&e.clientX<28&&!document.querySelector('.sheet.open, #chat:not([hidden])'))?{x:e.clientX,y:e.clientY}:null},{passive:true});
   document.addEventListener('pointermove',e=>{if(!es)return;const dx=e.clientX-es.x,dy=Math.abs(e.clientY-es.y);if(dy>40){es=null;return}if(dx>70){es=null;go('home')}},{passive:true});
   document.addEventListener('pointerup',()=>{es=null},{passive:true})}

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
      const toWin=T.kind==='goal'||T.kind==='harvest';view='home';if(toWin)setTimeout(()=>showPane(1),0);else{setTimeout(()=>showPane(0),0);if(T.kind!=='chat'&&T.kind!=='goalcheck')setTimeout(cheer,250)}
    }
    if(T&&T.kind==='intro'&&!finished){S.onboarded=true;S.startDay=today()}
    sheetHide($('chat'));document.body.style.overflow='';T=null;render();
  }
  const finishBtn=label=>{if(T)T.atEnd=true; // the talk is over: closing it with ✕ now counts as finished (v45: the evening letter came back)
    box().innerHTML=`<button class="primary" type="button">${esc(label)}</button>`;box().querySelector('button').onclick=()=>closeTalk(true)};
  const later=(fn,ms)=>setTimeout(fn,ms||450);

  // Знакомство прямо на главном экране: подсветка элемента и объяснение совы
  let tourOn=false,tourI=0,tourLists=null;
  const TOUR=[
    {t:'#scene',text:()=>'Привет! Я сова, и теперь я живу здесь, рядом с тобой. Как ты меня назовёшь?',ui:'name'},
    {t:'#scene',text:()=>(S.owlName?`${S.owlName}… Мне нравится! `:'Хорошо, я просто Сова. ')+'По мне сразу видно, как идут дела. Нажми на меня — увидишь настроение и сытость, там же можно покормить. Нажмёшь на мои слова — поговорим.'},
    {t:'.hud',text:()=>'Наверху твои листья. Я дарю их за сделанные дела, а в лавке на них покупается еда: к вечеру я проголодаюсь. А фонарик рядом — мой ночник. Он горит, когда за день сделано хоть одно дело, а остальные перенесены. Без него мне темно, так что иногда я буду просить о помощи!'},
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
    const card=$('coachCard'),o=$('owlSvg').getBoundingClientRect(),c=card.getBoundingClientRect();
    const inView=!pane&&view==='home'&&o.bottom>o.height*.4&&o.top<innerHeight-o.height*.4;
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
  addEventListener('scroll',()=>{if(tourOn)placeSpot()},{passive:true});
  addEventListener('resize',()=>{if(tourOn)placeSpot()});
  if(window.visualViewport){visualViewport.addEventListener('resize',()=>{if(tourOn)placeSpot()});visualViewport.addEventListener('scroll',()=>{if(tourOn)placeSpot()})}

  // Свободный разговор (по нажатию на реплику совы). Без ИИ — меню тем; с ИИ здесь будет живой диалог.
  const FACTS=['Совы могут повернуть голову почти на три четверти круга. Глаза у нас не двигаются, вот и вертим головой.','У нас в шее четырнадцать позвонков, вдвое больше, чем у людей. Поэтому голова и вертится так ловко.','Мы летаем почти бесшумно: края наших перьев мягкие, как бахрома.','Пучки перьев на голове — не уши. Настоящие уши спрятаны по бокам, и у многих сов одно ухо чуть выше другого: так легче понять, откуда шорох.','Перья вокруг глаз — это лицевой диск. Он собирает звуки к ушам, как тарелка-антенна.','Сипуха может поймать мышь в полной темноте, только по шороху.','Бородатая неясыть слышит мышь под снегом и ныряет за ней прямо в сугроб.','Вблизи мы видим неважно. То, что у самого клюва, мы ощупываем жёсткими пёрышками-щетинками.','Многие совы и днём видят хорошо. Белая сова вообще охотится днём: полярным летом ночи нет.','У белой совы перья даже на пальцах. Получаются тёплые тапочки.','Глаза мы не двигаем, зато у нас есть третье веко. Оно прозрачное и протирает глаз, как дворник стекло.','Моргаем мы верхним веком, как ты. А когда спим, закрываем глаза нижним.','Пальцы у нас хитрые: внешний поворачивается назад. Два пальца вперёд, два назад — так добычу не упустишь.','Мелкую добычу совы глотают целиком, а всё несъедобное потом отрыгивают аккуратным комочком. Только не за столом!','Одна сипуха за год ловит около тысячи мышей. Фермеры таким соседкам рады.','Многие совы почти не пьют: воды им хватает из еды.','В мире больше двухсот видов сов. Самая маленькая, сычик-эльф, весит около сорока граммов — как пачка жвачки.','Филин — самая большая сова Европы. Крылья у него раскрываются почти на два метра.','Самая крупная сова в мире — рыбный филин. Он живёт на Дальнем Востоке и ловит рыбу в речках.','Совы есть на всех континентах, кроме Антарктиды.','Гнёзд мы обычно не строим: селимся в дуплах, в чужих гнёздах и даже в норах.','Кроличий сыч живёт в норе. Если его потревожить, он шипит, как гремучая змея. Хитро, правда?','Птенцы вылупляются не разом, а по очереди, через день-два. Поэтому в гнезде они разного роста.','Совята часто вылезают из гнезда раньше, чем умеют летать, и лазают по веткам, цепляясь клювом и когтями.','Многие совы живут парой много лет и чистят друг другу пёрышки клювом. Это совиная нежность.','«Ух-ху» кричит неясыть. А сипуха не ухает вовсе: она шипит и пронзительно визжит.','Зимой ушастые совы собираются на деревьях компаниями, иногда по двадцать сов и больше.','Наши перья плохо держат воду. В сильный дождь мы прячемся и ждём, пока он кончится.','Домовый сыч был птицей Афины, богини мудрости. Его даже чеканили на древних монетах.','В Японии сова — к удаче. Её название звучит похоже на «без трудностей».'];
  let factN=Math.floor(Math.random()*5);
  function C1(){const mood=preview||status().mood;
    say(mood==='sulky'?'Хм. Ну давай поговорим. Хотя я немножко дуюсь.':mood==='sleep'?'Ух… Ты меня разбудила. Ладно, давай поговорим.':mood==='hungry'||mood==='angry'?'Привет! На голодный желудок говорить трудно, но я постараюсь.':mood==='sick'?'Апчхи… Привет. Говорить могу, только тихонько.':mood==='sad'?'Привет. Хорошо, что ты зашла.':pick(['Привет! О чём поговорим?','Ух-ху! Я вся внимание.']));
    later(chatMenu,500)}
  function chatMenu(){
    const o=[];
    if(letter('morning')&&!closed())o.push(['Давай соберём день',()=>openTalk('morning')]);
    if(letter('evening'))o.push(['Давай подведём день',()=>openTalk('evening')]);
    o.push([letter('week')?'Давай оглянемся на неделю':'Оглянуться на неделю',()=>openTalk('week')]);
    o.push(['Как ты?',Chow],['Наши цели',Cgoals],[closed()?'Что у меня на завтра?':'Что у меня на сегодня?',Ctoday],['Запиши мысль',Cnote],['Расскажи что-нибудь',Cfact],['Пока!',Cbye]);
    buttons(o)}
  const more=()=>later(()=>{say(pick(['Что-нибудь ещё?','О чём ещё поговорим?']));chatMenu()},700);
  function Chow(){const mood=preview||status().mood;
    const m={happy:'Отлично! Когда ты делаешь дела, у меня крылья сами хлопают.',ok:'Хорошо, спокойно. Сижу, смотрю в окно.',sad:'Немножко грустно. Но стоит тебе сделать одно дело, и мне станет лучше.',hungry:'Хочу кушать. В запасах что-нибудь осталось?',angry:'Злая и голодная! Покорми меня, тогда поговорим нормально.',sick:'Болею… Голова кружится. Мне нужно лекарство из лавки.',sulky:'Нахохлилась я. Дела стоят, и мне от этого неуютно. Одно сделанное дело, и я оттаю.',sleep:'Сонная. Вообще-то совы ночью не спят, но я домашняя.'};
    say(m[mood]||m.ok);
    if(mood==='hungry'||mood==='angry'||mood==='sick')return later(()=>buttons([[mood==='sick'?'Вылечить':'Покормить',()=>{closeTalk(false);openCare(true)}],['Потом',more]]),500);
    more()}
  function Ctoday(){const items=todayTasks(),left=items.filter(x=>!x.done),when=closed()?'На завтра':'Сегодня';
    if(!items.length){say(`${when} пока ничего не выбрано. Выберем?`);
      return buttons([['Давай',()=>{const c=candidates();say(c.length?'Отметь самое главное, лучше не больше трёх.':'Напиши, что хочешь сделать. Можно одно дело.');pickList(c,{multi:true,custom:true,doneLabel:'Готово'},ch=>{ch.forEach(applyChoice);say(`Добавила: ${ch.map(c=>'«'+c.title+'»').join(', ')}. Я в тебя верю!`);more()})}],['Не сейчас',more]])}
    say(`${when} у тебя ${cnt(items.length,'дело','дела','дел')}: ${items.map(x=>'«'+x.title+'»').join(', ')}. Сделано ${items.length-left.length} из ${items.length}.`);
    if(left.length&&!closed())later(()=>say(left.length===1?'Осталось совсем чуть-чуть. Я рядом.':'Начни с самого простого, а я буду рядом.'),600);
    more()}
  function Cnote(){say('Что записать?');textInput('Например: купить подарок маме',v=>{S.tasks.push({id:uid(),title:v,list:'inbox',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:null,done:false,doneAt:null,created:now()});save();
    say(pick(['Записала во «Входящие». Разберём, когда будет время.','Готово, мысль во «Входящих».']));more()})}
  function Cfact(){say(FACTS[factN++%FACTS.length]);later(()=>buttons([['Ещё!',Cfact],['Хватит',more]]),400)}
  function Cgoals(){const gs=activeGoals();
    if(!gs.length){say('Целей пока нет. Цель — это несколько дел к одному сроку. Придумаем?');return buttons([['Давай',()=>openTalk('goal')],['Потом',more]])}
    say(gs.map(g=>{const ts=goalSteps(g),w=wiltOf(g);return `«${g.title}»: сделано ${ts.filter(stepDone).length} из ${ts.length}${w?(w===2?', растение чахнет':', растение подвяло'):''}`}).join('\n'));
    const nx=nextGoalStep();
    if(!nx)return more();
    later(()=>{say(`Следующее дело — «${nx[1].title}». Возьмём ${closed()?'на завтра':'на сегодня'}?`);buttons([['Да',()=>{stepToToday(nx[0],nx[1]);say('Добавила. Росток ждёт!');more()}],['Не сейчас',more]])},600)}
  // Новая цель (Ц1–Ц7): название → зачем → как пойму → дела (из списков или новые) → срок → семечко
  const newTask=title=>({id:uid(),title,list:'goals',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:null,done:false,doneAt:null,created:now()});
  function G1(){
    const pre=goalPre||{};goalPre=null;T.g={title:null,tasks:(pre.tasks||[]).slice(),fresh:[]};
    if(pre.title){T.g.title=pre.title.slice(0,60);say(`Новая цель — «${T.g.title}»!`);return later(G2,600)}
    say(T.g.tasks.length?`Соберём ${cnt(T.g.tasks.length,'дело','дела','дел')} в цель. Как она называется?`:pick(['Новая цель! Чего ты хочешь добиться?','Новая цель! К чему хочешь прийти?']));
    textInput('Например: пробежать 5 км',v=>{T.g.title=v.slice(0,60);G2()})}
  function G2(){say('Почему это важно для тебя?');const w=v=>{T.g.why=v;G3()};
    buttons([['Чтобы гордиться собой',w],['Для здоровья',w],['Для работы или денег',w],['Для радости',w],['Своё…',()=>textInput('Почему это важно',w)]])}
  function G3(){say('Как ты поймёшь, что получилось? Чтобы потом честно сказать «да».');textInput('Например: пробегу 5 км без остановки',v=>{T.g.doneWhen=v;G3a()},'Пропустить')}
  function G3a(){say('Насколько это реально сейчас? Ответь честно, я не строгая.');
    buttons([['Вполне реально',G4],['Страшновато, но хочу',()=>{say('Это нормально. Начнём с маленького дела — дальше будет легче.');later(G4,700)}],
      ['Сложно — давай поменьше',()=>{say('Давай. Какую часть возьмём на этот раз?');textInput('Например: пробежать 2 км',v=>{T.g.title=v.slice(0,60);say('Отличная цель. Её точно можно достичь.');later(G4,700)})}]])}
  const gCount=()=>T.g.tasks.length+T.g.fresh.length;
  function G4(){
    if(gCount()>=3)return G5();
    const free=S.tasks.filter(x=>!x.done&&!x.goal&&!x.repeat&&!T.g.tasks.includes(x.id));
    if(!gCount()&&free.length){say('Цель — это несколько дел, хотя бы три. Возьмём дела из списков или придумаем новые?');
      return buttons([['Возьму из списков',()=>{say('Отметь, какие дела войдут в цель.');pickList(free.map(x=>({key:x.id,title:x.title,src:listName(x.list)})),{multi:true,custom:true,doneLabel:'Готово'},ch=>{ch.forEach(it=>it.key==='new'?T.g.fresh.push(it.title):T.g.tasks.push(it.key));G4n()})}],['Придумаем новые',G4n]])}
    G4n()}
  function G4n(){const n=gCount();
    if(n>=8)return G5();
    say(n===0?'Цель — это несколько дел, одно за другим, хотя бы три. Какое первое? Лучше маленькое, чтобы начать было легко.':n<3?pick(['Какое следующее?','А после него?']):pick(['Что дальше? Если это всё — так и скажи.','Ещё одно дело или это всё?']));
    textInput(n?'Следующее дело':'Первое дело',v=>{if(!v)return G5();T.g.fresh.push(v);G4n()},n>=3?'Это все дела':null)}
  // the deadline is required: without it the plant cannot tell whether it is on time
  function G5(){say('К какому сроку? Без срока я не пойму, успеваем ли мы.');
    const set=days=>{T.g.due=dayKey(now()+days*D);G5b()};
    buttons([['Через месяц',()=>set(30)],['Через два месяца',()=>set(60)],['Через три месяца',()=>set(91)],['Выберу дату',()=>{
      box().innerHTML=`<form class="inline"><input type="date" min="${dayKey(now()+D)}" aria-label="Срок цели"><button type="submit">Готово</button></form>`;
      const f=box().querySelector('form');f.onsubmit=e=>{e.preventDefault();const v=f.querySelector('input').value;if(!v)return;me(fmtDay(v));clearBox();T.g.due=v;setTimeout(G5b,250)}}]])}
  // the pace: more than about one task a week sounds heavy — the owl asks gently, without insisting
  function G5b(){const n=gCount(),wk=Math.max(1,Math.round(dayDiff(T.g.due,now())/7));
    if(n/wk>1.5){say(`Это ${cnt(n,'дело','дела','дел')} за ${cnt(wk,'неделю','недели','недель')} — больше одного в неделю. Посильно?`);
      return buttons([['Да, справлюсь',G6],['Дай больше времени',()=>{T.g.due=dayKey(keyToTime(T.g.due)+30*D);say(`Хорошо, срок — ${fmtDay(T.g.due)}. Так спокойнее.`);later(G6,700)}]])}
    say(n>=wk||Math.round(wk/n)<2?'Примерно по делу в неделю. Спокойный темп.':`Примерно по делу в ${cnt(Math.round(wk/n),'неделю','недели','недель')}. Можно не спешить.`);later(G6,700)}
  function G6(){
    const linked=[...new Set(T.g.tasks)].map(id=>S.tasks.find(x=>x.id===id)).filter(x=>x&&!x.repeat&&!x.goal);
    const fresh=T.g.fresh.map(newTask);
    const missing=[...linked,...fresh].filter(x=>!x.due);
    const dates=new Map();
    function ask(i){
      if(i>=missing.length)return saveGoal();
      const task=missing[i];say(`К какой дате выполнить «${task.title}»?`);
      box().innerHTML=`<form class="inline"><input type="date" aria-label="Срок дела" required><button type="submit">Готово</button></form>
        <button type="button" class="link">К сроку цели · ${fmtDay(T.g.due)}</button>`;
      const accept=v=>{if(!v||dates.has(task.id))return;dates.set(task.id,v);me(fmtDay(v));clearBox();ask(i+1)};
      box().querySelector('form').onsubmit=e=>{e.preventDefault();accept(box().querySelector('input').value)};
      box().querySelector('.link').onclick=()=>accept(T.g.due);
    }
    ask(0);
    function saveGoal(){
    const g={id:uid(),title:T.g.title,why:T.g.why||null,doneWhen:T.g.doneWhen||null,due:T.g.due,created:now(),doneAt:null,plant:null};S.goals.push(g);T.goal=g;
    for(const x of [...linked,...fresh]){x.goal=g.id;x.goalDueRequired=true;if(!x.due)x.due=dates.get(x.id)}
    S.tasks.push(...fresh);save();
    say(`Цель «${g.title}» есть: ${cnt(goalTasks(g).length,'дело','дела','дел')} до ${fmtDay(g.due)}.`);later(G7,700)}}
  function G7(){const g=T.goal,ks=seedKinds();
    if(sillGoals().length>=POTS){say('На подоконнике три цели. Эту можно посадить вместо другой — в её карточке. А дела можно делать уже сейчас.');return later(G8,700)}
    if(!ks.length){say('Чтобы цель росла на подоконнике, нужно семечко. Его продаёт Марс в лавке. Заглянем?');
      return buttons([['В лавку',()=>{closeTalk(false);marsSay='Семечко для цели? Прошу, выбирайте, сударыня.';go('shop')}],['Потом',G8]])}
    if(ks.length===1){plantGoal(g,ks[0]);say(`Посадила! ${PLANTS[g.plant]} уже в горшке.`);return later(G8,700)}
    say('Какое семечко посадим?');buttons(ks.map(k=>[PLANTS[k],()=>{plantGoal(g,k);say(`Посадила! ${PLANTS[k]} уже в горшке.`);later(G8,600)}]))}
  function G8(){const g=T.goal,x=goalTasks(g).find(y=>!y.done&&!y.repeat&&y.planned!==planDay());
    if(!x)return G9();
    say(`Первое дело — «${x.title}». Возьмём его ${closed()?'на завтра':'на сегодня'}?`);buttons([['Да',()=>{stepToToday(g,x);G9()}],['Не сейчас',G9]])}
  function G9(){say(FRUITS.includes(T.goal.plant)?'Сделай все дела и сорви плод. Получишь звезду!':T.goal.plant?'Росток растёт, когда ты делаешь дела этой цели. Отстанем от срока — подвянет. Сделаешь все — за окном загорится звезда.':'Каждое сделанное дело приближает цель. Все сделаешь — загорится звезда за окном.');finishBtn('Готово')}
  // Цель достигнута (Ж1–Ж2)
  function H1(){const g=T.goal;if(FRUITS.includes(g.plant))say('Плод созрел! Как ты себя чувствуешь?');else say(`Все дела сделаны${g.plant?', '+(BLOOM[g.plant]||'росток вырос'):''}! Цель «${g.title}» достигнута. Как ты себя чувствуешь?`);
    const talk=T,h=()=>{if(T!==talk)return;if(FRUITS.includes(g.plant))return fruitPrompt(g);H2()};buttons([['Горжусь собой',h],['Рада, что получилось',h],['Хочу новую цель',h],['Своё…',()=>textInput('Как ты себя чувствуешь',h)]])}
  function H2(){owlFace('love');const g=T.goal,bonus=5*goalSteps(g).length+(SEEDS[g.plant]&&SEEDS[g.plant].hard?HARD_BONUS:0);g.doneAt=now();gain(bonus);S.wins.push({day:today(),text:'Цель: '+g.title});save();
    say(skyGoals().includes(g)?'За окном зажглась твоя звезда!':'Новая звезда ждёт в разделе «Выбрать звёзды».');finishBtn(`Посмотреть · +${lv(20+bonus)}`)}
  // Разговор о цели (К1–К3), раз в месяц или по желанию
  function K1(){const g=T.goal;say(`«${g.title}». Эта цель всё ещё твоя?`);
    buttons([['Да, иду дальше',K2],['Разобрать подробнее',()=>{closeTalk(false);coachGo(g.id)}],['Уже неважна',K3]])} // v49: the deep talk in the chat replaces «поменять дела или срок» — the coach does exactly that
  function K2(){const g=T.goal,s=goalTasks(g).find(y=>!y.done&&!y.repeat&&y.planned!==planDay());
    if(!s){say(goalDone(g)?'Все дела сделаны — пора зажигать звезду! Нажми на горшок у окна.':'Все дела цели уже в плане. Так держать!');return finishBtnNo('Хорошо')}
    say(`Следующее дело — «${s.title}». Возьмём ${closed()?'на завтра':'на сегодня'}?`);
    buttons([['Да',()=>{stepToToday(g,s);say('Добавила. Росток ждёт!');finishBtnNo('Закрыть')}],['Не сейчас',()=>{say('Хорошо. Цель подождёт.');finishBtnNo('Закрыть')}]])}
  function K3(){const g=T.goal;say('Бывает, цели меняются, и это нормально. Убрать её?');
    buttons([['Убрать',()=>{dropGoal(g);save();say('Убрала. Её дела остались в списках.');finishBtnNo('Закрыть')}],['Оставить',()=>{say('Оставим. Может, ещё прорастёт.');finishBtnNo('Закрыть')}]])}
  const finishBtnNo=label=>{box().innerHTML=`<button class="primary" type="button">${esc(label)}</button>`;box().querySelector('button').onclick=()=>closeTalk(false)};
  function Cbye(){say(pick(['Пока! Я рядом.','Ух-ху, до встречи!']));finishBtn('Закрыть')}

  // Утро
  function U1(){say(talkLine('morning'));
    const setE=e=>{S.today.energy=e;S.energy=S.energy||{};S.energy[today()]=e};
    buttons([['Мало',()=>{setE('low');lowStreak()>=3?U2h():U2()}],['Средне',()=>{setE('mid');U4()}],['Много',()=>{setE('high');U4()}]])}
  function lowStreak(){let n=0;for(let i=0;i<14;i++){if((S.energy||{})[dayKey(now()-i*D)]==='low')n++;else break}return n}
  function healthList(){return S.lists.find(l=>/здоров/i.test(l.name))||null}
  function U2h(){const n=lowStreak();say(`Уже ${n}-й день подряд сил мало. Я за тебя переживаю.`);
    later(()=>{const hl=healthList();say(hl?`Давай заглянем в список «${hl.name}»? Может, там есть то, что вернёт силы.`:'Давай подумаем, что могло бы вернуть силы? Сон, прогулка, врач?');
      buttons([['Давай',U2h2],['Не сейчас',U2]])},700)}
  function U2h2(){const hl=healthList();const items=hl?S.tasks.filter(x=>x.list===hl.id&&!x.done&&!x.repeat).map(x=>({key:x.id,title:x.title})):[];
    say(items.length?'Что из этого возьмём сегодня? Одного хватит.':'Напиши одно маленькое дело для себя на сегодня.');
    pickList(items,{multi:false,custom:true},ch=>{const it=ch[0];if(it.key==='new'){S.tasks.push({id:uid(),title:it.title,list:hl?hl.id:'inbox',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:planDay(),done:false,doneAt:null,created:now()})}else applyChoice(it);
      S.today.minimal=true;say('Хорошо. Сегодня только это, и это уже забота о себе.');later(U9,700)})}
  function U2(){say(talkLine('low'));
    buttons([['Давай',U3],['Нет, возьму больше',U4],['Сегодня отдохну',R1]])}
  function U3(){const c=candidates();say(c.length?'Какое одно дело возьмём?':'Напиши одно маленькое дело на сегодня.');pickList(c,{multi:false,custom:true,extra:['Сегодня без дел',R1]},ch=>{applyChoice(ch[0]);S.today.minimal=true;U9()})}
  function U4(){
    const y=dayKey(now()-D),yd=S.tasks.filter(x=>x.done&&x.planned===y);
    if(yd.length)say(pick([`Вчера ты сделала ${cnt(yd.length,'дело','дела','дел')}, в том числе «${yd[0].title}». Здорово!`,`Вчера у тебя получилось ${cnt(yd.length,'дело','дела','дел')}. Я это запомнила.`]));
    later(()=>U4t(()=>todayTasks().filter(x=>!x.repeat).length?U5():U6()),yd.length?700:0);
  }
  // the evening was skipped: yesterday's undone tasks went quietly to the calendar — offer them now
  function U4t(next){const tl=S.tails&&S.tails.day===today()?S.tails.ids.map(id=>S.tasks.find(x=>x.id===id)).filter(x=>x&&!x.done&&!x.planned):[];S.tails=null;
    if(!tl.length)return next();
    say(tl.length===1?`Вчера не успели «${tl[0].title}». Возьмём сегодня?`:`Вчера не успели: ${tl.map(x=>'«'+x.title+'»').join(', ')}. Что-то возьмём сегодня?`);
    if(tl.length===1)return buttons([['Да',()=>{tl[0].planned=planDay();next()}],['Не сегодня',next]]);
    pickList(tl.map(x=>({key:x.id,title:x.title})),{multi:true,doneLabel:'Взять',extra:['Не сегодня',next]},ch=>{ch.forEach(applyChoice);next()})
  }
  function U5(){say(`Вчера вечером ты уже выбрала на сегодня: ${todayTasks().filter(x=>!x.repeat).map(x=>'«'+x.title+'»').join(', ')}. Оставляем так?`);buttons([['Да',U7],['Поменять',U6],['Сегодня без дел',R1]])}
  function U6(){const c=candidates(),lim=dayLimit()===2?'двух':'трёх';
    say(!c.length?'Что хочешь сделать сегодня? Напиши одно дело, можно совсем маленькое.':pick([`Что берём на сегодня? Отметь самое главное, лучше не больше ${lim}.`,`Что важного сегодня? Выбери до ${lim} дел.`]));
    pickList(c,{multi:true,custom:true,doneLabel:'Готово',extra:['Сегодня без дел',R1]},ch=>{ch.forEach(applyChoice);todayTasks().filter(x=>!x.repeat).length>dayLimit()?U6a():U7()})}
  const light=()=>S.lightUntil&&now()<S.lightUntil;
  function dayLimit(){return S.today.energy==='low'?1:light()?2:3}
  function U6a(){const n=todayTasks().filter(x=>!x.repeat).length;say(S.today.energy==='low'?`Сил сегодня мало, а дел уже ${n}. Давай оставим одно, самое важное? Остальные подождут в списке.`:(dayLimit()===2?'Мы договорились на эту неделю брать по два дела. Какие два самые важные?':'Многовато для одного дня. Какие три самые важные? Остальные останутся в списке.'));
    const items=todayTasks().filter(x=>!x.repeat).map(x=>({key:x.id,title:x.title}));
    pickList(items,{multi:true,doneLabel:'Оставить эти'},ch=>{const keep=new Set(ch.map(c=>c.key));items.forEach(it=>{if(!keep.has(it.key)){const x=S.tasks.find(y=>y.id===it.key);if(x)x.planned=null}});U7()})}
  function U7(){
    const t=now(),pd=planDay();
    const soon=S.tasks.filter(x=>!x.done&&!x.repeat&&x.list!=='inbox'&&x.planned!==pd&&x.due&&dayDiff(x.due,t)<=2).sort((a,b)=>a.due.localeCompare(b.due))[0];
    if(S.today.energy!=='low'&&soon){const dd=dayDiff(soon.due,t),lg=new Date(keyToTime(soon.due)).toLocaleDateString('ru-RU',{day:'numeric',month:'long'}),dl=dd<0?'прошёл '+lg:dd===0?'сегодня':dd===1?'завтра':'до '+lg;
      say(`У «${soon.title}» срок ${dl}. Возьмём сегодня?`);buttons([['Да',()=>{soon.planned=pd;U7g()}],['Не сегодня',U7g]])}
    else U7g();
  }
  function U7g(){const pd=planDay();
    const g=S.today.energy!=='low'&&sillGoals().find(g=>wiltOf(g)&&!goalTasks(g).some(x=>!x.done&&x.planned===pd)),x=g&&goalTasks(g).find(y=>!y.done&&!y.repeat&&y.planned!==pd);
    if(!x)return U9();
    say(`Росток «${short(g.title,24)}» ${wiltOf(g)===2?'чахнет':'подвял'}. Возьмём для него «${x.title}»?`);
    buttons([['Да',()=>{x.planned=pd;say('Ух-ху! Росток ждёт.');later(U9,600)}],['Не сегодня',U9]])
  }
  // a day off: one gentle reminder about overdue tasks, then the owl lets her rest (Ilya, 18.11)
  function R1(){const pd=planDay(),t=now();
    const x=S.tasks.filter(y=>!y.done&&!y.repeat&&y.list!=='inbox'&&y.planned!==pd&&y.due&&dayDiff(y.due,t)<=0).sort((a,b)=>a.due.localeCompare(b.due))[0];
    if(!x)return R2();
    const dd=dayDiff(x.due,t),when=dd===0?'сегодня':'прошёл '+new Date(keyToTime(x.due)).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
    say(`У «${short(x.title,28)}» срок ${when}. Может, только его?`);
    buttons([['Возьму его',()=>{x.planned=pd;S.today.minimal=true;U9()}],['Сегодня отдыхаю',R2]])}
  function R2(){S.rest=S.rest||{};S.rest[today()]=true;
    S.tasks.forEach(x=>{if(!x.repeat&&!x.done&&x.planned===today()){x.planned=null;unseeToday(x)}}); // chosen yesterday evening: back to their lists, quietly
    say(talkLine('rest'));
    later(()=>{say('Я буду ждать завтра. Одно маленькое дело — и мне будет чем перекусить.');finishBtn('Завершить · +3 листа')},800)}
  function U9(){say(S.today.minimal?'Одно дело — тоже полноценный день. Я рядом.':talkLine('plan'));finishBtn('Завершить · +3 листа')}

  // Вечер. Что спрашивать, зависит от того, как прошёл день:
  //  всё сделано или дел не было — настроение, затем завтра;
  //  сделана часть — «довольна днём?»; если нет — настроение и «что помешало», затем хвосты и завтра;
  //  ничего не сделано — сначала настроение; если устала или грустно — без расспросов, мягко к завтра; иначе «что помешало», хвосты, завтра.
  // «Всё ли успела» сова не спрашивает: она это знает и говорит сама. «Что помешало» — один вопрос за вечер.
  const BAD=['tired','sad'];
  const tomKey=()=>dayKey((T?.ev?.day?keyToTime(T.ev.day):now())+D);
  function saveTomorrow(){
    if(!save())alert('Не удалось сохранить план. Оставь приложение открытым и сохрани копию в «Списках».');
  }
  function eveData(){const tk=today(),items=S.tasks.filter(x=>x.planned===tk);return {items,done:items.filter(x=>x.done),undone:items.filter(x=>!x.done&&!x.repeat)}}
  const names=arr=>{const n=arr.slice(0,3).map(x=>'«'+short(x.title,40)+'»').join(', ');return arr.length>3?n+` и ещё ${arr.length-3}`:n};
  // how many evenings in a row (counting today's answer) share the same value
  function eveStreak(field,val){let n=1;for(let i=1;i<7;i++){const k=dayKey(now()-i*D),e=S.evenings.find(x=>x.day===k);if(e&&e[field]===val)n++;else break}return n}
  function V1(){
    const d=eveData(),n=d.items.length,k=d.done.length;
    T.ev={day:today(),total:n,done:k,mood:null,sat:null,why:null,note:null};T.adj=0;
    const hi=talkLine('evening');
    if(!k&&restDay(today())){T.ev.rest=true;say(`${hi} Надеюсь, ты отдохнула.`);return later(V6,700)}
    if(!n){say(`${hi} Сегодня мы не выбирали дел.`);return later(()=>Vmood('Как ты?',V6))}
    if(k===n){say(`${hi} Готово всё: ${k} из ${n}. ${pick(['Я тобой горжусь.','Это было здорово.'])}`);return later(()=>Vmood('Как ты сейчас?',V6),700)}
    if(k>0){say(`${hi} Сегодня сделано ${k} из ${n}: ${names(d.done)}.`);return later(Vsat,700)}
    say(`${hi} Рада тебя видеть.`);
    later(()=>Vmood('Как ты?',m=>BAD.includes(m)?Vsoft():Vwhy(()=>Vtails(V6))),700);
  }
  function Vsat(){say('Ты довольна днём?');
    buttons([['Да',()=>{T.ev.sat='yes';say(pick(['Вот и я довольна!','Ух-ху! Хороший день.']));later(()=>Vtails(V6),600)}],
      ['Скорее да',()=>{T.ev.sat='mostly';say('Хороший день не обязан быть идеальным.');later(()=>Vtails(V6),600)}],
      ['Не очень',()=>{T.ev.sat='no';later(()=>Vmood('Понимаю. А как ты сама?',m=>BAD.includes(m)?Vtails(V6):Vwhy(()=>Vtails(V6))))}]])}
  function Vmood(q,next){say(q);
    const set=(m,reply)=>{T.ev.mood=m;say(reply);
      if(m==='sad'&&eveStreak('mood','sad')>=3)return later(()=>{say('Уже третий вечер тебе грустно. Может, расскажешь кому-то близкому? Мне кажется, это важно.');later(()=>next(m),900)},600);
      if(m==='sad')return later(()=>{say('Хочешь рассказать, что случилось? Можно и не рассказывать.');buttons([['Расскажу',()=>textInput('Что случилось',v=>{T.ev.note=v;say('Спасибо, что поделилась. Я рядом.');later(()=>next(m),700)},'Передумала')],['Не сейчас',()=>next(m)]])},600);
      later(()=>next(m),600)};
    buttons([['Хорошо',()=>set('good',pick(['Ух-ху! Это я запомню.','Как я рада!']))],['Нормально',()=>set('ok','Ровный день — тоже хороший день.')],
      ['Устала',()=>set('tired','Тогда завтра не будем перегружаться.')],['Грустно',()=>set('sad','Мне жаль. Я рядом.')]])}
  function Vwhy(next){say(pick(['Что помешало? Мне просто важно понять.','Что сегодня помешало? Хочу понять, чем помочь.']));
    const set=(w,reply,streakReply)=>{T.ev.why=w;
      if(streakReply&&eveStreak('why',w)>=3){T.adj=-1;say(streakReply)}else say(reply);later(next,800)};
    buttons([['Не хватило времени',()=>set('time','Бывает. Может, дела были крупноваты для одного дня?','Третий вечер подряд не хватает времени. Давай завтра возьмём на одно дело меньше?')],
      ['Не хватило сил',()=>set('energy','Тогда завтра начнём с самого лёгкого.','Уже третий вечер не хватает сил. Завтра возьмём поменьше, а сегодня ляг пораньше.')],
      ['Появились срочные дела',()=>set('urgent','Так бывает. Главное, ты с ними справилась.')],
      ['Не захотелось',()=>set('mood','Честно. Может, дело слишком большое? Его можно сделать поменьше.','Третий вечер не хочется браться за дела. Может, они не те? Давай завтра выберем то, что правда хочется.')],
      ['Стало неважно',()=>set('irrelevant','Тогда его можно убрать, и это нормально.')],
      ['Своё…',()=>textInput('Что помешало',v=>set('other:'+v,'Спасибо, что рассказала.'))]])}
  // undone tasks of today: tomorrow, back to the calendar, or still today (until 22:00)
  function Vtails(next){const u=eveData().undone;if(!u.length)return next();
    const one=u.length===1,tom=tomKey();
    say(one?`Остался ${names(u)}. Что с ним делаем?`:`Не успели: ${names(u)}. Что с ними делаем?`);
    const toCal=x=>{x.planned=null;S.missed.push({id:uid(),title:x.title})};
    const o=[[one?'На завтра':'Всё на завтра',()=>{u.forEach(x=>x.planned=tom);saveTomorrow();say(one?'Перенесла на завтра.':'Перенесла всё на завтра.');later(next,600)}]];
    if(!one)o.push(['Разобрать по одному',()=>{T.ui=0;T.ul=u;Vone(next)}]);
    o.push(['Вернуть в календарь',()=>{u.forEach(toCal);say('Вернула в календарь, там они не потеряются.');later(next,600)}]);
    if(!closed()&&hourOf(now())<22)o.push(['Ещё успею сегодня',()=>{say('Верю! До 23:00 ещё есть время.');later(next,600)}]);
    buttons(o)}
  function Vone(next){const x=T.ul[T.ui];if(!x)return next();const go=()=>{save();T.ui++;Vone(next)},tom=tomKey();
    say(`«${x.title}». Что с ним?`);
    buttons([['На завтра',()=>{x.planned=tom;saveTomorrow();go()}],['В календарь',()=>{x.planned=null;S.missed.push({id:uid(),title:x.title});go()}],
      ['Сделать поменьше',()=>textInput('Как сформулируем поменьше?',v=>{x.title=v;x.planned=tom;saveTomorrow();go()})],
      ['Убрать совсем',()=>{S.missed.push({id:uid(),title:x.title});S.tasks=S.tasks.filter(y=>y.id!==x.id);go()}]])}
  // nothing done and a hard evening: no questions, undone tasks wait for the week review
  function Vsoft(){say(talkLine('soft'));T.adj=-1;T.ev.soft=true;later(V6,800)}
  function eveLimit(){const e=T.ev;let n=3;if(BAD.includes(e.mood)||(e.total>0&&e.done===0)||(S.lightUntil&&now()<S.lightUntil))n=2;return Math.max(1,n+(T.adj||0))}
  // v46 (Ilya): before tomorrow — a line for the diary, optional, asked once per talk
  // v55: before the diary — reading: what page she reached, the log for the fire, a log from the woodpile on a day without reading
  function Vread(next){const L=S.lib,n=L.norm,p=readToday(),rd=libBooks('reading');
    const days=()=>cnt(L.streak,'день','дня','дней');
    const fireOffer=()=>{if(fireState()==='lit')return next();
      if(S.pause&&L.ready!==today()){say('Камин тихо тлеет и ждёт: в пуховые дни он не гаснет.');return later(next,600)}
      if(L.ready===today()){say('Бросим полено в огонь прямо сейчас?');
        return buttons([['Бросить',()=>{L.ready=null;fireFor(today());say(`Пш-ш! Камин горит ${days()} подряд.`);later(next,600)}],['Брошу сама в библиотеке',next]])}
      if((L.logs||0)>0&&L.streak){say(`Сегодня до нормы не дошли, камин тлеет. Подбросить полено из поленницы? Там ${L.logs}.`);
        return buttons([['Подбросить',()=>{L.logs--;fireFor(today());say(`Камин горит ${days()} подряд. В запасе ${L.logs}.`);later(next,600)}],['Не надо',()=>{say('Хорошо. Разожжём заново, когда почитаешь.');later(next,500)}]])}
      next()};
    if(n&&p>=n){say(`Сегодня прочитано ${pg(p)} — норма есть!`);return later(fireOffer,600)}
    if(!rd.length)return fireOffer();
    say(p?`Сегодня уже ${pg(p)}. Читала ещё?`:'Читала сегодня?');
    const ask=b=>{say(b.kind==='paper'?`До какой страницы дошла в «${short(b.title,30)}»?`:`Сколько процентов прочитано в «${short(b.title,30)}»?`);
      textInput(b.kind==='paper'?`Страница, сейчас ${b.pos||0}`:`Процент, сейчас ${b.pos||0}`,v=>{if(v===null)return fireOffer();const x=parseInt(String(v).replace(/[^0-9]/g,''),10);
        if(isNaN(x)){say('Не поняла число. Запишешь потом в библиотеке.');return later(fireOffer,500)}
        say(setProgress(b,x)||'Записала.');later(fireOffer,700)},'Передумала')};
    buttons(rd.slice(0,3).map(b=>[`Да, «${short(b.title,24)}»`,()=>ask(b)]).concat([['Не читала',()=>{say(pick(['Ничего, книги подождут.','Бывает. Завтра почитаем.']));later(fireOffer,500)}]]));
  }
  function V6(){if(libOn()&&!T.readAsked&&(libBooks('reading').length||S.lib.norm)){T.readAsked=true;return Vread(V6)}
    if(T.diaryAsked)return V6t();T.diaryAsked=true;
    say(talkLine('diary'));
    textInput('Что было важного',v=>{if(v){diaryAdd(v);say(pick(['Записала в дневник.','Сохранила. Дневник на полке слева.']))}later(V6t,v?600:200)},'Сегодня без записи')}
  function V6t(){
    const tom=tomKey(),lim=eveLimit(),have=()=>S.tasks.filter(x=>x.planned===tom&&!x.repeat);
    const ask=()=>{const h=have(),left=lim-h.length;
      const items=S.tasks.filter(x=>!x.done&&!x.repeat&&x.planned!==tom).sort((a,b)=>(a.list==='inbox')-(b.list==='inbox')||(a.due||'9').localeCompare(b.due||'9'))
        .map(x=>({key:x.id,title:x.title,src:x.list==='inbox'?'входящие':(x.due?dueLabel(x.due,now()).txt:listName(x.list))}));
      say(h.length?`На завтра уже: ${names(h)}. Добавим что-то?`:!items.length?'Что хочешь сделать завтра? Напиши одно дело или выбери утром.':`${pick(['Что возьмём на завтра?','Выберем дела на завтра?'])} ${lim===1?'Одного хватит.':`Лучше не больше ${lim===2?'двух':'трёх'}.`}`);
      pickList(items,{multi:true,custom:true,doneLabel:'На завтра',extra:[h.length?'Хватит':'Выберу утром',V9]},ch=>{
        ch.forEach(it=>{if(it.key==='new')S.tasks.push({id:uid(),title:it.title,list:'inbox',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:tom,done:false,doneAt:null,created:now()});else{const x=S.tasks.find(y=>y.id===it.key);if(x)x.planned=tom}});
        saveTomorrow();have().length>lim?Vtrim(lim):V9()})};
    if(have().length>lim)return Vtrim(lim);
    if(have().length===lim){say(`На завтра уже: ${names(have())}. Этого хватит, правда?`);return buttons([['Да, хватит',V9],['Добавить ещё',ask]])}
    ask();
  }
  function Vtrim(lim){const h=S.tasks.filter(x=>x.planned===tomKey()&&!x.repeat);
    say(lim===1?`Многовато на завтра: ${h.length}. Давай оставим одно, самое важное? Остальные подождут в календаре.`:`Многовато на завтра: ${h.length}. Какие оставим? Лучше до ${lim===2?'двух':'трёх'}.`);
    pickList(h.map(x=>({key:x.id,title:x.title})),{multi:true,doneLabel:'Оставить эти'},ch=>{const keep=new Set(ch.map(c=>c.key));h.forEach(x=>{if(!keep.has(x.id))x.planned=null});saveTomorrow();V9()})}
  function V9(){
    S.evenings=S.evenings.filter(e=>e.day!==T.ev.day);S.evenings.push(T.ev);if(S.evenings.length>60)S.evenings.shift();
    const m=T.ev.mood,ls=lanternState();
    if(ls==='on'||ls==='full')say(pick(['Мой фонарик сегодня горит. Спасибо — с ним спокойнее спится.','Фонарик горит, мне светло и уютно. Спасибо тебе!']));
    say(m==='sad'?'Спокойной ночи. Завтра будет новый день, я буду рядом.':m==='tired'?'Отдыхай. Спокойной ночи, ух-ху.':talkLine('night'));
    finishBtn('Завершить · +3 листа')}

  // Неделя
  function weekDone(){const from=now()-7*D;return S.tasks.filter(x=>x.done&&x.doneAt&&x.doneAt>=from&&!x.repeat)}
  function N1(){say(pick(['Пора оглянуться на неделю. Сейчас удобно?','Давай подведём итоги недели?']));
    if(T.free)return buttons([['Да, давай',N2],['Не сейчас',()=>closeTalk(false)]]);
    buttons([['Да, давай',N2],['Позже',()=>{S.week.postponed++;S.week.due=now()+2*H;const l=letter('week');if(l)l.read=true;closeTalk(false)}],['Завтра',()=>{S.week.postponed++;S.week.due=now()+D;const l=letter('week');if(l)l.read=true;closeTalk(false)}]])}
  /* v32: the review is about two things only — what worked (the owl praises) and what got stuck
     (overdue tasks, wilting goals). Steps of every task and the monthly «still yours?» are gone (Илья: too tiring). */
  function weekGoalWins(){const from=now()-7*D;return activeGoals().map(g=>({g,n:goalSteps(g).filter(x=>stepDone(x)&&x.doneAt>=from).length})).filter(o=>o.n).sort((a,b)=>b.n-a.n)}
  /* v36: «неделя в картинках» — seven days as little weathers (evening mood, or morning energy if the evening was skipped)
     and how many tasks were done. No axes, no percentages, no «worse than last week» (Илья: a soft picture, not a curve). */
  const WEATHER={
    sun:'<circle cx="12" cy="12" r="5" fill="#F5B63C"/><g stroke="#F5B63C" stroke-width="2" stroke-linecap="round"><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.800 1.800M16.900 16.900l1.800 1.800M5.300 18.700l1.800-1.800M16.900 7.100l1.800-1.800"/></g>',
    part:'<circle cx="9" cy="9" r="4.500" fill="#F5B63C"/><g stroke="#F5B63C" stroke-width="1.800" stroke-linecap="round"><path d="M9 1.800v1.800M1.800 9h1.800M3.900 3.900l1.300 1.300M14.100 3.900l-1.300 1.300"/></g><path d="M8 20h10a4 4 0 0 0 0-8 5.500 5.500 0 0 0-10.400 1.600A3.300 3.300 0 0 0 8 20Z" fill="#C9D3DA"/>',
    cloud:'<path d="M14 9.500h5a3 3 0 0 0 0-6 4 4 0 0 0-7.600 1.200" fill="#B7C2CB"/><path d="M6.500 19.500h11a4.200 4.200 0 0 0 0-8.400 5.800 5.800 0 0 0-11 1.700 3.400 3.400 0 0 0 0 6.700Z" fill="#A9B5BF"/>',
    rain:'<path d="M6.500 15h11a4 4 0 0 0 0-8 5.500 5.500 0 0 0-10.400 1.600A3.300 3.300 0 0 0 6.500 15Z" fill="#9FB0BC"/><g stroke="#6E9AB8" stroke-width="1.800" stroke-linecap="round"><path d="M8.500 17.500l-1 3M12.500 17.500l-1 3M16.500 17.500l-1 3"/></g>',
    storm:'<path d="M6.500 14h11a4 4 0 0 0 0-8 5.500 5.500 0 0 0-10.400 1.600A3.300 3.300 0 0 0 6.500 14Z" fill="#7F8E9C"/><path d="M12.500 14l-2.500 4.200h2.600L11 22.500l4.500-5.600h-2.700l1.500-2.900Z" fill="#F5C54A"/><g stroke="#6E9AB8" stroke-width="1.600" stroke-linecap="round"><path d="M7.500 16.500l-.8 2.400M18 16.500l-.8 2.400"/></g>',
    none:'<circle cx="12" cy="12" r="7" fill="none" stroke="#CDBBA4" stroke-width="1.600" stroke-dasharray="2.500 2.500"/>'};
  const WEATHER_LBL={sun:'хорошо',part:'нормально',cloud:'устала',rain:'грустно',storm:'тяжёлый день',none:'без отметки'};
  // evening mood → weather; a sad evening with nothing done is a storm; if the evening was skipped, the morning energy decides
  function dayWeather(ev,en,done){
    if(ev&&ev.mood)return ev.mood==='good'?'sun':ev.mood==='ok'?'part':ev.mood==='tired'?'cloud':done===0?'storm':'rain';
    return en==='high'?'sun':en==='mid'?'part':en==='low'?'cloud':'none'}
  function weekPicture(){const t=now(),days=[];
    for(let i=6;i>=0;i--){const k=dayKey(t-i*D),ev=S.evenings.find(e=>e.day===k),en=(S.energy||{})[k];
      const from=keyToTime(k),done=S.tasks.filter(x=>x.done&&x.doneAt&&!x.repeat&&x.doneAt>=from&&x.doneAt<from+D).length,w=dayWeather(ev,en,done);
      days.push({k,w,done,wd:new Date(from).toLocaleDateString('ru-RU',{weekday:'short'}),today:i===0})}
    const wins=S.wins.filter(w=>keyToTime(w.day)>=t-7*D).length,total=days.reduce((s,d)=>s+d.done,0);
    const seen=['sun','part','cloud','rain','storm'].filter(w=>days.some(d=>d.w===w));
    const ic=w=>`<svg viewBox="0 0 24 24" aria-hidden="true">${WEATHER[w]}</svg>`;
    return `<div class="wk" role="img" aria-label="Настроение за неделю: ${days.map(d=>d.wd+' — '+WEATHER_LBL[d.w]+', дел '+d.done).join('; ')}">
      <div class="wk-title">Погода твоего настроения</div>
      <div class="wk-days">${days.map(d=>`<div class="wk-d${d.today?' today':''}"><small>${d.wd}</small>${ic(d.w)}<span class="wk-n">${d.done?`<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.500 6.500l2.300 2.300L9.500 3.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>${d.done}`:'·'}</span></div>`).join('')}</div>
      ${seen.length?`<div class="wk-key">${seen.map(w=>`<span>${ic(w)}${WEATHER_LBL[w]}</span>`).join('')}</div>`:''}
      <div class="wk-foot"><span>Дел за неделю: <b>${total}</b></span>${wins?`<span>В копилке побед: <b>${wins}</b></span>`:''}</div></div>`}
  function sayCard(html){const d=document.createElement('div');d.className='msg owl card';d.innerHTML=html;$('msgs').appendChild(d);toEnd()}
  // v37: the picture is explained, and the owl waits until Sofia has looked at it (Илья: it read as a weather forecast, and the next question came too soon)
  function N2(){say('Я нарисовала твою неделю. Это не прогноз: погода — твоё настроение по вечерам.');
    later(()=>{sayCard(weekPicture());later(()=>{say('Солнце — хороший день, гроза — тяжёлый. Галочки — сделанные дела.');buttons([['Дальше',N2a]])},700)},700)}
  function N2a(){
    const wd=weekDone(),gw=weekGoalWins();
    if(!wd.length){say('Неделя была непростая, и это нормально. Посмотрим, чем я могу помочь.');return later(()=>Nnotice(NP),700)}
    say(pick([`За неделю ты сделала ${cnt(wd.length,'дело','дела','дел')}. Я тобой горжусь!`,`${cnt(wd.length,'дело','дела','дел')} за неделю! Ух-ху, вот это да.`]));
    const top=wd.slice().sort((a,b)=>(b.goal?1:0)-(a.goal?1:0)||(b.steps.length-a.steps.length)).slice(0,3).map(x=>`«${short(x.title,34)}»`);
    if(wd.length>1)say(`Среди них — ${top.length>1?top.slice(0,-1).join(', ')+' и '+top[top.length-1]:top[0]}.`);
    gw.slice(0,2).forEach(o=>say(`Цель «${short(o.g.title,30)}» стала ближе на ${cnt(o.n,'дело','дела','дел')}.`));
    later(N3,900)}
  // what the evenings of this week told the owl: tiredness or lack of time three times or more
  function weekEves(){const from=now()-7*D;return S.evenings.filter(e=>keyToTime(e.day)>=from-D)}
  function Nnotice(next){const ev=weekEves(),low=ev.filter(e=>e.why==='energy'||e.mood==='tired').length,time=ev.filter(e=>e.why==='time').length,sad=ev.filter(e=>e.mood==='sad').length;
    if(low>=3){say(`На этой неделе ты ${low===3?'трижды':cnt(low,'раз','раза','раз')} говорила, что сил мало. Давай в новой неделе брать поменьше — по два дела в день?`);
      return buttons([['Давай',()=>{S.lightUntil=now()+7*D;say('Договорились. Неделю буду следить, чтобы дел было не больше двух.');later(next,700)}],['Справлюсь и с тремя',next]])}
    if(time>=3){say(`${time===3?'Трижды':cnt(time,'раз','раза','раз')} за неделю не хватало времени. Может, дела крупноваты? Большое дело можно разбить на шаги.`);return later(next,900)}
    if(sad>=3){say('На этой неделе тебе часто было грустно. Я рядом. И помни: можно рассказать кому-то близкому.');return later(next,900)}
    next()}
  function N3(){const wd=weekDone();if(wd.length<2)return Nnotice(NP);
    say('Что из этого для тебя самое важное?');pickList(wd.map(x=>({key:'w',title:x.title})),{multi:false,custom:true,extra:['Всё важно',()=>{say('Согласна!');later(()=>Nnotice(NP),600)}]},ch=>{S.wins.push({day:today(),text:ch[0].title});say(pick(['Положила в копилку побед.','Запомню. Это победа!']));later(()=>Nnotice(NP),600)})}
  // what got stuck: overdue tasks (not of goals — those show up as wilting plants), up to three; wilting goals, up to two
  function weekStuck(){const t=now();
    T.late=S.tasks.filter(x=>!x.done&&!x.repeat&&!x.goal&&x.due&&dayDiff(x.due,t)<0).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,3);
    T.wilt=sillGoals().filter(g=>wiltOf(g)).sort((a,b)=>wiltOf(b)-wiltOf(a)).slice(0,2)}
  function NP(){weekStuck();
    if(!T.late.length&&!T.wilt.length){say(pick(['Ни одной просрочки, и все ростки бодрые. Так держать!','Ничего не застряло. Отличная неделя!']));return later(N8,700)}
    say('Теперь о том, что застряло. Только самое важное.');
    if(!T.late.length)return later(()=>{T.wi=0;NPg()},600);
    later(()=>{say(T.late.length===1?`У дела «${short(T.late[0].title,34)}» прошёл срок.`:`Прошёл срок у ${cnt(T.late.length,'дела','дел','дел')}: ${T.late.map(x=>'«'+short(x.title,26)+'»').join(', ')}.`);N6()},600)}
  // one «why» for all of them (principle 16), then each task in turn
  function N6(){say('Что помешало? Это не упрёк, я просто хочу понять.');
    const n=w=>{S.week.why=S.week.why||[];S.week.why.push({day:today(),why:w});if(S.week.why.length>20)S.week.why.shift();T.mi=0;say('Понятно. Разберём по одному.');later(N7)};
    buttons([['Не хватило сил',()=>n('energy')],['Не хватило времени',()=>n('time')],['Не захотелось',()=>n('mood')],['Стало неважно',()=>n('irrelevant')],['Своё…',()=>textInput('Что помешало',v=>n('other:'+v))]])}
  function N7(){
    const x=T.late[T.mi];if(!x){T.wi=0;return NPg()}
    const next=()=>{T.mi++;N7()},tom=dayKey(now()+D),wk=dayKey(now()+7*D);
    say(`«${x.title}». Что с ним делаем?`);
    buttons([['На завтра',()=>{x.due=tom;x.planned=tom;say('Поставила на завтра.');later(next,500)}],['Новый срок — через неделю',()=>{x.due=wk;next()}],
      ['Сделать поменьше',()=>textInput('Как сформулируем поменьше?',v=>{if(v)x.title=v;x.due=wk;next()})],['Убрать совсем',()=>{S.tasks=S.tasks.filter(y=>y.id!==x.id);next()}]]);
  }
  function NPg(){
    const g=T.wilt[T.wi];if(!g)return N8();
    const next=()=>{T.wi++;NPg()},t=now(),w=wiltOf(g),x=lateTask(g),pd=planDay(),tom=dayKey(t+D);
    const why=g.due&&dayDiff(g.due,t)<0?'срок цели прошёл':x&&x.due&&dayDiff(x.due,t)<0?`дело «${short(x.title,28)}» просрочено`:'цель отстаёт от срока';
    say(`Росток «${short(g.title,30)}» ${wiltWord(g,w)}: ${why}.`);
    const b=[];
    if(x)b.push([closed()?'Возьму дело завтра':'Возьму дело сегодня',()=>{x.planned=closed()?tom:pd;if(x.due&&dayDiff(x.due,t)<0)x.due=x.planned;say(pick(['Ух-ху! Росток уже ждёт.','Отлично, он оживёт.']));later(next,600)}]);
    b.push(['Сдвинуть срок на месяц',()=>{const base=Math.max(t,keyToTime(g.due||today()));g.due=dayKey(base+30*D);goalTasks(g).forEach(y=>{if(!y.done&&!y.repeat&&y.due&&dayDiff(y.due,t)<0)y.due=y.goalDueRequired?dayKey(keyToTime(y.due)+30*D):null});say('Сдвинула. Спешить не будем.');later(next,600)}]);
    b.push(['Цель уже неважна',()=>{dropGoal(g);say('Убрала. Её дела остались в списках. Цели меняются, и это нормально.');later(next,900)}]);
    buttons(b)}
  function N8(){const inbox=S.tasks.filter(unresolved);if(!inbox.length)return N12();
    say(`И ещё: во «Входящих» ${cnt(inbox.length,'запись','записи','записей')}. Разберём или в другой раз?`);buttons([['Разберём',()=>{T.ii=0;T.inbox=inbox;N9()}],['В другой раз',N12]])}
  function N9(){
    const e=T.inbox[T.ii];if(!e)return N12();
    say(`«${e.title}»`);const next=()=>{T.ii++;N9()};
    buttons([['В список',()=>{say('В какой? Можно завести новый.');pickList(S.lists.map(l=>({key:l.id,title:l.name})),{multi:false,custom:true,ph:'Новый список',add:'Создать'},ch=>{const c=ch[0];if(c.key==='new'){const l={id:uid(),name:c.title.slice(0,30)};S.lists.push(l);e.list=l.id}else e.list=c.key;next()})}],
      ['Шагом к делу',()=>{say('К какому делу? Если его нет, напиши новое.');pickList(S.tasks.filter(x=>!x.done&&x.list!=='inbox'&&!x.repeat).map(x=>({key:x.id,title:x.title})),{multi:false,custom:true,ph:'Новое дело',add:'Создать'},ch=>{const c=ch[0];let x=c.key==='new'?null:S.tasks.find(y=>y.id===c.key);
        if(!x){x={id:uid(),title:c.title,list:'inbox',due:null,reminder:null,reminded:false,repeat:false,steps:[],planned:null,done:false,doneAt:null,created:now()};S.tasks.push(x)}
        x.steps.push({id:uid(),title:e.title,done:false});S.tasks=S.tasks.filter(y=>y.id!==e.id);next()})}],
      ['Оставить пока',next],['Удалить',()=>{S.tasks=S.tasks.filter(y=>y.id!==e.id);next()}]]);
  }
  function N12(){say('Как тебе эта неделя в целом?');scale(n=>{S.week.score.push(n);N13()})}
  function N13(){say(pick(['Неделя разобрана! Спасибо, что нашла на это время.','Готово. Новую неделю начинаем с чистого листа.']));finishBtn(T.free?'Завершить':'Завершить · +15 листьев')}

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
    const frame=$('homeRoom');return frame.hidden||!!window.SovaHome?.canShowFace?.();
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
  function heartPop(n){
    if(calmMotion()||view!=='home')return;
    const room=document.querySelector('.room'),sc=$('scene');if(!room)return;
    const r=room.getBoundingClientRect(),s=sc.getBoundingClientRect();
    for(let i=0;i<(n||1);i++){const h=document.createElement('div');h.className='heart';h.innerHTML='<svg width="26" height="26"><use href="#i-heart"/></svg>';
      h.style.left=(r.left-s.left+r.width*(.36+.1*i)+lifeRnd()*r.width*.06)+'px';h.style.top=(r.top-s.top+r.height*.16-i*8)+'px';h.style.animationDelay=(i*180)+'ms';
      sc.appendChild(h);setTimeout(()=>h.remove(),1500+i*180)}
  }
  // food flies to the beak (munch), she watches it come, snaps and chews; then a heart
  function owlEat(k){if(!window.SovaHome?.active)munch(k);owlAct('eat',2300,k);setTimeout(()=>{if($('scene').dataset.mood!=='sleep')owlAct('fed',2600)},2300);setTimeout(()=>heartPop(k==='fish'?3:k==='mouse'?2:1),1750)}
  function owlHeal(){owlAct('heal',950);setTimeout(()=>heartPop(2),350)}

  /* ---------- Mars, the gentleman cat who keeps the shop ---------- */
  // He is a shopkeeper, not a second pet: no hunger, no mood from tasks. He speaks formally («вы»), up to ~60 characters.
  let marsSay=null,marsN=0,marsTimer;
  const MARS={
    hello:['Добрый день, сударыня. Чем могу служить?','Рад вас видеть. Выбирайте, я не тороплю.','Мышки нынче отменные, смею заверить.','К вашим услугам, сударыня.'],
    evening:['Добрый вечер, сударыня. Лавка открыта.','Вечер добрый. Сове на ужин — рыбку?'],
    late:['Поздний час, но для вас лавка открыта.','Доброй ночи, сударыня. Чем могу служить?'],
    back:['Прошу прощения! Не заметил, как вы вошли.','Ах, простите! Разбирал гербарий. Чем служить?','Виноват, сударыня! Отлучился на минутку.'],
    bell:['Динь-динь! Я здесь, сударыня, к вашим услугам.','Слышу, слышу! Чем могу служить?'],
    buy:['О, замурчательно!','Превосходный выбор, сударыня.','Мур-р. Заверну в лучшую бумагу.','Благодарю вас. Сова будет в восторге.','О, замурчательно! Заходите ещё.'],
    seed:['Семечко! У вас большие планы, сударыня.','О, замурчательно! Пусть цель растёт.'],
    book:['Книга! У вас отменный вкус, сударыня.','О, замурчательно! Сова оценит.'],
    cure:['Скорейшего выздоровления вашей сове.'],
    lack:['Отложу для вас. Загляните, как накопите листья.','Немного не хватает. Я придержу, не беспокойтесь.','Не спешите, сударыня. Товар вас дождётся.'],
    fact:['Известно ли вам, сударыня: кошки спят до шестнадцати часов в сутки. Это не лень, это служба.','Мяукаем мы в основном для людей. Между собой кошки почти не мяукают — к чему слова?','Мурлычем мы не только от удовольствия. Порой так кошка себя успокаивает. Мур-р.','Усы, сударыня, — прибор. Ими я чувствую ветерок и знаю, пролезу ли в щель.','В каждом моём ухе около тридцати мышц. Слышу, как вы подходите к лавке.','Сладкого мы не чувствуем вовсе. Пирожные, увы, не по моей части.','В темноте кошка видит в несколько раз лучше человека. Удобно для ночной торговли.','Узор на кошачьем носу неповторим, как отпечаток пальца. Мой — особенно.','Медленно моргнуть — по-кошачьи значит улыбнуться. Позвольте… Вот так.','Потеем мы лишь подушечками лап. Джентльмен не потеет, сударыня, он слегка влажен.','Когти я точу не из озорства: так снимается старый слой. Маникюр, знаете ли.','Хвост трубой означает: «Рад вас видеть». Как сейчас, например.','Ходим мы, как верблюды: сначала обе правые лапы, потом обе левые. Изящно, не правда ли?','Если кошка трётся о вас, она оставляет свой запах. Это значит: вы — свой человек.','Кошка прыгает в высоту раз в пять выше собственного роста. Цилиндр при этом держится.','Котята рождаются с голубыми глазами. Свой цвет появляется месяца через два-три.','Почти всегда приземляемся на лапы: в полёте кошка переворачивается сама. Сноровка!','Язык у кошки в крошечных крючках. Это и расчёска, и щётка. Очень практично.','Лакаем мы так изящно, что язык едва касается воды. Ни капли на манишку.','В Древнем Египте кошек почитали. Не скажу, что мы против.','В Британии и Японии чёрный кот — к удаче. Как джентльмен в чёрном, подтверждаю.','В 1963 году кошка Фелисетт летала в космос. Достойнейшая особа.','На Даунинг-стрит с 2011 года служит кот Ларри — главный мышелов премьер-министра. Коллега.','Голос хозяйки кошки узнают отлично. А откликаться или нет — дело чести.'],
    poke:['Мур-р. Благодарю, это весьма приятно.','Листья я собираю в гербарий. Слабость, знаете ли.','Моё имя Марс. К вашим услугам.','Усы — гордость джентльмена.','За ушком, если вас не затруднит… Мур-р.','Цилиндр не снимаю даже во сне. Привычка.']
  };
  // v58 (Sofia): Mars sleeps in the evening and at night, curled up on the counter. A tap opens one eye and he mumbles;
  // the third tap wakes him for a few minutes. Buying something wakes him too.
  MARS.mumble=['Мр-р… мнь… пять минуточек…','Хр-р… сударыня?.. мр…','Ммф… гербарий… листики…','Мр-р-р… мур… (сопит)'];
  MARS.wake=['Простите, сударыня, задремал-с. Чем могу служить?','Вы знаете, что котам положено спать двадцать часов в сутки? Но для вас — проснусь.','Ах! Я вовсе не спал, сударыня. Я… размышлял.'];
  MARS.sleepHi=['Хр-р… (Марс спит на прилавке)','Мр-р… (Марс сладко спит)'];
  let marsWoke=0,marsSleepN=0,marsSleepT=0;
  const marsAsleep=()=>{const h=hourOf(now());return !tourOn&&!!S.onboarded&&(h>=21||h<7)&&now()-marsWoke>4*M};
  function marsWake(){if(marsAsleep()){marsWoke=now();$('scene').dataset.marsSleep='0'}}
  function marsSleepTap(){
    const sc=$('scene'),t=performance.now();if(t-marsSleepT>6000)marsSleepN=0;marsSleepT=t;marsSleepN++;
    if(marsSleepN>=3){marsSleepN=0;marsWoke=now();sc.dataset.marsSleep='0';sc.classList.remove('mars-peek');marsSay=pick(MARS.wake);$('marsSay').textContent=marsSay;marsPurr();return}
    sc.classList.remove('mars-stir');void sc.offsetWidth;sc.classList.add('mars-stir','mars-peek');clearTimeout(sc._mp);sc._mp=setTimeout(()=>sc.classList.remove('mars-peek','mars-stir'),1800);
    marsSay=MARS.mumble[(marsSleepN-1+Math.floor(Math.random()*2))%MARS.mumble.length];$('marsSay').textContent=marsSay;
  }
  const marsLine=kind=>{const a=MARS[kind];return kind==='buy'||kind==='poke'?a[marsN++%a.length]:pick(a)};
  function marsHello(){if(marsAsleep())return pick(MARS.sleepHi);if(S.pause)return S.pause.kind==='trip'?pick(['Сова улетела к тётушке? Я присмотрю за домом, сударыня.','Счастливого пути, сударыня! Дом под моим присмотром.']):pick(['Сударыня, поправляйтесь. Лавка подождёт.','Тише-тише… У нас пуховые дни. Чаю?','Я повесил табличку. Никакой суеты, сударыня.']);const h=hourOf(now());return pick(h>=23||h<6?MARS.late:h>=18?MARS.evening:MARS.hello)}
  function marsAct(cls,ms){const sc=$('scene');clearTimeout(marsTimer);sc.classList.remove('mars-purr','mars-shrug');void sc.offsetWidth;sc.classList.add(cls);marsTimer=setTimeout(()=>sc.classList.remove(cls),ms)}
  const marsPurr=()=>marsAct('mars-purr',1700);
  const marsShrug=()=>marsAct('mars-shrug',900);
  let marsPokes=0,marsFactN=Math.floor(Math.random()*24);
  function marsPoke(){if(pane!==2)return;if(marsAsleep())return marsSleepTap();marsSay=marsPokes++%2?MARS.fact[marsFactN++%MARS.fact.length]:marsLine('poke');$('marsSay').textContent=marsSay;marsPurr()}
  // sometimes, on coming into the shop, Mars is out back; the bell on the counter calls him
  let marsAway=false;
  function marsMaybeAway(){$('scene').dataset.marsSleep=marsAsleep()?'1':'0';marsAway=!marsAsleep()&&!tourOn&&!!S.onboarded&&!marsSay&&Math.random()<.3;$('scene').dataset.mars=marsAway?'away':'here';return marsAway}
  function marsBack(){marsAway=false;$('scene').dataset.mars='here'}
  function marsBell(){
    if(pane!==2)return;const sc=$('scene');if(marsAsleep()){sc.classList.remove('bell-ring');void sc.offsetWidth;sc.classList.add('bell-ring');setTimeout(()=>sc.classList.remove('bell-ring'),950);return marsSleepTap()}sc.classList.remove('bell-ring');void sc.offsetWidth;sc.classList.add('bell-ring');setTimeout(()=>sc.classList.remove('bell-ring'),950);
    if(marsAway){setTimeout(()=>{marsBack();marsSay=pick(MARS.back);$('owlName').textContent='Марс';$('marsSay').textContent=marsSay},380)}
    else{marsSay=pick(MARS.bell);$('marsSay').textContent=marsSay;marsPurr()}
  }

  /* ---------- the diary (v46, Ilya): what mattered in her days ----------
     S.diary = [{id, day, text, at}]. The evening talk asks for a line (Vdiary in 15-talk-evening.js); this page keeps them all,
     newest first, and lets her add or fix a note. The diary is hers alone: nothing here is scored, no leaves, no reminders. */
  let diaryEdit=null;
  const WDAY=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
  const diaryDay=k=>{const d=new Date(keyToTime(k));return `${WDAY[d.getDay()]}, ${d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}${d.getFullYear()!==new Date(now()).getFullYear()?' '+d.getFullYear():''}`};
  function diaryAdd(text,day){S.diary=S.diary||[];S.diary.push({id:uid(),day:day||today(),text,at:now()});save()}
  function renderDiary(){
    const es=(S.diary||[]).slice().sort((a,b)=>b.day.localeCompare(a.day)||b.at-a.at);
    if(!es.length){$('diaryList').innerHTML='<div class="empty">Пока пусто. Вечером я спрошу, что было важного за день, — и запись появится здесь.</div>';return}
    const days=[];es.forEach(e=>{const g=days.find(d=>d.day===e.day);g?g.items.push(e):days.push({day:e.day,items:[e]})});
    $('diaryList').innerHTML=days.map(d=>`<section class="dday"><h3>${diaryDay(d.day)}</h3><ul class="lgroup">${d.items.map(e=>diaryEdit===e.id
      ?`<li class="dedit"><textarea id="diaryEditIn" rows="${Math.max(4,Math.min(14,Math.ceil(e.text.length/34)+e.text.split('\n').length+1))}" aria-label="Запись — допиши или поправь">${esc(e.text)}</textarea><div class="actions"><button class="primary" type="button" data-act="diarySave">Сохранить</button><button class="secondary" type="button" data-act="diaryCancel">Отмена</button><button class="link danger" type="button" data-act="diaryDel">Удалить</button></div></li>`
      :`<li><button class="dentry" type="button" data-act="diaryEdit" data-id="${e.id}" aria-label="Править запись: ${esc(short(e.text,40))}"><span>${esc(e.text)}</span><svg class="dpen" aria-hidden="true"><use href="#i-pen"/></svg></button></li>`).join('')}</ul></section>`).join('');
    if(diaryEdit){const i=$('diaryEditIn');if(i)setTimeout(()=>{i.focus();i.setSelectionRange(i.value.length,i.value.length)},30)}
  }
  $('diaryForm').addEventListener('submit',e=>{e.preventDefault();const v=$('diaryIn').value.trim();if(!v)return;diaryAdd(v);$('diaryIn').value='';renderDiary()});
  $('v-diary').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
    if(!a.startsWith('diary'))return;e.stopPropagation();
    if(a==='diaryEdit')diaryEdit=b.dataset.id;
    else if(a==='diaryCancel')diaryEdit=null;
    else if(a==='diarySave'){const x=(S.diary||[]).find(y=>y.id===diaryEdit),v=$('diaryEditIn').value.trim();if(x&&v)x.text=v;else if(x&&!v)S.diary=S.diary.filter(y=>y!==x);diaryEdit=null;save()}
    else if(a==='diaryDel'){S.diary=(S.diary||[]).filter(y=>y.id!==diaryEdit);diaryEdit=null;save()}
    renderDiary()});

  /* ---------- the owl-coach (v47): a two-way bridge to ChatGPT for goals ----------
     «Разобрать подробнее» copies an opening message — how to talk (the owl's voice, a coach's questions, one at a time)
     plus Sofia's world: goals, open and recent tasks, wins, energy, the diary — and opens chatgpt.com.
     The coach ends with a fixed block «ПЛАН ДЛЯ СОВЫ … КОНЕЦ»; «Вставить план» reads it back, shows a preview and adds
     a goal with its tasks, or new tasks and a new deadline to the goal with the same title. Nothing leaves the phone by itself:
     only what Sofia pastes. The interface never names ChatGPT or AI (principle 5). */
  const COACH_URL='https://chatgpt.com/';
  const kd=k=>new Date(keyToTime(k)).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
  // v50 (Sofia): one chat for all goals. «Позвать сову-коуча» copies the setup — how to talk, how to read the owl's messages,
  // the plan format; she pastes it once into a new chat and pins it. «Разобрать подробнее» then copies a short message for that
  // chat: the goal, its tasks and progress, a summary of her load (not every task) and the diary of the last weeks.
  function coachSetup(){const name=S.owlName||'Сова';
    return `🦉 Сова-коуч

Привет! Это постоянный чат, где мы с тобой будем разбирать мои цели. Будь моим коучем и говори со мной как ${name} — моя сова из приложения-планировщика.

Как говорить:
— на «ты», в женском роде (ты — сова), тепло, коротко, бережно; без давления, стыда и обесценивания. Мне важно реализоваться, и я из-за этого переживаю;
— задавай по одному вопросу за раз и жди ответа. Не выдавай готовый план сразу: мне нужен разговор, а не список;
— веди как коуч: к чему я хочу прийти и зачем мне это; как я пойму, что пришла; насколько это реально сейчас и что может помешать; какие шаги; к какому сроку и в каком темпе. Помогай мне самой найти ответы, предлагай варианты, когда я застряла;
— шаги — настоящие дела, от 3 до 8, первое маленькое, чтобы начать было легко;
— можно немного совиного: «ух-ху», крылья, гнездо, — но в меру.

Иногда я буду присылать сообщения, которые начинаются с «🦉 Из совы» — это данные из приложения: какую цель разбираем, её дела и срок, сколько у меня сейчас других дел и сколько я обычно успеваю, мой дневник. Не пересказывай их мне. Используй, чтобы понять, где я сейчас, и чтобы план был посильным: если дел и так много, предлагай меньше шагов или срок подальше. Дневник — чтобы лучше меня понимать; бережно, без оценок.

Когда мы договоримся о цели, напиши итог в таком виде, без звёздочек и другой разметки (для цели, которая уже есть, — её название слово в слово, а в «Дела» только новые дела):

ПЛАН ДЛЯ СОВЫ
Цель: название цели
Зачем: одной фразой
Как пойму: одной фразой
Срок: ГГГГ-ММ-ДД
Дела:
- первое дело
- второе дело
КОНЕЦ

И скажи мне скопировать этот блок и нажать в сове «Вставить план».`;
  }
  function coachText(goalId){
    const t=now(),g0=goalId&&S.goals.find(g=>g.id===goalId),live=S.goals.filter(g=>!g.doneAt);
    const open=S.tasks.filter(x=>!x.done&&!x.repeat),soon=open.filter(x=>x.due&&dayDiff(x.due,t)<=14).length;
    const done4=S.tasks.filter(x=>x.done&&!x.repeat&&x.doneAt&&x.doneAt>=t-28*D).length,perWeek=String(Math.round(done4/4*10)/10).replace('.',',');
    const en=Object.entries(S.energy||{}).filter(([k])=>keyToTime(k)>=t-14*D),low=en.filter(([,e])=>e==='low').length;
    const diary=(S.diary||[]).filter(e=>keyToTime(e.day)>=t-21*D).sort((a,b)=>a.day.localeCompare(b.day)).map(e=>`• ${kd(e.day)}: ${e.text}`).join('\n');
    let goalPart;
    if(g0){const ts=goalSteps(g0),d=ts.filter(stepDone).length;
      goalPart=`Разберём цель «${g0.title}». Срок — ${g0.due?kd(g0.due):'не задан'}, сделано ${d} из ${ts.length}.${g0.why?`\nЗачем: ${g0.why}`:''}${g0.doneWhen?`\nКак пойму: ${g0.doneWhen}`:''}\nДела цели:\n${ts.map(x=>`${stepDone(x)?'✓':'○'} ${x.title}${counted(x)?' · '+hitLabel(x):''}${x.due&&!stepDone(x)?` (срок ${kd(x.due)})`:''}`).join('\n')||'пока нет'}`}
    else goalPart=`Хочу поставить новую цель.${live.length?`\nЦели, что уже есть: ${live.map(g=>`«${g.title}»`).join(', ')}.`:''}`;
    return `🦉 Из совы · ${kd(today())}

${goalPart}

Моя нагрузка — чтобы план был посильным: открытых дел ${open.length}, из них со сроком в ближайшие две недели — ${soon}. Обычно я делаю ${perWeek} дела в неделю.${en.length?` За две недели мало сил было ${cnt(low,'день','дня','дней')} из ${en.length} отмеченных.`:''}${diary?`\n\nМой дневник за последние недели:\n${diary}`:''}`;
  }
  function coachCopy(txt,hint){let failed=false;
    try{navigator.clipboard.writeText(txt).catch(()=>openPlanSheet('copy',txt))}catch(e){failed=true}
    if(failed)return openPlanSheet('copy',txt);
    peekSay(hint);window.open(COACH_URL,'_blank')}
  // the first time — the setup and the goal together, so it works in one go; later only the short message
  function coachGo(goalId){
    if(!S.coachSet){S.coachSet=true;save();return coachCopy(coachSetup()+'\n\n'+coachText(goalId),'Скопировала. Вставь в новый чат и отправь. Этот чат — ваш с совой: закрепи его.')}
    coachCopy(coachText(goalId),'Скопировала. Открой закреплённый чат «🦉 Сова-коуч» и вставь.');
  }
  function coachCall(){S.coachSet=true;save();coachCopy(coachSetup()+'\n\nСейчас просто поздоровайся и спроси, с какой цели начнём.','Скопировала. Вставь в новый чат и закрепи его — это будет чат с совой-коучем.')}
  // reading the plan back
  function parsePlan(s){
    s=String(s||'').replace(/\r/g,'').replace(/[*_`#]/g,'');
    const a=s.search(/ПЛАН ДЛЯ СОВЫ/i),b=s.search(/^\s*КОНЕЦ\s*$/im);const body=a>=0?s.slice(a,b>a?b:undefined):s;
    const field=n=>{const m=body.match(new RegExp('^\\s*'+n+'\\s*[:—-]\\s*(.+)$','im'));return m?m[1].trim():null};
    let due=field('Срок');const m=due&&due.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);due=m?`${m[1]}-${pad(+m[2])}-${pad(+m[3])}`:null;
    const di=body.search(/^\s*Дела\s*:/im);const tasks=di<0?[]:body.slice(di).split('\n').slice(1).map(l=>l.match(/^\s*(?:[-•–—]|\d+[.)])\s*(.+)$/)).filter(Boolean).map(x=>x[1].trim()).filter(Boolean).slice(0,12);
    const title=field('Цель');
    return title&&tasks.length?{title,why:field('Зачем'),doneWhen:field('Как пойму'),due,tasks}:null;
  }
  let planDraft=null;
  function openPlanSheet(mode,txt){
    const el=$('planSheet'),same=planDraft&&S.goals.find(g=>!g.doneAt&&g.title.trim().toLowerCase()===planDraft.title.trim().toLowerCase());
    let body;
    if(mode==='copy')body=`<h3>Скопируй текст</h3><p class="gmeta">Выдели всё и скопируй, потом вставь в чат.</p><textarea readonly rows="10" id="planCopy">${esc(txt)}</textarea>
      <a class="primary" href="${COACH_URL}" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">Открыть чат</a>`;
    else if(!planDraft)body=`<h3>Вставить план</h3><p class="gmeta">Скопируй в чате блок «ПЛАН ДЛЯ СОВЫ» целиком и вставь сюда.</p>
      <textarea rows="8" id="planIn" placeholder="ПЛАН ДЛЯ СОВЫ…" aria-label="План"></textarea><p class="gmeta" id="planErr" hidden>Не нашла в тексте цель и дела. Скопируй блок целиком — от «ПЛАН ДЛЯ СОВЫ» до «КОНЕЦ».</p>
      <button class="primary" type="button" data-p="read">Посмотреть план</button>`;
    else body=`<h3>${same?'Дополнить цель':'Новая цель'}</h3><p class="goal-title"><b>${esc(planDraft.title)}</b></p>
      ${planDraft.why?`<p class="gmeta"><b>Зачем:</b> ${esc(planDraft.why)}</p>`:''}${planDraft.doneWhen?`<p class="gmeta"><b>Как пойму:</b> ${esc(planDraft.doneWhen)}</p>`:''}
      <p class="gmeta"><b>Срок:</b> ${planDraft.due?fmtDay(planDraft.due):same&&same.due?fmtDay(same.due)+' (как был)':'через три месяца'}</p>
      <ul class="lgroup">${planDraft.tasks.map((x,i)=>`<li><label class="gdue"><span>${esc(x)}</span><input type="date" aria-label="Срок дела ${i+1}" data-plan-date="${i}" required></label></li>`).join('')}</ul><small class="gmeta">Для каждого нового дела укажи срок.</small>
      <div class="actions"><button class="primary" type="button" data-p="add">${same?'Добавить дела в цель':'Добавить цель'}</button><button class="secondary" type="button" data-p="again">Вставить другой</button></div>`;
    el.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="План"><div class="ed-top"><span></span><span class="grab"></span><button class="primary ed-save" type="button" data-p="close">Готово</button></div>${body}</div>`;
    sheetShow(el);document.body.style.overflow='hidden';
    if(mode!=='copy'&&!planDraft&&navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(v=>{const i=$('planIn');if(i&&!i.value&&/ПЛАН ДЛЯ СОВЫ/i.test(v||''))i.value=v}).catch(()=>{});
  }
  function closePlanSheet(){sheetHide($('planSheet'));document.body.style.overflow='';planDraft=null}
  $('planSheet').addEventListener('click',e=>{
    if(e.target===$('planSheet'))return closePlanSheet();
    const b=e.target.closest('[data-p]');if(!b)return;const a=b.dataset.p;
    if(a==='close')return closePlanSheet();
    if(a==='read'){const p=parsePlan($('planIn').value);if(!p){$('planErr').hidden=false;return}planDraft=p;return openPlanSheet()}
    if(a==='again'){planDraft=null;return openPlanSheet()}
    if(a==='add'){const p=planDraft,same=S.goals.find(g=>!g.doneAt&&g.title.trim().toLowerCase()===p.title.trim().toLowerCase());
      const dates=[...$('planSheet').querySelectorAll('[data-plan-date]')];
      const missing=dates.find(i=>!i.value);if(missing){missing.reportValidity();return}
      let g=same;if(!g){g={id:uid(),title:p.title,why:p.why||null,doneWhen:p.doneWhen||null,due:p.due||dayKey(now()+91*D),created:now(),doneAt:null,plant:null};S.goals.push(g)}
      else{if(p.due)g.due=p.due;if(p.why&&!g.why)g.why=p.why;if(p.doneWhen&&!g.doneWhen)g.doneWhen=p.doneWhen}
      const have=goalTasks(g).map(x=>x.title.trim().toLowerCase());let n=0;
      p.tasks.forEach((tt,i)=>{if(have.includes(tt.trim().toLowerCase()))return;have.push(tt.trim().toLowerCase());S.tasks.push({id:uid(),title:tt,list:'goals',due:dates[i].value,goalDueRequired:true,reminder:null,reminded:false,repeat:false,steps:[],planned:null,done:false,doneAt:null,created:now(),goal:g.id});n++});
      closePlanSheet();save();
      sayOverride=same?`Добавила в «${short(g.title,24)}» ${cnt(n,'дело','дела','дел')}.`:`Цель «${short(g.title,24)}» есть: ${cnt(n,'дело','дела','дел')}. ${canPlant(g)?'Посадим её на подоконник?':'Семечко для неё — у Марса.'}`;
      view='home';render();showPane(1,true);setTimeout(()=>openGoal(g.id),350);return}
  });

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

  /* ---------- v59 (Sofia): the tree sheet — tick what hangs on the tree, choose how the garlands shine ---------- */
  function openTree(){
    S.xmas=S.xmas||{orn:[]};S.xmas.hide=S.xmas.hide||[];
    const items=treeOwned().map(k=>[k,k==='lights'?TREE_LIGHTS:ORN[k]]).filter(x=>x[1]);
    const on=k=>!S.xmas.hide.includes(k),mode=S.xmas.mode||'blink',lit=treeOn().some(k=>k==='lights'||k.startsWith('gar_'));
    const rows=items.map(([k,o])=>`<li><button class="tree-row${on(k)?' on':''}" type="button" data-tr="${k}" aria-pressed="${on(k)}">
      <span class="check" aria-hidden="true">${ic('i-check')}</span>${k==='lights'?'<span class="tree-ico lights" aria-hidden="true"></span>':`<svg class="tree-ico" aria-hidden="true"><use href="#f-${k}"/></svg>`}<span>${esc(o.name)}</span></button></li>`).join('');
    const more=Object.keys(ORN).filter(k=>!S.xmas.orn.includes(k)).length;
    $('treeSheet').innerHTML=`<div class="sheet tree-sheet" role="dialog" aria-modal="true" aria-label="Ёлка"><div class="ed-top"><span></span><span class="grab"></span><button class="primary ed-save" type="button" data-tr="close">Готово</button></div>
      <h3>Ёлка</h3><p class="gmeta">Отметь, что висит на ёлке. Снятое лежит в коробке — повесишь, когда захочешь.</p>
      <ul class="tree-list">${rows}</ul>
      ${lit?`<p class="gmeta tree-h">Огоньки</p><div class="seg" role="group" aria-label="Как горят огоньки">${GMODES.map(([m,l])=>`<button class="segb${m===mode?' on':''}" type="button" data-gm="${m}" aria-pressed="${m===mode}">${l}</button>`).join('')}</div>`:''}
      ${more?`<button class="secondary" type="button" data-tr="shop">Ещё игрушки — у Марса</button>`:''}</div>`;
    sheetShow($('treeSheet'));document.body.style.overflow='hidden';
  }
  function closeTree(){sheetHide($('treeSheet'));document.body.style.overflow=''}
  $('treeSheet').addEventListener('click',e=>{
    if(e.target===$('treeSheet'))return closeTree();
    const m=e.target.closest('[data-gm]');
    if(m){S.xmas.mode=m.dataset.gm;save();render();$('hallSay').textContent=m.dataset.gm==='off'?'Отдохните, огоньки.':pick(['Красота!','Ух-ху, как сверкает!','Так уютнее.']);return openTree()}
    const b=e.target.closest('[data-tr]');if(!b)return;const k=b.dataset.tr;
    if(k==='close')return closeTree();
    if(k==='shop'){closeTree();return go('shop')}
    const h=S.xmas.hide,i=h.indexOf(k);if(i<0)h.push(k);else h.splice(i,1);save();render();openTree();
  });

  /* ---------- v59: «Пуховые дни» — a pause while Sofia is ill or out of strength ----------
     Legend: when someone in an owl's home falls ill, the owls fluff up their down, wrap everyone in blankets, and the chores wait.
     While S.pause = {since, from (day key), until (day key or null)}: hunger, illness, the lantern, the fire, wilting and goal deadlines
     stand still (02-time, 07-goals, 22-library); no letters; today's tasks go back to their lists. A task done anyway still brings leaves.
     The end — «Мне лучше» or the chosen day: deadlines of open goals move on by the days of the pause, the owl throws off the blanket. */
  // two kinds (Ilya, 4.12): sick — «Пуховые дни», the owl stays and keeps Sofia company; trip — «Отпуск», the owl packs a suitcase
  // and flies to visit her aunt in the fir forest, sends postcards, comes back when Sofia does
  const PAUSE_KIND={sick:{name:'Пуховые дни',ask:'Болею или нет сил',len:[['Пока не станет лучше',0],['Три дня',3],['Неделю',7]],
      legend:'Когда совам холодно или нездоровится, они распушают перья — под ними тепло, как под пуховым одеялом. Так совы пережидают трудные дни: тихо, тепло и без дел. Поэтому такие дни зовутся пуховыми.',
      what:['Я не проголодаюсь и не заболею','Фонарик и камин не погаснут','Ростки не завянут, сроки целей подвинутся','Писем не будет — только тишина и чай']},
    trip:{name:'Отпуск',ask:'Уезжаю',len:[['Пока не вернусь',0],['Неделю',7],['Две недели',14]],
      legend:'Когда ты уезжаешь, я тоже собираю чемодан и лечу в гости к тётушке в еловый лес. Пока нас нет, дом спит и ждёт.',
      what:['Я не проголодаюсь — тётушка накормит','Фонарик и камин не погаснут','Ростки не завянут, сроки целей подвинутся','Вместо писем — открытки из леса']}};
  const pauseKind=()=>S.pause&&S.pause.kind||'sick';
  const TRIP_CARDS=['Привет из елового леса! Тётушка печёт пироги с брусникой. Скучаю. Твоя сова.',
    'Тут столько снега, что я провалилась в сугроб по самые ушки. Отдыхай хорошо!','Ходили с тётушкой смотреть на звёзды. Одна была похожа на твой фонарик.',
    'Белка-соседка передаёт привет. Я ей рассказала про Марса — она не верит, что коты бывают в шляпах.','Сплю на ветке и вижу сны про наш дом. Скоро увидимся!'];
  const PAUSE_LINES=['Я рядом. Пей чай с мёдом.','Укройся потеплее. Дела подождут.','Ты важнее любых дел.','Спи побольше — во сне всё заживает.',
    'Я грею тебе местечко на пледе.','Хочешь, просто посидим тихо?','Совы, когда болеют, много спят. Тебе тоже можно.','Попей тёплого. Я подержу кружку.',
    'Я распушила перья — так теплее. Прижмись.','Пух греет лучше любого свитера. Проверено совами.','Когда я была совёнком, мама грела меня под крылом. Теперь я грею тебя.'];
  let pauseN=0;
  const pauseLine=()=>{if(pauseKind()==='trip')return tripLine();
    if(S.pause.fresh){S.pause.fresh=false;return 'Устраиваемся поудобнее. Пуховые дни начались!'}return PAUSE_LINES[pauseN++%PAUSE_LINES.length]};
  const tripLine=()=>{const u=S.pause.until;return `Совы нет: она в гостях у тётушки в еловом лесу. ${u?`Вернётся ${fmtDay(dayKey(keyToTime(u)+D))}.`:'Вернётся вместе с тобой.'}`};
  const pauseDays=()=>S.pause?Math.max(1,Math.round((keyToTime(today())-keyToTime(S.pause.from))/D)+1):0;
  function pauseDay(tk){if(!S.pause)return;S.pause.fresh=false;S.rest=S.rest||{};S.rest[tk]=1;S.letters=S.letters.filter(l=>l.kind!=='pread'||l.day===tk);
    // on a trip, a postcard every third day
    const n=Math.round((keyToTime(tk)-keyToTime(S.pause.from))/D);
    if(S.pause.kind==='trip'&&n>0&&n%3===2&&!S.letters.some(l=>l.kind==='card'&&l.day===tk)){S.letters.push({id:uid(),kind:'card',day:tk,read:false,n:S.pause.cards=(S.pause.cards||0)+1})}}
  function pauseStart(days,kind){
    const t=now(),tk=today();
    S.pause={kind:kind||'sick',since:t,from:tk,until:days?dayKey(t+(days-1)*D):null,fresh:true};
    S.rest=S.rest||{};S.rest[tk]=1;
    // today's tasks go quietly back to their lists; unread letters are retired — nothing should call her now
    S.tasks.forEach(x=>{if(x.planned===tk&&!x.done){x.planned=null;unseeToday(x)}});
    S.letters=S.letters.filter(l=>l.read||l.kind==='mars');
    closeCareSafe();save();render();
    if(roomVisible()&&S.pause.kind==='sick')owlAct('yawn',1600);
  }
  let owlArriveLater=false;
  // the trip begins with the owl taking her suitcase and flying off; only then the pause starts (the room is empty)
  function tripStart(days){
    if(!roomVisible()||calm())return pauseStart(days,'trip');
    $('say').textContent=pick(['Чемодан собран! Лечу к тётушке. Хорошей поездки!','Беру шарф и чемодан. До встречи, отдыхай!']);
    owlAct('depart',2600);setTimeout(()=>pauseStart(days,'trip'),2500);
  }
  function pauseEnd(auto){
    if(!S.pause)return;const days=Math.max(1,Math.round((now()-S.pause.since)/D));
    // goals do not lose the days of the pause: their deadlines (and the tasks' due dates) move on
    S.goals.filter(g=>!g.doneAt).forEach(g=>{
      if(g.due)g.due=dayKey(keyToTime(g.due)+days*D);if(g.created)g.created+=days*D;
      goalTasks(g).forEach(x=>{if(!x.done&&x.due)x.due=dayKey(keyToTime(x.due)+days*D)})});
    // the fire and the lantern wake up where they were
    if(S.lib&&S.lib.streak&&S.lib.fireDay&&S.lib.fireDay>=dayKey(keyToTime(S.pause.from)-D))S.lib.fireDay=dayKey(now()-D);
    S.rest=S.rest||{};S.rest[today()]=1;
    const trip=S.pause.kind==='trip';
    S.pause=null;S.afterPause=today();S.dueMoved=today(); // the first day back is light: nothing moves into today by itself
    S.letters=S.letters.filter(l=>(l.kind!=='card'||!l.read)&&l.kind!=='pread');save();
    // no task right away (Ilya, 4.12): the owl is glad, and Sofia decides when to take something up
    sayOverride=trip?pick(['Я вернулась! Тётушка передаёт привет и шишку. Как съездила?','Ух-ху, я дома! Соскучилась. Как ты?'])
      :auto?'Пуховые дни кончились. Как ты? Если нужно ещё отдохнуть — нажми на меня.':'Вот и славно! Выбери одно маленькое дело, когда захочешь. Я рядом.';
    render();
    if(trip){if(roomVisible())owlAct('arrive',2200);else owlArriveLater=true}
    else if(roomVisible()){owlAct('stretch',1800);setTimeout(cheer,900)}
  }
  let pauseAsk=null;
  function openPause(kind){
    const el=$('pauseSheet');pauseAsk=kind||null;const k=PAUSE_KIND[kind];
    const top=`<div class="ed-top"><span></span><span class="grab"></span><button class="secondary ed-save" type="button" data-ps="close">Не сейчас</button></div>`;
    const body=!k?`<h3>Пауза</h3><p class="gmeta">Что у нас случилось?</p>
      <div class="pause-kinds"><button type="button" data-pk="sick"><svg aria-hidden="true"><use href="#i-plaid"/></svg><b>Болею или нет сил</b><span>Пуховые дни: сова рядом, под пледом</span></button>
      <button type="button" data-pk="trip"><svg aria-hidden="true"><use href="#i-suitcase"/></svg><b>Уезжаю</b><span>Отпуск: сова улетает в гости</span></button></div>`
      :`<h3>${k.name}</h3><p class="pause-legend">${k.legend}</p><ul class="pause-what">${k.what.map(w=>`<li>${w}</li>`).join('')}</ul>
      <p class="gmeta">${kind==='trip'?'Надолго уезжаешь?':'Сколько отдыхаем?'}</p>
      <div class="pause-len">${k.len.map(([l,d])=>`<button class="${d?'secondary':'primary'}" type="button" data-ps="${d}">${l}</button>`).join('')}</div>`;
    el.innerHTML=`<div class="sheet pause-sheet" role="dialog" aria-modal="true" aria-label="${k?k.name:'Пауза'}">${top}${body}</div>`;
    sheetShow(el);document.body.style.overflow='hidden';
  }
  function closePause(){sheetHide($('pauseSheet'));document.body.style.overflow=''}
  $('pauseSheet').addEventListener('click',e=>{
    if(e.target===$('pauseSheet'))return closePause();
    const pk=e.target.closest('[data-pk]');if(pk)return openPause(pk.dataset.pk);
    const b=e.target.closest('[data-ps]');if(!b)return;const k=b.dataset.ps,kind=pauseAsk;
    closePause();if(k==='close')return;
    if(view!=='home')go('home');if(pane)showPane(0);window.scrollTo({top:0,behavior:'smooth'});
    setTimeout(()=>kind==='trip'?tripStart(+k):pauseStart(+k,'sick'),400);
  });
  // «Мне лучше»: the owl is glad and asks whether Sofia is ready — the pause ends only on «Да, потихоньку»
  function pauseBetter(){
    if(!S.pause)return;if(S.pause.kind==='trip')return pauseEnd(false);
    S.pause.ask=true;sayOverride=pick(['Ура, тебе лучше! Я так рада!','Ух-ху! Тебе лучше? Как же я рада!']);render();owlFace('love');
  }
  function pauseStay(){if(!S.pause)return;S.pause.ask=false;sayOverride=pick(['Конечно. Отдыхай, дела подождут. Я рядом.','Хорошо, ещё поваляемся под пледом.']);render()}
  // the card under the room while the pause lasts
  function pauseCard(){
    const u=S.pause.until,trip=pauseKind()==='trip';
    return trip?`<div class="pause-card trip"><b>Отпуск</b><span>${u?`До ${fmtDay(u)}. `:''}Сова в гостях у тётушки, дом спит: фонарик ждёт, сроки стоят. Хорошей поездки!</span>
      <button class="secondary" type="button" data-act="pauseEnd">Я вернулась</button></div>`
      :S.pause.ask?`<div class="pause-card"><b>Тебе лучше!</b><span>Готова потихоньку вернуться к делам?</span>
      <div class="pause-ask"><button class="primary" type="button" data-act="pauseEnd">Да, потихоньку</button><button class="secondary" type="button" data-act="pauseStay">Ещё отдохну</button></div></div>`
      :`<div class="pause-card"><b>Пуховые дни</b><span>${u?`До ${fmtDay(u)}. `:''}Сова не голодает, фонарик ждёт, сроки стоят. Отдыхай и поправляйся.</span>
      <button class="secondary" type="button" data-act="pauseBetter">Мне лучше</button></div>`;
  }
  // v59.4 (Sofia): on «Пуховые дни», from 20:00 — a quiet letter with one question, «Читала сегодня?» (if she reads at all)
  function pauseEvening(t,tk){
    if(!S.pause||S.pause.kind!=='sick'||hourOf(t)<EVE||hourOf(t)>=CLOSE||!libOn()||!libBooks('reading').length)return; // only when there is a book to ask about
    if(!S.letters.some(l=>l.kind==='pread'&&l.day===tk))S.letters.push({id:uid(),kind:'pread',day:tk,read:false});
  }
  function Pr1(){$('chatSub').textContent='тихий вечер у камина';say(pick(['Как ты сегодня? Я спрошу только одно.','Тихий вечер. Только один вопрос.']));
    later(()=>Vread(()=>{say(pick(['Спасибо. Спи сладко и поправляйся.','Вот и хорошо. Укрывайся потеплее, спокойной ночи.']));later(()=>finishBtn('Спокойной ночи'),600)}),700)}
  // a postcard from the trip: read in the chat, no leaves
  function Pc1(){$('chatSub').textContent='открытка из елового леса';const l=letter('card'),n=(l&&l.n||1)-1;
    say(TRIP_CARDS[n%TRIP_CARDS.length]);later(()=>finishBtn('Скучаю!'),700)}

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

  // The basket and Mars's counter are two views of the same pantry.
  const FRUITS=['mango','mandarin','avocado','lemon'];
  const fruitCount=k=>FRUITS.includes(k)&&Number.isSafeInteger(stock('fruit_'+k))?Math.max(0,stock('fruit_'+k)):0;
  const fruitPrice=k=>seedPrice(k)+10;
  const fruitArt=(k,id)=>fruitSVG(k).replace(/mgB/g,'mgB_'+id);
  function basketArt(keys){
    const fruit=keys.map((k,i)=>`<g transform="translate(${42+(i-(keys.length-1)/2)*15} ${28+4*(i%2)}) scale(.83)">${fruitArt(k,'basket'+i)}</g>`).join('');
    return `<svg class="fruit-basket" viewBox="0 0 84 64" aria-hidden="true">
      <path d="M13 38Q19 -23 71 38" fill="none" stroke="#996039" stroke-width="5"/>
      <ellipse cx="42" cy="36" rx="37" ry="9" fill="#74412A"/>${fruit}
      <path d="M6 36Q42 47 78 36L69 56Q42 65 15 56Z" fill="#C68B4E" stroke="#85522F" stroke-width="2"/>
      <path d="M12 44Q42 52 72 44M15 51Q42 59 69 51M22 41L26 58M36 42L37 60M50 42L49 60M64 40L60 58" stroke="#865833" fill="none" stroke-width="2"/>
      <path d="M6 35Q42 46 78 35" stroke="#F0BE7F" stroke-linecap="round" fill="none" stroke-width="5"/></svg>`;
  }
  function fruitRows(keys,sell){
    return keys.map(k=>`<li><svg viewBox="-22 -22 44 44" aria-hidden="true">${fruitArt(k,sell?'sell':'offer')}</svg>
      <div><b>${PLANTS[k]} × ${fruitCount(k)}</b>${sell?`<small>${lv(fruitPrice(k))} за штуку</small>`:''}</div>
      ${sell?`<button type="button" class="fruit-btn" data-act="fruitSell" data-fruit="${k}" data-stock="${fruitCount(k)}" aria-label="Продать за ${lv(fruitPrice(k))} · ${PLANTS[k]}">Продать</button>`:''}</li>`).join('');
  }
  function fruitFood(){
    const keys=FRUITS.filter(fruitCount);
    if(!keys.length)return '';
    return `<div class="fruit-food"><b>Предложить сове</b><div>${keys.map(k=>`<button class="pan" type="button" data-care="fruitOffer" data-fruit="${k}" aria-label="Предложить сове · ${PLANTS[k]}"><svg viewBox="-22 -22 44 44" aria-hidden="true">${fruitArt(k,'food')}</svg>${PLANTS[k]}</button>`).join('')}</div></div>`;
  }
  function renderFruit(){
    const keys=FRUITS.filter(fruitCount);
    $('fruitShelf').hidden=$('fruitMarket').hidden=!keys.length;
    $('basketArt').innerHTML=keys.length?basketArt(keys):'';
    $('basketRows').innerHTML=fruitRows(keys,false);
    $('marketRows').innerHTML=fruitRows(keys,true);
  }
  function fruitAction(b){
    const k=b.dataset.fruit,n=fruitCount(k);
    if(!n||n!==Number(b.dataset.stock)||b.disabled)return;
    if(b.dataset.act!=='fruitSell'||pane!==2||view!=='home')return;
    b.disabled=true;
    const before=S.feathers,price=fruitPrice(k);
    S.pantry['fruit_'+k]=n-1;S.feathers+=price;
    if(!save()){
      S.pantry['fruit_'+k]=n;S.feathers=before;b.disabled=false;
      $('marsSay').textContent='Не удалось сохранить. Плод остался в корзинке.';return;
    }
    if(marsAway)marsBack();
    marsWake();marsSay='Беру! Держи '+lv(price)+'.';marsPurr();render();
  }
  const FRUIT_LINES=[
    'Спасибо! Я ем мясо. А фрукт давай оставим тебе.',
    'Как пахнет! Но я сова, я мясо ем.',
    'Я бы лучше мышку. Я ведь мясо ем!',
    'Спасибо! Я ем мясо. Может, продадим фрукт Марсу?'
  ];
  let fruitLine=0;
  function offerFruit(k){
    if(!fruitCount(k)||view!=='home'||pane!==0||!careFeedOpen||S.pause)return;
    const line=FRUIT_LINES[fruitLine++%FRUIT_LINES.length];
    closeCare();$('say').textContent=line;
    if(!roomVisible())$('bubble').scrollIntoView({block:'center'});
    owlFace('spark');
  }
  function pickFruit(g){
    if(!g||!S.goals.includes(g)||g.doneAt||!FRUITS.includes(g.plant)||!goalDone(g))return false;
    const k=g.plant,key='fruit_'+k,n=fruitCount(k),before=S.feathers;
    const reward=TALKS.harvest.reward+5*goalSteps(g).length+(SEEDS[k].hard?HARD_BONUS:0);
    const old=g.doneAt,oldStock=S.pantry[key];
    S.pantry[key]=n+1;g.doneAt=now();S.feathers+=reward;
    S.wins.push({day:today(),text:'Цель: '+g.title});
    if(!save()){
      S.wins.pop();S.feathers=before;
      if(old===undefined)delete g.doneAt;else g.doneAt=old;
      if(oldStock===undefined)delete S.pantry[key];else S.pantry[key]=oldStock;
      return false;
    }
    return reward;
  }
  function fruitPrompt(g){
    say('Сорвёшь плод и получишь звезду.');
    box().innerHTML=`<button type="button" class="primary" data-pick><svg width="40" height="40" viewBox="-22 -22 44 44" aria-hidden="true">${fruitArt(g.plant,'pick')}</svg>Сорвать ${PLANTS[g.plant].toLowerCase()}</button>`;
    const b=box().querySelector('[data-pick]');
    b.onclick=()=>{
      if(!T||T.kind!=='harvest'||T.goal!==g||b.disabled)return;
      b.disabled=true;
      if(!finishFruit(g,true)){b.disabled=false;say('Не удалось сохранить. Плод пока на деревце.')}
    };
  }
  function fruitOnBranch(g,x,scale,index){
    return `<g class="fruit-on-branch" data-act="pickBranch" data-id="${esc(g.id)}"
      tabindex="0" role="button" aria-label="Сорвать ${PLANTS[g.plant].toLowerCase()}"
      transform="translate(${x+10*scale} ${227-86*scale}) scale(${scale})">
      <circle class="fruit-hit" r="26" fill="transparent"/>
      <g transform="scale(.88)">${fruitArt(g.plant,'branch'+index)}</g></g>`;
  }
  $('pots').addEventListener('keydown',e=>{
    if(!['Enter',' '].includes(e.key)||e.repeat)return;
    const hit=e.target.closest('.fruit-on-branch');
    if(hit){e.preventDefault();collectBranch(hit.dataset.id)}
  });
  function collectBranch(id){
    if(T||view!=='home'||pane!==1||$('fruitDialog').open)return;
    const g=sillGoals().find(x=>String(x.id)===id);
    if(g&&!finishFruit(g,false))$('say').textContent='Не удалось сохранить. Плод пока на деревце.';
  }
  function finishFruit(g,fromTalk){
    const reward=pickFruit(g);
    if(!reward)return false;
    if(fromTalk){T.free=true;closeTalk(true)}else render();
    showPane(1);window.scrollTo(0,0);
    $('say').textContent='В корзинке '+PLANTS[g.plant].toLowerCase()+'. +'+lv(reward);
    const dialog=$('fruitDialog');
    dialog.innerHTML=`<h2 id="fruitTitle">${PLANTS[g.plant]} в корзинке!</h2>
      <div class="fruit-sun"><svg viewBox="-24 -23 48 48" aria-hidden="true">${fruitArt(g.plant,'celebrate')}</svg></div>
      <p>${skyGoals().includes(g)?'Зажглась новая звезда!':'Новая звезда ждёт в разделе «Выбрать звёзды».'} +${lv(reward)}</p>
      <form method="dialog"><button class="primary" type="submit" autofocus>Готово</button></form>`;
    dialog.onclose=()=>{
      for(const el of [Array.from($('winStars').querySelectorAll('.goal-star')).find(s=>s.dataset.id===String(g.id)),$('basketArt')]){
        if(!el)continue;
        el.classList.add('fruit-shine');setTimeout(()=>el.classList.remove('fruit-shine'),950);
      }
    };
    dialog.showModal();
    return true;
  }

  const SKY_LIMIT=7;
  const reachedGoals=()=>S.goals.filter(g=>g.doneAt).sort((a,b)=>b.doneAt-a.doneAt);
  function skyGoals(){
    const all=reachedGoals();
    if(!Array.isArray(S.sky))return all.slice(0,SKY_LIMIT);
    const byId=new Map(all.map(g=>[g.id,g]));
    return [...new Set(S.sky)].map(id=>byId.get(id)).filter(Boolean).slice(0,SKY_LIMIT);
  }
  function saveSky(ids){
    const previous=S.sky;
    if(ids===null)delete S.sky;else S.sky=ids;
    if(save())return true;
    if(previous===undefined)delete S.sky;else S.sky=previous;
    return false;
  }
  function owlDialog(title,body){
    const el=document.createElement('dialog');
    el.className='owl-note';el.setAttribute('aria-labelledby','noteTitle');
    el.innerHTML='<h2 id="noteTitle">'+title+'</h2>'+body;
    const overflow=document.body.style.overflow;
    el.addEventListener('close',()=>{document.body.style.overflow=overflow;el.remove()},{once:true});
    document.body.appendChild(el);el.showModal();document.body.style.overflow='hidden';
    return el;
  }
  $('chooseStars').onclick=()=>{
    const all=reachedGoals(),sel=new Set(skyGoals().map(g=>g.id));
    const el=owlDialog('Звёзды за окном',`
      <p>Выбери до семи целей. Остальные останутся в этом списке.</p>
      <strong id="skyCount" role="status"></strong>
      <div class="sky-list">${all.map((g,i)=>`<label><input type="checkbox" value="${i}" ${sel.has(g.id)?'checked':''}><span>${esc(g.title)}<small>${new Date(g.doneAt).toLocaleDateString('ru-RU')}</small></span></label>`).join('')}</div>
      <button class="link" id="skyAuto">Всегда показывать последние семь</button>
      <div class="sky-buttons"><button class="ghost" id="skyCancel">Отмена</button><button class="primary" id="skySave">Сохранить</button></div>`);
    const sync=()=>{
      $('skyCount').textContent=sel.size===SKY_LIMIT?'Выбрано 7 из 7. Чтобы заменить, сними отметку.':'Выбрано '+sel.size+' из 7';
      for(const check of el.querySelectorAll('input'))check.disabled=!check.checked&&sel.size>=SKY_LIMIT;
    };
    el.onchange=e=>{const id=all[+e.target.value].id;if(e.target.checked)sel.add(id);else sel.delete(id);sync()};
    const apply=ids=>{
      if(!saveSky(ids)){$('skyCount').textContent='Не удалось сохранить выбор. Попробуй ещё раз.';return}
      el.close();renderWindow();
    };
    $('skySave').onclick=()=>apply([...sel]);
    $('skyAuto').onclick=()=>apply(null);
    $('skyCancel').onclick=()=>el.close();
    sync();
  };

  const words={
  "morning": [
    "Доброе утро! Сил сегодня много или не очень?",
    "Привет! Сколько сегодня сил?",
    "Доброе утро! Как сегодня с силами?",
    "Ух-ху! Как ты сегодня, много сил?",
    "Привет! Сколько сил на сегодня?",
    "Доброе утро! Сегодня ты полна сил или пока сонная?",
    "Я уже расправила крылья. А у тебя сколько сил?",
    "С добрым утром! На сколько дел хватит сил?"
  ],
  "low": [
    "Такое бывает. Давай возьмём одно дело. Больше сегодня и не нужно.",
    "Понимаю. Тогда сегодня лёгкий день: одно дело, и этого достаточно.",
    "Давай выберем одно лёгкое дело?",
    "Может, сегодня хватит одного маленького шага?",
    "Давай начнём с малого. Выберем одно дело?",
    "Хочешь взять всего одно дело на сегодня?"
  ],
  "rest": [
    "Договорились: сегодня выходной. Отдыхай!",
    "Хорошо, отдыхай. Отдых — тоже забота о себе.",
    "Хорошо, отдыхай. Я рядом.",
    "Договорились, сегодня выходной!",
    "Устроимся поуютнее. Сегодня отдыхаем.",
    "Тогда отложим дела. Хорошего отдыха!"
  ],
  "plan": [
    "Договорились. Удачного дня!",
    "Отлично, я рядом весь день. Ух-ху!",
    "План готов. Я в тебя верю!",
    "Ух-ху! Договорились.",
    "Запомнила. Хорошего дня!",
    "Дела на сегодня выбраны. Я рядом.",
    "Вот и договорились. Удачи тебе!"
  ],
  "evening": [
    "Привет! Вот и вечер.",
    "Добрый вечер!",
    "Вот и вечер.",
    "Вечерний ух-ху!",
    "Привет!",
    "Уже вечер."
  ],
  "soft": [
    "Отдыхай. Дела подождут, утром посмотрим, что взять.",
    "Ничего. Сегодня просто такой день. Дела не убегут, утром я про них напомню.",
    "Я рядом. Давай немного передохнём.",
    "Дела подождут. Сегодня можно просто отдохнуть.",
    "Обнимаю крылом. Поговорим о делах завтра.",
    "Давай посидим в тишине. Я побуду с тобой."
  ],
  "diary": [
    "Запишем в дневник, что сегодня было важного?",
    "Что важного было сегодня? Пара слов — для дневника.",
    "Что из сегодняшнего дня запишем в дневник?",
    "Какой момент дня хочется запомнить?",
    "О чём сегодня напишем в дневнике?",
    "Что тебе сегодня запомнилось?"
  ],
  "night": [
    "Спокойной ночи! До завтра.",
    "Ух-ху, сладких снов. Увидимся утром.",
    "Сладких снов. Я тоже скоро усну.",
    "Пусть тебе приснится что-нибудь хорошее.",
    "Спи крепко. До утра!"
  ]
};
  // A shuffled priority per cycle, storing only recent indices on this device.
  function talkLine(key){
    const options=words[key],store=KEY+'-lines-'+key;
    let used=[];
    try{const a=JSON.parse(localStorage.getItem(store));if(Array.isArray(a))used=a.filter(i=>Number.isInteger(i)&&i>=0&&i<options.length)}catch(e){}
    const ids=options.map((_,i)=>i);
    let pool=ids.filter(i=>!used.includes(i));
    if(!pool.length){pool=ids.filter(i=>i!==used[used.length-1]);used=[]}
    const next=pick(pool);
    try{localStorage.setItem(store,JSON.stringify([...used,next]))}catch(e){}
    return options[next];
  }

  // Wall time, never planner offsets or page logs. An open span survives app suspension.
  const readingClock=(()=>{
    const data=()=>S.lib?.readTime||{v:1,sessions:[],active:null};
    const current=(h=data())=>h.sessions.find(s=>s.id===h.active);
    const live=s=>{const p=s?.spans.at(-1);return p&&p.to==null?p:null};
    const pauseAt=(s,t)=>{const p=live(s);if(p)p.to=Math.max(t,p.from)};
    function state(){
      const s=current();if(!s)return null;
      return {bookId:s.bookId,since:live(s)?.from??null,elapsed:s.spans.reduce((a,p)=>a+(p.to==null?0:Math.max(0,p.to-p.from)),0)};
    }
    function edit(op,b){
      if(!S.lib||!b)return false;
      const prev=S.lib.readTime,h=JSON.parse(JSON.stringify(data())),t=Date.now();let s=current(h);
      if(op==='start'){
        if(s&&s.bookId!==b.id){pauseAt(s,t);s=null}
        if(!s){s={id:uid(),bookId:b.id,title:b.title,spans:[]};h.sessions.push(s);h.active=s.id}
        if(!live(s))s.spans.push({from:t});
      }else if(s&&s.bookId===b.id){pauseAt(s,t);if(op==='finish')h.active=null}
      else return false;
      S.lib.readTime=h;
      if(save())return true;
      if(prev)S.lib.readTime=prev;else delete S.lib.readTime;
      return false;
    }
    function manual(entry){
      const b=libBooks().find(b=>b.id===entry.bookId);
      if(!S.lib||!b||!Number.isInteger(entry.minutes)||entry.minutes<0)return false;
      const prev=S.lib.readTime,h=JSON.parse(JSON.stringify(data()));
      if(entry.mode==='undated'){
        if(entry.minutes>599999)return false;
        h.undated=(h.undated||[]).filter(r=>r.bookId!==b.id);
        if(entry.minutes)h.undated.push({bookId:b.id,title:b.title,minutes:entry.minutes});
      }else if(entry.mode==='dated'){
        const d=entry.day;
        if(!entry.id||entry.minutes<=0||entry.minutes>1440||!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>dayKey(Date.now())||dayKey(keyToTime(d))!==d)return false;
        h.manual=h.manual||[];
        if(h.manual.some(r=>r.id===entry.id))return true;
        h.manual.push({id:entry.id,bookId:b.id,title:b.title,day:d,minutes:entry.minutes});
      }else return false;
      S.lib.readTime=h;
      if(save())return true;
      if(prev)S.lib.readTime=prev;else delete S.lib.readTime;
      return false;
    }
    function report(id){
      const t=Date.now(),m=new Date(t);m.setHours(0,0,0,0);m.setDate(m.getDate()-((m.getDay()+6)%7));
      const ds=Array.from({length:7},(_,i)=>{const a=new Date(m),z=new Date(m);a.setDate(m.getDate()+i);z.setDate(m.getDate()+i+1);return {from:+a,to:+z,day:dayKey(+a),ms:0}});
      const choices=new Map(libBooks().map(b=>[b.id,b.title]));let total=0,undated=0;const h=data();
      for(const s of data().sessions){
        if(!choices.has(s.bookId))choices.set(s.bookId,s.title||'Книга');
        if(id&&s.bookId!==id)continue;
        for(const p of s.spans){const a=p.from,z=p.to??t;if(!Number.isFinite(a)||!Number.isFinite(z)||z<=a)continue;total+=z-a;
          for(const d of ds)d.ms+=Math.max(0,Math.min(z,d.to)-Math.max(a,d.from))}
      }
      for(const r of h.manual||[]){
        if(!choices.has(r.bookId))choices.set(r.bookId,r.title||'Книга');
        if(id&&r.bookId!==id)continue;
        total+=r.minutes*60000;const d=ds.find(x=>x.day===r.day);if(d)d.ms+=r.minutes*60000;
      }
      for(const r of h.undated||[]){
        if(!choices.has(r.bookId))choices.set(r.bookId,r.title||'Книга');
        if(id&&r.bookId!==id)continue;undated+=r.minutes*60000;
      }
      total+=undated;
      return {days:ds.filter(d=>d.day<=dayKey(t)),undated,week:ds.reduce((a,d)=>a+d.ms,0),today:ds.find(d=>d.day===dayKey(t)).ms,total,choices:[...choices]};
    }
    function recordProgress(b,from,to){
      if(!S.lib||!b||from===to||!Number.isFinite(from)||!Number.isFinite(to))return;
      const h=S.lib.readTime||(S.lib.readTime={v:1,sessions:[],active:null});
      (h.progress||(h.progress=[])).push({id:uid(),bookId:b.id,title:b.title,day:dayKey(Date.now()),unit:b.kind==='paper'?'pages':'percent',delta:to-from});
    }
    function calendar(month){
      const t=Date.now(),today=dayKey(t),m=keyToTime(month+'-01'),n=new Date(m);if(!Number.isFinite(m)||month>today.slice(0,7))return null;
      const next=new Date(m);next.setMonth(next.getMonth()+1);
      const days=[],labels=new Map(libBooks().map((b,i)=>[b.id,{title:b.title,author:b.author||'',color:['#994330','#226861','#835028','#425681','#536035','#873d58','#465b42'][i%7]}]));const h=data();
      for(let d=new Date(m);+d<+next;d.setDate(d.getDate()+1)){
        const end=new Date(d);end.setDate(end.getDate()+1);days.push({day:dayKey(+d),from:+d,to:+end,books:new Map()});
      }
      const item=(d,bookId,title)=>{let v=d.books.get(bookId);if(!v){const b=labels.get(bookId)||{};v={id:bookId,title:b.title||title||'Книга',author:b.author||'',color:b.color||'#835028',ms:0,pages:null,percent:null};d.books.set(bookId,v)}return v};
      const add=(d,bookId,title,ms)=>{if(ms>0&&d.day<=today)item(d,bookId,title).ms+=ms};
      for(const s of h.sessions)for(const p of s.spans){const a=p.from,z=p.to??t;if(!Number.isFinite(a)||!Number.isFinite(z)||z<=a)continue;for(const d of days)add(d,s.bookId,s.title,Math.min(z,d.to)-Math.max(a,d.from))}
      for(const r of h.manual||[]){const d=days.find(x=>x.day===r.day);if(d)add(d,r.bookId,r.title,r.minutes*60000)}
      for(const r of h.progress||[]){const d=days.find(x=>x.day===r.day);if(!d||d.day>today||!['pages','percent'].includes(r.unit))continue;const it=item(d,r.bookId,r.title);it[r.unit]=(it[r.unit]??0)+r.delta}
      return {month,today,offset:(n.getDay()+6)%7,days:days.map(d=>({day:d.day,books:[...d.books.values()],ms:[...d.books.values()].reduce((a,b)=>a+b.ms,0)}))};
    }
    return {state,edit,report,manual,calendar,recordProgress};
  })();

  // The room is a view. Only the planner owns persistent data and rewards.
  let classicRoom=false,roomSignature='',roomBookAfterProgress=null,roomBookRequest=false,roomProgressRequest=null,roomCalendarRequest=null;
  function openHomeLibrary(full=false){
    if(!libOn())return go('shop');
    roomBookRequest=full?'full':'shelf';classicRoom=false;
    if(view!=='home')go('home');else if(pane!==0)showPane(0);else render();
    if(window.SovaHome?.showBookcase&&$('homeRoom').contentWindow?.document?.readyState==='complete'){
      roomBookRequest=false;window.SovaHome.showBookcase(full);
    }
  }
  function openHomeReading(bookId){
    if(view!=='home')go('home');if(pane!==0)showPane(0);
    classicRoom=false;render();
    if(window.SovaHome?.startBook&&window.SovaHome.startBook(bookId))return;
    openHearth(bookId,true);
  }
  function openHomeProgress(bookId){
    roomProgressRequest=bookId;classicRoom=false;
    if(view!=='home')go('home');else if(pane!==0)showPane(0);else render();
    if(window.SovaHome?.showProgress&&$('homeRoom').contentWindow?.document?.readyState==='complete'){
      if(window.SovaHome.showProgress(bookId))roomProgressRequest=null;
    }
  }
  function openHomeHistory(bookId){
    roomCalendarRequest=bookId;classicRoom=false;
    if(view!=='home')go('home');else if(pane!==0)showPane(0);else render();
    if(window.SovaHome?.showHistoryFor&&$('homeRoom').contentWindow?.document?.readyState==='complete'){
      if(window.SovaHome.showHistoryFor(bookId))roomCalendarRequest=null;
    }
  }
  function coveredScene(except=null){
    return Array.from(document.querySelectorAll('dialog[open],.veil:not([hidden]),#chat:not([hidden]),#gone:not([hidden]),#coach:not([hidden])')).some(n=>n!==except);
  }
  function parkScene(el,park){
    if(!el||el.classList.contains('motionParked')===park)return;
    el.classList.toggle('motionParked',park);
    if(el.id==='classicRoomWrap')return; // panes own their own SMIL state
    for(const svg of el.querySelectorAll('svg'))if(svg.querySelector('animate,animateTransform,animateMotion,set')){if(park)svg.pauseAnimations?.();else svg.unpauseAnimations?.()}
  }
  function syncScenery(){
    const frame=$('homeRoom'), covered=coveredScene()||frame.classList.contains('libraryOpen'),sleep=document.hidden||covered;
    parkScene($('classicRoomWrap'),sleep||view!=='home'||!frame.hidden);
    // Pause inactive classic panes separately; unpark only when their parent is visible.
    const allPark=sleep||view!=='home'||!frame.hidden;
    for(const [id,index] of [['paneOwl',0],['paneWin',1],['paneShop',2]])parkScene($(id),allPark||pane!==index);
    parkScene($('hallScene'),sleep||view!=='hall');
    window.SovaHome?.wake?.();window.SovaRoom?.wake?.();
    if(faceLater&&!sleep)queueFaceCheck();
  }
  document.addEventListener('visibilitychange',syncScenery);
  new MutationObserver(syncScenery).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden']});
  new MutationObserver(syncScenery).observe($('homeRoom'),{attributes:true,attributeFilter:['class']});
  // Audio is deliberately owned by the outer page: changing a dialog or
  // rebuilding the room must never start another stream. No autoplay on reload.
  let fireAudio=null,fireSoundWanted=false;
  function notifyFireSound(){window.SovaHome?.soundChanged?.();window.SovaRoom?.soundChanged?.()}
  function stopFireSound(){fireSoundWanted=false;if(fireAudio){fireAudio.pause();fireAudio.currentTime=0}notifyFireSound()}
  function obtainFireAudio(){
    if(fireAudio)return fireAudio;
    const a=fireAudio=document.createElement('audio');a.id='readingFireSound';a.src=new URL('Sova-kamin.mp3',location.href).href;a.preload='none';a.loop=true;
    document.body.append(a);
    a.addEventListener('play',()=>{if(navigator.mediaSession)navigator.mediaSession.playbackState='playing';notifyFireSound()});
    a.addEventListener('pause',()=>{if(navigator.mediaSession)navigator.mediaSession.playbackState='paused';notifyFireSound()});
    a.addEventListener('error',()=>{fireSoundWanted=false;notifyFireSound()});
    if(navigator.mediaSession){
      try{navigator.mediaSession.metadata=new MediaMetadata({title:'Камин · Сова',artist:'Чтение'});navigator.mediaSession.setActionHandler('play',()=>{if(readingClock.state()){fireSoundWanted=true;a.play().catch(()=>{fireSoundWanted=false;notifyFireSound()})}});navigator.mediaSession.setActionHandler('pause',()=>{fireSoundWanted=false;a.pause();notifyFireSound()});navigator.mediaSession.setActionHandler('stop',stopFireSound)}catch{}
    }
    return a;
  }
  async function toggleFireSound(){
    if(!readingClock.state())return false;
    if(fireSoundWanted){stopFireSound();return false}
    const a=obtainFireAudio();fireSoundWanted=true;
    try{await a.play();return true}catch{fireSoundWanted=false;notifyFireSound();return false}
  }
  const homeRoomSignature=()=>JSON.stringify([libOn(),libBooks(),S.lib?.logs,fireState(),S.goals,FRUITS.map(fruitCount),sillGoals().map(stageOf)]);
  function syncHomeRoom(){
    const frame=$('homeRoom');
    const active=view==='home'&&pane===0&&S.toured&&!tourOn;
    $('hearthLaunch').hidden=!active||!classicRoom;
    frame.hidden=!active||classicRoom;
    $('homeWallet').hidden=frame.hidden;
    $('homeLeaves').textContent=Math.round(S.feathers);
    $('homeWallet').setAttribute('aria-label','Листья · '+Math.round(S.feathers)+'. Открыть лавку');
    const host=frame.hidden?$('classicRoomWrap'):$('homeCareLayer');
    $('homeCareLayer').hidden=frame.hidden;
    if($('care').parentNode!==host)host.appendChild($('care'));
    syncScenery();
    if(frame.hidden)return;
    const sig=homeRoomSignature();
    window.SovaHome?.refresh?.();
    window.SovaHome?.wake?.();
    if(sig===roomSignature)return;
    roomSignature=sig;
    openHearth(null,true);
  }
  // Fireplace opens a read-only card. Only the explicit button consumes a log.
  let roomFireFlight=null;
  function hearthMenuState(){
    const L=S.lib;
    if(!L)return {days:0,stock:0,ready:false,lit:false,canThrow:false,note:'Задай норму чтения.'};
    const lit=L.fireDay===today(),ready=!lit&&L.ready===today(),stock=L.logs||0;
    return {days:L.streak||0,stock,ready,lit,canThrow:!lit&&(ready||stock>0),
      note:lit?'Камин уже горит сегодня.':ready?'Полено за сегодняшнюю норму готово.':stock?'Одно полено из запаса поддержит серию.':L.norm?`До нормы чтения ${pg(Math.max(0,L.norm-readToday()))}.`:'Задай норму на день — камин будет гореть в дни чтения.'};
  }
  function hearthMenuThrow(){
    const L=S.lib,m=hearthMenuState();if(!libOn()||!m.canThrow)return false;
    const old={ready:L.ready,logs:L.logs,streak:L.streak,fireDay:L.fireDay},oldSig=homeRoomSignature();
    // Same transitions as the original fireTap()/pileThrow(), without touching retired scene DOM.
    if(m.ready)L.ready=null;else L.logs--;
    fireFor(today());
    if(!save()){Object.assign(L,old);return false}
    const flight={stock:m.ready?0:m.stock};
    if(roomSignature===oldSig&&window.SovaHome?.animateFireLog){roomSignature=homeRoomSignature();window.SovaHome.animateFireLog(flight)}else roomFireFlight=flight;
    sayOverride=m.ready?(L.streak>1?`Пш-ш! Огонь разгорелся. Камин горит ${cnt(L.streak,'день','дня','дней')} подряд!`:'Пш-ш! Огонь разгорелся.'):`Полено из поленницы — в огонь. Камин горит ${cnt(L.streak,'день','дня','дней')}. В запасе ${L.logs}.`;
    render();return true;
  }
  function openHearth(bookId,inline=false){
    if(!inline&&!libOn())return;
    const frame=$(inline?'homeRoom':'hearthFrame');
    const dialog=inline?{get open(){return !frame.hidden&&view==='home'},close(){},showModal(){}}:$('hearthDialog');
    if(!inline&&dialog.open)return;
    const books=libBooks(),plants=sillGoals(),keys=['mandarin','avocado','mango','lemon','cactus'];
    const crop=g=>({title:g.title,k:keys.indexOf(g.plant),label:PLANTS[g.plant]||'Растение'});
    let yarnSceneReply=null;
    window[inline?'SovaHome':'SovaRoom']={
      get active(){return dialog.open&&(!inline||pane===0)},
      get graphicsVisible(){return !document.hidden&&!coveredScene(inline?null:$('hearthDialog'))},
      fireSoundOn(){return fireSoundWanted},fireSoundToggle:toggleFireSound,
      get weather(){
 const d=new Date(Date.now()+10800000);
 const t=new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),d.getUTCHours(),d.getUTCMinutes()).getTime();
 return {night:isDark(t),snow:snowDay(t),winter:seasonOf(t)==='winter'}
},
get mouseThought(){return $('scene').dataset.food==='think'},
get mood(){return $('scene').dataset.mood||'ok'},
      care(){
        if(inline&&dialog.open&&pane===0&&!tourOn&&!S.gone&&S.pause?.kind!=='trip')pokeOwlForCare();
      },
      dismissCare(){if(inline&&!$('care').hidden)closeCare()},
      get taskStreak(){return S.streak||0},
      get taskStreakState(){return lanternState()},
      get taskStreakLabel(){return 'Серия дел: '+cnt(S.streak||0,'день','дня','дней')+'. Нажми, чтобы узнать подробнее.'},
      taskStreakInfo(){if(inline&&dialog.open&&pane===0&&!tourOn&&!this.atWindow&&this.graphicsVisible)$('say').textContent=lanternTalk()},
      get scarf(){return !!S.scarf},
      get hasYarn(){return !!(inline&&S.decor?.yarn&&!S.pause&&!S.gone)},
      yarn(sceneMs=0){
        if(!this.hasYarn||!dialog.open||pane!==0||tourOn)return '';
        $('say').textContent=yarnPlay(sceneMs);
        if(sceneMs){
          const kind=['sleep','sick','sulky'].includes(this.mood)?'nudge':'scene';
          yarnSceneReply=kind==='scene'?$('say').textContent:null;
          return kind;
        }
        return document.querySelector('.decor-yarn')?.classList.contains('roll')?'roll':'nudge';
      },
      // Speech only: the new clip calls this after its THIRD completed game.
      // Keep the older v55 wording, without reviving the old tangle animation.
      yarnAllPlayed(){
        if(inline&&window.SovaHome===this&&dialog.open&&pane===0&&!tourOn&&!this.atWindow&&this.graphicsVisible&&this.hasYarn&&yarnSceneReply!==null&&$('say').textContent===yarnSceneReply)
          $('say').textContent='Уууух, наигралась!';
        yarnSceneReply=null;
      },
      get dark(){return !!S.lightsOff},
      get season(){return xmasOn(now())},
      get ornaments(){return treeOn()},
      get mode(){return S.xmas?.mode||'blink'},
      lights(){
        const prev=S.lightsOff;S.lightsOff=!prev;
        if(!save()){S.lightsOff=prev;return}
        $('scene').dataset.lights=S.lightsOff?'0':'1';
        // Same four replies as the original data-act="lights" interaction.
        const sl=status().mood==='sleep';
        $('say').textContent=S.lightsOff?(sl?'М-м… Спасибо. В темноте спится слаще.':'Гирлянда погасла. Нажми на неё ещё раз — зажжётся.'):(sl?'Ой… Кто зажёг свет? Я же сплю.':'Гирлянда горит. Так уютнее!');
        window.SovaHome?.refresh?.();window.SovaRoom?.refresh?.();
      },
      tree(){if(inline)openTree()},
      get jarCount(){return jarToday().length},
      jar(){if(dialog.open&&inline&&pane===0&&!tourOn)openJar()},

      atWindow:false,
      windowState(on){this.atWindow=on;setDots();if(this.active){$('goalsSec').hidden=!on;$('todaySec').hidden=on}},
      inline,locked:!libOn(),
      get fire(){return fireState()},get logs(){return S.lib?.logs||0},initial:books.findIndex(b=>b.id===bookId),
      fireMenuState:hearthMenuState,
      throwFireLog(){return this.active&&dialog.open&&!tourOn&&hearthMenuThrow()},
      takeFireFlight(){if(!inline)return null;const p=roomFireFlight;roomFireFlight=null;return p},
      books:books.map((b,id)=>({id,key:b.id,name:b.title,author:b.author||'',state:['want','reading','done'].indexOf(b.status),page:b.pos||0,total:pagesOf(b),digital:b.kind!=='paper'})),
      archive:reachedGoals().map(g=>({...crop(g),date:new Date(g.doneAt).toLocaleDateString('ru-RU'),steps:goalSteps(g).map(x=>x.title)})),
      plants:plants.map(g=>({...crop(g),ready:stageOf(g)===4&&FRUITS.includes(g.plant)})),
      basket:keys.slice(0,4).map(fruitCount),
      begin(i){
        const b=books[i];
        if(!dialog.open||!libBooks().includes(b)||b.status==='done')return false;
        if(b.status==='want'){b.status='reading';if(!save()){b.status='want';return false}}
        return true;
      },
      clockState(){const s=readingClock.state();return s?{...s,index:books.findIndex(b=>b.id===s.bookId)}:null},
      clockEdit(op,i){
        if(!dialog.open)return false;
        const prior=readingClock.state();
        if(!readingClock.edit(op,books[i]))return false;
        if(op==='finish'||(op==='start'&&prior&&prior.bookId!==books[i]?.id))stopFireSound();
        else if(op==='pause'&&fireAudio)fireAudio.pause();
        else if(op==='start'&&fireAudio&&fireSoundWanted)fireAudio.play().catch(()=>{fireSoundWanted=false;notifyFireSound()});
        return true;
      },
      clockReport(id){return readingClock.report(id)},
      clockManual(entry){return dialog.open&&readingClock.manual(entry)},
      clockCalendar(month){return readingClock.calendar(month)},
      get showRequestedBookcase(){if(!inline||!roomBookRequest)return false;const target=roomBookRequest;roomBookRequest=false;return target},
      get requestedBookAfterProgress(){if(!inline||!roomBookAfterProgress)return null;const p=roomBookAfterProgress;roomBookAfterProgress=null;return p},
      get requestedHistoryBook(){if(!inline||!roomCalendarRequest)return null;const id=roomCalendarRequest;roomCalendarRequest=null;return id},
      get requestedProgressBook(){if(!inline||!roomProgressRequest)return null;const id=roomProgressRequest;roomProgressRequest=null;return id},
      clockProgress(i,v,finished=true){
        const b=books[i];if(!dialog.open||!libBooks().includes(b)||!Number.isInteger(v))return false;
        const old=b.pos||0,max=b.kind==='paper'?b.pages:100;if(v<0||v>max||(finished&&v<old))return false;
        if(v===old)return true;
        const prev=JSON.parse(JSON.stringify(S));const said=setProgress(b,v);
        if(!save()){S=prev;return false}
        libSayNow=said||'Записала.';
        if(inline){roomBookAfterProgress={k:b.id,message:'Прогресс сохранён · '+(b.kind==='paper'?b.pos+' из '+b.pages+' стр.':b.pos+'%')};setTimeout(()=>render(),0)}
        return true;
      },

      action(mode,i){
        if(!dialog.open)return;
        dialog.close();
        if(mode==='back')return; // installed home is the root, never a route to the retired house
        if(mode==='shop')return go('shop');
        if(!libOn()&&!['harvest','goal','basket'].includes(mode))return go('shop');
        if(['harvest','goal','basket'].includes(mode)){
          go('home');showPane(1);
          const g=plants[i];
          if(mode==='basket')return $('fruitShelf').scrollIntoView({block:'center'});
          if(!sillGoals().includes(g))return;
          if(mode==='goal')return openGoal(g.id);
          return finishFruit(g,false);
        }
        // All library tools use the existing paper sheet over the modern room,
        // never navigate to the retired standalone hearth/library scene.
        if(view!=='home')go('home');
        if(mode==='wood'){const n=S.lib.logs||0;$('say').textContent=n?('В поленнице '+cnt(n,'полено','полена','поленьев')+'. Они спасут камин в день без чтения.'):'Поленница пуста. Почитаешь больше нормы — появится полено про запас.';return}
        if(mode==='fire'){const res=fireTap();if(libSayNow){$('say').textContent=libSayNow;libSayNow=null}return res}
        if(mode==='library')return openHomeLibrary();
        if(mode==='rewards')return go('rewards');
        if(['new','norm'].includes(mode)||books[i])libSheet(mode,books[i]?.id);
      }
    };
    dialog.onclose=()=>{if(!dialog.open){frame.removeAttribute('srcdoc');delete window.SovaRoom;if(!inline)render()}};
    frame.srcdoc=$('hearthTemplate').content.textContent;
    dialog.showModal();
  }
  $('hearthLaunch').onclick=()=>{classicRoom=false;lastKey='';render()};

  /* ---------- Sofia's build only: backup copy and a gentle reminder. Uses the DEMO hooks, which are empty in her build ---------- */
  const BACKUP_EVERY=14*D;
  const bkDay=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
  const COPY_MARK='СОВА-КОПИЯ';
  function backupPack(){return {app:'sova',saved:new Date().toISOString(),data:S}}
  function backupFile(){
    const d=new Date(),name=`Сова — копия ${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}.json`;
    return new File([JSON.stringify(backupPack())],name,{type:'application/json'});
  }
  function backupDone(msg){S.backupAt=Date.now();save();renderBackup();peekSay(msg||'Копия сохранена. Теперь мне спокойнее!')}
  // where to put the copy: Notes (text through the clipboard — quick on iPhone) or Files
  function backupChoose(){peekSay('Куда сохранить копию?','',[['В Заметки',backupNotes,true],['В Файлы',backupSave],['Не надо']])}
  async function backupSave(){
    const f=backupFile();
    try{
      if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});backupDone();return}
    }catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);backupDone();
  }
  function backupText(){return `🦉 Копия совы · ${bkDay(Date.now())} ${new Date().getFullYear()}
Чтобы вернуть: «Списки» → «Вернуть из копии» → «Вставить из Заметок».
${COPY_MARK}
${JSON.stringify(backupPack())}`}
  function backupNotes(){
    const txt=backupText(),done=()=>backupDone('Скопировала. Открой «Заметки», создай заметку и вставь.');
    let p=null;try{p=navigator.clipboard&&navigator.clipboard.writeText(txt)}catch(e){}
    if(!p)return bkSheet('copy',txt);
    p.then(done,()=>bkSheet('copy',txt));
  }
  // reading a copy back: from a file, from pasted text, or the copy made before the last update
  function bkParse(raw){
    if(raw&&typeof raw==='object')return raw.app==='sova'&&raw.data&&raw.data.v===7?raw:null;
    let t=String(raw||'');const i=t.indexOf(COPY_MARK);if(i>=0)t=t.slice(i+COPY_MARK.length);
    const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)return null;
    let o=null;try{o=JSON.parse(t.slice(a,b+1))}catch(e){return null}
    return o&&o.app==='sova'&&o.data&&o.data.v===7?o:null;
  }
  function bkSummary(d){
    const tasks=(d.tasks||[]).length,diary=(d.diary||[]).length,goals=(d.goals||[]).filter(g=>!g.doneAt).length;
    return [cnt(tasks,'дело','дела','дел'),diary?cnt(diary,'запись дневника','записи дневника','записей дневника'):'',goals?cnt(goals,'цель','цели','целей'):''].filter(Boolean).join(', ');
  }
  function bkRestore(o,what){
    peekSay(`${what||'Копия'} от ${bkDay(o.saved)}: ${bkSummary(o.data)}. Вернуть? Сегодняшнее заменится.`,'',[['Вернуть',()=>{
      try{localStorage.setItem(KEY+'-prev',JSON.stringify({app:'sova',saved:new Date().toISOString(),why:'restore',data:S}))}catch(e){}
      const d=o.data;d.offset=0;d.backupAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}location.reload()},true],['Не надо']]);
  }
  function bkPrev(){try{return bkParse(JSON.parse(localStorage.getItem(KEY+'-prev')||'null'))}catch(e){return null}}
  function backupLoadChoose(){
    const prev=bkPrev(),acts=[['Вставить из Заметок',()=>bkSheet('paste'),true],['Из файла',backupPick]];
    if(prev)acts.push([prev.why==='restore'?'Как было до возврата':'Как было до обновления',()=>bkRestore(prev,'Копия')]);
    peekSay('Откуда вернуть копию?','',acts);
  }
  function backupPick(){
    const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json,text/plain';
    inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;const r=new FileReader();
      r.onload=()=>{const o=bkParse(r.result);if(!o){peekSay('Это не моя копия. Нужен файл «Сова — копия…».');return}bkRestore(o)};r.readAsText(f)};
    inp.click();
  }
  // the sheet: show the text to copy by hand, or a field to paste a copy from Notes
  let bkEl=null;
  function bkSheet(mode,txt){
    if(!bkEl){bkEl=document.createElement('div');bkEl.className='veil';bkEl.id='backupSheet';bkEl.hidden=true;document.body.appendChild(bkEl);
      bkEl.addEventListener('click',e=>{
        if(e.target===bkEl)return bkClose();const b=e.target.closest('[data-b]');if(!b)return;
        if(b.dataset.b==='close')return bkClose();
        if(b.dataset.b==='read'){const o=bkParse($('bkIn').value);if(!o){$('bkErr').hidden=false;return}bkClose();bkRestore(o)}
      })}
    const body=mode==='copy'
      ?`<h3>Скопируй копию</h3><p class="gmeta">Не получилось скопировать само. Выдели весь текст, скопируй и вставь в «Заметки».</p><textarea readonly rows="8" id="bkOut" style="font-size:13px;font-weight:400">${esc(txt)}</textarea>`
      :`<h3>Вставить из Заметок</h3><p class="gmeta">Открой заметку с копией, скопируй её целиком и вставь сюда.</p>
        <textarea rows="6" id="bkIn" style="font-size:13px;font-weight:400" placeholder="🦉 Копия совы…" aria-label="Копия"></textarea><p class="gmeta" id="bkErr" hidden>Не нашла здесь копию. Скопируй заметку целиком.</p>
        <button class="primary" type="button" data-b="read">Посмотреть копию</button>`;
    bkEl.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="Копия"><div class="ed-top"><span></span><span class="grab"></span><button class="primary ed-save" type="button" data-b="close">Готово</button></div>${body}</div>`;
    sheetShow(bkEl);document.body.style.overflow='hidden';
    if(mode==='copy')S.backupAt=Date.now(),save(),renderBackup();
    if(mode==='paste'&&navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(v=>{const i=$('bkIn');if(i&&!i.value&&(v||'').includes(COPY_MARK))i.value=v}).catch(()=>{});
  }
  function bkClose(){sheetHide(bkEl);document.body.style.overflow=''}
  function renderBackup(){
    const n=$('backupNote');if(!n)return;
    n.textContent=S.backupAt?`Последняя копия — ${bkDay(S.backupAt)}.`:'Копий пока не было.';
  }
  // every two weeks the owl asks once to save a copy — only where the room is out of sight, so the side owl does the talking
  function backupDue(){const t=Date.now(),last=Math.max(S.backupAt||0,S.backupAsk||0,S.since||t);return S.onboarded&&S.tasks.length>=3&&t-last>BACKUP_EVERY}
  DEMO.after=()=>{
    if(view==='lists')renderBackup();
    if(view!=='home'&&!tourOn&&backupDue()){S.backupAsk=Date.now();save();
      setTimeout(()=>peekSay('Сохраним копию наших дел? На всякий случай.','',[['Сохранить',backupChoose,true],['Потом']]),600)}
  };
  DEMO.boot=()=>{
    if(!S.since){S.since=Date.now();save()}
    try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  };
  Object.assign(DEMO.actions,{
    backupSave:()=>{backupChoose();return 'stop'},
    backupLoad:()=>{backupLoadChoose();return 'stop'}
  });


  const releaseVersion='v62.11',seenVersion=KEY+'-news';
  function showNews(){
    const el=owlDialog('Что нового в '+releaseVersion,`
      <ul class="news-list">
        <li>Клубок теперь слева, а справа, рядом с совой, снова стоит фонарик серии дел — с маленькой бирочкой на ручке.</li>
        <li>В библиотеке видна серия чтения. Нажми на камин, чтобы посмотреть серию и запас поленьев; подбросить полено можно отдельной кнопкой.</li>
        <li>У окна тонкие деревянные перекладины крестом. Банка светлячков теперь на своей полочке.</li>
        <li>Когда сова наигралась с клубком, она снова об этом говорит. Вернулись её реплики при включении и выключении гирлянды, в том числе ночью.</li>
      </ul><button class="primary" id="newsOK" autofocus>Понятно</button>`);
    el.id='releaseNews';
    const ack=()=>{try{localStorage.setItem(seenVersion,releaseVersion)}catch(e){}};
    $('newsOK').onclick=()=>{ack();el.close()};
    el.oncancel=ack;
  }
  DEMO.news=()=>{
    $('newsLink').textContent='Сова · '+releaseVersion+' · Что нового';
    $('newsLink').onclick=showNews;
    try{
      if(!S.toured){localStorage.setItem(seenVersion,releaseVersion);return}
      if(localStorage.getItem(seenVersion)===releaseVersion)return;
    }catch(e){return}
    const open=()=>{
      const gate=$('install');
      if(gate&&!gate.hidden){gate.querySelector('[data-skip]').addEventListener('click',showNews,{once:true});return}
      showNews();
    };
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',open,{once:true});
    else open();
  };

  load();
  S.goals=S.goals||[];S.pantry=S.pantry||{};S.evenings=S.evenings||[];if(!S.lastFed)S.lastFed=Date.now()+(S.offset||0);if(S.sick===undefined)S.sick=null;
  if(typeof S.books==='number')delete S.books; // v55: the shop's book catalogue is gone; her own books live in the library
  if(DEMO.boot)DEMO.boot();
  S.goals.forEach(g=>{if(!g.due)g.due=dayKey((g.created||Date.now())+84*D)}); // every goal has a deadline (also in a restored copy)
  render();
  showPane(0);
  if(DEMO.news)DEMO.news(); // the owl is the middle screen: without this the room would open on the shop
  if(!S.toured)setTimeout(startTour,700);
  setInterval(()=>{if(!T&&!E)render()},20e3);
  // v51: back from the background — catch up at once (time moved on: evening, letters, sleep), not in up to 20 seconds
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(!T&&!E)render();else{tick();save()}}});
;(()=>{
const scene=document.querySelector('#scene'),room=document.querySelector('#homeRoom'),tasks=document.querySelector('#todayBody'),dock=document.querySelector('#dock');
function fit(){
 if(room.classList.contains("libraryOpen")||room.classList.contains("yarnPlaying")||room.hidden||!room.clientHeight||!dock.clientHeight)return;
 const rows=tasks.querySelectorAll('.swipe');
 const space=dock.getBoundingClientRect().top-window.scrollY-rows[1]?.getBoundingClientRect().bottom-8;
 const height=Math.max(242,Math.floor(Math.min(scene.clientWidth*1.17,500,rows.length>=2?room.clientHeight+space:innerHeight-394)));
 if(height!==room.clientHeight)scene.style.setProperty('--frame',height+'px')
}
const ro=new ResizeObserver(fit);[tasks,dock,document.querySelector('#bubble'),room].forEach(el=>ro.observe(el));window.addEventListener('resize',fit);fit()
})();

// A stable three-line speech card keeps the room and tasks anchored. Rare long
// phrases stay fully available by scrolling the text instead of shrinking it.
;(()=>{const copy=$('bubbleCopy');if(!copy)return;
function measure(reset=false){if(reset)copy.scrollTop=0;const overflow=copy.scrollHeight>copy.clientHeight+1;copy.toggleAttribute('data-overflow',overflow);if(overflow){copy.setAttribute('tabindex','0');copy.title='Прокрутите, чтобы дочитать реплику'}else{copy.removeAttribute('tabindex');copy.removeAttribute('title')}}
new MutationObserver(()=>measure(true)).observe(copy,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});new ResizeObserver(()=>measure()).observe(copy);measure()
})();
})();
