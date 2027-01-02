import os,datetime,pathlib
from playwright.sync_api import sync_playwright
t=datetime.datetime(2026,12,28,12,tzinfo=datetime.timezone.utc)
import http.server,functools,threading
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(pathlib.Path(__file__).resolve().parents[1]/'dist')))
threading.Thread(target=srv.serve_forever,daemon=True).start()
u=os.getenv('TEST_URL') or f'http://127.0.0.1:{srv.server_port}/sofia/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None)
 for kind,w in [('trip',375),('trip',390),('trip',430),('sick',375)]:
  c=b.new_context(viewport={'width':w,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',locale='ru',timezone_id='Europe/Moscow');p=c.new_page();p.set_default_timeout(10000);errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.clock.set_fixed_time(t);p.goto(u);p.wait_for_function("!!localStorage['sova-sofia-v1']");p.evaluate('navigator.serviceWorker.ready')
  p.evaluate("""version=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]),n=Date.now(),d=s.day;Object.assign(s,{toured:true,onboarded:true,owlName:'Филя',startDay:d,pauseHint:n,swiped:true,streak:3,streakDay:d,feathers:77,doorNew:true,hunger:80,pantry:{fish:2},lib:{key:1,norm:30,books:[{id:'sample',title:'Тестовая книга',kind:'paper',status:'reading',pos:12,pages:120}],shelves:2,log:{},logs:2,fireDay:d,streak:2,free:true}});s.tasks=[{id:'trial',title:'Проверочное дело',list:'inbox',steps:[],done:false,created:n,planned:d}];localStorage[k]=JSON.stringify(s);localStorage[k+'-news']=version}""",os.getenv('TEST_VERSION','v62.14'));p.reload()
  def state():return p.evaluate("JSON.parse(localStorage['sova-sofia-v1'])")
  f=p.frame_locator('#homeRoom');p.locator('#dock .dk[data-view=lists]').tap();p.locator('#pauseBtn').tap();p.locator('[data-pk='+kind+']').tap();p.locator('[data-ps="0"]').tap();p.locator('.pause-card').wait_for()
  assert state()['pause']['kind']==kind;initial=state();print('entered',kind,flush=True)
  if kind=='trip':
   env=f.get_by_role('button',name='Прочитать письмо Совы')
   env.tap();letter=f.get_by_role('dialog',name='Письмо от Совы');letter.wait_for()
   assert 'Тётушка печёт пироги' in letter.inner_text()
   letter.get_by_role('button',name='Закрыть').tap();env.focus();env.press('Enter');letter.wait_for();p.keyboard.press('Escape')
   assert not letter.is_visible()
   p.evaluate('navigator.serviceWorker.ready');p.reload();p.wait_for_function('!!navigator.serviceWorker.controller')
   c.set_offline(True);p.reload();env.tap();assert 'Твоя сова.' in letter.inner_text()
   letter.get_by_role('button',name='Закрыть').tap();c.set_offline(False)
   for field in ('tasks','feathers','lib','letters','pause'):
    assert state()[field]==initial[field],field
  def shelf():f.locator('#shelf [data-room-row="0"] .fixedSpine:nth-of-type(4)').tap()
  shelf();f.locator('#logBook').tap();f.locator('#finishedPos').fill('19');f.locator('#finishedSave').tap();p.wait_for_function("JSON.parse(localStorage['sova-sofia-v1']).lib.books[0].pos===19")
  f.locator('#readHistory').tap();f.locator('#histAdd').tap();f.locator('#manualMinutes').fill('17');f.locator('#manualSave').tap()
  assert state()['lib']['readTime']['manual'][0]['minutes']==17
  f.locator('#dismiss').tap();shelf();f.locator('#readBook').tap();f.locator('#clock').wait_for();p.clock.set_fixed_time(t+datetime.timedelta(minutes=3));f.locator('#reset').tap();f.locator('#finishedSkip').tap()
  p.reload();assert state()['pause']['kind']==kind and state()['tasks']==initial['tasks'] and state()['streak']==initial['streak'];s=state();L=s['lib'];assert L['books'][0]['pos']==19 and L['readTime']['manual'][0]['minutes']==17 and L['log'][s['day']]==7 and L['readTime']['active']==None and L['streak']==initial['lib']['streak']
  span=L['readTime']['sessions'][0]['spans'][0];assert span['to']-span['from']==180000,span
  shelf();f.locator('#readHistory').tap();f.locator('#histBookTab').tap();f.locator('#histPeriod').select_option('all');visible=f.locator('#histBookRows').inner_text();assert '20 мин' in visible,visible
  assert not errors,errors
  print(kind,w,'pages, manual minutes, timer, pause, stat totals persist',flush=True)
  # Several nonreading days protect the previous two fires but do not earn new ones.
  p.clock.set_fixed_time(t+datetime.timedelta(days=3));p.reload();assert state()['lib']['streak']==2
  def pages(v):
   shelf();f.locator('#logBook').tap();f.locator('#finishedPos').fill(str(v));f.locator('#finishedSave').tap()
   p.wait_for_function("v=>JSON.parse(localStorage['sova-sofia-v1']).lib.books[0].pos===v",arg=v)
   f.locator('#dismiss').tap()
  pages(51);s=state();assert s['lib']['streak']==3 and s['lib']['fireDay']==s['day'] and s['pause']['kind']==kind and s['streak']==initial['streak']
  pages(52);assert state()['lib']['streak']==3
  p.reload();assert state()['lib']['streak']==3
  if kind=='sick':p.locator('[data-act=pauseBetter]').tap()
  p.locator('[data-act=pauseEnd]').tap();s=state();assert not s['pause'] and s['lib']['streak']==3 and s['lib']['fireDay']==s['day']
  p.clock.set_fixed_time(t+datetime.timedelta(days=4));p.reload();pages(84);assert state()['lib']['streak']==4
  p.clock.set_fixed_time(t+datetime.timedelta(days=6));p.reload();pages(116);assert state()['lib']['streak']==1
  assert not errors,errors;print(kind,'2 protected + 1 qualifying day = 3; no repeat credit; return today unchanged; next active day = 4, ordinary missed days = 1',flush=True)
  c.close()
 b.close()
