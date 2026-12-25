"""Synthetic mobile regression: actual reading form -> daily norm -> live hearth."""
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def main():
    directory=Path(__file__).resolve().parents[1]/'dist/sofia'
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(directory))) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-dev-shm-usage'])
        context=b.new_context(has_touch=True,is_mobile=True,viewport={'width':390,'height':844},timezone_id='Europe/Moscow',locale='ru')
        pg=context.new_page()
        pg.set_default_timeout(10000); errors=[]; pg.on('pageerror',lambda e: errors.append(str(e)))
        pg.clock.set_fixed_time(datetime(2026,12,21,20,45,tzinfo=timezone.utc))
        pg.goto('http://127.0.0.1:'+str(server.server_port)+'/')
        pg.wait_for_function("!!localStorage.getItem('sova-sofia-v1')")
        pg.evaluate("""()=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]);
          s.toured=s.onboarded=true;
          s.lib={key:1,norm:10,books:[{id:'one',title:'Тестовая книга',kind:'paper',status:'reading',pos:0,pages:120}],shelves:2,log:{},logs:0,streak:1,fireDay:'2026-12-20'};
          localStorage[k]=JSON.stringify(s);localStorage[k+'-news']='v62.8';
        }""")
        pg.reload()
        room=pg.frame_locator('#homeRoom')
        def home_state(fire,count):
            expect(room.locator('#roomExit')).to_be_visible()
            assert pg.evaluate('window.SovaHome.fire')==fire
            assert pg.evaluate('window.SovaHome.logs')==count
            expect(room.locator('#woodStack > g')).to_have_count(count)
            expect(room.locator('#firewood')).to_be_visible()
            expect(room.locator('#firewood')).to_have_attribute('aria-label',
                'Поленница: поленьев '+str(count) if count else 'Поленница пуста')
            assert room.locator('#firewood').evaluate("""g=>{const box=g.getBoundingClientRect();let visible=0;
                for(let y=box.top;y<box.bottom;y+=2)for(let x=box.left;x<box.right;x+=2)
                    if(document.elementFromPoint(x,y)?.closest('#firewood')===g)visible++;
                return visible>=30;}""")
            if fire=='lit':expect(room.locator('.flame').first).to_be_visible()
            else:expect(room.locator('.flame').first).to_be_hidden()
        def record(n):
            room.locator('[data-room-row="0"] .fixedSpine:nth-of-type(4)').tap()
            room.locator('#logBook').tap()
            room.locator('#finishedPos').fill(str(n))
            room.locator('#finishedSave').tap()
            room.locator('#progressAck').wait_for()
            room.locator('#dismiss').tap()
        home_state('ember',0)
        record(8);home_state('ember',0)
        record(10);home_state('lit',0)
        record(15);home_state('lit',1)
        pg.clock.set_fixed_time(datetime(2026,12,21,21,5,tzinfo=timezone.utc));pg.reload()
        home_state('ember',1)
        assert pg.evaluate("JSON.parse(localStorage['sova-sofia-v1']).lib.log['2026-12-21']")==15
        print('PASS hearth: below norm embers, 10/10 lights, 15/10 stocks one, after midnight embers and spare preserved')
        assert not errors,errors
        b.close()

if __name__=='__main__':main()
