  // ---------- goals: a pot on the windowsill for a goal, a star in the sky for every goal reached ----------
  // Plants for the sill. Sold: Sofia's favourite fruits (mandarin, avocado, mango — all grow from a seed or a pit at home),
  // and two «prickly» seeds for hard goals, the ones you do not want to start (eat the frog): cactus and lemon.
  // Geranium and amaryllis are no longer sold, but goals planted with them keep growing.
  const PLANTS={mandarin:'Мандарин',avocado:'Авокадо',mango:'Манго',cactus:'Кактус',lemon:'Лимон',geranium:'Герань',amaryllis:'Амариллис'};
  const SEEDS={mandarin:{name:'Косточка мандарина',kind:'Деревце с оранжевыми мандаринами',price:10},
    avocado:{name:'Косточка авокадо',kind:'Деревце с крупными листьями и плодами авокадо',price:10},
    mango:{name:'Косточка манго',kind:'Деревце с длинными листьями и сладкими манго',price:10},
    cactus:{name:'Семена кактуса',kind:'Для колючей цели, за которую не хочется браться',price:15,hard:true},
    lemon:{name:'Косточка лимона',kind:'Для кислой цели: трудной, но полезной',price:15,hard:true}};
  const HARD_BONUS=10; // a star from a hard goal brings Mars's extra leaves
  const SEED_PRICE=10,POTS=3; // SEED_PRICE — the cheapest seed, for the owl's words
  const seedPrice=k=>(SEEDS[k]&&SEEDS[k].price)||SEED_PRICE;
  const BLOOM={geranium:'герань расцвела',cactus:'кактус зацвёл',lemon:'лимоны созрели',amaryllis:'амариллис расцвёл',mandarin:'мандарины созрели',avocado:'авокадо созрели',mango:'манго созрели'};
  const STAGE=['Только посажено','Росток','Подрастает','Набирает силу','Все дела сделаны!'];
  const STAR_D='M0.0 -9.0 L2.2 -3.1 L8.6 -2.8 L3.6 1.2 L5.3 7.3 L0.0 3.8 L-5.3 7.3 L-3.6 1.2 L-8.6 -2.8 L-2.2 -3.1Z';
  const WIN_STARS=[[130,72],[230,62],[156,44],[112,112],[250,112],[204,92],[142,104],[224,134]];
  /* A goal is a group of real tasks (each may have its own steps), with a deadline.
     Tasks join a goal through x.goal. Up to three goals grow on the windowsill (they need a seed);
     the rest wait for a place. A plant wilts when the goal falls behind, but never dies. */
  const activeGoals=()=>S.goals.filter(g=>!g.doneAt);
  const sillGoals=()=>activeGoals().filter(g=>g.plant).slice(0,POTS);
  const waitingGoals=()=>activeGoals().filter(g=>!g.plant);
  const goalTasks=g=>S.tasks.filter(x=>x.goal===g.id);
  const short=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
  const seedKinds=()=>Object.keys(SEEDS).filter(k=>stock('seed_'+k));
  // a plant grows from done tasks only: steps would fill its five stages too fast (Илья, 17 ноября)
  const goalSteps=g=>goalTasks(g).filter(x=>!legacyRepeat(x));
  function goalProg(g){const ts=goalSteps(g);return ts.length?ts.reduce((n,x)=>n+amount(x),0)/ts.length:0}
  const goalDone=g=>{const ts=goalSteps(g);return ts.length>0&&ts.every(stepDone)};
  function stageOf(g){
    if(goalDone(g))return 4;
    const p=goalProg(g);
    if(goalSteps(g).some(counted))return Math.min(3,Math.floor(4*p));
    return p<=0?0:1+Math.min(2,Math.floor(3*p))
  }
  // 0 — fine, 1 — droops (a task is overdue or the goal is behind its pace), 2 — wilts (badly behind or past the deadline)
  function wiltOf(g){
    if(!g||g.doneAt||!g.plant||potDemo||goalDone(g)||S.pause)return 0;const t=now(),ts=goalSteps(g);
    const late=ts.filter(x=>!stepDone(x)&&!repeatPaused(x)&&x.due&&dayDiff(x.due,t)<0),worst=late.reduce((m,x)=>Math.max(m,-dayDiff(x.due,t)),0);
    let behind=0;if(g.due){const total=keyToTime(g.due)-g.created,el=t-g.created;if(total>0)behind=Math.min(1,el/total)-goalProg(g)}
    if((g.due&&dayDiff(g.due,t)<0)||behind>.5||worst>=3)return 2;
    return late.length||behind>.25?1:0;
  }
  const wiltWord=(g,l)=>l===2?'чахнет':g.plant==='geranium'?'подвяла':g.plant==='avocado'||g.plant==='mango'?'подвяло':'подвял';
  const lateTask=g=>goalTasks(g).filter(x=>!x.done&&!x.repeat&&x.due&&dayDiff(x.due,now())<0).sort((a,b)=>a.due.localeCompare(b.due))[0]||goalTasks(g).find(x=>!x.done&&!x.repeat);
  const fmtDay=k=>new Date(keyToTime(k)).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
  const dueLeft=k=>{const d=dayDiff(k,now());return d<0?'срок прошёл':d===0?'срок сегодня':d<14?'осталось '+cnt(d,'день','дня','дней'):'осталось '+cnt(Math.round(d/7),'неделя','недели','недель')};
  // a plant at one of five stages; the origin is the middle of the soil, up is negative
  function plantSVG(k,s,singleFruit=false){
    const G='#6FA35A',GD='#4F8443';
    const leaf=(x,y,r,rot,c)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r*0.5).toFixed(1)}" fill="${c||G}" transform="rotate(${rot} ${x} ${y})"/>`;
    if(s===0)return k==='amaryllis'?`<path d="M-9 1 Q-9 -10 0 -11 Q9 -10 9 1Z" fill="#B98A5E"/><path d="M0 -10 q-2 -6 0 -9 q2 3 0 9Z" fill="${G}"/>`
      :`<path d="M-11 1 Q0 -7 11 1Z" fill="#6B4A33"/><path d="M0 -4 v-6" stroke="${GD}" stroke-width="2" stroke-linecap="round"/><ellipse cx="2.5" cy="-10.5" rx="3.2" ry="1.9" fill="${G}"/>`;
    if(k==='cactus'){
      const h=[0,9,20,28,28][s],w=[0,7,11,13,13][s];
      let o=`<ellipse cx="0" cy="${-h}" rx="${w}" ry="${h}" fill="#6E9F6B"/><path d="M0 ${-2*h+3} V-2 M${-w*0.5} ${-2*h+7} Q${-w*0.62} ${-h} ${-w*0.5} -3 M${w*0.5} ${-2*h+7} Q${w*0.62} ${-h} ${w*0.5} -3" stroke="#4F7F52" stroke-width="1.3" fill="none"/>`;
      o+=`<g fill="#F4EBD5">${[...Array(s+2)].map((_,i)=>{const y=-3-i*(2*h-8)/(s+1);return `<circle cx="${-w*0.78}" cy="${y.toFixed(1)}" r="1.1"/><circle cx="${w*0.78}" cy="${(y-2).toFixed(1)}" r="1.1"/>`}).join('')}</g>`;
      if(s>=3)o=`<path d="M11 -22 q13 0 12 -15" stroke="#6E9F6B" stroke-width="11" fill="none" stroke-linecap="round"/>`+o;
      if(s===3)o+=`<ellipse cx="0" cy="-58" rx="3.6" ry="5" fill="#E889A8"/><ellipse cx="23" cy="-41" rx="2.6" ry="3.6" fill="#E889A8"/>`;
      if(s===4){const fl=(x,y,r)=>`<g transform="translate(${x} ${y})">${[...Array(7)].map((_,i)=>`<ellipse cx="0" cy="${-r*0.62}" rx="${r*0.34}" ry="${r*0.62}" fill="#EE7FA6" transform="rotate(${i*51.4})"/>`).join('')}<circle r="${r*0.3}" fill="#F7D35A"/></g>`;o+=fl(0,-61,11)+fl(24,-43,7)}
      return o}
    if(s===1)return `<path d="M0 0 V-12" stroke="${GD}" stroke-width="2.4" stroke-linecap="round"/>${leaf(-5,-13,5.5,-30)}${leaf(5,-13,5.5,30)}`;
    if(k==='geranium'){
      const top=[0,0,34,46,48][s],r=s===2?9:10.5;
      const st=[[-13,-top*0.7],[1,-top],[14,-top*0.62]],lf=(x,y)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${G}"/><circle cx="${x}" cy="${y}" r="${(r*0.5).toFixed(1)}" fill="none" stroke="${GD}" stroke-width="1.6" opacity=".7"/>`;
      let o=st.map(([x,y])=>`<path d="M0 0 Q${x*0.3} ${y*0.6} ${x} ${y}" stroke="${GD}" stroke-width="2.6" fill="none"/>`).join('')+lf(-13,-top*0.7)+lf(14,-top*0.62)+lf(1,-top);
      if(s>=3)o+=lf(-6,-top*0.36)+lf(8,-top*0.3);
      const heads=[[-9,-top-22],[11,-top-14],[1,-top-34]];
      if(s===3)o+=heads.slice(0,2).map(([x,y])=>`<path d="M${x*0.4} ${-top+4} L${x} ${y+12}" stroke="${GD}" stroke-width="1.8"/><g fill="#C96A5A"><circle cx="${x-2.5}" cy="${y+10}" r="2.6"/><circle cx="${x+2.5}" cy="${y+10}" r="2.6"/><circle cx="${x}" cy="${y+6.5}" r="2.6"/></g>`).join('');
      if(s===4)o+=heads.map(([x,y])=>`<path d="M${x*0.4} ${-top+4} L${x} ${y+6}" stroke="${GD}" stroke-width="1.8"/><g transform="translate(${x} ${y})">${[...Array(6)].map((_,i)=>`<circle cx="${(6.5*Math.cos(i*1.047)).toFixed(1)}" cy="${(6.5*Math.sin(i*1.047)).toFixed(1)}" r="4.6" fill="${i%2?'#D9463E':'#E8655A'}"/>`).join('')}<circle r="4.6" fill="#EE7B6C"/></g>`).join('');
      return o}
    if(k==='avocado'){
      const h=[0,0,28,44,52][s],L=(x,y,rot,r)=>`<ellipse cx="${x}" cy="${y}" rx="${r||12}" ry="${((r||12)*.42).toFixed(1)}" fill="${G}" transform="rotate(${rot} ${x} ${y})"/><path d="M${x} ${y} l${(Math.cos(rot*Math.PI/180)*(r||12)*.8).toFixed(1)} ${(Math.sin(rot*Math.PI/180)*(r||12)*.8).toFixed(1)}" stroke="${GD}" stroke-width=".9"/>`;
      let o=`<ellipse cx="0" cy="-2" rx="6" ry="5" fill="#7A4E2E"/><path d="M0 -3 Q1.500 ${-h*0.5} 0 ${-h}" stroke="#6E8A4A" stroke-width="${s===2?2.400:3.200}" fill="none" stroke-linecap="round"/>`;
      if(s===2)return o+L(-9,-h+4,-150,11)+L(9,-h+2,-30,11)+L(0,-h-6,-90,8);
      o+=L(-11,-h*0.55,-160)+L(11,-h*0.6,-20)+L(-11,-h+2,-145,13)+L(11,-h,-35,13)+L(-4,-h-9,-110,11)+L(5,-h-10,-70,11);
      if(s===4&&!singleFruit)o+=[[-12,-h*0.55+8],[12,-h*0.6+9]].map(([x,y])=>`<path d="M${x} ${y-6} v3" stroke="${GD}" stroke-width="1.200"/><path d="M${x} ${y-3} c-4 0 -6 5 -6 9 a6 6 0 0 0 12 0 c0 -4 -2 -9 -6 -9Z" fill="#3F6B2E"/><ellipse cx="${x-2}" cy="${y+3}" rx="1.600" ry="2.600" fill="#6E9A4E"/>`).join('');
      return o}
    if(k==='mango'){
      const h=[0,0,26,42,50][s],R='#B5533C',L=(x,y,rot,c,r)=>`<ellipse cx="${x}" cy="${y}" rx="${r||13}" ry="${((r||13)*.26).toFixed(1)}" fill="${c||GD}" transform="rotate(${rot} ${x} ${y})"/>`;
      let o=`<path d="M0 0 Q-1.500 ${-h*0.5} 0 ${-h}" stroke="#7A5A3E" stroke-width="${s===2?2.600:3.800}" fill="none" stroke-linecap="round"/>`;
      if(s===2)return o+L(-8,-h+2,-150,R,10)+L(8,-h+1,-30,R,10)+L(-3,-h-6,-105,'#C9744E',8)+L(4,-h-6,-75,'#C9744E',8);
      o+=L(-12,-h+4,-165)+L(12,-h+3,-15)+L(-10,-h-4,-140)+L(10,-h-5,-40)+L(-4,-h-10,-110,G)+L(5,-h-10,-70,G)+L(-12,-h*0.55,-160,G,11)+L(12,-h*0.58,-20,G,11);
      if(s===3)o+=L(0,-h-14,-90,R,8);
      if(s===4&&!singleFruit)o+=`<defs><radialGradient id="mgB" cx=".72" cy=".18" r=".95"><stop offset="0" stop-color="#E4553A"/><stop offset=".4" stop-color="#F0913A"/><stop offset=".72" stop-color="#F6BF46"/><stop offset="1" stop-color="#B9C255"/></radialGradient></defs>`+[[-10,-h+13,-12],[11,-h+15,10]].map(([x,y,r])=>`<g transform="rotate(${r} ${x} ${y})"><path d="M${x} ${y-14} V${y-7}" stroke="#7A5A3E" stroke-width="1.100"/><path d="M${x} ${y-8} c4.500 0 6.500 4 6 9 c-.500 5 -3.500 7.500 -6.500 7.500 c-3.500 0 -5.500 -3 -5 -8 c.400 -4.500 2 -8.500 5.500 -8.500Z" fill="url(#mgB)"/><ellipse cx="${x-2}" cy="${y-2}" rx="1.200" ry="2.400" fill="#FFE7A0" opacity=".8"/></g>`).join('');
      return o}
    if(k==='lemon'||k==='mandarin'){
      const md=k==='mandarin',LG=md?'#4A7A3A':G,LD=md?'#3A6330':GD;
      const h=[0,0,30,46,52][s],cr=[0,0,0,17,21][s];
      let o=`<path d="M0 0 Q2 ${-h*0.5} 0 ${-h}" stroke="#7A5A3E" stroke-width="${s===2?3:4.2}" fill="none" stroke-linecap="round"/>`;
      if(s===2)return o+leaf(-8,-14,7,-25,GD)+leaf(8,-20,7,25,GD)+leaf(-7,-27,7,-35,G)+leaf(6,-33,7,35,G)+leaf(0,-36,6,-90,G);
      o+=`<circle cx="${-cr*0.55}" cy="${-h-cr*0.35}" r="${cr*0.72}" fill="${LD}"/><circle cx="${cr*0.6}" cy="${-h-cr*0.3}" r="${cr*0.7}" fill="${LD}"/><circle cx="0" cy="${-h-cr*0.75}" r="${cr}" fill="${LG}"/>`;
      if(s===3)o+=[[-9,-h-8],[8,-h-18],[1,-h-4],[-3,-h-24],[12,-h-4]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.6" fill="#FFFDF5"/><circle cx="${x}" cy="${y}" r="1" fill="#F2CE3A"/>`).join('');
      if(s===4&&!singleFruit)o+=[[-13,-h-4],[10,-h-22],[2,-h-2],[-5,-h-27],[16,-h-5]].map(([x,y])=>md?`<circle cx="${x}" cy="${y}" r="5.400" fill="#F08A24"/><ellipse cx="${x-1.600}" cy="${y-1.800}" rx="1.600" ry="1.200" fill="#FFC27A"/><circle cx="${x}" cy="${y-5}" r=".9" fill="${LD}"/>`:`<path d="M${x} ${y-8} q1.400 1 1.300 1.800 c3 1.200 4 3.500 4 6.200 s-1 5 -4 6.200 q.100 .800 -1.300 1.800 q-1.400 -1 -1.300 -1.800 c-3 -1.200 -4 -3.500 -4 -6.200 s1 -5 4 -6.200 q-.100 -.800 1.300 -1.800Z" fill="#F4D23C"/><ellipse cx="${x-1.600}" cy="${y-2}" rx="1.400" ry="2.600" fill="#FCEB94"/>`).join('');
      return o}
    // amaryllis
    const strap=(x,y,bend)=>`<path d="M0 0 Q${bend} ${y*0.55} ${x} ${y}" stroke="${G}" stroke-width="6.5" fill="none" stroke-linecap="round"/>`;
    let o=`<path d="M-8 1 Q-8 -8 0 -9 Q8 -8 8 1Z" fill="#B98A5E"/>`;
    if(s===2)return o+strap(-19,-38,-2)+strap(20,-34,3)+strap(3,-46,-3);
    o+=strap(-23,-40,-3)+strap(24,-36,4)+`<path d="M0 -6 V${s===3?-66:-70}" stroke="${GD}" stroke-width="5" stroke-linecap="round"/>`;
    if(s===3)return o+`<path d="M0 -62 q-7 -10 0 -24 q7 14 0 24Z" fill="#C9584A"/><path d="M0 -62 q-3 -6 -5 -8 M0 -62 q3 -6 5 -8" stroke="${GD}" stroke-width="2" fill="none"/>`;
    const fl=(x,y,rot)=>`<g transform="translate(${x} ${y}) rotate(${rot})">${[...Array(6)].map((_,i)=>`<path d="M0 0 Q-6.5 -9 0 -17 Q6.5 -9 0 0Z" fill="${i%2?'#C8322F':'#DE4A40'}" transform="rotate(${i*60})"/>`).join('')}<circle r="3.2" fill="#F7D35A"/></g>`;
    return o+fl(-13,-76,-20)+fl(13,-76,20)+fl(0,-90,0);
  }
  // the goal list shows the fruit (or flower) a goal grows toward: a tasty reason to open it
  const FRUIT_BG={mandarin:'#FCE3C6',lemon:'#FBF0B8',mango:'#FDE2C4',avocado:'#E2EDC8',cactus:'#FADDE6',geranium:'#E4EED8',amaryllis:'#F9D9D3'};
  function fruitSVG(k){
    const lf=(x,y,rot)=>`<path d="M${x} ${y} c3 -6 9 -8 14 -7 c-2 5 -8 8 -14 7Z" fill="#5E9150" transform="rotate(${rot} ${x} ${y})"/><path d="M${x} ${y} l11 -5.500" stroke="#43703A" stroke-width=".9" transform="rotate(${rot} ${x} ${y})"/>`;
    if(k==='mandarin')return `<circle cx="0" cy="3" r="13" fill="#F28A24"/><circle cx="0" cy="3" r="13" fill="none" stroke="#D96E14" stroke-width="1"/><ellipse cx="-5" cy="-2" rx="4" ry="2.600" fill="#FFC27A" transform="rotate(-30 -5 -2)"/><g fill="#E0791A">${[[4,6],[7,1],[-2,10],[5,11],[-7,6]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".7"/>`).join('')}</g><circle cx="0" cy="-10" r="1.600" fill="#6B4A2E"/>${lf(0,-10,-10)}`;
    if(k==='lemon')return `<g transform="rotate(-28 -3 -2)"><ellipse cx="-3" cy="-2" rx="12.500" ry="9.500" fill="#F4D23C"/><ellipse cx="-16" cy="-2" rx="2.400" ry="2" fill="#F4D23C"/><ellipse cx="10" cy="-2" rx="2.400" ry="2" fill="#F4D23C"/><ellipse cx="-6" cy="-6" rx="5" ry="2" fill="#FCEB94"/></g><g transform="translate(9 9)"><circle r="8.500" fill="#E9BE2A"/><circle r="7.300" fill="#FBF3C4"/><circle r="6.300" fill="#F7DE5C"/><g stroke="#FBF3C4" stroke-width="1">${[...Array(8)].map((_,i)=>`<path d="M0 0 L${(6.300*Math.cos(i*.785)).toFixed(1)} ${(6.300*Math.sin(i*.785)).toFixed(1)}"/>`).join('')}</g><circle r="1.200" fill="#FBF3C4"/></g>${lf(-4,-11,-40)}`;
    if(k==='mango')return `<defs><radialGradient id="mgB" cx=".72" cy=".18" r=".95"><stop offset="0" stop-color="#E4553A"/><stop offset=".4" stop-color="#F0913A"/><stop offset=".72" stop-color="#F6BF46"/><stop offset="1" stop-color="#B9C255"/></radialGradient></defs><path d="M-1 -12 c9 0 14 7 13 16 c-1 9 -7 13 -13 13 c-7 0 -11 -6 -10 -14 c1 -9 4 -15 10 -15Z" fill="url(#mgB)"/><ellipse cx="-4" cy="-3" rx="2.200" ry="4.500" fill="#FFE7A0" opacity=".8" transform="rotate(15 -4 -3)"/><path d="M-1 -12 v-3" stroke="#6B4A2E" stroke-width="1.600" stroke-linecap="round"/>${lf(-1,-14,-20)}`;
    if(k==='avocado')return `<path d="M0 -14 c5 0 7 6 8 10 c3 3 6 7 6 11 c0 7 -6 11 -14 11 s-14 -4 -14 -11 c0 -4 3 -8 6 -11 c1 -4 3 -10 8 -10Z" fill="#3F6B2E"/><path d="M0 -11.500 c3.500 0 5 5 6 8.500 c2.500 2.500 5.500 6 5.500 9.500 c0 5.500 -5 9 -11.500 9 s-11.500 -3.500 -11.500 -9 c0 -3.500 3 -7 5.500 -9.500 c1 -3.500 2.500 -8.500 6 -8.500Z" fill="#DDE7A0"/><path d="M0 -8 c2.500 0 3.500 4 4.500 7 c2 2 4.500 5 4.500 8 c0 4 -4 7 -9 7 s-9 -3 -9 -7 c0 -3 2.500 -6 4.500 -8 c1 -3 2 -7 4.500 -7Z" fill="#C3D77A"/><circle cx="0" cy="7" r="6" fill="#8A5530"/><ellipse cx="-2" cy="5" rx="1.800" ry="1.200" fill="#B07A50"/>`;
    // geranium: a cap of small five-petal florets above a round scalloped leaf (v32: no longer a red copy of the cactus flower)
    if(k==='geranium'){const fl=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">${[...Array(5)].map((_,i)=>`<circle cx="0" cy="-3.200" r="3" fill="${i%2?'#E3504A':'#F0675C'}" transform="rotate(${i*72})"/>`).join('')}<circle r="1.500" fill="#FBE3A0"/></g>`;
      return `<path d="M0 6 C-5 2 -13 4 -14 10 C-15 16 -9 20 -4 18 C-2 21 2 21 4 18 C9 20 15 16 14 10 C13 4 5 2 0 6Z" fill="#5E9150"/><path d="M0 7 C-4 5 -10 7 -10 11 C-10 15 -6 17 -2 15 Q0 17 2 15 C6 17 10 15 10 11 C10 7 4 5 0 7Z" fill="none" stroke="#8DB872" stroke-width="1.300"/><path d="M0 6 V-4" stroke="#4E7D42" stroke-width="1.600"/>${fl(-6,-8,1)}${fl(6,-8,1)}${fl(0,-13,1.05)}${fl(-1,-4,.95)}${fl(8,-14,.8)}${fl(-8,-15,.8)}`}
    // amaryllis: one big six-pointed trumpet flower on a thick stem
    if(k==='amaryllis')return `<path d="M3 21 Q2 10 -1 2" stroke="#5E9150" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M5 21 q8 -10 12 -14 q-4 9 -9 14Z" fill="#6E9F6B"/><g transform="translate(-2 -4) rotate(-15)">${[...Array(6)].map((_,i)=>`<path d="M0 0 C-4 -5 -3 -13 0 -16 C3 -13 4 -5 0 0Z" fill="${i%2?'#B8242C':'#D33A3A'}" transform="rotate(${i*60})"/>`).join('')}${[...Array(6)].map((_,i)=>`<path d="M0 -2 L0 -10" stroke="#F6C9C2" stroke-width=".9" stroke-linecap="round" transform="rotate(${i*60+30})"/>`).join('')}<circle r="3.300" fill="#7FA35A"/><g fill="#F4D23C">${[...Array(5)].map((_,i)=>`<circle cx="${(6*Math.cos(i*1.26)).toFixed(1)}" cy="${(6*Math.sin(i*1.26)).toFixed(1)}" r="1"/>`).join('')}</g></g>`;
    const pet=['#EE7FA6','#F59BBB'];
    return `${k==='cactus'?'<path d="M-9 18 q0 -12 9 -12 q9 0 9 12Z" fill="#6E9F6B"/><g fill="#F4EBD5"><circle cx="-5" cy="13" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="0" cy="16" r="1"/></g>':lf(-2,14,-60)}<g transform="translate(0 -2)">${[...Array(8)].map((_,i)=>`<ellipse cx="0" cy="-7.500" rx="4" ry="7.500" fill="${pet[i%2]}" transform="rotate(${i*45})"/>`).join('')}<circle r="4" fill="#F7D35A"/><g fill="#E8A92E"><circle cx="-1.500" cy="-1" r=".8"/><circle cx="1.500" cy=".5" r=".8"/><circle cx="0" cy="1.800" r=".8"/></g></g>`;
  }
  const starsSVG=(pos,glow)=>skyGoals().map((g,i)=>{const p=pos[i];
    return `<g class="goal-star" data-act="star" data-id="${g.id}" role="button" aria-label="Достигнутая цель: ${esc(g.title)}" transform="translate(${p[0]} ${p[1]})"><circle class="sglow" r="18" fill="url(#${glow})"/><path d="${STAR_D}" fill="#FFE29A" stroke="#F0B43C" stroke-width="1.2"/></g>`}).join('');
  // the windowsill: a pot per goal, up to three; a pot appears when a goal is planted (through «+» → «Цель»)
  function renderWindow(){
    const act=potDemo?Object.keys(SEEDS).map(k=>({id:'',title:PLANTS[k],plant:k,demo:true})):sillGoals();
    const slots=act,n=slots.length,xs=n===1?[140]:n===2?[122,238]:n===3?[98,180,262]:n===4?[88,150,212,274]:n===5?[66,123,180,237,294]:[],sc=n===1?1.15:n===2?1:n===3?.86:n===4?.8:.68,tw=n===3?90:n===4?66:n===5?56:104; // a single pot stands left of the window bar, so stems do not merge with it
    $('pots').innerHTML=xs.map((cx,i)=>{const g=slots[i],st=g?(g.demo?4:stageOf(g)):0,wl=g&&!g.demo?wiltOf(g):0,have=seedKinds().length;
      return `<g class="pot" data-act="${g?'goal':'plant'}"${g?` data-id="${g.id}"`:''} role="button" aria-label="${g?'Цель: '+esc(g.title)+'. '+PLANTS[g.plant]+', '+(wl?wiltWord(g,wl):STAGE[st].toLowerCase()):'Пустой горшок: посадить цель'}" transform="translate(${cx} 227) scale(${sc})">
        <rect x="-46" y="-150" width="92" height="192" fill="transparent"/>
        <ellipse cx="0" cy="1" rx="30" ry="4" fill="#000" opacity=".16"/>
        <path d="M-21 -34 L-17 -2 Q0 3 17 -2 L21 -34Z" fill="#BF6F4D"/><path d="M-21 -34 L-17 -2 Q-12 0 -8 .6 L-11 -34Z" fill="#fff" opacity=".12"/>
        <rect x="-25" y="-43" width="50" height="11" rx="3.5" fill="#CF8160"/><ellipse cx="0" cy="-42" rx="21" ry="3.2" fill="#4E3626"/>
        ${g?`<g transform="translate(0 -42) scale(1.13)"><g class="wilt${wl}"${wl?` filter="url(#wilt${wl})" transform="rotate(${wl===1?5:9}) skewX(${wl===1?-5:-10})"`:''}>${plantSVG(g.plant,st,!g.demo)}</g></g>${wl===2?'<g fill="#B08A4E" opacity=".9"><ellipse cx="-30" cy="-1" rx="5" ry="2.200" transform="rotate(-18 -30 -1)"/><ellipse cx="31" cy="0" rx="4.500" ry="2" transform="rotate(22 31 0)"/></g>':''}${wl?'<g class="droop"><circle cx="-36" cy="-58" r="10" fill="#E9F1F5" stroke="#7FA4B8"/><path d="M-36 -64 q-5 6 -5 8 a5 5 0 0 0 10 0 q0 -2 -5 -8Z" fill="#7FA4B8"/></g>':''}`:''}
        <g transform="translate(0 30)"><rect x="${-tw/2}" y="-10" width="${tw}" height="20" rx="5" fill="#FFFBF2" stroke="#C49A6C"/><text x="0" y="5" text-anchor="middle" font-family="Caveat,cursive" font-weight="700" font-size="14" fill="#5A4130"${(g?g.title.length:14)>(n===3?10:n===4?7:13)?` textLength="${tw-10}" lengthAdjust="spacingAndGlyphs"`:''}>${g?esc(short(g.title,n===3?14:17)):have?'+ Посадить цель':'Нужно семечко'}</text></g>
        ${st===4?'<g class="ripe"><circle cx="40" cy="-58" r="10" fill="#FFE29A" stroke="#F5C24A"/><text x="40" y="-53.5" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="13" fill="#7A4E2A">!</text></g>':''}
      </g>${st===4&&g&&!g.demo&&FRUITS.includes(g.plant)?fruitOnBranch(g,cx,sc,i):''}`}).join('');
    $('winStars').innerHTML=starsSVG(WIN_STARS,'starR');
    renderGoalsSec();
  }
  // under the window: every goal — growing on the sill, waiting for a place, reached
  function renderGoalsSec(){
    renderFruit();
    const t=now(),gs=activeGoals(),stars=S.goals.filter(g=>g.doneAt).length;
    const row=g=>{const ts=goalSteps(g),d=ts.filter(stepDone).length,wl=wiltOf(g),st=stageOf(g);
      return `<li><button class="grow" type="button" data-act="goal" data-id="${g.id}"><svg class="gi${g.plant?'':' gseed'}" viewBox="-22 -22 44 44" aria-hidden="true"${g.plant?` style="background:${FRUIT_BG[g.plant]||'var(--paper)'}"`:''}>${g.plant?`<g${wl?` filter="url(#wilt${wl})"`:''}>${fruitSVG(g.plant)}</g>`:'<use href="#f-seed" x="-17" y="-17" width="34" height="34"/>'}</svg>
        <span class="gt"><b>${esc(g.title)}</b><small>${d} из ${cnt(ts.length,'дела','дел','дел')} · ${g.due?(dayDiff(g.due,t)<0?'срок прошёл':'до '+fmtDay(g.due)):''}</small>${!g.plant?`<small class="gw">${sillGoals().length>=POTS?'Ждёт места на подоконнике':'Ждёт семечка'}</small>`:wl?`<small class="gw">${wl===2?'Растение чахнет':'Растение подвяло'}</small>`:''}</span>${ic('i-chev','chev')}</button></li>`};
    $('goalsList').innerHTML=gs.length?gs.map(row).join(''):'<li class="empty">Целей пока нет. Цель — несколько дел к одному сроку, ради чего-то большого.</li>';
    $('chooseStars').hidden=!stars;
    $('goalsStars').textContent=stars?`На небе ${skyGoals().length} из ${stars}`:'';
  }
  // a new goal starts from «+» → «Цель»: a seed is needed first, and it costs feathers; what was typed becomes the goal's name
  let goalPre=null,potDemo=false; // potDemo: the demo panel shows every plant in bloom
  function startPlant(title,taskIds){goalPre={title:title||null,tasks:taskIds||[]};openTalk('goal')}
  // plant a goal that waits: a seed and a free place on the sill are needed
  // a goal taken off the sill loses its plant: to come back it needs a new seed (Ilya, 17 Nov).
  // On a full sill a goal can take the place of another one (swap); that one's plant is gone too.
  function plantGoal(g,kind,swapWith){
    const sw=swapWith&&S.goals.find(y=>y.id===swapWith);
    if(sillGoals().length>=POTS&&!sw){sayOverride='На подоконнике уже три цели. Выбери, вместо какой.';return false}
    const ks=seedKinds();kind=kind||(ks.length===1?ks[0]:null);if(!kind||!stock('seed_'+kind))return false;S.pantry['seed_'+kind]=Math.max(0,stock('seed_'+kind)-1);
    if(sw)unpot(sw);
    g.plant=kind;g.planted=now();return true;
  }
  function unpot(g){g.plant=null;delete g.plantOff;delete g.planted}
  const canPlant=g=>seedKinds().length>0;
  // the room has three screens side by side: Mars's shop, the owl, the window; a swipe moves between them.
  // pane: 0 — the owl (home), 1 — the window, 2 — the shop; on screen the order is shop · owl · window
  let pane=0,paneEnter=false;const PANE_ORDER=[2,0,1],panePos=i=>PANE_ORDER.indexOf(i);
  // what lives under the room depends on the screen: today's tasks, or the goods under Mars
  function paneUI(){
    const shop=pane===2&&view==='home';
    const win=view==='home'&&(pane===1||!!(pane===0&&window.SovaHome?.atWindow));
    $('shopSec').hidden=!shop;$('goalsSec').hidden=!win;$('todaySec').hidden=shop||win;
    $('say').hidden=shop;$('marsSay').hidden=!shop;$('owlName').textContent=shop?'Марс':owlAway()?'Комната':(S.owlName||'Сова');
    if(shop){renderShop();$('scene').dataset.marsSleep=marsAsleep()?'1':'0';if(paneEnter&&sessionStorage.marsVisited)marsMaybeAway();if(paneEnter)sessionStorage.marsVisited="1";if(marsAway){$('owlName').textContent='Лавка';$('marsSay').textContent='В лавке никого. На прилавке звонок.'}else{if(!marsSay)marsSay=marsHello();$('marsSay').textContent=marsSay}}
    else{marsSay=null;if(pane===0&&sayOverride&&!tourOn){$('say').textContent=sayOverride;sayOverride=null}}
    syncHomeRoom();
    paneEnter=false;
  }
  function setDots(){document.querySelectorAll('.rdot').forEach(d=>{const on=+d.dataset.pane===(pane===0&&window.SovaHome?.atWindow?1:pane);d.classList.toggle('on',on);on?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current')})}
  let paneLock=0;
  function showPane(i,smooth){const p=$('pager'),was=pane;pane=i;if(was!==i&&i===2)paneEnter=true;paneLock=Date.now()+700;setDots();if(i)closeCareSafe();if(was!==i||i===2)paneUI();if(!i&&was!==i)setTimeout(faceCheck,500);
    p.scrollTo({left:panePos(i)*p.clientWidth,behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'auto'})}
  // follow the swipe at once; while showPane() is scrolling by itself, wait until the room has settled
  let paneT;
  function paneSync(){const p=$('pager');if(!p.clientWidth||view!=='home')return;const i=PANE_ORDER[Math.round(p.scrollLeft/p.clientWidth)];if(i!==undefined&&i!==pane){if(i===2)paneEnter=true;pane=i;setDots();if(i)closeCareSafe();paneUI();if(!i)faceCheck()}}
  $('pager').addEventListener('scroll',()=>{if(Date.now()>paneLock)paneSync();clearTimeout(paneT);paneT=setTimeout(paneSync,160)},{passive:true});
  function visitLocation(dest){
    $('app').scrollTop=0;
    const room=window.SovaHome;
    if(room?.visitWindow&&dest!==2){
      if(pane!==0)showPane(0,true);
      window.SovaHome?.visitWindow?.(dest===1)
    }else{if(room?.atWindow)room.visitWindow(false);showPane(dest,false)}}
  // Do not steal task-row actions, overlays or controls. Native vertical scrolling owns diagonal gestures.
  const home=$('v-home');let startRoomGesture=null,swipeClickAt=-1000;
  function stepRoom(dir){const current=pane===0&&window.SovaHome?.atWindow?1:pane;
    const next=PANE_ORDER[panePos(current)+dir];if(next===undefined)return false;visitLocation(next);return true}
  home.addEventListener('touchstart',e=>{startRoomGesture=null;if(e.touches.length!==1||coveredScene()||tourOn||!$('care').hidden||e.target.closest('.swipe,button,input,textarea,select,dialog,.veil,#care,[contenteditable=true]'))return;
    const t=e.touches[0];startRoomGesture=[t.clientX,t.clientY,t.identifier]},{passive:true});
  home.addEventListener('touchcancel',()=>startRoomGesture=null);
  home.addEventListener('touchend',e=>{const s=startRoomGesture;startRoomGesture=null;if(!s||e.touches.length)return;const t=e.changedTouches[0];if(!t||t.identifier!==s[2])return;
    const x=t.clientX-s[0],y=t.clientY-s[1];if(Math.abs(x)>=45&&Math.abs(x)>1.5*Math.abs(y)&&stepRoom(x<0?1:-1))swipeClickAt=performance.now()},{passive:true});
  home.addEventListener('click',e=>{if(performance.now()-swipeClickAt<350){e.preventDefault();e.stopImmediatePropagation()}},true);
  $('scene').addEventListener('keydown',e=>{if(e.target!==$('scene')||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();stepRoom(e.key==='ArrowRight'?1:-1)});
  $('roomDots').addEventListener('click',e=>{const b=e.target.closest('.rdot');if(b)visitLocation(+b.dataset.pane)});
  addEventListener('resize',()=>{if(view==='home')showPane(pane)});
  // the next task of a goal on the sill that is not in a plan yet (late ones first)
  const nextGoalStep=()=>sillGoals().map(g=>[g,goalTasks(g).filter(x=>!x.done&&!x.planned&&!x.repeat).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'))[0]]).find(p=>p[1]);
  function stepToToday(g,x){if(!x.repeat)x.planned=planDay()}
  let openGoalId=null,goalDel=null,goalPick=null,goalSeed=false,goalSwap=false,goalDist=false,goalUnpot=false;
  function openGoal(id){
    const g=S.goals.find(x=>x.id===id);if(!g)return closeGoal();if(openGoalId!==id){goalPick=null;goalSeed=false;goalDel=null;goalSwap=false;goalDist=false;goalUnpot=false}openGoalId=id;
    const st=stageOf(g),ts=goalTasks(g).sort((a,b)=>Number(stepDone(a))-Number(stepDone(b))||(a.due||'9').localeCompare(b.due||'9')),d=ts.filter(stepDone).length,wl=wiltOf(g),t=now(),lt=wl?lateTask(g):null;
    const taskRowG=x=>`<li class="gstep ${stepDone(x)?'done':''}"><button class="box" type="button" data-g="done" aria-pressed="${!!x.done}" ${canCheck(x)?'':'disabled'} data-v="${x.id}" aria-label="${x.done?'Вернуть':'Отметить'}: ${esc(x.title)}">${ic('i-check')}</button>
      <div class="goal-task"><button class="gtitle" type="button" data-g="edit" data-v="${x.id}"><span>${esc(x.title)}</span>${x.steps.length&&!x.done?`<small>${x.steps.length?`${ic('i-steps','mi')}${x.steps.filter(y=>y.done).length}/${x.steps.length} `:''}</small>`:''}</button>
        ${counted(x)?`<small class="goal-hits">${hitLabel(x)} · ${repeatLabel(x)}</small>`:legacyRepeat(x)?'<small class="goal-hits">Без лимита · не входит в прогресс</small>':''}
        ${x.done&&!counted(x)?'':`<button class="link task-due"  type="button" data-g="due" data-v="${x.id}" aria-label="Срок дела «${esc(x.title)}»: ${x.due?dueLabel(x.due,t).txt:'не задан'}">${ic('i-flag','mi')}${counted(x)?(finished(x)?'до '+fmtDay(x.due):dayDiff(x.due,t)<0?'Срок прошёл · '+fmtDay(x.due):'до '+fmtDay(x.due)):x.due?dueLabel(x.due,t).txt:'Задать срок'}</button>`}</div>
      ${x.repeat?`<span class="gtag">${finished(x)?'Готово':repeatPaused(x)?'На паузе':x.done?'Сегодня ✓':x.planned===today()?'Сегодня':'По графику'}</span>`:x.done?'':repeatPaused(x)?'<span class="gtag">На паузе</span>':x.planned===planDay()?`<span class="gtag">в плане</span>`:`<button class="gtoday" type="button" data-g="today" data-v="${x.id}">${closed()?'На завтра':'В сегодня'}</button>`}</li>`;
    const pickable=S.tasks.filter(x=>!x.done&&!x.goal);
    const full=sillGoals().length>=POTS;
    const sill=g.plant?(goalUnpot?`<div class="gnote"><span>Убрать «${esc(short(g.title,24))}» с подоконника? Растение не сохранится. Чтобы посадить цель снова, понадобится новое семечко.</span><div class="actions"><button class="secondary" type="button" data-g="unpot">Да, убрать</button><button class="secondary" type="button" data-g="unpotno">Оставить</button></div></div>`:`<p class="gmeta water">Росток растёт, когда ты делаешь дела этой цели.</p>`)
      :!canPlant(g)?`<div class="gnote"><span>${full?'На подоконнике три цели. ':''}Чтобы цель росла на подоконнике, нужно семечко.</span><button class="secondary" type="button" data-g="shop">В лавку</button></div>`
      :goalSeed?`<div class="gnote"><span>Какое семечко посадим?</span><div class="actions">${seedKinds().map(k=>`<button class="secondary" type="button" data-g="seed" data-v="${k}">${PLANTS[k]}</button>`).join('')}</div></div>`
      :goalSwap?`<div class="gnote"><span>Вместо какой цели? Она останется в целях, а её растение уйдёт с подоконника. Посадить её снова можно будет новым семечком.</span><div class="actions">${sillGoals().map(y=>`<button class="secondary" type="button" data-g="swap" data-v="${y.id}">${esc(short(y.title,22))}</button>`).join('')}<button class="secondary" type="button" data-g="swapno">Отмена</button></div></div>`
      :full?`<div class="gnote"><span>На подоконнике уже три цели.</span><button class="primary" type="button" data-g="swapstart">Посадить вместо другой</button></div>`
      :`<button class="primary" type="button" data-g="plant">Посадить на подоконник</button>`;
    const lists=[{id:'inbox',name:'Входящие'},...S.lists];
    const distRow=x=>`<li class="gstep"><span class="gtitle"><span>${esc(x.title)}</span></span><select data-dist="${x.id}" aria-label="Куда перенести «${esc(x.title)}»"><option value="">в цели</option>${lists.map(l=>`<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select></li>`;
    $('goalSheet').innerHTML=`<div class="sheet goal-sheet" role="dialog" aria-modal="true" aria-label="Цель: ${esc(g.title)}">
      <div class="ed-top"><span></span><span class="grab"></span><button class="primary ed-save" type="button" data-g="close">Готово</button></div>
      <div class="goal-head"><svg class="gi${g.plant?'':' gseed'}" viewBox="-22 -22 44 44" aria-hidden="true"${g.plant?` style="background:${FRUIT_BG[g.plant]||'var(--paper)'}"`:''}>${g.plant?`<g${wl?` filter="url(#wilt${wl})"`:''}>${fruitSVG(g.plant)}</g>`:'<use href="#f-seed" x="-17" y="-17" width="34" height="34"/>'}</svg><div><small>${g.plant?PLANTS[g.plant]+' · '+(wl?wiltWord(g,wl):STAGE[st]):'Не на подоконнике'}</small><h2>${esc(g.title)}</h2></div></div>
      <label class="gdue">${ic('i-flag','mi')}<span>Срок: <b>${g.due?fmtDay(g.due):'не задан'}</b>${g.due?` · ${dueLeft(g.due)}`:''}</span><input type="date" id="gDue" value="${g.due||''}" aria-label="Срок цели"></label>
      ${wl&&lt?`<div class="gnote warn"><span>${wl===2?'Растение чахнет':'Растение подвяло'}: «${esc(short(lt.title,40))}» ${lt.due&&dayDiff(lt.due,t)<0?'ждёт с '+fmtDay(lt.due):'ждёт своей очереди'}.</span>${lt.planned===planDay()?'':`<button class="secondary" type="button" data-g="today" data-v="${lt.id}">${closed()?'На завтра':'В сегодня'}</button>`}</div>`:''}
      ${g.why?`<p class="gmeta"><b>Зачем:</b> ${esc(g.why)}</p>`:''}${g.doneWhen?`<p class="gmeta"><b>Как пойму:</b> ${esc(g.doneWhen)}</p>`:''}
      <div class="sec-head"><h3>Дела</h3><span class="count">${d} из ${goalSteps(g).length}</span></div>
      ${ts.some(counted)?`<progress class="goal-meter" max="1" value="${goalProg(g)}" aria-label="Прогресс цели"></progress>`:''}
      ${goalDist?`<p class="gmeta">Куда перенести каждое дело? Перенесённое уходит из цели.</p><ul class="lgroup">${ts.filter(x=>!x.done).map(distRow).join('')}</ul><button class="secondary" type="button" data-g="distno">Готово</button>`:`<ul class="lgroup">${ts.map(taskRowG).join('')}</ul>`}
      ${goalDist?'':goalPick?`<div class="gpick"><p class="gmeta">Какие дела добавить в цель?</p><ul class="lgroup">${pickable.map(x=>`<li><button class="pick" type="button" data-g="${x.repeat?'linkRepeat':'pick'}" data-v="${x.id}" aria-pressed="${goalPick.includes(x.id)}"><span class="box">${ic('i-check')}</span><span>${esc(x.title)}</span><span class="src">${x.repeat?repeatLabel(x):esc(listName(x.list))}</span></button></li>`).join('')}</ul>
        ${goalPick.some(v=>!S.tasks.find(y=>y.id===v)?.due)?'<label class="gdue"><span>Срок для дел без даты</span><input type="date" id="pickDue" required></label>':''}
        <div class="actions"><button class="primary" type="button" data-g="pickdone"  ${goalPick.length?'':'disabled'}>Добавить${goalPick.length?' · '+goalPick.length:''}</button><button class="secondary" type="button" data-g="pickno">Отмена</button></div></div>`
       :`<form id="gAdd"><div class="inline"><input id="gAddIn" placeholder="Новое дело для цели" aria-label="Новое дело цели" autocomplete="off"><button type="submit">Добавить</button></div>
        <label class="gdue">${ic('i-flag','mi')}<span>Срок дела</span><input type="date" id="gAddDue" aria-label="Срок нового дела" required></label>
        <small class="gmeta" id="gDueHelp" role="status">Для дела в цели нужен срок.</small>
        <button class="secondary" type="button" data-g="newRepeat">Добавить повторяющееся дело</button></form>
      <div class="glinks">${pickable.length?'<button class="link" type="button" data-g="pickstart">+ Взять дела из списков</button>':''}${ts.some(x=>!x.done)?'<button class="link" type="button" data-g="dist">Разложить дела по спискам</button>':''}</div>`}
      ${sill}
      ${st===4?'<button class="primary" type="button" data-g="harvest">'+(FRUITS.includes(g.plant)?'Собрать урожай':'Зажечь звезду')+'</button>':'<button class="secondary" type="button" data-g="talk">Поговорить о цели</button><div class="glinks"><button class="link" type="button" data-g="paste">Вставить план</button></div>'}
      ${g.plant&&!goalUnpot?'<button class="link" type="button" data-g="unpotask" style="align-self:flex-start">Убрать с подоконника</button>':''}
      ${goalDel===g.id?`<div class="empty" style="text-align:left;align-items:flex-start">Удалить цель? Её дела останутся в списках.<div class="actions"><button class="secondary" type="button" data-g="del">Да, удалить</button><button class="secondary" type="button" data-g="keep">Оставить</button></div></div>`:'<button class="danger" type="button" data-g="askdel" style="align-self:flex-start">Удалить цель</button>'}
    </div>`;
    sheetShow($('goalSheet'));document.body.style.overflow='hidden';
    if($('gAdd')){
      $('gAddDue').oninvalid=()=>{$('gDueHelp').textContent='Укажи, к какой дате выполнить дело.'};
      $('gAdd').onsubmit=e=>{
        e.preventDefault();const title=$('gAddIn').value.trim(),due=$('gAddDue').value;
        if(!title||!due)return $(!title?'gAddIn':'gAddDue').focus();
        S.tasks.push({...newTask(title),goal:g.id,due,goalDueRequired:true});
        save();openGoal(id);render();setTimeout(()=>$('gAddIn')?.focus(),30)
      };
    }
    $('goalSheet').querySelectorAll('select[data-dist]').forEach(sel=>sel.onchange=()=>{const y=S.tasks.find(z=>z.id===sel.dataset.dist);if(!y||!sel.value)return;y.list=sel.value;delete y.goal;save();openGoal(id);render()});
    $('gDue').onchange=e=>{if(e.target.value){g.due=e.target.value;save();openGoal(id);render()}};
  }
  function closeGoal(){sheetHide($('goalSheet'));document.body.style.overflow='';openGoalId=null;goalDel=null;goalPick=null;goalSeed=false;goalSwap=false;goalDist=false;goalUnpot=false}
  function dropGoal(g){S.tasks.forEach(x=>{if(x.goal===g.id){
    // Removing the pot must not restart a completed series.
    if(finished(x))x.repeat=false;
    delete x.goal;if(x.list==='goals')x.list='inbox'
  }});S.goals=S.goals.filter(x=>x!==g)}
  $('goalSheet').addEventListener('click',e=>{
    if(e.target===$('goalSheet'))return closeGoal();
    if(e.target.closest('[data-g="close"]'))return closeGoal(); // v46: a way out on iPhone — the strip above the sheet hid under the clock
    const b=e.target.closest('[data-g]');if(!b||b.tagName==='LABEL')return;const g=S.goals.find(x=>x.id===openGoalId);if(!g)return;const a=b.dataset.g,x=S.tasks.find(y=>y.id===b.dataset.v);
    if(a==='done'&&x){toggleDone(x,null);return openGoal(g.id)}
    else if(a==='newRepeat'||(a==='linkRepeat'&&x?.repeat&&!x.goal)||((a==='edit'||a==='due')&&x)){
      const scroll=$('goalSheet').querySelector('.sheet').scrollTop;
      const draft=$('gAdd')?{title:$('gAddIn').value,due:$('gAddDue').value}:null;
      closeGoal();
      if(a==='newRepeat')openEditor(null,{title:draft?.title||'',due:draft?.due||null,goal:g.id,list:'goals',repeat:true});
      else openEditor(x.id);
      E.backToGoal={id:g.id,scroll,draft};
      if(a==='newRepeat')E.fromGoal=true;
      if(a==='linkRepeat'){E.linkFromPicker=true;E.pendingGoal=g.id}
      if(a==='due')E.pop='due';
      drawEditor();
      return;
    }
    else if(a==='today'&&x){stepToToday(g,x);sayOverride=closed()?'Добавила это дело на завтра.':'Добавила это дело на сегодня.'}
    else if(a==='pickstart')goalPick=[];else if(a==='pickno')goalPick=null;
    else if(a==='pick'){const v=b.dataset.v;goalPick=goalPick.includes(v)?goalPick.filter(y=>y!==v):goalPick.concat(v)}
    else if(a==='pickdone'){
      const picked=S.tasks.filter(y=>goalPick.includes(y.id)&&!y.goal&&!y.repeat&&!y.done);
      const due=$('pickDue');
      if(picked.some(y=>!y.due)&&!due?.value){due?.reportValidity();return}
      picked.forEach(y=>{y.goal=g.id;y.goalDueRequired=true;if(!y.due)y.due=due.value});goalPick=null
    }
    else if(a==='dist')goalDist=true;else if(a==='distno')goalDist=false;
    else if(a==='swapstart')goalSwap=true;else if(a==='swapno')goalSwap=false;
    else if(a==='swap'){const was=S.goals.find(y=>y.id===b.dataset.v);if(seedKinds().length>1){goalSwap=b.dataset.v;goalSeed=true}
      else if(plantGoal(g,null,b.dataset.v)){closeGoal();sayOverride=`Посадила «${short(g.title,20)}» вместо «${short(was.title,16)}».`;save();render();return showPane(1,true)}}
    else if(a==='unpotask')goalUnpot=true;else if(a==='unpotno')goalUnpot=false;
    else if(a==='unpot'){unpot(g);closeGoal();sayOverride=`Убрала «${short(g.title,24)}» с подоконника. Цель осталась в списке целей.`;save();render();return}
    else if(a==='plant'){if(seedKinds().length>1)goalSeed=true;else if(plantGoal(g)){closeGoal();sayOverride=`Посадила! ${PLANTS[g.plant]} «${short(g.title,24)}» на подоконнике.`;save();render();return showPane(1,true)}}
    else if(a==='seed'){const swId=typeof goalSwap==='string'?goalSwap:null,was=swId&&S.goals.find(z=>z.id===swId);if(plantGoal(g,b.dataset.v,swId)){closeGoal();sayOverride=was?`Посадила ${PLANTS[g.plant].toLowerCase()} «${short(g.title,20)}» вместо «${short(was.title,16)}».`:`Посадила! ${PLANTS[g.plant]} «${short(g.title,24)}» на подоконнике.`;save();render();return showPane(1,true)}}
    else if(a==='shop'){closeGoal();marsSay='Семечко для цели? Прошу, выбирайте, сударыня.';return go('shop')}
    else if(a==='harvest'&&goalDone(g)){closeGoal();return openTalk('harvest',g)}
    else if(a==='talk'){closeGoal();return openTalk('goalcheck',g)}
    else if(a==='coach'){return coachGo(g.id)}
    else if(a==='paste'){closeGoal();planDraft=null;return openPlanSheet()}
    else if(a==='askdel')goalDel=g.id;else if(a==='keep')goalDel=null;
    else if(a==='del'){dropGoal(g);closeGoal();sayOverride='Убрала цель. Её дела остались в списках.';save();return render()}
    save();openGoal(g.id);render();
  });
