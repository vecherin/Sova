"""Per-date exception, default browser UI + real touch events on disposable saves only."""
import os,datetime,copy
from playwright.sync_api import sync_playwright
U=os.getenv('TEST_URL','http://127.0.0.1:8765/sofia/')
UTC=datetime.timezone.utc
def day(n):return datetime.datetime(2026,12,n,10,tzinfo=UTC)
with sync_playwright() as pw:
 for w,h in [(375,667),(390,844),(430,932)]:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
  c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,timezone_id='Europe/Moscow',color_scheme='dark' if w==390 else 'light',reduced_motion='reduce' if w==375 else 'no-preference')
  # Install queued save at the next document start; the first-run coach can
  # otherwise save its own state over the fixture before reload completes.
  c.add_init_script("if(window===top){const q=sessionStorage.getItem('sova-test-fixture');if(q){localStorage.setItem('sova-sofia-v1',q);sessionStorage.removeItem('sova-test-fixture')}}")
  p=c.new_page();p.set_default_timeout(10000);errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.clock.set_fixed_time(day(25));p.goto(U);p.wait_for_function("!!localStorage['sova-sofia-v1']")
  p.evaluate("""()=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]),n=Date.now(),d=s.day;
   const task=(id,rule)=>({id,title:'Дело '+id,list:'inbox',steps:[],planned:d,done:false,created:n,...rule});
   Object.assign(s,{toured:true,onboarded:true,owlName:'Проверка',startDay:d,pauseHint:n,swiped:true,feathers:77,
     tasks:[task('series',{repeat:true,days:[1,3,5],goal:'sample',goalTarget:4,goalDays:['2026-12-23'],due:'2026-12-30'}),task('manual',{}),task('other',{repeat:true,days:[1,3,5]}),task('past',{done:true,doneAt:n,planned:'2026-12-24'})],
     goals:[{id:'sample',title:'Пример',created:n,due:'2026-12-30'}]});
   sessionStorage.setItem('sova-test-fixture',JSON.stringify(s));localStorage[k+'-news']='v62.10'}""");p.reload()
  def state():return p.evaluate("JSON.parse(localStorage['sova-sofia-v1'])")
  p.locator('#todayBody li[data-id=series]').wait_for(state='visible')
  base=state()
  def task(i='series'):return next(x for x in state()['tasks'] if x['id']==i)
  # Mobile taps can be delivered asynchronously; keep all exact-state assertions.
  # Failure diagnostics contain synthetic ids only. No force-click or DOM activation.
  def expect_skipped():
   try:p.wait_for_function("()=>(JSON.parse(localStorage['sova-sofia-v1']).tasks.find(t=>t.id==='series').skippedDates||[]).includes('2026-12-25')",timeout=3500)
   except Exception:
    print('TOUCH TRACE',p.evaluate('window.skipTrace'),flush=True);raise
  def trace():
   p.evaluate("""()=>{window.skipTrace=[];for(const ev of ['pointerdown','pointerup','pointercancel','click','touchend'])document.addEventListener(ev,e=>{if(window.skipTrace.length>80)window.skipTrace.shift();window.skipTrace.push([ev,e.target.tagName,e.target.closest('[data-act]')?.dataset.act,e.target.closest('li')?.dataset.id,e.target.closest('.repeat-tray')?.inert,e.defaultPrevented,document.activeElement?.outerHTML.slice(0,125),Math.round(performance.now())])},true)}""")
  trace()
  def verify_skip():
   expect_skipped();s=state();want=copy.deepcopy(base['tasks']);want[0]['planned']=None;want[0]['skippedDates']=['2026-12-25']
   assert s['tasks']==want,(s['tasks'],want)
   for k in ['goals','rest','wins','missed','feathers','medals','jar','streak','lib']:
    assert s.get(k)==base.get(k),(k,s.get(k),base.get(k))
   assert not p.locator('#todayBody li[data-id=series]').count()
  cd=c.new_cdp_session(p)
  def swipe(dx,dy=0,cancel=False,i='series'):
   row=p.locator('#todayBody li[data-id='+i+'] .row');row.scroll_into_view_if_needed()
   r=row.bounding_box();x=r['x']+(r['width']*.75 if dx<0 else r['width']*.22);y=r['y']+r['height']/2
   for mode,pt in [('touchStart',[{'x':x,'y':y}])]+[('touchMove',[{'x':x+dx*j/5,'y':y+dy*j/5}]) for j in range(1,6)]+[('touchCancel' if cancel else 'touchEnd',[])]:
    cd.send('Input.dispatchTouchEvent',{'type':mode,'touchPoints':pt})
   p.wait_for_timeout(300)
  rows=p.locator('#todayBody li[data-id=series]');assert rows.is_visible()
  swipe(-58);assert not rows.locator('.repeat-tray').is_visible() and task()==base['tasks'][0]
  swipe(-120,cancel=True);assert not rows.locator('.repeat-tray').is_visible() and task()==base['tasks'][0]
  swipe(-145);assert rows.locator('.repeat-tray').is_visible() and task()==base['tasks'][0]
  rows.locator('[data-act=skipDate]').tap();verify_skip()
  p.wait_for_function('!!navigator.serviceWorker.controller');c.set_offline(True);p.reload();verify_skip()
  p.locator('.day-skips summary').tap();p.locator('[data-act=restoreDate]').tap();rows.wait_for();assert state()['tasks']==base['tasks']
  # Visible equivalent: open task without swiping, remove today then restore.
  rows.locator('.rbody').tap();p.locator('[data-ed=skipDate]').tap();verify_skip()
  p.locator('[data-act=restoreDate]').tap();rows.wait_for();assert state()['tasks']==base['tasks']
  # Manual once-off retains its existing leftward tomorrow action; no skip exposed.
  assert not p.locator('#todayBody li[data-id=manual] [data-act=skipDate]').count()
  swipe(-135,i='manual');assert task('manual')['planned']=='2026-12-26'
  # Skip again then move through Saturday/Sunday to Monday.
  swipe(-150);rows.locator('[data-act=skipDate]').tap();expect_skipped()
  for d,visible in [(26,False),(27,False),(28,True)]:
   p.clock.set_fixed_time(day(d));p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
   assert rows.is_visible()==visible,(d,task())
  assert task()['goalDays']==['2026-12-23'] and task()['skippedDates']==['2026-12-25'] and state()['feathers']==77 and not errors,errors
  print(f'PASS {w}: short/cancel/long touchscreen; tap-only action; undo; reload offline; original series, other tasks, awards/history intact; existing manual transfer; next scheduled Monday.',flush=True)
  c.close();b.close()
