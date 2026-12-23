  // The room is a view. Only the planner owns persistent data and rewards.
  let classicRoom=false,roomSignature='';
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
    if(frame.hidden)return;
    const sig=JSON.stringify([libOn(),libBooks(),S.lib?.logs,fireState(),S.goals,FRUITS.map(fruitCount),sillGoals().map(stageOf)]);
    window.SovaHome?.refresh?.();
    window.SovaHome?.wake?.();
    if(sig===roomSignature)return;
    roomSignature=sig;
    openHearth(null,true);
  }
  function openHearth(bookId,inline=false){
    if(!inline&&!libOn())return;
    const frame=$(inline?'homeRoom':'hearthFrame');
    const dialog=inline?{get open(){return !frame.hidden&&view==='home'},close(){},showModal(){}}:$('hearthDialog');
    if(!inline&&dialog.open)return;
    const books=libBooks(),plants=sillGoals(),keys=['mandarin','avocado','mango','lemon','cactus'];
    const crop=g=>({title:g.title,k:keys.indexOf(g.plant),label:PLANTS[g.plant]||'Растение'});
    window[inline?'SovaHome':'SovaRoom']={
      get active(){return dialog.open&&(!inline||pane===0)},
      get weather(){
 const d=new Date(Date.now()+10800000);
 const t=new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),d.getUTCHours(),d.getUTCMinutes()).getTime();
 return {night:isDark(t),snow:snowDay(t),winter:seasonOf(t)==='winter'}
},
house(){
 const box=owlDialog('Дом',`<div style="display:grid;gap:8px">
 <button class="secondary" data-home="lantern">Фонарик</button><button class="secondary" data-home="jar">Банка светлячков</button><button class="secondary" data-home="door">В коридор</button><button class="secondary" data-home="sky">Звёзды за окном</button><button class="secondary" data-home="meet">Повторить встречу</button><button class="secondary" data-home="words">Послушать реплики</button><button class="primary" data-home="close">В гостиную</button></div>`);
 box.onclick=e=>{
 const k=e.target.dataset.home;if(!k)return;
 if(k==='words'){
 const names=['Утро','Мало сил','Отдых','План','Вечер','Поддержка','Дневник','Ночь'];
 const keys=Object.keys(words);let i=0;
 box.innerHTML='<h2 id="noteTitle">Реплики совы</h2><small></small><p style="min-height:5em"></p><div style="display:grid;gap:8px"><button class="secondary">Ещё реплика</button><button class="secondary">Другая ситуация</button><button class="primary" data-home="close">В гостиную</button></div>';
 let j=0;function sample(){const group=words[keys[i]];box.querySelector('small').textContent=names[i]+' · '+(j+1)+' из '+group.length;box.querySelector('p').textContent=group[j];j=(j+1)%group.length}
 box.querySelectorAll('button')[0].onclick=sample;box.querySelectorAll('button')[1].onclick=()=>{i=(i+1)%keys.length;j=0;sample()};sample();return
 }
 box.close();if(k==='meet')return this.meet();
 if(k!=='close')setTimeout(()=>document.querySelector('[data-act="'+k+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true})),40)
 }
},
get mouseThought(){return $('scene').dataset.food==='think'},
get mood(){return $('scene').dataset.mood||'ok'},
      care(){
        if(inline&&dialog.open&&pane===0&&!tourOn&&!S.gone&&S.pause?.kind!=='trip')pokeOwlForCare();
      },
      dismissCare(){if(inline&&!$('care').hidden)closeCare()},
      get scarf(){return !!S.scarf},
      get hasYarn(){return !!(inline&&S.decor?.yarn&&!S.pause&&!S.gone)},
      yarn(){
        if(!this.hasYarn||!dialog.open||pane!==0||tourOn)return '';
        $('say').textContent=yarnPlay();
        return document.querySelector('.decor-yarn')?.classList.contains('roll')?'roll':'nudge';
      },
      get dark(){return !!S.lightsOff},
      get season(){return xmasOn(now())},
      get ornaments(){return treeOn()},
      get mode(){return S.xmas?.mode||'blink'},
      lights(){document.querySelector('[data-act="lights"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))},
      tree(){if(inline)openTree()},
      atWindow:false,
      windowState(on){this.atWindow=on;setDots();if(this.active){$('goalsSec').hidden=!on;$('todaySec').hidden=on}},
      inline,locked:!libOn(),
      fire:fireState(),logs:S.lib?.logs||0,initial:books.findIndex(b=>b.id===bookId),
      books:books.map((b,id)=>({id,name:b.title,author:b.author||'',state:['want','reading','done'].indexOf(b.status),page:b.pos||0,total:pagesOf(b),digital:b.kind!=='paper'})),
      archive:reachedGoals().map(g=>({...crop(g),date:new Date(g.doneAt).toLocaleDateString('ru-RU'),steps:goalSteps(g).map(x=>x.title)})),
      plants:plants.map(g=>({...crop(g),ready:stageOf(g)===4&&FRUITS.includes(g.plant)})),
      basket:keys.slice(0,4).map(fruitCount),
      begin(i){
        const b=books[i];
        if(!dialog.open||!libBooks().includes(b)||b.status==='done')return false;
        if(b.status==='want'){b.status='reading';if(!save()){b.status='want';return false}render()}
        return true;
      },
      action(mode,i){
        if(!dialog.open)return;
        dialog.close();
        if(mode==='back'){
          if(inline)this.house()
          return;
        }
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
        if(view!=='library')go('library');else render();
        if(mode==='wood'){libShow(0,false);return document.querySelector('#libScene .woodpile').dispatchEvent(new MouseEvent('click',{bubbles:true}))}
        if(mode==='fire'){libShow(0,false);return fireTap()}
        if(mode==='new'||books[i])libSheet(mode,books[i]?.id);
      }
    };
    dialog.onclose=()=>{if(!dialog.open){frame.removeAttribute('srcdoc');delete window.SovaRoom}};
    frame.srcdoc=$('hearthTemplate').content.textContent;
    dialog.showModal();
  }
  $('hearthLaunch').onclick=()=>{classicRoom=false;lastKey='';render()};
