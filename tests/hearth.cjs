const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const run=new Function('require',fs.readFileSync('tests/fruit-check.cjs','utf8').split("run('old',")[0]+'\nreturn run;')(require);
const read=d=>fs.readFileSync(d+'/index.html','utf8');
const candidate=read('dist/sofia');
const ids=s=>new Set([...s.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
const old=ids(read('baseline')),newIds=ids(candidate);
assert.deepEqual([...old].filter(x=>!newIds.has(x)),[]);
const scene=candidate.split('<template id="hearthTemplate">')[1].split('</template>')[0].replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const sceneIds=ids(scene);
for(const [,script] of scene.matchAll(/<script>([\s\S]*?)<\/script>/g)){
 new vm.Script(script);
 assert.deepEqual([...script.matchAll(/\$\('([\w-]+)'\)/g)].map(m=>m[1]).filter(x=>!sceneIds.has(x)),[]);
}
console.log(old.size,'existing ids present. Scene scripts and literal references OK');
run('baseline',`
 S.toured=S.onboarded=true; S.owlName='Филя';
 S.lib={key:1,norm:10,books:[{id:'one',title:'Пример',author:'А',kind:'paper',status:'want',pos:0,pages:120,notes:[{text:'Цитата'}]},{id:'two',title:'Пример 2',kind:'ebook',status:'reading',pos:25}],shelves:2,log:{},logs:3,streak:0,free:true};
 S.tasks=[{id:'a',goal:'g',title:'Пример',done:true,list:'inbox',steps:[]}];
 S.goals=[{id:'g',title:'Тест',plant:'mango',due:today(),created:now()}];assert.ok(save());
`);
run('dist/sofia',`
 const d=$('hearthDialog');d.showModal=()=>d.open=true;d.close=()=>d.open=false;
 assert.equal($('homeRoom').hidden,false);assert.ok(window.SovaHome.inline);openHearth();assert.ok(d.open);const r=window.SovaRoom;
 assert.equal(r.logs,3);assert.equal(r.books[1].digital,true);assert.equal(r.plants[0].ready,true);
 const write=localStorage.setItem;localStorage.setItem=()=>{throw Error('quota')};
 assert.equal(r.begin(0),false);assert.equal(S.lib.books[0].status,'want');localStorage.setItem=write;
 assert.ok(r.begin(0));assert.equal(S.lib.books[0].status,'reading');
 r.action('log',0);assert.equal(view,'library');assert.ok($('libSheet').innerHTML.includes('logIn'));
 $('logIn').value='13';libEl.querySelector('form').dataset.id='one';libSheetSubmit('log');assert.equal(S.lib.books[0].pos,13);
 openHearth('two');assert.equal(window.SovaRoom.initial,1);window.SovaRoom.action('log',1);
 $('logIn').value='33';libEl.querySelector('form').dataset.id='two';libSheetSubmit('log');assert.equal(S.lib.books[1].pos,33);
 openHearth();window.SovaRoom.action('harvest',0);window.SovaRoom.action('harvest',0);assert.equal(fruitCount('mango'),1);
 openHearth();assert.equal(window.SovaRoom.archive.length,1);assert.equal(window.SovaRoom.plants.length,0);
 console.log('Room bridge: harvest, archive, book, quota rollback and progress OK');
`);
run('baseline',`
 assert.equal(S.lib.books[0].notes[0].text,'Цитата');assert.equal(S.lib.books[1].pos,33);assert.equal(fruitCount('mango'),1);
 console.log('v61 rollback: notes, fruit and ebook OK')
`);
const controls=s=>new Set([...s.matchAll(/data-act="([^"]+)"/g)].map(m=>m[1]));
assert.deepEqual([...controls(read('baseline'))].filter(x=>!controls(candidate).has(x)),[]);
assert.equal(scene.match(/ id="back"/g).length,1);
const nodes={},element=()=>({dataset:{},children:[],style:{setProperty(){}},firstElementChild:{setAttribute(){}},firstChild:{},lastChild:{},content:{cloneNode(){}},clientWidth:390,clientHeight:700,scrollTop:0,
 classList:{toggle(){},add(){},remove(){},contains(){return false}},setAttribute(k,v){this[k]=v},before(){},after(){},append(){},focus(){},click(){this.onclick()},addEventListener(){},showModal(){this.open=true},close(){this.open=false},replaceChildren(){},insertAdjacentHTML(){},getBoundingClientRect(){return {top:0}},querySelector:element,querySelectorAll:()=>[element(),element()],getElementById:k=>nodes[k]??=element(),attachShadow(){return {...element(),host:{...element(),scrollTo(){}}}}});
let t=100;
const ctx={document:{...element(),createElement:element},performance:{now:()=>t},matchMedia:()=>({matches:false,addEventListener(){}}),setInterval(){},requestAnimationFrame(){},ResizeObserver:class{observe(){}},parent:{SovaRoom:{begin:()=>true,books:[{id:0,state:1,name:'Книга',total:123,page:1}],initial:0,archive:[{k:1,title:'Цель',steps:[]}],basket:[1,0,0,0],plants:[{ready:true,k:0,title:'Лимон'}],logs:3,fire:'lit'}}};
ctx.frameElement={id:'hearthFrame'};ctx.window=ctx;vm.createContext(ctx);
for(const [,script] of scene.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(script,ctx);
for(let f=0;f<600;f++){
 t+=20;vm.runInContext('frame()',ctx);
 assert.equal(nodes.chair.transform,nodes.rockOwl.transform);
 assert.ok(!nodes.chair.transform.includes('NaN'));
}
assert.equal(vm.runInContext('book===1&&reading&&running',ctx),true);
nodes.libBtn.click();assert.ok(nodes.library.open);
console.log('600 frames simulated: shared rocking transform, open book, timer and shelf OK');
