"""Production entrypoints only: all data is created in disposable mobile contexts."""
import os,datetime,copy
from playwright.sync_api import sync_playwright
U=os.getenv('TEST_URL','http://127.0.0.1:8765/sofia/')
UTC=datetime.timezone.utc
with sync_playwright() as pw:
 for w,h in [(375,667),(390,844),(430,932)]:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
  c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,timezone_id='Europe/Moscow',color_scheme='dark' if w==390 else 'light',reduced_motion='reduce')
  p=c.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)));p.set_default_timeout(10000)
  p.clock.set_fixed_time(datetime.datetime(2026,12,25,10,tzinfo=UTC));p.goto(U);p.wait_for_function("!!localStorage['sova-sofia-v1']")
  p.evaluate("""()=>{let k='sova-sofia-v1',s=JSON.parse(localStorage[k]),n=Date.now(),d=s.day;Object.assign(s,{toured:true,onboarded:true,owlName:'Филя',startDay:d,pauseHint:n,swiped:true,streak:3,streakDay:d,feathers:77,doorNew:true,goals:[{id:'reached',title:'Готовая цель',doneAt:n-86400000,created:n-12*86400000,steps:[],plant:'lemon'}],lib:{key:1,norm:10,books:[{id:'sample',title:'Образец',kind:'paper',status:'reading',pos:12,pages:120}],shelves:2,log:{},logs:2,fireDay:d,streak:1,free:true}});s.tasks=['Обычное дело','Регулярное дело'].map((title,i)=>({id:'trial'+i,title,list:'inbox',steps:[],done:false,created:n,planned:d,...(i?{repeat:true,days:[1,3,5]}:{})}));localStorage[k]=JSON.stringify(s);localStorage[k+'-news']='v62.12'}""")
  p.reload()
  def state():return p.evaluate("JSON.parse(localStorage['sova-sofia-v1'])")
  base=state()
  def f():return p.locator('#homeRoom').element_handle().content_frame()
  def no_old():
   assert p.locator('#v-hall').is_hidden() and p.locator('#v-library').is_hidden()
   assert p.locator('#classicRoomWrap').is_hidden() or p.locator('#homeRoom').is_visible()
   assert f().locator('#roomExit').count()==0 and f().locator('#again').is_hidden()
   assert p.locator('[data-home]').count()==0 and p.locator('#hearthLaunch').count()==0
  f().wait_for_function("route===3.3")
  no_old();assert p.locator('#homeRoom').is_visible()
  assert p.locator('#dock .shelf-items .dk').count()==4
  assert p.locator('#todayBody li').count()>=2
  # Real entry via cupboard, full shelf, awards, then back to the same modern home.
  f().locator('#shelf [data-room-row="0"] .fixedSpine:nth-of-type(4)').tap()
  f().locator('#fullLib').tap();f().locator('#fullRewards').tap()
  p.locator('#v-rewards').wait_for()
  assert 'фонарик' in p.locator('#rewardLanternStatus').inner_text().lower()
  assert p.locator('#v-hall').is_hidden() and p.locator('#v-library').is_hidden()
  p.locator('#v-rewards [data-view=fullLibrary]').tap();f().locator('#fullBack').tap();f().locator('#dismiss').tap()
  no_old()
  # Bank retained; archive and star-selection still have their original entrypoints.
  f().locator('#mantleJarHit').tap();p.locator('#jarSheet').wait_for();p.locator('[data-jf=close]').tap()
  p.locator('.rdot[data-pane="1"]').tap();f().locator('#win').wait_for()
  p.locator('#chooseStars').tap();p.locator('#skySave').wait_for();p.locator('#skyCancel').tap()
  p.evaluate('window.scrollTo(0,0)');f().locator('#houseHit').tap();p.wait_for_timeout(350)
  try:f().locator('#leave').tap()
  except Exception:
   print('GREENHOUSE GEOMETRY',p.evaluate('({sy:scrollY,win:[innerWidth,innerHeight],frame:document.querySelector("#homeRoom").getBoundingClientRect().toJSON()})'),f().locator('#leave').bounding_box());p.screenshot(path='/tmp/sova-nav-greenhouse.png');raise
  p.locator('.rdot[data-pane="0"]').tap();f().locator('#win').wait_for(state='hidden')
  no_old()
  p.locator('.dk[data-view=lists]').tap();assert p.locator('#newsLink').is_visible() and p.locator('[data-act=backupSave]').is_visible()
  p.locator('#v-lists [data-view=home]').tap();f().locator('#bird').wait_for();no_old()
  p.wait_for_function("!!navigator.serviceWorker.controller")
  c.set_offline(True);p.reload();f().locator('#bird').wait_for();no_old()
  for k in ['tasks','goals','medals','lib','feathers','jar','sky','doorNew']:
   assert state().get(k)==base.get(k),(k,state().get(k),base.get(k))
  assert not err,err
  print(f'PASS {w}x{h}: no retired house menu or scenes, visible awards/streak, jar, stars, greenhouse, lists/backup, offline reopen; state intact.',flush=True)
  c.close();b.close()
