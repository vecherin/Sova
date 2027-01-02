"""Release v62.7: reviewed preview behavior without demo seeds, on synthetic data only."""
import os
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist/sofia'))) as server,sync_playwright() as pw:
 Thread(target=server.serve_forever,daemon=True).start()
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height,theme in [(375,667,'light'),(390,844,'dark')]:
  c=b.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,color_scheme=theme,timezone_id='Europe/Moscow',locale='ru')
  p=c.new_page();p.set_default_timeout(10000);errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.clock.set_fixed_time(datetime(2026,12,23,10,0,tzinfo=timezone.utc));p.goto('http://127.0.0.1:'+str(server.server_port)+'/')
  p.wait_for_function("!!localStorage.getItem('sova-sofia-v1')")
  assert p.evaluate("()=>{const s=JSON.parse(localStorage['sova-sofia-v1']);return !s.tasks.length&&!s.toured&&!localStorage['sova-lab-624']}")
  p.evaluate("""()=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]);s.toured=s.onboarded=true;
  s.owlName='Тест';s.lightsOff=true;s.xmas={mode:'chase',orn:['gar_multi'],hide:[]};
  s.lib={key:1,norm:10,books:[{id:'one',title:'Тестовая книга',kind:'paper',status:'reading',pos:3,pages:120}],shelves:2,log:{},logs:1,streak:0,free:true};
  s.tasks=['Сегодня 1','Сегодня 2','Входящая','Позже'].map((title,i)=>({id:'i'+i,title,list:'inbox',steps:[],done:false,created:Date.now(),planned:i<2?s.day:i===3?'2026-12-24':null}));
  localStorage[k]=JSON.stringify(s);localStorage[k+'-news']='v62.4'}""")
  p.reload();expect(p.locator('#releaseNews')).to_contain_text('v62.12');p.locator('#newsOK').click()
  room=p.frame_locator('#homeRoom');expect(room.locator('#shelf')).to_be_visible()
  assert not p.locator('#trialScenes').count();assert not room.locator('#showBar').count()
  expect(room.locator('#strand')).to_be_visible();expect(room.locator('#fir')).to_be_visible()
  expect(room.locator('#strand')).to_have_count(1);expect(room.locator('#strand')).to_have_class('off')
  shelf=room.locator('#shelf')
  area=shelf.evaluate("el=>{const r=el.getBoundingClientRect(), left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);let best=0,bx,by;const prev=[];\nfor(let j=0,y=top+2;y<bottom;j++,y+=4){let a=0,diag=0;for(let i=0,x=left+2;x<right;i++,x+=4){const old=prev[i]||0;a=document.elementFromPoint(x,y)?.closest('#shelf')===el?1+Math.min(old,diag,a):0;prev[i]=a;diag=old;if(a>best){best=a;bx=x-2*(a-1);by=y-2*(a-1)}}}return {x:bx-r.left,y:by-r.top,size:best*4}}")
  print('Bookshelf touch square',area,flush=True)
  assert area['size']>=40,area
  shelf.click(position={'x':area['x'],'y':area['y']});expect(room.locator('#library')).to_be_visible()
  assert p.evaluate("JSON.parse(localStorage['sova-sofia-v1']).lib.books.length")==1
  room.locator('#library').press('Escape');expect(room.locator('#library')).to_be_hidden()
  p.locator('.rdot[data-pane="1"]').click();expect(room.locator('#win')).to_be_visible();p.locator('.rdot[data-pane="0"]').click();expect(room.locator('#win')).to_be_hidden()
  p.locator('.dk[data-view=mail]').click();expect(p.locator('#inboxList')).to_contain_text('Входящая');expect(p.locator('#inboxList')).not_to_contain_text('Позже')
  p.reload();assert not p.locator('#releaseNews').count()
  assert p.evaluate("()=>{const s=JSON.parse(localStorage['sova-sofia-v1']);return s.lightsOff&&s.xmas.orn.includes('gar_multi')&&s.lib.books[0].pos===3&&s.tasks.length===4&&!localStorage['sova-lab-624']}")
  assert not errors,errors
  print(f'PASS {width}x{height} {theme}: clean install, existing data, update news once, real bookshelf click, window, mail filter, no test control, lights and ornaments kept',flush=True)
  c.close()
 b.close()
