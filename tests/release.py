import os
import asyncio, json
from playwright.async_api import async_playwright
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.getenv('CHROME'))
        # 1) desktop: SW, offline, backup
        ctx = await b.new_context(viewport={'width':430,'height':932}, device_scale_factor=2, locale='ru-RU', accept_downloads=True)
        pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://127.0.0.1:8765/sofia/'); await pg.wait_for_timeout(2500)
        print('sw ready', await pg.evaluate("navigator.serviceWorker.ready.then(r=>!!r.active)"))
        print('cached', await pg.evaluate("caches.keys().then(async k=>[k, (await (await caches.open(k[0])).keys()).length])"))
        print('demo panel', await pg.evaluate("!!document.querySelector('.demo')"), 'install visible', await pg.evaluate("!document.getElementById('install').hidden"))
        # skip tour, add tasks quickly via state, go to lists
        await pg.evaluate("""(()=>{const s=JSON.parse(localStorage.getItem('sova-sofia-v1'));s.toured=true;s.onboarded=true;s.owlName='Филя';
          s.lists=[{id:'l1',name:'Дом'}];s.tasks=[1,2,3].map(i=>({id:'t'+i,title:'Дело '+i,list:'l1',due:null,reminder:null,steps:[],done:false}));
          s.since=Date.now()-20*864e5;localStorage.setItem('sova-sofia-v1',JSON.stringify(s))})()""")
        await pg.reload(); await pg.wait_for_timeout(1500)
        await pg.click('.dk[data-view="lists"]'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/s-lists.png')
        print('peek', await pg.evaluate("document.getElementById('peek').className+' | '+document.getElementById('peekTxt').textContent"))
        await pg.click('[data-act="backupSave"]'); await pg.wait_for_timeout(300)
        print('save ask', await pg.text_content('#peekTxt'), await pg.evaluate("[...document.querySelectorAll('#peekActs button')].map(b=>b.textContent)"))
        async with pg.expect_download() as d:
            await pg.click('#peekActs button:nth-child(2)')
        dl = await d.value; path='/tmp/backup.json'; await dl.save_as(path); print('download', dl.suggested_filename)
        data=json.load(open(path)); print('backup ok', data['app'], len(data['data']['tasks']))
        assert len(data['data']['tasks'])==3
        await pg.wait_for_timeout(500); print('note', await pg.text_content('#backupNote'))
        # restore: change state then restore
        await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('sova-sofia-v1'));s.tasks=[];localStorage.setItem('sova-sofia-v1',JSON.stringify(s))})()")
        await pg.click('[data-act="backupLoad"]'); await pg.wait_for_timeout(300)
        print('load ask', await pg.text_content('#peekTxt'), await pg.evaluate("[...document.querySelectorAll('#peekActs button')].map(b=>b.textContent)"))
        async with pg.expect_file_chooser() as fc:
            await pg.click('#peekActs button:nth-child(2)')
        await (await fc.value).set_files(path); await pg.wait_for_timeout(800)
        print('restore ask', await pg.text_content('#peekTxt'))
        await pg.click('#peekActs .pk-main'); await pg.wait_for_timeout(1500)
        print('restored tasks', await pg.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1')).tasks.length"))
        assert await pg.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1')).tasks.length===3")
        # notes: copy as text, wipe, paste back
        await ctx.grant_permissions(['clipboard-read','clipboard-write'], origin='http://127.0.0.1:8765')
        await pg.click('.dk[data-view="lists"]'); await pg.wait_for_timeout(800)
        await pg.click('[data-act="backupSave"]'); await pg.wait_for_timeout(300); await pg.click('#peekActs .pk-main'); await pg.wait_for_timeout(600)
        clip = await pg.evaluate("navigator.clipboard.readText()")
        print('notes copy', clip.split('\n')[0], '| mark', 'СОВА-КОПИЯ' in clip, '| say', await pg.text_content('#peekTxt'))
        assert 'СОВА-КОПИЯ' in clip
        await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('sova-sofia-v1'));s.tasks=[];localStorage.setItem('sova-sofia-v1',JSON.stringify(s))})()")
        await pg.click('[data-act="backupLoad"]'); await pg.wait_for_timeout(300); await pg.click('#peekActs .pk-main'); await pg.wait_for_timeout(800)
        await pg.screenshot(path='/tmp/s-paste.png')
        print('pasted', len(await pg.input_value('#bkIn')))
        await pg.fill('#bkIn', 'какой-то текст'); await pg.click('[data-b="read"]'); await pg.wait_for_timeout(200)
        print('bad text error shown', await pg.evaluate("!document.getElementById('bkErr').hidden"))
        await pg.fill('#bkIn', '«Заметка» '+clip+' конец'); await pg.click('[data-b="read"]'); await pg.wait_for_timeout(500)
        print('paste ask', await pg.text_content('#peekTxt'))
        await pg.click('#peekActs .pk-main'); await pg.wait_for_timeout(1500)
        print('restored from notes', await pg.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1')).tasks.length"))
        assert await pg.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1')).tasks.length===3")
        # copy before update: a new build id makes a snapshot of the old data
        await pg.evaluate("localStorage.setItem('sova-sofia-v1-build','old')")
        await pg.reload(); await pg.wait_for_timeout(1200)
        prev = await pg.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1-prev'))")
        print('prev', prev['why'], len(prev['data']['tasks']), 'build now', await pg.evaluate("localStorage.getItem('sova-sofia-v1-build')"))
        await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('sova-sofia-v1'));s.tasks=[];localStorage.setItem('sova-sofia-v1',JSON.stringify(s))})()")
        await pg.reload(); await pg.wait_for_timeout(1200)
        print('prev kept on same build', len((await pg.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1-prev'))"))['data']['tasks']))
        await pg.click('.dk[data-view="lists"]'); await pg.wait_for_timeout(800)
        await pg.click('[data-act="backupLoad"]'); await pg.wait_for_timeout(300)
        print('load acts', await pg.evaluate("[...document.querySelectorAll('#peekActs button')].map(b=>b.textContent)"))
        await pg.click('#peekActs button:nth-child(3)'); await pg.wait_for_timeout(300)
        print('prev ask', await pg.text_content('#peekTxt'))
        await pg.click('#peekActs .pk-main'); await pg.wait_for_timeout(1500)
        print('restored from prev', await pg.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1')).tasks.length"))
        assert await pg.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1')).tasks.length===3")
        # offline
        await ctx.set_offline(True); await pg.reload(); await pg.wait_for_timeout(1500)
        print('offline title', await pg.title(), 'scene', await pg.evaluate("!!document.getElementById('scene')"), 'font', await pg.evaluate("document.fonts.check('16px Nunito')"))
        print('errors', errs)
        assert not errs and await pg.locator('#scene').count() and await pg.evaluate("document.fonts.check('16px Nunito')")
        # 2) iPhone Safari: install gate
        c2 = await b.new_context(viewport={'width':430,'height':932}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='ru-RU')
        p2 = await c2.new_page(); await p2.goto('http://127.0.0.1:8765/sofia/'); await p2.wait_for_timeout(1500)
        p2.on('pageerror',lambda e:errs.append(str(e)))
        print('gate', await p2.evaluate("!document.getElementById('install').hidden"))
        assert await p2.is_visible('#install')
        await p2.screenshot(path='/tmp/s-gate.png')
        await p2.click('[data-skip]'); await p2.wait_for_timeout(300)
        print('gate after skip', await p2.evaluate("!document.getElementById('install').hidden"))
        assert not await p2.is_visible('#install')
        import shutil, subprocess, re
        from pathlib import Path
        folder=Path("dist/upgrade")
        folder.mkdir(exist_ok=True)
        subprocess.run(["tar","xf",os.environ.get("SOVA_OLD_TAR","/tmp/sova-old.tar"),"-C",str(folder)],check=True)
        subprocess.run([sys.executable,"tests/diary-date.py"],check=True,env={**os.environ,"OLD_BUILD":str(folder)})
        upgrade=await b.new_context(viewport={"width":390,"height":844},locale='ru-RU')
        page=await upgrade.new_page()
        page.on("pageerror",lambda e: errs.append(str(e)))
        page.set_default_timeout(12000)
        await page.goto("http://127.0.0.1:8765/upgrade/")
        await page.wait_for_function("!!navigator.serviceWorker.controller")
        await page.evaluate("""() => {
          const key='sova-sofia-v1',s=JSON.parse(localStorage.getItem(key)),now=Date.now();
          s.toured=s.onboarded=true;s.owlName='Филя';s.feathers=45;
          s.goals=[{plant:'mango',id:'g1',title:'Книга',due:new Date().toISOString().slice(0,10),created:now,planted:now}];
          s.tasks=[{id:'one',goal:'g1',title:'Глава',list:'inbox',steps:[],done:true,doneAt:now}];
          localStorage.setItem(key,JSON.stringify(s))
        }""")
        await page.reload()
        async def state():
            return await page.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1'))")
        assert (await state())['tasks'][0]['title']=='Глава'
        print("before upgrade",await page.evaluate("localStorage.getItem('sova-sofia-v1-build')"))
        await page.evaluate("window.oldController=navigator.serviceWorker.controller")
        shutil.copytree("dist/sofia",folder,dirs_exist_ok=True)
        cache=re.search("const CACHE='([^']+)'",(folder/'sw.js').read_text())[1]
        await page.evaluate("async()=>{await (await navigator.serviceWorker.ready).update()}")
        await page.wait_for_function("async name=>{const k=await caches.keys();return k.length===1&&k[0]===name}",arg=cache)
        await page.wait_for_function("navigator.serviceWorker.controller!==window.oldController")
        await upgrade.set_offline(True)
        await page.reload()
        await page.wait_for_selector('#releaseNews[open]')
        version=re.search(r"const releaseVersion='([^']+)'",(folder/'app.js').read_text())[1]
        assert version in await page.inner_text('#releaseNews')
        for theme in ['light','dark']:
            await page.emulate_media(color_scheme=theme)
            await page.screenshot(path='/tmp/s-news-'+theme+'.png')
        await page.click('#newsOK')
        await page.reload()
        assert not await page.locator('#releaseNews').count()
        home=page.frame_locator('#homeRoom')
        await home.locator('#bird').wait_for()
        assert await page.is_visible('#homeRoom')
        assert await page.is_visible('.dk[data-view=lists]')
        assert not await home.locator('#roomExit').count()
        assert not await page.locator('[data-home]').count()
        assert await page.locator('#v-hall').is_hidden()
        await home.locator('#bird').wait_for()
        await page.click('.dk[data-view=calendar]')
        await page.click('#v-calendar [data-view=home]')
        await home.locator('#bird').wait_for()
        print('PASS offline default home without key, care, dock, calendar return')
        print("after upgrade",await page.evaluate("localStorage.getItem('sova-sofia-v1-build')"),await page.title(),errs)
        assert (await state())['owlName']=='Филя'
        assert await page.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1-prev')).data.tasks[0].title==='Глава'")
        await page.click('.rdot[data-pane="1"]')
        await page.wait_for_timeout(900)
        for theme in ['light','dark']:
            await page.emulate_media(color_scheme=theme)
            await home.locator('#collect').wait_for()
            await page.screenshot(path='/tmp/s-'+theme+'.png')
            assert await page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        await home.locator('#collect').click()
        await page.click('#fruitDialog button')
        assert (await state())['pantry']['fruit_mango']==1
        await page.click('[data-act="fruitShop"]')
        before=(await state())['feathers']
        await page.click('[data-act="fruitSell"][data-fruit="mango"]')
        await page.reload()
        result=await state()
        assert result['feathers']==before+20 and not result['pantry'].get('fruit_mango')
        assert result['goals'][0]['doneAt'] and result['tasks'][0]['title']=='Глава'
        await page.evaluate("""() => {
          const key='sova-sofia-v1',s=JSON.parse(localStorage.getItem(key));
          for(let i=0;i<8;i++)s.goals.push({...s.goals[0],id:'test'+i,title:'Пример '+i,doneAt:Date.now()-86400000*(i+1)});
          localStorage.setItem(key,JSON.stringify(s))
        }""")
        await page.reload()
        await page.click('.rdot[data-pane="1"]')
        await page.click('#chooseStars')
        checks=page.locator('.sky-list input')
        assert await checks.count()==9
        assert await checks.last.is_disabled()
        for theme in ['light','dark']:
            await page.emulate_media(color_scheme=theme)
            await page.screenshot(path='/tmp/s-stars-'+theme+'.png')
        await checks.first.uncheck()
        await checks.last.check()
        await page.click('#skySave')
        await page.reload()
        assert (await state())['sky'][-1]=='test7'
        assert await page.locator('#winStars .goal-star').count()==7
        await page.click('.rdot[data-pane="1"]')
        await page.click('#chooseStars')
        await page.click('#skyAuto')
        assert 'sky' not in await state()
        await page.click('.dk[data-view="lists"]')
        await page.click('#newsLink')
        await page.click('#newsOK')
        print('PASS v62 release notes, selection, restart, automatic mode, both themes')
        assert not errs,errs
        print("PASS",cache,"update, offline, harvest, sale, reopen")
        await page.evaluate("""()=>{
          const key='sova-sofia-v1',s=JSON.parse(localStorage.getItem(key));
          s.lib={key:1,norm:10,books:[{id:'one',title:'Пример',author:'А',kind:'paper',status:'reading',pos:3,pages:120}],shelves:2,log:{},logs:3,streak:0,free:true};
          localStorage.setItem(key,JSON.stringify(s))
        }""")
        await page.reload()
        room=page.frame_locator('#homeRoom')
        await room.locator('#bird').wait_for()
        assert await page.is_visible('#homeRoom')
        await page.screenshot(path='/tmp/s-home.png')
        shelf=room.locator('#shelf')
        area=await shelf.evaluate("el=>{const r=el.getBoundingClientRect(), left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);let best=0,bx,by;const prev=[];\nfor(let j=0,y=top+2;y<bottom;j++,y+=4){let a=0,diag=0;for(let i=0,x=left+2;x<right;i++,x+=4){const old=prev[i]||0;a=document.elementFromPoint(x,y)?.closest('#shelf')===el?1+Math.min(old,diag,a):0;prev[i]=a;diag=old;if(a>best){best=a;bx=x-2*(a-1);by=y-2*(a-1)}}}return {x:bx-r.left,y:by-r.top,size:best*4}}")
        print('Bookshelf touch square',area,flush=True)
        assert area['size']>=40,area
        await shelf.click(position={'x':area['x'],'y':area['y']})
        await room.locator('#readBook').click()
        await room.locator('#toggle').wait_for()
        await page.wait_for_timeout(8100)
        for theme in ['light','dark']:
            await page.emulate_media(color_scheme=theme)
            await page.screenshot(path='/tmp/s-room-'+theme+'.png')
            assert await room.locator('#woodStack > g').count()==3
            assert await room.locator('#chair').get_attribute('transform')
        # Timer controls and history in v62.6, not the retired room or page shortcut.
        assert await room.locator('#fireSound').get_attribute('aria-pressed')=='false'
        assert await page.locator('#readingFireSound').count()==0
        assert (await state())['lib']['readTime']['active']
        await room.locator('#toggle').click()
        assert await room.locator('#toggle').inner_text()=='Продолжить'
        await room.locator('#toggle').click()
        await room.locator('#reset').click()
        await room.locator('#finishedPos').wait_for()
        assert await room.locator('#finishedPos').input_value()=='3'
        await room.locator('#finishedPos').fill('7')
        await room.locator('#finishedSave').click()
        await room.locator('#progressAck').wait_for()
        result=await state()
        assert result['lib']['books'][0]['pos']==7
        assert result['lib']['readTime']['active'] is None
        assert len(result['lib']['readTime']['sessions'])==1
        assert result['lib']['readTime']['progress'][0]['delta']==4
        assert await room.locator('#details').inner_text() and 'Пример' in await room.locator('#details').inner_text()
        assert await page.is_hidden('#v-calendar') and await page.is_visible('#homeRoom')
        await room.locator('#readHistory').click()
        await room.locator('#histCalGrid').wait_for()
        assert '4 стр.' in await room.locator('#histDayDetail').inner_text()
        assert await room.locator('#histDayDetail .dayBook').count()==1
        await room.locator('#histBack').click()
        await room.locator('#fullLib').click()
        await room.locator('#fullShelfRows').wait_for()
        await room.locator('#fullRewards').click()
        await page.locator('#v-rewards').wait_for()
        await page.locator('#v-rewards [data-view=fullLibrary]').click()
        await room.locator('#fullBack').click()
        await room.locator('#library').press('Escape')
        await room.locator('#bird').wait_for()
        # Real offline MP3 range, optional media only after explicit action.
        media=await page.evaluate("""async()=>{const r=await fetch('Sova-kamin.mp3',{headers:{Range:'bytes=0-31'}});return [r.status,r.headers.get('Content-Range'),(await r.arrayBuffer()).byteLength]}""")
        assert media==[206,'bytes 0-31/1309940',32],media
        await shelf.click(position={'x':area['x'],'y':area['y']})
        await room.locator('#readBook').click()
        await room.locator('#clock').wait_for()
        await room.locator('#fireSound').click()
        await page.wait_for_function("document.querySelector('#readingFireSound')?.readyState>=2 && !document.querySelector('#readingFireSound').paused && document.querySelector('#readingFireSound').currentTime>.15")
        assert await page.evaluate("document.getElementById('readingFireSound').loop")
        await room.locator('#reset').click()
        await room.locator('#finishedSkip').click()
        assert await page.evaluate("document.getElementById('readingFireSound').paused")
        await room.locator('#dismiss').click()
        await page.click('.rdot[data-pane="1"]')
        await room.locator('#houseHit').click()
        await room.locator('#leave').click()
        await page.locator('.rdot[data-pane="0"]').click();await room.locator('#win').wait_for(state='hidden')
        assert not await room.locator('#roomExit').count()
        # The window hides at transition start, before the bird returns.
        # Require the completed, actually visible home scene, not an intermediate animation frame.
        await room.locator('#bird').wait_for(state='visible',timeout=4000)
        assert await room.locator('#bird').is_visible()
        assert await page.locator('.rdot[data-pane="0"]').get_attribute('aria-current')=='true'
        assert not await page.locator('#v-hall').count()
        await page.reload()
        assert (await state())['lib']['books'][0]['pos']==7
        assert len((await state())['lib']['readTime']['sessions'])==2
        assert not errs,errs
        print('PASS v62.6 timer, history, page progress, rewards, optional offline MP3, greenhouse and reload')
        # Upgrade a second, nonempty prior production library with real-shaped data,
        # not preview fixtures.  Existing achievements, balance and progress survive.
        oldLib=Path("dist/upgrade-lib")
        oldLib.mkdir(exist_ok=True)
        subprocess.run(["tar","xf",os.environ.get("SOVA_OLD_TAR","/tmp/sova-old.tar"),"-C",str(oldLib)],check=True)
        uc=await b.new_context(viewport={"width":390,"height":844},locale='ru-RU',timezone_id='Europe/Moscow',has_touch=True,is_mobile=True)
        u=await uc.new_page();u.on("pageerror",lambda e: errs.append(str(e)))
        await u.goto("http://127.0.0.1:8765/upgrade-lib/")
        await u.wait_for_function("!!navigator.serviceWorker.controller")
        await u.evaluate("""()=>{
          const k='sova-sofia-v1',s=JSON.parse(localStorage[k]),d=s.day;
          Object.assign(s,{toured:true,onboarded:true,owlName:'Сохранить',feathers:93,medals:{tasks:[1,5,10],read:[1,5]},lightsOff:true,
            lib:{key:17,norm:10,books:[{id:'keep-paper',title:'Сохранённая книга',kind:'paper',status:'reading',pos:37,pages:240,author:'Автор',notes:'Заметка'},{id:'keep-digital',title:'Электронная',kind:'ebook',status:'want',pos:0,pages:200}],shelves:3,log:{[d]:9},logs:3,streak:5,fireDay:d,free:false,readTime:{v:1,sessions:[{id:'keep-timer',bookId:'keep-paper',title:'Сохранённая книга',spans:[{from:Date.now()-120000,to:Date.now()-60000}]}],active:null,manual:[{id:'keep-manual',bookId:'keep-paper',title:'Сохранённая книга',day:d,minutes:17}],undated:[{bookId:'keep-paper',title:'Сохранённая книга',minutes:325}],progress:[{id:'keep-progress',bookId:'keep-paper',title:'Сохранённая книга',day:d,unit:'pages',delta:5}]}},decor:{yarn:true},xmas:{mode:'blink',orn:['orn_star','gar_warm'],hide:[]}});
          localStorage[k]=JSON.stringify(s);localStorage[k+'-news']='v62.10';
        }""")
        await u.reload()
        await u.locator('#homeRoom').wait_for()
        before=await u.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1'))")
        assert before['lib']['books'][0]['pos']==37 and before['lib']['books'][1]['id']=='keep-digital'
        assert len(before['lib']['readTime']['sessions'])==1 and before['lib']['readTime']['manual'][0]['minutes']==17
        await u.evaluate("window.oldController=navigator.serviceWorker.controller")
        shutil.copytree("dist/sofia",oldLib,dirs_exist_ok=True)
        await u.evaluate("async()=>{await (await navigator.serviceWorker.ready).update()}")
        await u.wait_for_function("navigator.serviceWorker.controller!==window.oldController")
        await uc.set_offline(True)
        await u.reload()
        await u.locator('#releaseNews').wait_for()
        news=(await u.locator('#releaseNews').inner_text()).lower();assert 'v62.16' in news and 'прошедший день' in news
        await u.locator('#newsOK').click()
        after=await u.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1'))")
        prev=await u.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1-prev')).data")
        for key in ['lib','medals','feathers','lightsOff','xmas','owlName','decor']:
            assert after[key]==before[key],key
            assert prev[key]==before[key],key
        assert after['lib']['readTime']==before['lib']['readTime'] and after['decor']['yarn']
        ur=u.frame_locator('#homeRoom')
        await ur.locator('[data-room-row="0"] .fixedSpine:nth-of-type(4)').tap()
        await ur.locator('#readHistory').tap()
        assert 'Сохранённая книга' in await ur.locator('#histDayDetail').inner_text() and '5 стр.' in await ur.locator('#histDayDetail').inner_text()
        await ur.locator('#histBack').tap();await ur.locator('#readBook').tap()
        await ur.locator('#clock').wait_for()
        assert await ur.locator('#fireSound').get_attribute('aria-pressed')=='false'
        assert await u.locator('#readingFireSound').count()==0
        await u.reload();await ur.locator('#clock').wait_for()
        assert await ur.locator('#fireSound').get_attribute('aria-pressed')=='false'
        await ur.locator('#reset').tap();await ur.locator('#finishedSkip').tap()
        end=await u.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1'))")
        assert end['lib']['books']==before['lib']['books'] and end['medals']==before['medals'] and end['feathers']==before['feathers']
        assert len(end['lib']['readTime']['sessions'])==2 and end['lib']['readTime']['sessions'][0]==before['lib']['readTime']['sessions'][0] and end['lib']['readTime']['manual']==before['lib']['readTime']['manual'] and end['lib']['readTime']['undated']==before['lib']['readTime']['undated'] and end['lib']['readTime']['progress']==before['lib']['readTime']['progress'] and end['lib']['readTime']['active'] is None
        assert not errs,errs
        print('PASS prior production library, reading history, achievements, balance, yarn, ornaments and pre-upgrade backup survive offline update')
        await uc.close()
        await b.close()
if __name__=='__main__':
    import sys,subprocess
    subprocess.run([sys.executable,'tests/skip-date.py'], check=True, env={**os.environ,'TEST_URL':'http://127.0.0.1:8765/sofia/'})
    subprocess.run([sys.executable,'tests/nav-clean.py'], check=True, env={**os.environ,'TEST_URL':'http://127.0.0.1:8765/sofia/'})
    asyncio.run(main())


if os.path.exists('candidate.sha') and open('candidate.sha').read().strip()=='6fd23906cc4635ba0ee155098d5e2a1bed2d2c62':
    import subprocess,sys
    subprocess.run([sys.executable,'tests/compare62.py'],check=True)

# Mobile touch and care regression, against the same candidate and HTTP server.
import subprocess, sys
subprocess.run([sys.executable,'tests/home-care.py'],check=True,
               env={**os.environ,'TEST_URL':'http://127.0.0.1:8765/sofia/'})

subprocess.run([sys.executable,'tests/room-moods.py'],check=True)

subprocess.run([sys.executable,'tests/fire-bridge.py'],check=True)

subprocess.run([sys.executable,'tests/preview6.py'],check=True)

subprocess.run([sys.executable,'tests/evening-preview6.py'],check=True)

subprocess.run([sys.executable,'tests/yarn-scenes.py'],check=True)

subprocess.run([sys.executable,'tests/recurrence.py'],check=True)

for test in ['ui-layout.py','jar-ui.py']:
    subprocess.run([sys.executable,'tests/'+test],check=True,
        env={**os.environ,'TEST_URL':'http://127.0.0.1:8765/sofia/','EVIDENCE':'/tmp'})

subprocess.run([sys.executable,'tests/test-emotions.py','dist/sofia','/tmp/sova-emotions-evidence'],check=True)

subprocess.run([sys.executable,'tests/paper-v62.12.py'], check=True, env={**os.environ,'TEST_URL':'http://127.0.0.1:8765/sofia/'})

subprocess.run([sys.executable,'tests/modern-owl.py'], check=True, env={**os.environ,'TEST_URL':'http://127.0.0.1:8765/sofia/'})
