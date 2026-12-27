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
    // One-time migration: the old global shift rule in the actual Work list
    // follows the explicitly configured common manual calendar, not a stale global cycle.
    // Individual task schedules, weekday rules, other lists and completed occurrences stay untouched.
    function migrateLegacyWork(){
      if(S.workLinkMigration===1)return;
      S.workLinkMigration=1;
      const lists=S.lists.filter(l=>typeof l.name==='string'&&l.name.trim().toLocaleLowerCase('ru-RU')==='работа');
      if(lists.length!==1||!pair(S.shift)||!valid(S.shift.start))return;
      const list=lists[0],cfg=list.workSchedule;
      if(cfg?.mode!=='custom'||!Array.isArray(cfg.dates)||!cfg.dates.some(valid)||shared()!==cfg)return;
      for(const x of S.tasks){
        if(!x.repeat||x.list!==list.id||x.shift!=='work'||x.shiftShared!==undefined||x.shiftSchedule!==undefined||finished(x))continue;
        x.shiftShared=true;
        if(!x.done&&valid(x.planned)&&state(cfg,x.planned)!=='work')x.planned=null;
      }
    }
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
    return {renderCard,state,shared,sharedDay,migrateLegacyWork,forTask,name,compact,openTask:day=>open(forTask(E.draft)||{},null,day)};
  })();
