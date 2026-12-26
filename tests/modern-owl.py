"""Clean onboarding and real live-owl entrypoints; no user's profile involved."""
import os, datetime
from playwright.sync_api import sync_playwright, expect
URL=os.environ.get('TEST_URL','http://127.0.0.1:8765/sofia/')
with sync_playwright() as pw:
    for w,h in [(375,667),(390,844),(430,932)]:
        b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
        ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,locale='ru-RU',timezone_id='Europe/Moscow',color_scheme='dark' if w==390 else 'light',reduced_motion='reduce')
        p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000)
        p.clock.set_fixed_time(datetime.datetime(2026,12,25,10,0,tzinfo=datetime.timezone.utc));p.goto(URL)
        if p.locator('#install').is_visible():p.locator('[data-skip]').click()
        coach=p.locator('#coach');expect(coach).to_be_visible()
        assert p.locator('#owlSvg').count()==0
        assert p.locator('#paneOwl svg').count()==0 and p.locator('#paneOwl').count()==1
        room=p.frame_locator('#homeRoom');expect(room.locator('#bird')).to_be_visible()
        expect(p.locator('#homeWallet')).to_be_visible()
        expect(p.locator('#coachNameIn')).to_be_visible();p.locator('#coachNameIn').fill('Учебная сова')
        p.locator('#coachUi [type=submit][form=coachName]').click()
        for step in range(2,14):
            expect(p.locator('#coachStep')).to_have_text(f'{step} из 13')
            # The live room owns home steps; old pager remains only in the shop/window steps.
            if step not in (10,11):expect(room.locator('#bird')).to_be_visible()
            if step==10:expect(p.locator('#paneWin svg')).to_be_visible()
            if step==11:expect(p.locator('#paneShop svg')).to_be_visible()
            if step==8:p.locator('#coachLater').click()
            elif step==13:p.locator('#coachGo').click()
            else:p.locator('#coachNext').click()
        expect(coach).to_be_hidden();expect(room.locator('#bird')).to_be_visible()
        assert p.evaluate("()=>{const s=JSON.parse(localStorage['sova-sofia-v1']);return s.toured&&s.onboarded&&s.owlName==='Учебная сова'&&s.feathers>=12}")
        # Feed/care through the real iframe, not a removed DOM owl.
        room.locator('#bird').evaluate("el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true}))")
        expect(p.locator('#care')).to_be_visible();expect(p.locator('#hungerTag')).to_contain_text('Сытость')
        p.locator('#careDismiss').click();expect(p.locator('#care')).to_be_hidden()
        room.locator('#floorLantern').evaluate("el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true}))")
        assert p.locator('#say').inner_text().strip()
        p.reload();expect(room.locator('#bird')).to_be_visible();expect(coach).to_be_hidden()
        assert p.evaluate("JSON.parse(localStorage['sova-sofia-v1']).owlName==='Учебная сова'")
        assert not errors,errors
        print(f'PASS {w}x{h}: clean first run, all 13 coaching steps, modern room only, name and state retained, real owl care/lantern/reload',flush=True)
        ctx.close();b.close()
