"""Production entry point, synthetic local save only. A Friday can be a shift day off."""
import datetime, os
from playwright.sync_api import sync_playwright
URL=os.getenv('TEST_URL','http://127.0.0.1:8765/sofia/')
UTC=datetime.timezone.utc
def dt(day,h=13):return datetime.datetime(2026,12,day,h-3,tzinfo=UTC)
def check():
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
  c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,timezone_id='Europe/Moscow')
  # Consume test fixture at document start. No application state changes after
  # first-run UI starts saving.
  c.add_init_script("if(window===top){const q=sessionStorage.getItem('sova-test-fixture');if(q){localStorage.setItem('sova-sofia-v1',q);sessionStorage.removeItem('sova-test-fixture')}}")
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.clock.set_fixed_time(dt(25));p.goto(URL);p.wait_for_function("!!localStorage['sova-sofia-v1']")
  p.evaluate("""()=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]),d=s.day,n=Date.now();
  const custom={mode:'custom',dates:['2026-12-26','2026-12-28']},cycle={mode:'cycle',start:'2026-12-23',on:2,off:2};
  Object.assign(s,{toured:true,onboarded:true,owlName:'QA',startDay:d,pauseHint:n,swiped:true,feathers:77,
  workLinkMigration:1,shift:cycle,lists:[{id:'work',name:'Работа',workSchedule:custom}],rest:{},goals:[]});
  const task=(id,rule)=>({id,title:id,list:'work',steps:[],done:false,repeat:true,planned:d,created:n,...rule});
  s.tasks=[task('weekday',{days:[1,2,3,4,5]}),task('wed-sun',{days:[3,0]}),task('daily',{}),
    task('shared-work',{shift:'work',shiftShared:true}),task('shared-off',{shift:'off',shiftShared:true}),
    task('personal-work',{shift:'work',shiftSchedule:cycle}),task('personal-off',{shift:'off',shiftSchedule:cycle}),
    task('legacy-work',{shift:'work'}),task('legacy-off',{shift:'off'}),task('weekend',{days:[6,0]}),
    task('paused',{repeatPaused:true}),task('manual',{repeat:false,due:'2026-12-20'}),task('overdue',{repeat:false,due:'2026-12-20',planned:null}),
    task('done',{days:[0],done:true,doneAt:n}),task('counted',{goal:'g',goalTarget:4,goalDays:['2026-12-21',d],due:'2026-12-30',days:[0]}),
    task('finished',{goal:'g',goalTarget:1,goalDays:['2026-12-20'],due:'2026-12-20',done:true,planned:'2026-12-20'})];
  sessionStorage.setItem('sova-test-fixture',JSON.stringify(s));localStorage[k+'-news']='v62.7'}""")
  p.reload();p.wait_for_selector('#todayBody .rtitle')
  def state():return p.evaluate("JSON.parse(localStorage['sova-sofia-v1'])")
  def vis(want):
   if want:p.wait_for_selector('#todayBody .rtitle')
   actual=set(p.locator('#todayBody .rtitle').all_text_contents())
   assert actual==set(want.split()),(actual,set(want.split()))
   s=state();assert len(s['tasks'])==16 and s['feathers']==77
   t={x['id']:x for x in s['tasks']};assert t['counted']['goalDays']==['2026-12-21','2026-12-25'] and t['finished']['goalDays']==['2026-12-20'] and t['overdue']['due']=='2026-12-20'; assert t['personal-work']['shiftSchedule']['start']=='2026-12-23' and not t['overdue']['planned']
  friday='weekday daily shared-off personal-off legacy-off manual done counted'
  vis(friday);p.reload();vis(friday)
  if p.locator('#newsOK').is_visible():p.locator('#newsOK').click()
  p.wait_for_function('!!navigator.serviceWorker.controller');c.set_offline(True);p.reload();vis(friday)
  # A still-open app must roll from Friday night to the local Saturday and then to Monday.
  def move(day):
   p.clock.set_fixed_time(dt(day));p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
  move(26);vis('daily shared-work personal-off legacy-off weekend')
  move(27);vis('daily shared-off personal-work legacy-work weekend wed-sun counted done')
  move(28);vis('daily weekday shared-work personal-work legacy-work')
  # Explicit "Сегодня без дел" differs from an ordinary shift off; do not throw away a manual entry/history.
  p.evaluate("""()=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]);s.rest[s.day]=true;s.tasks.find(x=>x.id==='manual').planned=s.day;localStorage[k]=JSON.stringify(s)}""")
  p.reload();vis('manual')
  # Pending off-schedule leftovers in a 23:00 tomorrow preview, while keeping manually planned tomorrow.
  p.clock.set_fixed_time(dt(28,23));p.evaluate("""()=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]);for(const x of s.tasks)if(['manual','weekend'].includes(x.id))x.planned='2026-12-29';localStorage[k]=JSON.stringify(s)}""")
  p.reload();vis('manual');assert not errors,errors
  c.close();b.close();print('PASS: stale/current/next-day; shared and personal shifts; weekdays and off-day tasks; offline reload, rollover Friday–Monday, rest, manual and completed history.')
if __name__=='__main__':check()
