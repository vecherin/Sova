const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const harness=fs.readFileSync('tests/fruit-check.cjs','utf8').split("run('old',")[0];
const run=new Function("require",harness+"\nreturn run;")(require);
run('baseline',`
 S.toured=S.onboarded=true; S.owlName='Филя';
 S.goals=Array.from({length:10},(_,i)=>({id:'s'+i,title:'Цель '+i,doneAt:now()-i*86400000,created:now()-11*86400000,plant:'mango'}));
 S.diary=[{text:'Тест'}];assert.ok(save());
`);
run('dist/sofia',`
 assert.equal(bkPrev().data.goals.length,10);
 assert.equal(S.diary[0].text,'Тест');
 assert.equal(skyGoals().length,7);assert.equal(skyGoals()[0].id,'s0');
 assert.equal(typeof $('newsOK').onclick,'function');
 $('newsOK').onclick();assert.equal(localStorage.getItem(seenVersion),releaseVersion);
 assert.ok(saveSky(['s9','s4']));assert.deepEqual([...skyGoals()].map(g=>g.id).join(','),'s9,s4');
 assert.equal(bkParse(backupText()).data.sky.join(','),'s9,s4');
 const write=localStorage.setItem;localStorage.setItem=()=>{throw Error('quota')};
 assert.equal(saveSky([]),false);assert.equal(S.sky.length,2);localStorage.setItem=write;
 for(const [key,lines] of Object.entries(words)){
   assert.ok(lines.every(t=>t.length<=60));
   let last;for(let i=0;i<20;i++){const seen=new Set();for(const line of lines){const t=talkLine(key);assert.notEqual(t,last);last=t;seen.add(t)}assert.equal(seen.size,lines.length)}
 }
 console.log('v62: previous copy, diary, seven stars, selection, backup, failed save and eight banks OK');
`);
run('dist/sofia',`
 assert.equal(S.sky.join(','),'s9,s4');assert.equal(S.goals.length,10);
 assert.ok(saveSky([]));assert.equal(skyGoals().length,0);
 assert.ok(saveSky(null));assert.equal(skyGoals().length,7);
 console.log('reload, hide all, automatic selection OK');
`);
run('baseline',`
 assert.equal(S.goals.length,10);assert.equal(S.diary[0].text,'Тест');console.log('rollback v61 OK')
`);
