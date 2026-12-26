// Exercise the live SovaHome bridge, not the retired standalone modal.
// Real touch/animation/audio/offline coverage lives in release.py, room-moods.py,
// fire-bridge.py and paper-v62.12.py. This gate uses no user's storage.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const run=new Function('require',fs.readFileSync('tests/fruit-check.cjs','utf8').split("run('old',")[0].replace("ctx.window=ctx;","ctx.sessionStorage={};ctx.window=ctx;")+'\nreturn run;')(require);
const html=fs.readFileSync('dist/sofia/index.html','utf8'),js=fs.readFileSync('dist/sofia/app.js','utf8');
const scene=html.split('<template id="hearthTemplate">')[1].split('</template>')[0].replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
for(const [,script] of scene.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script);
assert.ok(!/id="(?:hearthDialog|hearthFrame|v-hall|v-library|hallSay|libScene)"/.test(html));
assert.ok(!js.includes('SovaRoom')&&!scene.includes('SovaRoom'));
assert.ok(!/hallScene|hallSay|libScene|libDots|libPager|renderLibrary\(/.test(js));
assert.ok(html.includes('id="homeRoom"')&&scene.includes('id="fireMenu"'));
run('dist/sofia',`
 S.toured=S.onboarded=true; S.owlName='Филя'; S.lib=null; render();
 assert.ok(window.SovaHome.active&&window.SovaHome.locked);
 window.SovaHome.action('fire');assert.equal(pane,2);assert.equal(S.lib,null);
 showPane(0);assert.ok(window.SovaHome.active);assert.equal($('homeRoom').hidden,false);
 S.lib={key:1,norm:10,books:[{id:'one',title:'Пример',author:'А',kind:'paper',status:'want',pos:0,pages:120,notes:[{text:'Цитата'}]},{id:'two',title:'Пример 2',kind:'ebook',status:'reading',pos:25}],shelves:2,log:{},logs:3,streak:0,free:true};
 S.tasks=[{id:'a',goal:'g',title:'Пример',done:true,list:'inbox',steps:[]}];
 S.goals=[{id:'g',title:'Тест',plant:'mango',due:today(),created:now()}];assert.ok(save());render();
 const r=window.SovaHome;assert.ok(r.active&&r.inline);assert.equal(r.logs,3);assert.equal(r.books[1].digital,true);assert.equal(r.plants[0].ready,true);
 let shown=0;r.showFireMenu=()=>shown++;r.action('fire');assert.equal(shown,1);assert.equal(S.lib.logs,3);assert.equal(S.lib.fireDay,undefined);
 S.lib.ready=today();const ready=S.lib.ready;
 const write=localStorage.setItem;localStorage.setItem=()=>{throw Error('quota')};
 assert.equal(r.throwFireLog(),false);assert.equal(S.lib.ready,ready);assert.equal(S.lib.logs,3);
 assert.equal(r.begin(0),false);assert.equal(S.lib.books[0].status,'want');localStorage.setItem=write;
 assert.ok(r.throwFireLog());assert.equal(S.lib.ready,null);assert.equal(S.lib.logs,3);assert.equal(S.lib.fireDay,today());assert.equal(window.SovaHome.throwFireLog(),false);
 assert.ok(r.begin(0));assert.equal(S.lib.books[0].status,'reading');
 assert.ok(r.clockEdit('start',0));assert.ok(r.clockState());assert.ok(r.clockEdit('pause',0));assert.ok(r.clockEdit('start',0));assert.ok(r.clockEdit('finish',0));assert.equal(r.clockState(),null);
 assert.ok(r.clockProgress(0,13));assert.equal(S.lib.books[0].pos,13);
 assert.ok(r.clockProgress(1,33));assert.equal(S.lib.books[1].pos,33);
 r.action('harvest',0);r.action('harvest',0);assert.equal(fruitCount('mango'),1);
 showPane(0);render();assert.equal(window.SovaHome.archive.length,1);assert.equal(window.SovaHome.plants.length,0);
 const current=window.SovaHome;go('lists');assert.equal(current.active,false);assert.equal(current.clockEdit('start',0),false);go('home');assert.ok(window.SovaHome.active);
 assert.equal(S.lib.books[0].notes[0].text,'Цитата');assert.ok(save());
 console.log('SovaHome: locked fire to shop; read-only card; ready explicit model spend + quota rollback; timer/start/pause/finish; paper/e-book progress; fruit/duplicate/return OK');
`);
run('dist/sofia',`
 assert.equal(S.lib.books[0].notes[0].text,'Цитата');assert.equal(S.lib.books[1].pos,33);assert.equal(fruitCount('mango'),1);console.log('Reload: notes, fruit, ebook OK');
`);
