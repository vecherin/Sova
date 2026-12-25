"""Private simulator only: use a disposable browser profile, never a user's save."""
import datetime, os, re
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.environ['TEST_URL']; out=Path(os.environ.get('EVIDENCE','..'))
with sync_playwright() as pw:
 for w,h in ((375,667),(390,844),(430,932)):
  browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'))
  c=browser.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,locale='ru',timezone_id='Europe/Moscow',color_scheme='dark' if w==390 else 'light')
  # Consume test fixture at document start. No application state changes after
  # first-run UI starts saving.
  c.add_init_script("if(window===top){const q=sessionStorage.getItem('sova-test-fixture');if(q){localStorage.setItem('sova-sofia-v1',q);sessionStorage.removeItem('sova-test-fixture')}}")
  p=c.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)));p.set_default_timeout(12000)
  p.clock.set_fixed_time(datetime.datetime(2026,12,25,10,tzinfo=datetime.timezone.utc));p.goto(base);p.wait_for_function("!!localStorage['sova-sofia-v1']")
  p.evaluate("""()=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]),d=s.day;Object.assign(s,{toured:true,onboarded:true,swiped:true,pauseHint:Date.now(),owlName:'Филя',startDay:d,owlFound:d,decor:{yarn:true},xmas:{mode:'blink',orn:['orn_star','gar_warm'],hide:[]},medals:{tasks:[1,5,10],read:[1,5]},lib:{key:1,norm:10,books:[{id:'sample',title:'Образец',kind:'paper',status:'reading',pos:12,pages:120}],shelves:2,log:{},logs:2,fireDay:d,streak:1,free:true}});s.tasks=['Прогуляться','Прочитать одну главу'].map((title,i)=>({id:'trial'+i,title,list:'inbox',steps:[],done:false,created:Date.now(),planned:d}));sessionStorage.setItem('sova-test-fixture',JSON.stringify(s))}""")
  p.reload()
  if p.locator('#newsOK').is_visible():p.locator('#newsOK').click()
  F=lambda:p.locator('#homeRoom').element_handle().content_frame()
  f=F();f.wait_for_function('route===3.3');p.wait_for_timeout(3000)
  assert p.locator('#dock [data-view="rewards"]').count()==0 and p.locator('#dock .shelf-items .dk').count()==4
  delta=f.evaluate("""()=>{let m=$('bird').getScreenCTM();return m.a*110+m.c*201+m.e-innerWidth/2}""")
  assert abs(delta)<5,(w,delta)
  def openjar():
   f.locator('#mantleJarHit').tap();p.locator('#jarSheet').wait_for()
   assert 'Банка светлячков' in p.locator('#jarSheet').inner_text()
  assert f.locator('#mantleJar').get_attribute('data-count')=='0'
  p.screenshot(path=str(out / f'jar-empty-{w}.png'))
  openjar();assert 'Пока пусто' in p.locator('#jarSheet').inner_text();p.locator('#jarSheet [data-jf="close"]').tap()
  p.locator('#todayBody [data-act="done"]').first.tap();f=F()
  f.wait_for_function("$('mantleJar').dataset.count==='1'")
  assert f.locator('#mantleJarFlies circle').count()==2
  p.screenshot(path=str(out / f'jar-one-{w}.png'))
  openjar();p.emulate_media(reduced_motion='reduce');p.locator('#jarSheet [data-jf="0"]').tap(force=True);assert 'Прогуляться' in p.locator('#jarSheet .jar-cap').inner_text()
  p.locator('#jarSheet [data-jf="close"]').tap();p.emulate_media(reduced_motion='no-preference')
  p.locator('[data-act="done"][data-id="trial0"]').first.tap();f=F()
  f.wait_for_function("$('mantleJar').dataset.count==='0'")
  assert p.evaluate("JSON.parse(localStorage['sova-sofia-v1']).jar.length===0")
  # Garland deliberately remains a distinct touch target.
  old=p.evaluate("!!JSON.parse(localStorage['sova-sofia-v1']).lightsOff")
  f.locator('#strand').evaluate("e=>e.onclick()")
  assert p.evaluate("!!JSON.parse(localStorage['sova-sofia-v1']).lightsOff")!=old
  f.locator('#strand').evaluate("e=>e.onclick()")
  f.locator('#shelf [data-room-row="0"] .fixedSpine:nth-of-type(4)').tap()
  f.locator('#fullLib').tap();f.locator('#fullRewards').tap();p.locator('#v-rewards').wait_for()
  assert p.locator('#v-library').is_hidden() and p.locator('#rewardMedalstasks .medal:not(.off)').count()==3 and p.locator('#rewardMedalsread .medal:not(.off)').count()==2
  p.locator('#v-rewards [data-view="fullLibrary"]').tap();f=F();f.locator('#fullBack').tap();f.locator('#readBook').tap()
  f.wait_for_function('reading && route===0 && book>.98',timeout=20000)
  assert f.locator('#clock').is_visible() and p.locator('#v-library').is_hidden()
  assert p.evaluate("JSON.stringify(JSON.parse(localStorage['sova-sofia-v1']).medals)")== '{"tasks":[1,5,10],"read":[1,5]}' and not err,err
  print(f'PASS {w}x{h}: owl offset {delta:+.2f}px; 4 dock buttons; bookshelf → all books → 5 earned rewards → back → book & chair, medals and firefly jar intact.',flush=True);browser.close()
