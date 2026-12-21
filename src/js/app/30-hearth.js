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
          if(inline){classicRoom=true;lastKey='';render();showPane(0)}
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
