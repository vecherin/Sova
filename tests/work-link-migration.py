"""Upgrade a legacy saved calendar, with synthetic titles only; actual PWA/SW entrypoint."""
import os,datetime,threading,functools,http.server,pathlib,tempfile,shutil
from playwright.sync_api import sync_playwright
d=pathlib.Path(__file__).resolve().parents[1]
old=pathlib.Path(os.environ.get('OLD_BUILD',str(d/'dist/old')));new=pathlib.Path(os.environ.get('NEW_BUILD',str(d/'dist/sofia')))
base=pathlib.Path(tempfile.mkdtemp(prefix='worklink-test-'));entry=base/'Sova'
def deploy(src):shutil.copytree(src,entry,dirs_exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(base)));threading.Thread(target=srv.serve_forever,daemon=True).start()
u=f'http://127.0.0.1:{srv.server_port}/Sova/'
MSK=datetime.timezone(datetime.timedelta(hours=3))
def T(day,h=12,m=0):return datetime.datetime(2026,12,day,h,m,tzinfo=MSK)
DATES=['2026-12-'+str(n) for n in [14,16,17,20,21,23,24,26]]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME') or None)
 for w,mode in [(375,'upgrade'),(390,'upgrade'),(430,'cold'),(430,'pause')]:
  deploy(old if mode=='upgrade' else new)
  c=b.new_context(viewport={'width':w,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',locale='ru',timezone_id='Europe/Moscow');p=c.new_page();p.set_default_timeout(12000);errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.clock.install(time=T(26,12) if mode=='upgrade' else T(28,0,17));p.goto(u);p.evaluate("navigator.serviceWorker.ready");p.wait_for_function("navigator.serviceWorker.controller!==null")
  p.evaluate("""([v,dates,mode])=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]),n=Date.now(),d=s.day;const graph={mode:'custom',dates},cycle={mode:'cycle',start:'2026-12-24',on:2,off:2};Object.assign(s,{toured:true,onboarded:true,owlName:'Филя',startDay:d,pauseHint:n,swiped:true,streak:3,streakDay:d,feathers:77,doorNew:true,hunger:80,pantry:{fish:2},shift:cycle,lists:[{id:'work',name:'Работа',workSchedule:graph},{id:'other',name:'Другие'}],rest:{},goals:[]});delete s.workLinkMigration;if(mode==='pause')s.pause={kind:'trip',since:n,from:d,until:null};const task=(id,rule)=>({id,title:'Проверка '+id,list:'work',steps:[],done:false,repeat:true,planned:null,created:n,...rule});s.tasks=[...['legacy-a','legacy-b','legacy-c'].map(id=>task(id,{shift:'work',planned:mode==='upgrade'?null:d})),task('personal',{shift:'work',shiftSchedule:cycle}),task('weekday',{days:[1,2,3,4,5]}),task('daily',{}),task('shared',{shift:'work',shiftShared:true}),task('other',{list:'other',shift:'work'}),task('old-off',{shift:'off'}),task('manual',{repeat:false,planned:d}),task('paused',{repeatPaused:true,shift:'work'}),task('history',{shift:'work',done:true,doneAt:n,planned:d})];s.wins=[{id:'known',title:'Прежняя отметка',at:n}];localStorage[k]=JSON.stringify(s);localStorage[k+'-news']=v}""",['v62.14' if mode=='upgrade' else 'v62.15-night-test',DATES,mode]);p.reload()
  def state():return p.evaluate("JSON.parse(localStorage['sova-sofia-v1'])")
  def task(i,s=None):return next(x for x in (state() if s is None else s)['tasks'] if x['id']==i)
  def visible(i):return p.locator('#todayBody li[data-id='+i+']').is_visible()
  ids=['legacy-a','legacy-b','legacy-c']
  if mode=='upgrade':
   assert visible('shared') and all(not visible(i) for i in ids)
   p.clock.set_system_time(T(27,12));p.evaluate("document.dispatchEvent(new Event('visibilitychange'))");assert all(not visible(i) for i in ids+['shared'])
   p.clock.set_system_time(T(28,0,17));p.evaluate("document.dispatchEvent(new Event('visibilitychange'))");assert all(visible(i) for i in ids) and not visible('shared')
   # A separate already-completed occurrence is left on the date and never removed.
   p.evaluate("""()=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]),x=s.tasks.find(t=>t.id==='history');x.done=true;x.doneAt=Date.now();x.planned=s.day;localStorage[k]=JSON.stringify(s)}""");p.reload()
   before=state();print(w,'baseline 8 custom dates, stale legacy 2/2: 3 wrong Monday tasks',flush=True)
   p.evaluate('window.oldCtl=navigator.serviceWorker.controller');deploy(new)
   p.evaluate("async()=>{await(await navigator.serviceWorker.ready).update()}");p.wait_for_function('navigator.serviceWorker.controller&&window.oldCtl!==navigator.serviceWorker.controller');c.set_offline(True);p.reload()
   p.locator('#newsOK').click()
   preserved=p.evaluate("JSON.parse(localStorage['sova-sofia-v1-prev']).data");assert preserved['tasks']==before['tasks']
   for i in ['personal','weekday','daily','shared','other','old-off','manual']:assert task(i)==task(i,before),(i,task(i),task(i,before))
   assert {k:v for k,v in task('history').items() if k!='shiftShared'}==task('history',before) and task('history')['shiftShared']
   assert state()['wins']==before['wins'] and state()['feathers']==before['feathers'] and state()['lists']==before['lists']
  else:
   before=state();assert task('history')['done'] and task('history')['planned']=='2026-12-28'
  assert state()['workLinkMigration']==1 and len(state()['tasks'])==12
  for i in ids:assert task(i)['shiftShared'] is True and task(i)['planned']==None and not visible(i)
  assert task('personal')['shiftSchedule']['start']=='2026-12-24' and not task('personal').get('shiftShared') and visible('personal')==(mode!='pause')
  assert not task('other').get('shiftShared') and visible('other')==(mode!='pause') and visible('weekday')==(mode!='pause') and visible('daily')==(mode!='pause')
  assert task('paused')['repeatPaused'] and not visible('paused')
  p.reload()
  for i in ids:assert task(i)['shiftShared'] and task(i)['planned']==None and not visible(i)
  if mode=='pause':
   assert state()['pause']['kind']=='trip';p.locator('[data-act=pauseEnd]').tap();assert not state()['pause']
  # A newly selected legitimate common shift is next day; the template must generate exactly one occurrence.
  p.evaluate("""()=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]);s.lists[0].workSchedule.dates.push('2026-12-29');localStorage[k]=JSON.stringify(s)}""")
  p.clock.set_system_time(T(29,12));p.reload()
  for i in ids:assert task(i)['shiftShared'] and task(i)['planned']=='2026-12-29' and visible(i) and p.locator('#todayBody li[data-id='+i+']').count()==1
  assert len(state()['tasks'])==12 and not errors,errors;print(w,mode,'PASS migrate exactly intended old workers; stale Monday removed; next selected shift once; explicit personal and other types, history, offline, preserved',flush=True)
  c.close()
 b.close()
srv.shutdown()
