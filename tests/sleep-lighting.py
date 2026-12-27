"""Actual PWA entrypoint on a fresh synthetic profile. Sleep lighting changes no reward data."""
import os,datetime,threading,functools,http.server,pathlib
from playwright.sync_api import sync_playwright
d=pathlib.Path(__file__).resolve().parents[1]
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(d/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start()
u=f'http://127.0.0.1:{srv.server_port}/sofia/'
MSK=datetime.timezone(datetime.timedelta(hours=3))
def T(day,h=12,m=0):return datetime.datetime(2026,12,day,h,m,tzinfo=MSK)
out=pathlib.Path(os.environ.get('QA_OUT','/tmp/sova-night/qa'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME') or None)
 for w,on,trip in [(375,True,False),(390,True,False),(430,False,True)]:
  c=b.new_context(viewport={'width':w,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',locale='ru',timezone_id='Europe/Moscow')
  p=c.new_page();p.set_default_timeout(12000);errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.clock.install(time=T(27,22,59));p.goto(u);p.wait_for_function("!!localStorage['sova-sofia-v1']");p.evaluate('navigator.serviceWorker.ready')
  p.evaluate("""([on,trip])=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]),n=Date.now(),d=s.day;Object.assign(s,{toured:true,onboarded:true,owlName:'Филя',startDay:d,pauseHint:n,swiped:true,streak:3,streakDay:d,feathers:77,doorNew:true,laterSeen:d,hunger:80,pantry:{fish:2},lightsOff:!on,xmas:{mode:'blink',orn:['orn_star','gar_warm'],hide:[]},lib:{key:1,norm:30,books:[{id:'sample',title:'Тестовая книга',kind:'paper',status:'reading',pos:12,pages:120}],shelves:2,log:{[d]:30},logs:2,paidDay:d,fireDay:d,streak:2,free:true}});s.tasks=Array.from({length:3},(_,i)=>({id:'trial'+i,title:'Проверочное дело '+(i+1),list:'inbox',steps:[],done:false,created:n,planned:trip?null:d}));if(trip)s.pause={kind:'trip',since:n-86400000,from:'2026-12-26',until:null}; localStorage[k]=JSON.stringify(s);localStorage[k+'-news']='v62.15-night-test'}""",[on,trip]);p.reload()
  def state():return p.evaluate("JSON.parse(localStorage['sova-sofia-v1'])")
  f=p.frame_locator('#homeRoom')
  def view(label,night,flame,snap=False):
   f.locator('#bird').wait_for()
   p.wait_for_function("window.SovaHome?.weather&&document.querySelector('#homeRoom')?.contentDocument?.querySelector('#nightShade')")
   r=p.evaluate("""()=>{let b=window.SovaHome,d=document.querySelector('#homeRoom').contentDocument;let s=JSON.parse(localStorage['sova-sofia-v1']);let cs=q=>d.defaultView.getComputedStyle(d.querySelector(q));return {at:new Date().toString(),class:d.querySelector('#stage').classList.value,day:s.day,fireDay:s.lib.fireDay,streak:s.lib.streak,pause:s.pause?.kind,fire:b.fire,sleep:b.sleepLighting,garland:b.dark,shade:cs('#nightShade').opacity,string:cs('#strand .roomGlow').opacity,far:!!d.querySelector('#farArm'),flame:cs('.flame').display,tree:cs('#fir .gg').visibility,star:cs('#fir .xo-star circle').visibility,mode:s.xmas.mode,storedOff:s.lightsOff,outerBg:getComputedStyle(document.querySelector('#todaySec')).color}}""")
   print(w,label,r,flush=True)
   assert r['sleep']==night and r['mode']=='blink' and r['storedOff']==(not on) and (r['flame']!='none')==flame
   assert (float(r['shade'])>.5)==night and (float(r['string'])>0)==(not night and on) and r['far']
   assert (r['tree']=='hidden')==night and (r['star']=='hidden')==night
   if snap:p.screenshot(path=str(out/f'{w}-{label}.png'))
   return r
  before=state();a=view('day-before',False,True,True)
  p.clock.fast_forward(90000);p.wait_for_function("document.querySelector('#homeRoom').contentDocument.querySelector('#stage').classList.contains('sleepLighting')")
  r=view('night-hot',True,False,True);assert r['outerBg']==a['outerBg'] and r['streak']==2
  p.reload();r=view('night-cold',True,False)
  assert state()['lib']['fireDay']==before['lib']['fireDay'] and state()['lib']['log']==before['lib']['log'] and state()['lib']['books']==before['lib']['books'] and state()['feathers']==before['feathers']
  p.clock.set_system_time(T(28,0,1));p.reload();r=view('midnight',True,False);assert r['streak']==2
  # Actual hit test of the garland while the visual layer is present.
  bulb=f.locator('#strand .roomBulb').first
  box=bulb.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
  p.touchscreen.tap(x,y);p.wait_for_function("old=>window.SovaHome.dark!==old",arg=not on)
  p.touchscreen.tap(x,y);p.wait_for_function("old=>window.SovaHome.dark===old",arg=not on)
  # Night reading remains available and does earn the day's fire, without a visible flame.
  f.locator('#shelf [data-room-row="0"] .fixedSpine:nth-of-type(4)').tap();f.locator('#logBook').tap();f.locator('#finishedPos').fill('45');f.locator('#finishedSave').tap();f.locator('#dismiss').tap()
  r=view('night-norm',True,False);assert state()['lib']['books'][0]['pos']==45 and r['streak']==3 and r['fire']=='lit'
  f.locator('#shelf [data-room-row="0"] .fixedSpine:nth-of-type(4)').tap();f.locator('#readBook').tap();f.locator('#clock').wait_for()
  p.clock.fast_forward(180000);f.locator('#reset').tap();f.locator('#finishedSkip').tap();f.locator('#dismiss').tap()
  spans=state()['lib']['readTime']['sessions'][0]['spans'];assert sum(s['to']-s['from'] for s in spans)>=180000
  p.clock.set_system_time(T(28,5,59));p.reload();r=view('morning-before',True,False)
  p.clock.fast_forward(90000);p.wait_for_function("!document.querySelector('#homeRoom').contentDocument.querySelector('#stage').classList.contains('sleepLighting')")
  r=view('morning-after',False,True,True);assert r['streak']==3 and state()['lib']['books'][0]['pos']==45
  assert state()['xmas']==before['xmas'] and state()['lightsOff']==before['lightsOff'];assert not errors,errors
  c.close()
 b.close()
srv.shutdown()
