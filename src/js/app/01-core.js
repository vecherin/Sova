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
  function repeatLabel(x){if(x.shift){const scope=x.shiftShared?'общий график':x.shiftSchedule?'личный график':'старый график';return (x.shift==='work'?'рабочие дни':'выходные')+' · '+scope}const d=x.days&&x.days.length?[...x.days].sort((a,b)=>WEEK_ORDER.indexOf(a)-WEEK_ORDER.indexOf(b)):null;
    if(!d||d.length===7)return 'каждый день';const k=d.join();if(k==='1,2,3,4,5')return 'по будням';if(k==='6,0')return 'по выходным';return d.map(i=>WD[i]).join(', ')}
  const letter=kind=>S.letters.find(l=>l.kind===kind&&!l.read);
  const unreadLetters=()=>S.letters.filter(l=>!l.read);
