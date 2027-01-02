  /* ---------- the diary (v46, Ilya): what mattered in her days ----------
     S.diary = [{id, day, text, at}]. The evening talk asks for a line (Vdiary in 15-talk-evening.js); this page keeps them all,
     newest first, and lets her add or fix a note. The diary is hers alone: nothing here is scored, no leaves, no reminders. */
  let diaryEdit=null,diaryDatePicked=false;
  const WDAY=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
  const diaryDay=k=>{const d=new Date(keyToTime(k));return `${WDAY[d.getDay()]}, ${d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}${d.getFullYear()!==new Date(now()).getFullYear()?' '+d.getFullYear():''}`};
  function diaryAdd(text,day){S.diary=S.diary||[];S.diary.push({id:uid(),day:day||today(),text,at:now()});save()}
  function diaryDateSync(){
    const input=$('diaryDate'),day=today();
    input.max=day;
    if(!diaryDatePicked||!input.value)input.value=day;
    $('diaryIn').placeholder=input.value===day?'Что важного было сегодня?':'Что важного было в этот день?';
  }
  $('diaryDate').addEventListener('change',()=>{diaryDatePicked=!!$('diaryDate').value;diaryDateSync()});
  function renderDiary(){
    diaryDateSync();
    const es=(S.diary||[]).slice().sort((a,b)=>b.day.localeCompare(a.day)||b.at-a.at);
    if(!es.length){$('diaryList').innerHTML='<div class="empty">Пока пусто. Вечером я спрошу, что было важного за день, — и запись появится здесь.</div>';return}
    const days=[];es.forEach(e=>{const g=days.find(d=>d.day===e.day);g?g.items.push(e):days.push({day:e.day,items:[e]})});
    $('diaryList').innerHTML=days.map(d=>`<section class="dday"><h3>${diaryDay(d.day)}</h3><ul class="lgroup">${d.items.map(e=>diaryEdit===e.id
      ?`<li class="dedit"><textarea id="diaryEditIn" rows="${Math.max(4,Math.min(14,Math.ceil(e.text.length/34)+e.text.split('\n').length+1))}" aria-label="Запись — допиши или поправь">${esc(e.text)}</textarea><div class="actions"><button class="primary" type="button" data-act="diarySave">Сохранить</button><button class="secondary" type="button" data-act="diaryCancel">Отмена</button><button class="link danger" type="button" data-act="diaryDel">Удалить</button></div></li>`
      :`<li><button class="dentry" type="button" data-act="diaryEdit" data-id="${e.id}" aria-label="Править запись: ${esc(short(e.text,40))}"><span>${esc(e.text)}</span><svg class="dpen" aria-hidden="true"><use href="#i-pen"/></svg></button></li>`).join('')}</ul></section>`).join('');
    if(diaryEdit){const i=$('diaryEditIn');if(i)setTimeout(()=>{i.focus();i.setSelectionRange(i.value.length,i.value.length)},30)}
  }
  $('diaryForm').addEventListener('submit',e=>{e.preventDefault();diaryDateSync();const v=$('diaryIn').value.trim(),input=$('diaryDate'),day=input.value;if(!v||!input.reportValidity()||day>today())return;diaryAdd(v,day);$('diaryIn').value='';diaryDatePicked=false;renderDiary()});
  $('v-diary').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
    if(!a.startsWith('diary'))return;e.stopPropagation();
    if(a==='diaryEdit')diaryEdit=b.dataset.id;
    else if(a==='diaryCancel')diaryEdit=null;
    else if(a==='diarySave'){const x=(S.diary||[]).find(y=>y.id===diaryEdit),v=$('diaryEditIn').value.trim();if(x&&v)x.text=v;else if(x&&!v)S.diary=S.diary.filter(y=>y!==x);diaryEdit=null;save()}
    else if(a==='diaryDel'){S.diary=(S.diary||[]).filter(y=>y.id!==diaryEdit);diaryEdit=null;save()}
    renderDiary()});

