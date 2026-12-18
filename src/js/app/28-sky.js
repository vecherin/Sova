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
