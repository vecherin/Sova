"""Historical v62.4 test (use preview6.py and home-care.py for v62.5). Regression through a touch-capable browser at the real PWA entrypoint; only synthetic local data.
Usage: build.py sofia first. CHROME optional; BASELINE points to unpacked v62.2.
"""
import http.server,os,pathlib,threading,datetime
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
def main():
    directory=[str(ROOT/'dist/sofia')]
    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self,*a,**kw):super().__init__(*a,**kw,directory=directory[0])
        def end_headers(self):self.send_header('Cache-Control','no-store'); super().end_headers()
        def log_message(self,*a):pass
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        url='http://127.0.0.1:%s/'%server.server_port
        b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-dev-shm-usage'])
        fixture=lambda c:c.new_context(has_touch=True,is_mobile=True,viewport=dict(width=390,height=844),timezone_id='Europe/Moscow',locale='ru',service_workers='block',reduced_motion='reduce')
        ctx=fixture(b)
        page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        page.clock.set_fixed_time(datetime.datetime(2026,12,21,17,tzinfo=datetime.timezone.utc))
        directory[0]=os.environ.get('BASELINE',str(ROOT/'baseline'))
        read=lambda:page.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1'))")
        page.goto(url);page.wait_for_function('!!localStorage.getItem("sova-sofia-v1")')
        assert page.locator('#homeRoom').is_hidden()
        page.evaluate("""() => {let k='sova-sofia-v1',s=JSON.parse(localStorage.getItem(k));
          Object.assign(s,{owlName:'Филя — тест',toured:true,onboarded:true,hunger:35,feathers:77,lastFed:Date.now(),
            pantry:{bug:2,fruit_mango:1},tasks:[{id:'q',title:'Проверка',list:'inbox',steps:[],done:false}],diary:[{text:'Тестовая запись'}],
            lib:{key:1,norm:10,books:[{id:'a',title:'Тестовая книга',kind:'paper',status:'reading',pos:12,pages:120}],shelves:2,log:{},logs:3,streak:0,free:true}});
          localStorage.setItem(k,JSON.stringify(s));localStorage.setItem(k+'-news','v62.2');
        }""")
        before=read();directory[0]=str(ROOT/'dist/sofia');page.reload()
        if page.locator('#install').is_visible():page.locator('#install [data-skip]').click()
        page.locator('#newsOK').click(); assert 'v62.4' in page.locator('#newsLink').inner_text()
        assert page.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1-prev')).data")==before
        fields=['tasks','diary','pantry','hunger','feathers','owlName'];assert all(read()[k]==before[k] for k in fields)
        f=page.frame_locator('#homeRoom');f.locator('#bird').wait_for()
        assert page.locator('#homeLeaves').text_content()=='77'
        f.get_by_role('button',name='Сова: настроение, сытость и кормление').tap()
        assert page.locator('#homeCareLayer #care').is_visible()
        assert page.locator('#hungerTag').get_attribute('aria-label').startswith('Сытость:');assert page.locator('#moodName').text_content()
        page.get_by_role('button',name='Покормить',exact=True).tap();page.get_by_role('button',name='Дать: Жучок').tap()
        assert read()['hunger']==55 and read()['pantry']['bug']==1 and read()['feathers']==77 and read()['pantry']['fruit_mango']==1
        assert page.locator('#homeRoom').is_visible() and page.locator('#care').is_hidden()
        f.locator('#bird').tap();page.locator('#careDismiss').tap();assert page.locator('#care').is_hidden()
        state=read().get('lightsOff',False)
        # Tap a visible bulb, not a programmatically-dispatched event.
        def tap_bulb():
            f.locator('#strand ellipse').nth(4).tap()
        tap_bulb();assert read()['lightsOff']!=state and page.locator('#homeRoom').is_visible()
        tap_bulb();assert read()['lightsOff']==state and page.locator('#hearthLaunch').is_hidden()
        assert f.locator('#fir').is_visible()
        assert f.locator('#fir').bounding_box()['x']>f.locator('#chair').bounding_box()['x']
        cdp=ctx.new_cdp_session(page)
        def swipe(box,right):
            x0=box['x']+box['width']*(.28 if right else .72);dx=box['width']*(.42 if right else -.42);y=box['y']+box['height']*.56
            for i in range(9):
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart' if not i else 'touchMove','touchPoints':[{'x':x0+dx*i/8,'y':y}]});page.wait_for_timeout(16)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});page.wait_for_timeout(450)
        swipe(f.locator('#stage').bounding_box(),False);assert f.locator('#win').is_visible()
        swipe(f.locator('#stage').bounding_box(),True);assert f.locator('#win').is_hidden()
        f.locator('#hit').tap();assert f.locator('#win').is_visible();f.locator('#toRoom').tap()
        swipe(f.locator('#stage').bounding_box(),True);assert page.locator('#shopSec').is_visible()
        page.wait_for_timeout(900)
        swipe(page.locator('#pager').bounding_box(),False);page.locator('#homeRoom').wait_for(timeout=4000)
        page.locator('.rdot[data-pane="1"]').tap();page.locator('#goalsSec').wait_for();page.wait_for_timeout(900)
        swipe(page.locator('#pager').bounding_box(),True);page.locator('#homeRoom').wait_for(timeout=4000)
        f.locator('#roomExit').tap();assert page.locator('#hearthLaunch').is_visible() and page.locator('#homeRoom').is_hidden()
        assert page.locator('#classicRoomWrap #care').count()==1
        page.locator('#hearthLaunch').tap();assert page.locator('#homeRoom').is_visible()
        # Real day/night rendering, no changes to thresholds or app state to manufacture sleep.
        page.clock.set_fixed_time(datetime.datetime(2026,12,21,20,45,tzinfo=datetime.timezone.utc))
        page.reload();f.locator('#bird').wait_for();page.wait_for_timeout(200)
        assert page.evaluate('SovaHome.mood')=='sleep'
        frame=page.locator('#homeRoom').element_handle().content_frame()
        assert frame.evaluate("route===3.3 && !reading && !book")
        assert frame.locator('.shut').first.get_attribute('opacity')=='1'
        assert read()['lib']['books'][0]['pos']==12
        # A physical tap must remain possible while dozing, with status rendered by the parent.
        f.locator('#bird').tap();assert page.locator('#moodName').text_content()=='Спит';page.locator('#careDismiss').tap()
        f.locator('#libBtn').tap();assert f.locator('#library').is_visible()
        assert not errors,errors
        print('PASS 390x844 touch: v62.2 backup+upgrade, same-origin storage, care/feed once, wallet, lights twice, seasonal tree, both swipes and reverses, same zoom on tap, old room/return, night pose, library access, no page errors.')
        ctx.close();b.close()
if __name__=='__main__':main()
