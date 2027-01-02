"""Real touch input, old/new offline PWA and rollback. Synthetic fresh profiles only."""
import os,pathlib,threading,datetime,shutil,tempfile,http.server,functools
from playwright.sync_api import sync_playwright
base=pathlib.Path(tempfile.mkdtemp(prefix='sova13-test-'));entry=base/'Sova'
old=pathlib.Path(os.environ.get('OLD_BUILD','dist/old'));new=pathlib.Path(os.environ.get('NEW_BUILD','dist/sofia'))
def deploy(src):shutil.copytree(src,entry,dirs_exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(base)));threading.Thread(target=srv.serve_forever,daemon=True).start()
url=os.environ.get('LIVE_URL') or 'http://127.0.0.1:%s/Sova/'%srv.server_port
def scroll(p):return p.locator('#app').evaluate('e=>e.scrollTop')
def swipe(p,cd,x,y,dx,dy):
 def send(tp,pts):cd.send('Input.dispatchTouchEvent',{'type':tp,'touchPoints':pts})
 send('touchStart',[{'x':x,'y':y}])
 for i in range(1,11):
  send('touchMove',[{'x':x+dx*i/10,'y':y+dy*i/10}]);p.wait_for_timeout(16)
 send('touchEnd',[]);p.wait_for_timeout(700)
def wait(p,sel):p.locator(sel).first.wait_for(timeout=5000)
def state(p):return p.evaluate("JSON.parse(localStorage['sova-sofia-v1'])")
OLD=os.environ.get('OLD_VERSION','v62.12');NEW=os.environ.get('NEW_VERSION','v62.13')
keep=['tasks','goals','lib','medals','pantry','feathers','owlName']
def restored(p,before):
 after=state(p)
 for k in keep:assert after[k]==before[k],(k,after[k],before[k])
def update(p,c,source):
 p.evaluate('window.oldCtl=navigator.serviceWorker.controller');c.set_offline(False);deploy(source)
 p.evaluate("async()=>{await(await navigator.serviceWorker.ready).update()}");p.wait_for_function('navigator.serviceWorker.controller&&window.oldCtl!==navigator.serviceWorker.controller');c.set_offline(True);p.reload()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME') or None)
 for w,h in [(375,667),(390,844),(430,932)]:
  live=bool(os.environ.get('LIVE_URL'));deploy(new if live else old)
  c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,locale='ru',timezone_id='Europe/Moscow',reduced_motion='reduce')
  p=c.new_page();p.set_default_timeout(6000);errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
  p.clock.set_fixed_time(datetime.datetime(2026,12,27,12,0,tzinfo=datetime.timezone.utc));p.goto(url);p.evaluate("navigator.serviceWorker.ready");p.wait_for_function("navigator.serviceWorker.controller!==null")
  p.evaluate("""(v)=>{let k='sova-sofia-v1',s=JSON.parse(localStorage[k]),n=Date.now(),d=s.day;Object.assign(s,{toured:true,onboarded:true,owlName:'Филя',startDay:d,pauseHint:n,swiped:true,feathers:77,doorNew:true,hunger:80,pantry:{fish:2},lib:{key:1,norm:10,books:[{id:'sample',title:'Тестовая книга',kind:'paper',status:'reading',pos:12,pages:120}],shelves:2,log:{},logs:2,fireDay:d,streak:1,free:true}});s.goals=[{id:'g13',title:'Учиться',created:n,plant:null,due:'2027-01-20'}];s.tasks=Array.from({length:18},(_,i)=>({id:'trial'+i,title:'Проверочное дело '+(i+1),list:'inbox',steps:[],done:false,created:n,planned:d}));localStorage[k]=JSON.stringify(s);localStorage[k+'-news']=v}""",NEW if live else OLD)
  p.reload();p.frame_locator('#homeRoom').locator('#bird').wait_for();before=state(p)
  if not live:
   update(p,c,new);wait(p,'#newsOK');assert NEW in p.locator('#releaseNews').inner_text();p.locator('#newsOK').click();restored(p,before)
   snap=p.evaluate("JSON.parse(localStorage['sova-sofia-v1-prev']).data");assert all(snap[k]==before[k] for k in keep)
  cd=c.new_cdp_session(p);r=p.frame_locator('#homeRoom');r.locator('#bird').wait_for();p.wait_for_timeout(500);assert not p.locator('#roomDots').is_visible()
  def box(sel):return p.locator(sel).bounding_box()
  def reset():p.locator('#app').evaluate('e=>e.scrollTop=0');p.wait_for_timeout(100)
  def pane(sel):wait(p,sel);assert all(p.locator(v).is_visible()==(v==sel) for v in ['#todaySec','#shopSec','#goalsSec'])
  pane('#todaySec');t=box('#todaySec')['y'];a=box('#scene')['y'];swipe(p,cd,w*.5,min(box('#dock')['y']-15,t+62),2,-150)
  assert scroll(p)>40 and abs((a-box('#scene')['y'])-(t-box('#todaySec')['y']))<2 and p.locator('#todaySec').evaluate('e=>e.scrollTop')==0,('unified scroll',w,scroll(p));reset()
  swipe(p,cd,w*.5,210,0,-98);assert scroll(p)>20,('vertical from artwork',w);reset();print('PASS unified vertical scroll from list and room',w,flush=True)
  def roomSwipe(dx):swipe(p,cd,w*.5,154,dx,1)
  roomSwipe(104);pane('#shopSec');wait(p,'#shopFood button');assert p.locator('#shopFood').evaluate('e=>e.clientHeight>=e.scrollHeight-2'),('catalogue height',w)
  bug=p.locator('#shopFood [data-food=bug]');bug.scroll_into_view_if_needed();rect=bug.bounding_box();assert rect and rect['height']>=30;assert p.evaluate('([x,y])=>!!document.elementFromPoint(x,y)?.closest("[data-food=bug]")',[rect['x']+rect['width']/2,rect['y']+rect['height']/2]);bug.tap();assert state(p)['feathers']==75 and state(p)['pantry']['bug']==1;reset();roomSwipe(-104);pane('#todaySec')
  roomSwipe(-104);pane('#goalsSec');roomSwipe(104);pane('#todaySec');print('PASS true touch round-trip all three locations, visible catalogue and purchase',w,flush=True)
  # Also switch on the speech card, independent of the embedded scene.
  def caption(dx):q=box('#bubble');swipe(p,cd,w*.5,q['y']+q['height']/2,dx,2)
  caption(100);pane('#shopSec');caption(-100);pane('#todaySec');caption(-100);pane('#goalsSec');caption(100);pane('#todaySec')
  # A rare unbounded string must remain accessible while its on-screen text stays at two lines.
  long='Посадила «Очень длинное тестовое название цели, которое должно сохраниться полностью». Семечко уже в земле.'
  p.evaluate("t=>document.querySelector('#say').textContent=t",long);wait(p,'#speechMore');assert p.locator('#bubbleCopy').evaluate('e=>e.clientHeight<=Math.ceil(2*parseFloat(getComputedStyle(e).lineHeight))+1');p.locator('#speechMore').tap();assert long in p.locator('dialog[open]').inner_text();p.locator('dialog[open] button').click()
  p.reload();assert state(p)['feathers']==75 and state(p)['pantry']['bug']==1
  if not live:
   after=state(p);update(p,c,old);restored(p,after);assert OLD in p.locator('#releaseNews').inner_text()
  assert not errs,errs;c.close();print('PASS speech, purchase persistence, old/new/rollback data',w,flush=True)
 b.close()
srv.shutdown()
