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
      ?`<li class="dedit"><textarea id="diaryEditIn" rows="3" aria-label="Запись">${esc(e.text)}</textarea><div class="actions"><button class="primary" type="button" data-act="diarySave">Сохранить</button><button class="secondary" type="button" data-act="diaryCancel">Отмена</button><button class="link danger" type="button" data-act="diaryDel">Удалить</button></div></li>`
      :`<li><button class="dentry" type="button" data-act="diaryEdit" data-id="${e.id}">${esc(e.text)}</button></li>`).join('')}</ul></section>`).join('');
    if(diaryEdit){const i=$('diaryEditIn');if(i)setTimeout(()=>i.focus(),30)}
  }
  $('diaryForm').addEventListener('submit',e=>{e.preventDefault();const v=$('diaryIn').value.trim();if(!v)return;diaryAdd(v);$('diaryIn').value='';renderDiary()});
  $('v-diary').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
    if(!a.startsWith('diary'))return;e.stopPropagation();
    if(a==='diaryEdit')diaryEdit=b.dataset.id;
    else if(a==='diaryCancel')diaryEdit=null;
    else if(a==='diarySave'){const x=(S.diary||[]).find(y=>y.id===diaryEdit),v=$('diaryEditIn').value.trim();if(x&&v)x.text=v;else if(x&&!v)S.diary=S.diary.filter(y=>y!==x);diaryEdit=null;save()}
    else if(a==='diaryDel'){S.diary=(S.diary||[]).filter(y=>y.id!==diaryEdit);diaryEdit=null;save()}
    renderDiary()});

