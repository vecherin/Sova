  // The basket and Mars's counter are two views of the same pantry.
  const FRUITS=['mango','mandarin','avocado','lemon'];
  const fruitCount=k=>FRUITS.includes(k)&&Number.isSafeInteger(stock('fruit_'+k))?Math.max(0,stock('fruit_'+k)):0;
  const fruitPrice=k=>seedPrice(k)+10;
  const fruitArt=(k,id)=>fruitSVG(k).replace(/mgB/g,'mgB_'+id);
  function basketArt(keys){
    const fruit=keys.map((k,i)=>`<g transform="translate(${42+(i-(keys.length-1)/2)*15} ${28+4*(i%2)}) scale(.83)">${fruitArt(k,'basket'+i)}</g>`).join('');
    return `<svg class="fruit-basket" viewBox="0 0 84 64" aria-hidden="true">
      <path d="M13 38Q19 -23 71 38" fill="none" stroke="#996039" stroke-width="5"/>
      <ellipse cx="42" cy="36" rx="37" ry="9" fill="#74412A"/>${fruit}
      <path d="M6 36Q42 47 78 36L69 56Q42 65 15 56Z" fill="#C68B4E" stroke="#85522F" stroke-width="2"/>
      <path d="M12 44Q42 52 72 44M15 51Q42 59 69 51M22 41L26 58M36 42L37 60M50 42L49 60M64 40L60 58" stroke="#865833" fill="none" stroke-width="2"/>
      <path d="M6 35Q42 46 78 35" stroke="#F0BE7F" stroke-linecap="round" fill="none" stroke-width="5"/></svg>`;
  }
  function fruitRows(keys,sell){
    return keys.map(k=>`<li><svg viewBox="-22 -22 44 44" aria-hidden="true">${fruitArt(k,sell?'sell':'offer')}</svg>
      <div><b>${PLANTS[k]} × ${fruitCount(k)}</b>${sell?`<small>${lv(fruitPrice(k))} за штуку</small>`:''}</div>
      ${sell?`<button type="button" class="fruit-btn" data-act="fruitSell" data-fruit="${k}" data-stock="${fruitCount(k)}" aria-label="Продать за ${lv(fruitPrice(k))} · ${PLANTS[k]}">Продать</button>`:''}</li>`).join('');
  }
  function fruitFood(){
    const keys=FRUITS.filter(fruitCount);
    if(!keys.length)return '';
    return `<div class="fruit-food"><b>Предложить сове</b><div>${keys.map(k=>`<button class="pan" type="button" data-care="fruitOffer" data-fruit="${k}" aria-label="Предложить сове · ${PLANTS[k]}"><svg viewBox="-22 -22 44 44" aria-hidden="true">${fruitArt(k,'food')}</svg>${PLANTS[k]}</button>`).join('')}</div></div>`;
  }
  function renderFruit(){
    const keys=FRUITS.filter(fruitCount);
    $('fruitShelf').hidden=$('fruitMarket').hidden=!keys.length;
    $('basketArt').innerHTML=keys.length?basketArt(keys):'';
    $('basketRows').innerHTML=fruitRows(keys,false);
    $('marketRows').innerHTML=fruitRows(keys,true);
  }
  function fruitAction(b){
    const k=b.dataset.fruit,n=fruitCount(k);
    if(!n||n!==Number(b.dataset.stock)||b.disabled)return;
    if(b.dataset.act!=='fruitSell'||pane!==2||view!=='home')return;
    b.disabled=true;
    const before=S.feathers,price=fruitPrice(k);
    S.pantry['fruit_'+k]=n-1;S.feathers+=price;
    if(!save()){
      S.pantry['fruit_'+k]=n;S.feathers=before;b.disabled=false;
      $('marsSay').textContent='Не удалось сохранить. Плод остался в корзинке.';return;
    }
    if(marsAway)marsBack();
    marsWake();marsSay='Беру! Держи '+lv(price)+'.';marsPurr();render();
  }
  const FRUIT_LINES=[
    'Спасибо! Я ем мясо. А фрукт давай оставим тебе.',
    'Как пахнет! Но я сова, я мясо ем.',
    'Я бы лучше мышку. Я ведь мясо ем!',
    'Спасибо! Я ем мясо. Может, продадим фрукт Марсу?'
  ];
  let fruitLine=0;
  function offerFruit(k){
    if(!fruitCount(k)||view!=='home'||pane!==0||!careFeedOpen||S.pause)return;
    const line=FRUIT_LINES[fruitLine++%FRUIT_LINES.length];
    closeCare();$('say').textContent=line;
    if(!roomVisible())$('bubble').scrollIntoView({block:'center'});
    owlFace('spark');
  }
  function pickFruit(g){
    if(!g||!S.goals.includes(g)||g.doneAt||!FRUITS.includes(g.plant)||!goalDone(g))return false;
    const k=g.plant,key='fruit_'+k,n=fruitCount(k),before=S.feathers;
    const reward=TALKS.harvest.reward+5*goalSteps(g).length+(SEEDS[k].hard?HARD_BONUS:0);
    const old=g.doneAt,oldStock=S.pantry[key];
    S.pantry[key]=n+1;g.doneAt=now();S.feathers+=reward;
    S.wins.push({day:today(),text:'Цель: '+g.title});
    if(!save()){
      S.wins.pop();S.feathers=before;
      if(old===undefined)delete g.doneAt;else g.doneAt=old;
      if(oldStock===undefined)delete S.pantry[key];else S.pantry[key]=oldStock;
      return false;
    }
    return reward;
  }
  function fruitPrompt(g){
    say('Сорвёшь плод и получишь звезду.');
    box().innerHTML=`<button type="button" class="primary" data-pick><svg width="40" height="40" viewBox="-22 -22 44 44" aria-hidden="true">${fruitArt(g.plant,'pick')}</svg>Сорвать ${PLANTS[g.plant].toLowerCase()}</button>`;
    const b=box().querySelector('[data-pick]');
    b.onclick=()=>{
      if(!T||T.kind!=='harvest'||T.goal!==g||b.disabled)return;
      b.disabled=true;
      if(!finishFruit(g,true)){b.disabled=false;say('Не удалось сохранить. Плод пока на деревце.')}
    };
  }
  function fruitOnBranch(g,x,scale,index){
    return `<g class="fruit-on-branch" data-act="pickBranch" data-id="${esc(g.id)}"
      tabindex="0" role="button" aria-label="Сорвать ${PLANTS[g.plant].toLowerCase()}"
      transform="translate(${x+10*scale} ${227-86*scale}) scale(${scale})">
      <circle class="fruit-hit" r="26" fill="transparent"/>
      <g transform="scale(.88)">${fruitArt(g.plant,'branch'+index)}</g></g>`;
  }
  $('pots').addEventListener('keydown',e=>{
    if(!['Enter',' '].includes(e.key)||e.repeat)return;
    const hit=e.target.closest('.fruit-on-branch');
    if(hit){e.preventDefault();collectBranch(hit.dataset.id)}
  });
  function collectBranch(id){
    if(T||view!=='home'||pane!==1||$('fruitDialog').open)return;
    const g=sillGoals().find(x=>String(x.id)===id);
    if(g&&!finishFruit(g,false))$('say').textContent='Не удалось сохранить. Плод пока на деревце.';
  }
  function finishFruit(g,fromTalk){
    const reward=pickFruit(g);
    if(!reward)return false;
    if(fromTalk){T.free=true;closeTalk(true)}else render();
    showPane(1);$('app').scrollTop=0;window.scrollTo(0,0);
    $('say').textContent='В корзинке '+PLANTS[g.plant].toLowerCase()+'. +'+lv(reward);
    const dialog=$('fruitDialog');
    dialog.innerHTML=`<h2 id="fruitTitle">${PLANTS[g.plant]} в корзинке!</h2>
      <div class="fruit-sun"><svg viewBox="-24 -23 48 48" aria-hidden="true">${fruitArt(g.plant,'celebrate')}</svg></div>
      <p>${skyGoals().includes(g)?'Зажглась новая звезда!':'Новая звезда ждёт в разделе «Выбрать звёзды».'} +${lv(reward)}</p>
      <form method="dialog"><button class="primary" type="submit" autofocus>Готово</button></form>`;
    dialog.onclose=()=>{
      for(const el of [Array.from($('winStars').querySelectorAll('.goal-star')).find(s=>s.dataset.id===String(g.id)),$('basketArt')]){
        if(!el)continue;
        el.classList.add('fruit-shine');setTimeout(()=>el.classList.remove('fruit-shine'),950);
      }
    };
    dialog.showModal();
    return true;
  }
