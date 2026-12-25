import asyncio, json
from playwright.async_api import async_playwright
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=__import__('os').getenv('CHROME','/usr/bin/google-chrome'))
        # 1) desktop: SW, offline, backup
        ctx = await b.new_context(viewport={'width':430,'height':932}, device_scale_factor=2, locale='ru-RU', accept_downloads=True)
        pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/dist/sofia/'); await pg.wait_for_timeout(2500)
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
        # notes: copy as text, wipe, paste back
        await ctx.grant_permissions(['clipboard-read','clipboard-write'], origin='http://localhost:8765')
        await pg.click('.dk[data-view="lists"]'); await pg.wait_for_timeout(800)
        await pg.click('[data-act="backupSave"]'); await pg.wait_for_timeout(300); await pg.click('#peekActs .pk-main'); await pg.wait_for_timeout(600)
        clip = await pg.evaluate("navigator.clipboard.readText()")
        print('notes copy', clip.split('\n')[0], '| mark', 'СОВА-КОПИЯ' in clip, '| say', await pg.text_content('#peekTxt'))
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
        # offline
        await ctx.set_offline(True); await pg.reload(); await pg.wait_for_timeout(1500)
        print('offline title', await pg.title(), 'scene', await pg.evaluate("!!document.getElementById('scene')"), 'font', await pg.evaluate("document.fonts.check('16px Nunito')"))
        print('errors', errs)
        # 2) iPhone Safari: install gate
        c2 = await b.new_context(viewport={'width':430,'height':932}, device_scale_factor=2, user_agent=UA, is_mobile=True, has_touch=True, locale='ru-RU')
        p2 = await c2.new_page(); await p2.goto('http://localhost:8765/dist/sofia/'); await p2.wait_for_timeout(1500)
        print('gate', await p2.evaluate("!document.getElementById('install').hidden"))
        await p2.screenshot(path='/tmp/s-gate.png')
        await p2.click('[data-skip]'); await p2.wait_for_timeout(300)
        print('gate after skip', await p2.evaluate("!document.getElementById('install').hidden"))
        await b.close()
asyncio.run(main())

