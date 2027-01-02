"""Diary backdating through public PWA UI, including old -> new offline update."""
import datetime, functools, http.server, os, pathlib, shutil, tempfile, threading
from playwright.sync_api import sync_playwright

base=pathlib.Path(tempfile.mkdtemp(prefix='sova-diary-'))
entry=base/'Sova'
old=pathlib.Path(os.getenv('OLD_BUILD','dist/old'))
new=pathlib.Path(os.getenv('NEW_BUILD','dist/sofia'))
def deploy(src): shutil.copytree(src,entry,dirs_exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
 def end_headers(self):
  self.send_header('Cache-Control','no-store');super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(base)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/Sova/'
key='sova-sofia-v1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None)
 for w,h in [(375,667),(390,844),(430,932)]:
  deploy(old)
  c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,locale='ru-RU',timezone_id='Europe/Moscow',color_scheme='dark' if w==390 else 'light',reduced_motion='reduce')
  p=c.new_page();p.set_default_timeout(10000);errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.clock.set_fixed_time(datetime.datetime(2027,1,2,20,30,tzinfo=datetime.timezone.utc))
  p.goto(url);p.wait_for_function('navigator.serviceWorker.controller!==null')
  p.evaluate("""()=>{let k='sova-sofia-v1',s=JSON.parse(localStorage[k]);Object.assign(s,{toured:true,onboarded:true,owlName:'Филя',startDay:s.day,pauseHint:Date.now(),swiped:true,feathers:77,doorNew:true,diary:[{id:'a',day:'2026-12-30',text:'Старая запись',at:Date.now()-3*86400000}],tasks:[{id:'task',title:'Проверочное дело',list:'inbox',steps:[],done:false,created:Date.now(),planned:s.day}]});localStorage[k]=JSON.stringify(s);localStorage[k+'-news']='v62.15'}""")
  p.reload();p.frame_locator('#homeRoom').locator('#bird').wait_for()
  def state():return p.evaluate("JSON.parse(localStorage['sova-sofia-v1'])")
  before=state()
  p.evaluate('window.oldCtl=navigator.serviceWorker.controller');deploy(new)
  p.evaluate('async()=>{await(await navigator.serviceWorker.ready).update()}')
  p.wait_for_function('navigator.serviceWorker.controller&&window.oldCtl!==navigator.serviceWorker.controller')
  c.set_offline(True);p.reload();p.locator('#newsOK').click()
  assert state()['diary']==before['diary'] and state()['tasks']==before['tasks']
  p.locator('#dock .dk[data-view=diary]').tap()
  date=p.locator('#diaryDate');note=p.locator('#diaryIn');submit=p.locator('#diaryForm button[type=submit]')
  assert date.input_value()=='2027-01-02' and date.get_attribute('max')=='2027-01-02'
  assert date.bounding_box()['height']>=44
  assert p.locator('#diaryForm').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  # A previous year, existing day, no overwriting on date selection.
  date.fill('2026-12-30');note.fill('Вторая запись в тот же день');submit.tap()
  assert date.input_value()=='2027-01-02' and note.input_value()==''
  assert [x['text'] for x in state()['diary']]==['Старая запись','Вторая запись в тот же день']
  assert state()['diary'][-1]['day']=='2026-12-30'
  date.fill('2026-12-29');note.fill('Ещё один прошлый день');submit.tap()
  note.fill('Сегодняшняя запись');submit.tap()
  assert state()['diary'][-1]['day']=='2027-01-02'
  assert p.locator('#diaryList .dday').count()==3
  assert 'Сегодняшняя запись' in p.locator('#diaryList .dday').first.inner_text()
  assert 'Ещё один прошлый день' in p.locator('#diaryList .dday').last.inner_text()
  # Future date is invalid and does not erase the draft.
  date.fill('2027-01-03');note.fill('Не сохранять');submit.tap()
  assert len(state()['diary'])==4 and note.input_value()=='Не сохранять'
  date.fill('2027-01-02');note.fill('')
  # Edit an older entry without changing its day.
  p.get_by_role('button',name='Править запись: Старая запись').tap()
  p.locator('#diaryEditIn').fill('Исправленная старая запись')
  p.locator('[data-act=diarySave]').tap()
  assert state()['diary'][0]['day']=='2026-12-30' and state()['diary'][0]['text']=='Исправленная старая запись'
  saved=state()['diary'];p.reload();p.locator('#dock .dk[data-view=diary]').tap()
  assert state()['diary']==saved and state()['tasks']==before['tasks']
  assert date.input_value()=='2027-01-02'
  p.clock.set_fixed_time(datetime.datetime(2027,1,2,21,5,tzinfo=datetime.timezone.utc))
  p.locator('#dock .dk[data-view=diary]').tap();p.locator('#dock .dk[data-view=diary]').tap()
  assert date.input_value()=='2027-01-03'
  assert not errors,errors
  print(f'PASS {w}x{h}: offline upgrade, old/new entries, same-day grouping, future rejection, edit, reload, midnight',flush=True)
  c.close()
 b.close()
srv.shutdown()
