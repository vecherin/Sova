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


  const releaseVersion='__VERSION__',seenVersion=KEY+'-news';
  function showNews(){
    const el=owlDialog('Что нового в '+releaseVersion,`
      <ul class="news-list">
        <li><b>Сова.</b> Во сне приоткрывает один глаз от касания. Вернулись движения ушек и реакции в гостиной.</li>
        <li><b>Гостиная.</b> Полоз кресла стал темнее, ёлка не задевает кресло при качании, а поленницу видно рядом с камином.</li>
        <li><b>Характер совы.</b> В новой гостиной она снова радуется, грустит, просит поесть, дуется и чихает. Сова реагирует на прикосновения, еду и лекарство. Во сне стоит и тихонько посапывает.</li>
        <li><b>Дома.</b> Проведи пальцем вправо к Марсу, влево — к окну. Нажми на сову, чтобы увидеть настроение, сытость и покормить её. Гирлянду можно погасить касанием. Сова снова спит стоя, а рядом с креслом появилась праздничная ёлка.</li>
        <li><b>Гостиная.</b> Теперь сова встречает тебя у камина сразу на главном экране. «Забота и дом» по-прежнему открывает привычную комнату. Когда откроется библиотека, нажми «Читать» в гостиной или в карточке книги. Нажми на таймер, чтобы записать страницу или процент. Из окна можно заглянуть в теплицу выполненных целей.</li>
        <li><b>Звёзды за окном</b>Открой «Цели» под окном. Если есть достигнутые цели, нажми «Выбрать звёзды».</li>
        <li><b>Новые слова совы</b>Загляни к сове утром и вечером. Она по-разному встречает тебя и желает спокойной ночи.</li>
        <li><b>Версия под рукой</b>Внизу «Списков» можно снова открыть это окно.</li>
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
