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
