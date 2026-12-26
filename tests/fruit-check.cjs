const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const key='sova-sofia-v1',data=new Map();
const localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
function run(dir,test){
 const code=dir==='preview'?fs.readFileSync('Sova-v61-preview.html','utf8').split('<script>').pop().split('</script>')[0]:fs.readFileSync(dir+'/app.js','utf8');
 new vm.Script(code);
 const els={};
 function el(){const q={};return new Proxy({dataset:{},style:{setProperty(){}},children:[],classList:{add(){},remove(){},toggle(){},contains(){return false}},querySelectorAll:()=>[],querySelector:k=>q[k]||(q[k]=el()),open:false,disabled:false,lastElementChild:null,hidden:true,textContent:'',value:'',innerHTML:'',getBoundingClientRect:()=>({width:390,height:600}),scrollTop:0,clientWidth:390,offsetWidth:390},{get:(t,k)=>k in t?t[k]:()=>{}})}
 const document=Object.assign(el(),{documentElement:el(),body:el(),createElement:el,getElementById:k=>els[k]||(els[k]=el())});
 const ctx={MutationObserver:class{observe(){}},ResizeObserver:class{observe(){}},clearTimeout(){},clearInterval(){},cancelAnimationFrame(){},document,localStorage,console,assert,location:{protocol:'file:',search:'',hash:'',hostname:'localhost'},navigator:{userAgent:'Test'},matchMedia:()=>({matches:false,addEventListener(){}}),setTimeout(){},setInterval(){},requestAnimationFrame(){},getComputedStyle:()=>({getPropertyValue:()=>''}),addEventListener(){},innerWidth:390,innerHeight:844,scrollY:0,scrollTo(){},URLSearchParams,performance:{now:()=>1}};
 ctx.window=ctx;
 vm.runInNewContext(code.slice(0,code.lastIndexOf('})();'))+'\n'+test+'\n})();',ctx,{timeout:4000});
}
run('old',`
 S.toured=S.onboarded=true; S.owlName='Филя'; S.feathers=45; S.pantry.seed_mango=2;
 S.lists=[{id:'L',name:'Дом'}]; S.tasks=[{id:'a',goal:'g',title:'Пример',done:true,list:'L',steps:[]}];
 S.goals=[{id:'g',title:'Тест',plant:'mango',due:today(),created:now()}]; S.diary=[{text:'Тестовая запись'}];
 assert.equal(stageOf(S.goals[0]),4);assert.ok(save()); assert.equal(bkParse(backupText()).data.tasks.length,1);
 console.log('v60 boot, state, ripe goal, backup OK');
`);
run('dist/sofia',`
 assert.equal(bkPrev().data.goals[0].plant,'mango');
 assert.equal(S.diary[0].text,'Тестовая запись');assert.equal(S.tasks.length,1);assert.equal(S.lists[0].name,'Дом');
 assert.equal(S.pantry.seed_mango,2);assert.equal(S.feathers,45);
 const g=S.goals[0];showPane(1);openGoal(g.id);
 assert.ok($('goalSheet').innerHTML.includes('Собрать урожай')||$('goalBody').innerHTML.includes('Собрать урожай'));
 closeGoal();openTalk('harvest',g);fruitPrompt(g);
 assert.equal(fruitCount('mango'),0); assert.ok(!g.doneAt);
 closeTalk(false);assert.equal(fruitCount('mango'),0);assert.ok(!g.doneAt);
 openTalk('harvest',g);fruitPrompt(g);
 const tap=box().querySelector('[data-pick]').onclick;
 tap();tap();
 assert.equal(S.feathers,70);assert.ok(g.doneAt);assert.equal(S.wins.length,1);assert.equal(fruitCount('mango'),1);
 assert.ok($('winStars').innerHTML.includes('goal-star'));assert.ok(!$('fruitShelf').hidden);
 assert.ok($('basketRows').innerHTML.includes('Манго × 1'));assert.ok(!$('marketRows').innerHTML.includes('Лимон'));
 assert.ok(!pickFruit(g));
 const h=S.hunger,refs=new Set();
 assert.ok($('fruitDialog').innerHTML.includes('fruit-sun'));assert.ok(!$('basketRows').innerHTML.includes('button'));
 for(let i=0;i<4;i++){openCare(true);assert.ok($('careFeed').innerHTML.includes('Предложить сове'));offerFruit('mango');refs.add($('say').textContent);assert.ok($('care').hidden)}
 assert.equal(refs.size,4);assert.equal(S.hunger,h);assert.equal(fruitCount('mango'),1);
 assert.equal(bkParse(backupText()).data.pantry.fruit_mango,1);assert.equal(S.pantry.seed_mango,2);
 console.log('v60 → v61, cancel, pick, star, duplicate tap, responses, backup OK');
`);
run('dist/sofia',`
 showPane(1);
 const tmp=JSON.stringify(S);
 for(const k of FRUITS){
  S=JSON.parse(tmp);const n=fruitCount(k);
  S.goals[0].doneAt=null;S.goals[0].plant=k;renderWindow();
  assert.ok($('pots').innerHTML.includes('pickBranch'));
  collectBranch('g');collectBranch('g');assert.equal(fruitCount(k),n+1);
  assert.ok($('fruitDialog').innerHTML.includes(PLANTS[k]+' в корзинке'));
 }
 S=JSON.parse(tmp);save();console.log('direct branch harvest ×4 OK');
 assert.equal(fruitCount('mango'),1);assert.equal(S.feathers,70);
 showPane(2);
 const sell=(fruit,n)=>fruitAction({dataset:{act:'fruitSell',fruit,stock:n}});
 sell('mango',1);sell('mango',1);assert.equal(S.feathers,90);assert.equal(fruitCount('mango'),0);assert.ok($('fruitMarket').hidden);
 const original=localStorage.setItem;localStorage.setItem=()=>{throw Error('quota')};
 const g={id:'g2',title:'Проверка',plant:'lemon'};S.goals.push(g);S.tasks.push({id:'b',goal:'g2',done:true,title:'Дело',steps:[]});
 assert.ok(!pickFruit(g));assert.ok(!g.doneAt);assert.equal(S.feathers,90);assert.equal(fruitCount('lemon'),0);
 localStorage.setItem=original;
 for(const k of ['cactus','geranium','amaryllis',null]){g.plant=k;assert.ok(!pickFruit(g))}
 g.plant='lemon';S.tasks[1].done=false;assert.ok(!pickFruit(g));S.tasks[1].done=true;
 assert.equal(pickFruit(g),35);assert.equal(S.feathers,125);
 localStorage.setItem=()=>{throw Error('quota')};sell('lemon',1);assert.equal(S.feathers,125);assert.equal(fruitCount('lemon'),1);
 localStorage.setItem=original;sell('lemon',1);assert.equal(S.feathers,150);
 for(const k of FRUITS){S.pantry['fruit_'+k]=2;const before=S.feathers;sell(k,2);sell(k,2);assert.equal(S.feathers,before+(k==='lemon'?25:20));assert.equal(fruitCount(k),1)}
 assert.equal(S.wins.length,2);assert.equal(S.tasks.length,2);assert.equal(S.pantry.seed_mango,2);
 console.log('reload, all sale prices, stale clicks, non-fruit, failed save rollback OK');
`);
run('old',`assert.equal(S.pantry.fruit_mango,1);assert.equal(S.tasks.length,2);assert.equal(S.goals.length,2);assert.equal(S.diary[0].text,'Тестовая запись');console.log('rollback v60 OK')`);
const beforePreview=JSON.stringify([...data]);
run('preview',`assert.equal(document.getElementById('basketRows').innerHTML.includes('Мандарин'),true);assert.ok(document.getElementById('pots').innerHTML.includes('Прочитать книгу'));assert.ok(document.getElementById('pots').innerHTML.includes('pickBranch'));console.log('isolated preview OK')`);
assert.equal(JSON.stringify([...data]),beforePreview);
async function offline(){
 const events={},files=new Map(),origin='https://example.test';
 const self={addEventListener:(k,fn)=>events[k]=fn,skipWaiting(){},clients:{claim(){}}};
 const cache={addAll:async reqs=>{for(const r of reqs){const name=r.file==='./'?'index.html':r.file;files.set(name,fs.readFileSync('dist/sofia/'+name))}},match:async r=>files.get(typeof r==='string'?r:r.file)};
 const caches={open:async()=>cache,keys:async()=>[],delete:async()=>true};
 vm.runInNewContext(fs.readFileSync('dist/sofia/sw.js','utf8'),{self,caches,location:{origin},URL,Request:class{constructor(f){this.file=f}},fetch(){throw Error('offline')}});
 for(const type of ['install','activate'])await new Promise((waitUntil,reject)=>events[type]({waitUntil}));
 assert.equal(files.size,24);
 for(const file of files.keys()){
   const got=await new Promise(respondWith=>events.fetch({request:{method:'GET',mode:file==='index.html'?'navigate':'cors',file,url:origin+'/'+file},respondWith}));
   assert.ok(got.equals(files.get(file)));
 }
 console.log('simulated offline cache OK',files.size);
}
offline().catch(e=>{throw e});
