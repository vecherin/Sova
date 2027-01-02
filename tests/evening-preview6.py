"""Public UI: an evening choice survives immediate interruption and rolls into tomorrow (Moscow)."""
import os
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from datetime import datetime,timezone
from playwright.sync_api import sync_playwright,expect
class Q(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(Q,directory=str(Path(__file__).resolve().parents[1]/'dist/sofia'))) as server,sync_playwright() as pw:
 Thread(target=server.serve_forever,daemon=True).start()
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 for hour in [20,22,23]:
  c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,timezone_id='Europe/Moscow',locale='ru',reduced_motion='reduce')
  p=c.new_page();p.set_default_timeout(10000);errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.clock.set_fixed_time(datetime(2026,12,23,hour-3,57,tzinfo=timezone.utc));p.goto('http://127.0.0.1:'+str(server.server_port)+'/')
  p.wait_for_function("!!localStorage.getItem('sova-sofia-v1')")
  p.evaluate("""()=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]);s.toured=s.onboarded=true;s.startDay='2026-12-20';s.day='2026-12-23';
  s.lists=[{id:'home',name:'Дом'}];s.tasks=[{id:'eve',title:'Прочитать главу',list:'home',steps:[],done:false,created:Date.now(),planned:s.day}];s.letters=[{id:'e',kind:'evening',day:s.day,read:false}];localStorage[k]=JSON.stringify(s);localStorage[k+'-news']='v62.16'}""")
  p.reload();p.locator('.dk[data-view=mail]').click();p.locator('[data-act=openLetter][data-kind=evening]').click()
  for name in ['Нормально','Не хватило времени','На завтра']:
   p.locator('#answers .opt',has_text=name).click()
  if hour==22:
   p.get_by_placeholder('Что было важного').fill('Вечерняя запись')
   p.locator('#answers form button').click()
   p.wait_for_function("JSON.parse(localStorage['sova-sofia-v1']).diary?.some(x=>x.text==='Вечерняя запись'&&x.day==='2026-12-23')")
  p.reload(); get="()=>JSON.parse(localStorage['sova-sofia-v1']).tasks.find(t=>t.id==='eve')"
  assert p.evaluate(get)['planned']=='2026-12-24'
  p.clock.set_fixed_time(datetime(2026,12,24,5,0,tzinfo=timezone.utc));p.reload();expect(p.locator('#todayBody')).to_contain_text('Прочитать главу');assert p.evaluate(get)['list']=='home';assert not errors,errors
  print(f'PASS {hour}:57 MSK: real evening mail, immediate reload, next morning, original list',flush=True);c.close()
 b.close()
