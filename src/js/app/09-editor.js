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
        ${schedule?`<details class="work-personal"><summary>Личный график дела${d.shift&&!d.shiftShared?(d.shiftSchedule?' · используется':' · старый цикл используется') : ''}</summary>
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
      <div class="ed-top"><button type="button" class="plain" data-ed="close">Отмена</button><span class="grab"></span><button class="primary ed-save" type="button" data-ed="save">${isNew?'Добавить':'Готово'}</button></div>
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
