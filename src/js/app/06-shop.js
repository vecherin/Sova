  const FOOD={bug:{name:'Жучок',kind:'Перекус: сытость чуть-чуть подрастёт',price:2,fill:20,say:'Хрум! Вкусный жучок, спасибо.'},
    mouse:{name:'Мышка',kind:'Обед: сытость вырастет наполовину',price:5,fill:50,say:'Мышка! Ням-ням, спасибо.'},
    fish:{name:'Рыбка',kind:'Сытный ужин: наестся досыта',price:8,fill:100,say:'Рыбка! Вот это ужин. Теперь я совсем сытая.'}};
  const PILL={name:'Лекарство',kind:'Банка таблеток. Вылечит сову сразу',price:15};
  const SCARF={name:'Шарф',kind:'Тёплый. Если сова заболеет, даст ей ещё два дня',price:20};
  // v58 (Sofia): toys for the New Year tree in the hall — sold 1 Dec – 14 Jan; each one appears on the tree at once
  const ORN={orn_red:{name:'Красные шары',kind:'Пять шаров на ёлку в зале',price:6},orn_gold:{name:'Золотые шары',kind:'Пять блестящих шаров',price:6},
    orn_tangerine:{name:'Мандарины на ниточках',kind:'Пахнут Новым годом',price:6},orn_cone:{name:'Шишки с инеем',kind:'Как из зимнего леса',price:6},
    orn_ginger:{name:'Пряничные человечки',kind:'Сова обещает их не есть',price:6},orn_icicle:{name:'Стеклянные сосульки',kind:'Звенят, если тронуть',price:6},
    orn_star:{name:'Звезда на макушку',kind:'Главная игрушка ёлки',price:12},
    // v59 (Sofia): garlands — a wire wound round the tree; tap the tree to switch how they shine or to take toys off
    gar_warm:{name:'Тёплая гирлянда',kind:'Янтарные огоньки по спирали',price:15},gar_multi:{name:'Разноцветная гирлянда',kind:'Красные, зелёные, синие и жёлтые огоньки',price:15}};
  // what hangs on the tree: the small lights it came with, plus the toys bought; Sofia can take any of them off (S.xmas.hide)
  const TREE_LIGHTS={name:'Маленькие огоньки',kind:'Были на ёлке с самого начала'};
  const treeOwned=()=>['lights'].concat((S.xmas&&S.xmas.orn)||[]);
  const treeOn=()=>treeOwned().filter(k=>!((S.xmas&&S.xmas.hide)||[]).includes(k));
  const GMODES=[['blink','Мигают'],['chase','Бегут'],['steady','Горят ровно'],['off','Выключены']];
  const xmasOn=t=>{const d=new Date(t);return d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=14)};
  const DECOR={yarn:{name:'Клубок',kind:'Играть, когда скучно. Будет лежать в комнате',price:15},bed:{name:'Вязаная лежанка',kind:'Мягкое место для совы',price:30},
    shelf:{name:'Книжная полочка',kind:'Повесим на стену рядом с совой. На неё встанут книги',price:25},
    shelf2:{name:'Вторая полочка',kind:'Висит над первой, ещё на восемь книг',price:25,needs:'shelf'}};
  // v55: the shop's book catalogue is gone — her own books live in the library. A shelf bought before stays in the room
  // and shows what she reads now and the latest finished books.
  const BOOK={perShelf:8};
  const myBooks=()=>{const bs=(S.lib&&S.lib.books)||[];return bs.filter(b=>b.status==='reading').concat(bs.filter(b=>b.status==='done').sort((a,b)=>b.doneAt-a.doneAt))};
  function renderShelf(){
    const bs=myBooks().map(b=>({title:b.title,author:b.author,color:b.color||SPINES[hashOf(b.title+b.author)%SPINES.length],h:19+hashOf(b.id)%9})),draw=(list,base)=>{let x=14;return list.map(b=>{const r=`<g><title>«${esc(b.title)}»${b.author?', '+esc(b.author):''}</title><rect x="${x}" y="${base-b.h}" width="6.600" height="${b.h}" rx="1.400" fill="${b.color}"/><rect x="${x+1.400}" y="${base-b.h+5}" width="3.800" height="1.600" rx=".8" fill="#FFFBF2" opacity=".75"/><rect x="${x+1.400}" y="${base-6}" width="3.800" height="1" fill="#FFFBF2" opacity=".5"/></g>`;x+=7.6;return r}).join('')};
    const n1=(S.decor&&S.decor.shelf)?BOOK.perShelf:0,n2=(S.decor&&S.decor.shelf2)?BOOK.perShelf:0;
    $('shelfBooks').innerHTML=draw(bs.slice(0,n1),150);
    $('shelfBooks2').innerHTML=draw(bs.slice(n1,n1+n2),110);
  }
  const stock=k=>(S.pantry&&S.pantry[k])||0;
  function renderShop(){
    const st=status();
    $('shopHunger').innerHTML=`<span>${S.sick?'Сова болеет':'Сова '+hungerWord().toLowerCase()}</span><span class="bar ${st.hz==='red'?'low':st.hz==='yellow'?'mid':''}"><b style="width:${Math.round(S.hunger)}%"></b></span>`;
    // a price the purse cannot cover stays tappable: Mars answers politely instead of a dead button
    const row=(k,icon,it,extra)=>{const lack=Math.max(0,it.price-Math.floor(S.feathers));
      return `<li class="food"><svg class="fi" aria-hidden="true"><use href="#${icon}"/></svg><div><b>${it.name}</b><small>${it.kind}</small>${extra||''}${lack?`<small>Не хватает ${cnt(lack,'листа','листьев','листьев')}</small>`:''}</div>
        <button class="buy ${lack?'lack':''}" type="button" data-act="buy" data-food="${k}" aria-label="Купить: ${it.name}, ${lv(it.price)}${lack?'. Листьев пока не хватает':''}">${it.price}${ic('i-leaf','fea')}</button></li>`};
    const got=(icon,it,tag)=>`<li class="food"><svg class="fi" aria-hidden="true"><use href="#${icon}"/></svg><div><b>${it.name}</b><small>${it.kind}</small></div><span class="soon-tag">${tag}</span></li>`;
    $('shopFood').innerHTML=Object.entries(FOOD).map(([k,f])=>row(k,'f-'+k,f,stock(k)?`<small class="stock">В запасах: ${stock(k)}</small>`:'')).join('');
    $('seedNote').textContent=sillGoals().length>=POTS?'На подоконнике уже три цели. Семечко пригодится, когда место освободится.':seedKinds().length?'Семечко есть. Чтобы посадить цель, нажми «+» и выбери «Цель».':'Из семечка на подоконнике вырастет твоя большая цель.';
    $('shopSeeds').innerHTML=Object.entries(SEEDS).map(([k,sd])=>row('seed_'+k,'f-seed',Object.assign({},sd,{name:sd.hard?sd.name+' · для трудной цели':sd.name}),stock('seed_'+k)?`<small class="stock">В запасах: ${stock('seed_'+k)}</small>`:'')).join('');
    $('shopCare').innerHTML=row('pill','f-pill',PILL,stock('pill')?`<small class="stock">В запасах: ${stock('pill')}</small>`:'')
      +(S.scarf?got('f-scarf',SCARF,'куплен'):row('scarf','f-scarf',SCARF));
    S.decor=S.decor||{};
    $('shopSoon').innerHTML=Object.entries(DECOR).map(([k,d])=>S.decor[k]?got('f-'+(k==='shelf2'?'shelf':k),d,k.startsWith('shelf')?'куплена':'куплен'):k.startsWith('shelf')||(d.needs&&!S.decor[d.needs])?'':row(k,'f-'+k,d)).join(''); // v55: room shelves are no longer sold
    // v58: toys for the tree
    S.xmas=S.xmas||{orn:[]};const xo=xmasOn(now());$('shopXmasH').hidden=!xo;
    $('shopXmas').innerHTML=!xo?'':Object.entries(ORN).map(([k,o])=>S.xmas.orn.includes(k)?got('f-'+k,o,'на ёлке'):row(k,'f-'+k,o)).join('');
    // v55: for the library — shelves for the bookcase (two come with the key)
    $('shopBooksH').hidden=!libOn();
    $('shopBooks').innerHTML=!libOn()?'':S.lib.shelves>=SHELF_MAX?got('f-shelf',LIBSHELF,'все полки на месте'):row('libshelf','f-shelf',Object.assign({},LIBSHELF,{kind:`${LIBSHELF.kind}. Сейчас полок: ${S.lib.shelves} из ${SHELF_MAX}`}));
  }
  function buy(k){
    const seed=k.startsWith('seed_')?k.slice(5):null;
    const it=FOOD[k]||(k==='pill'?PILL:k==='scarf'?SCARF:k==='libshelf'?LIBSHELF:ORN[k]?ORN[k]:seed&&SEEDS[seed]?{price:seedPrice(seed)}:DECOR[k]||null);if(!it)return;
    if(k==='libshelf'&&(!libOn()||S.lib.shelves>=SHELF_MAX))return;
    if(ORN[k]&&(!xmasOn(now())||(S.xmas&&S.xmas.orn.includes(k))))return;
    if(DECOR[k]&&DECOR[k].needs&&!(S.decor&&S.decor[DECOR[k].needs]))return;
    if(marsAway)marsBack();
    if(S.feathers<it.price){marsSay=marsLine('lack');return marsShrug()}
    S.feathers-=it.price;marsWake();marsSay=marsLine(seed?'seed':k==='pill'&&S.sick?'cure':'buy');marsPurr();owlFace('spark');
    if(seed){S.pantry[k]=stock(k)+1;sayOverride=sillGoals().length>=POTS?'Семечко в запасах. Посадим, когда на подоконнике будет место.':waitingGoals().length?'Семечко есть! Посадим ждущую цель у окна?':'Семечко есть! Нажми «+» и выбери «Цель».';return}
    if(ORN[k]){S.xmas=S.xmas||{orn:[]};S.xmas.orn.push(k);sayOverride=k==='orn_star'?'Звезда! Повешу её на самую макушку. Ёлка — в зале.':k.startsWith('gar_')?'Гирлянда! Обмотаю ёлку. Нажми на ёлку — выберешь, как ей гореть.':pick(['Повешу на ёлку! Она стоит в зале, за круглой дверью.','Ой, какая красота! Бегу наряжать ёлку.','На ёлку! Загляни в зал — посмотри, как висит.']);return}
    if(k==='libshelf'){S.lib.shelves++;sayOverride='Новая полка в библиотеке! Места для книг стало больше.';return}
    if(DECOR[k]){S.decor=S.decor||{};S.decor[k]=true;sayOverride=k==='yarn'?'Клубок! Буду гонять его по комнате.':k==='shelf'?'Полочка! Осталось поставить на неё книги.':k==='shelf2'?'Вторая полочка! Места хватит на целую библиотеку.':'Лежанка! Какая мягкая, спасибо.';return}
    if(k==='scarf'){S.scarf=true;sayOverride='Какой тёплый шарф! Спасибо, теперь мне ничего не страшно.';return}
    if(k==='pill'&&S.sick){S.sick=null;S.missStreak=0;sayOverride='Ой, сразу полегчало! Спасибо, что вылечила меня.';return}
    S.pantry[k]=stock(k)+1;
    sayOverride=k==='pill'?'Лекарство в запасах. Пригодится, если я заболею.':`${it.name} в запасах. Покормишь меня, когда захочешь.`;
  }
  function feedWith(k){
    if(!stock(k))return;S.pantry[k]--;
    if(k==='pill'){S.sick=null;S.missStreak=0;sayOverride='Ой, сразу полегчало! Спасибо, что вылечила меня.'}
    else{S.hunger=Math.min(100,S.hunger+FOOD[k].fill);S.lastFed=now();sayOverride=FOOD[k].say}
    preview=null;careFeedOpen=false;closeCareSafe();if(view!=='home')go('home');else render();
    setTimeout(()=>k==='pill'?owlHeal():owlEat(k),150);
  }
  // the owl flew away or did not recover — offer a new one, on a promise
  let goneShown=null;
  function renderGone(){
    const g=$('gone');g.hidden=!S.gone;if(!S.gone){goneShown=null;return}
    if(goneShown===S.gone)return;goneShown=S.gone;
    const nm=S.owlName?`«${S.owlName}»`:'Сова';
    $('goneTitle').textContent=S.gone==='hungry'?'Сова улетела':'Сова не выздоровела';
    $('goneText').textContent=S.gone==='hungry'?`${nm} три дня ничего не ела и улетела в лес искать еду. Твои дела и списки на месте.`:`${nm} долго болела, а лекарства так и не было. Её больше нет с нами. Твои дела и списки на месте.`;
    $('gonePromise').textContent=S.gone==='hungry'?'Обещаю кормить новую сову каждый день':'Обещаю заботиться о новой сове и лечить её';
    $('goneOk').checked=false;$('goneBtn').disabled=true;$('goneName').value='';
  }
  $('goneOk').addEventListener('change',e=>{$('goneBtn').disabled=!e.target.checked});
  $('goneForm').addEventListener('submit',e=>{e.preventDefault();if(!$('goneOk').checked)return;
    const v=$('goneName').value.trim();S.owlName=v?v.slice(0,24):null;
    Object.assign(S,{gone:null,sick:null,scarf:false,hunger:100,lastFed:now(),streak:0,missStreak:0});
    preview=null;view='home';sayOverride=(S.owlName?`Привет! Я ${S.owlName}.`:'Привет! Я новая сова.')+' Буду жить здесь, рядом с тобой.';render();setTimeout(cheer,300)});

