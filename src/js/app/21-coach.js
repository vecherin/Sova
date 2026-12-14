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
