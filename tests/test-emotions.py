"""Regression through the home PWA, isolated origin and generated data only. CHROME optional."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from datetime import datetime,timezone,timedelta
from functools import partial
from playwright.sync_api import sync_playwright,expect
import os,sys,io,json,time
from PIL import Image
ROOT=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(exist_ok=True,parents=True)
baseline=os.getenv('BASELINE')=='1'; sizes=[(375,667),(390,844),(430,932)]
if os.getenv('ONE'): sizes=[v for v in sizes if v[0]==int(os.getenv('ONE'))]
KEY='sova-sofia-v1'
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def run():
 with ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(ROOT))) as serv,sync_playwright() as pw:
  Thread(target=serv.serve_forever,daemon=True).start()
  b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-dev-shm-usage'])
  for W,Hg in sizes:
   c=b.new_context(viewport={'width':W,'height':Hg},device_scale_factor=2,has_touch=True,is_mobile=True,locale='ru',timezone_id='UTC',reduced_motion='reduce' if W==375 else 'no-preference',color_scheme='dark' if W==430 else 'light',service_workers='block')
   # Install a full synthetic fixture at document start, not while the onboarding editor
   # is opening/saving. A queued fixture is consumed once, so reload tests keep actual app state.
   c.add_init_script("if(window===top){const q=sessionStorage.getItem('sova-test-fixture');if(q){localStorage.setItem('sova-sofia-v1',q);sessionStorage.removeItem('sova-test-fixture')}if(!localStorage.getItem('sova-sofia-v1')){localStorage.setItem('sova-sofia-v1',"+json.dumps(json.dumps({'day': '2026-12-25', 'diary': [{'id': 'safe', 'text': 'не трогать'}], 'dueMoved': '2026-12-25', 'energy': {}, 'evenings': [], 'feathers': 0, 'goals': [], 'gone': None, 'hunger': 80, 'jar': [], 'lastFed': 1798196400000, 'lastTick': 1798196400000, 'letters': [{'day': '2026-12-25', 'id': '6ngoqdy', 'kind': 'morning', 'read': False}], 'lib': {'books': [{'id': 'book', 'kind': 'paper', 'pages': 10, 'pos': 8, 'status': 'reading', 'title': 'Проба книги'}], 'key': 1, 'log': {}, 'logs': 3, 'norm': 10, 'shelves': 2, 'streak': 0}, 'lists': [{'color': 'var(--calm)', 'id': 't', 'name': 'Проверка'}], 'medals': {'read': [], 'tasks': [1, 3, 7]}, 'missed': [], 'offset': 0, 'onboarded': True, 'owlName': 'Филя', 'pantry': {'bug': 3, 'fish': 2, 'mouse': 2}, 'pause': None, 'pauseHint': 1798196400000, 'scarf': False, 'sick': None, 'since': 1798196400000, 'startDay': '2026-12-25', 'streak': 0, 'streakDay': None, 'tasks': [{'created': 1798196400000, 'done': False, 'id': 's0', 'list': 't', 'planned': '2026-12-25', 'steps': [], 'title': 'Первое'}, {'created': 1798196400000, 'done': False, 'id': 's1', 'list': 't', 'planned': '2026-12-25', 'steps': [], 'title': 'Последнее'}], 'today': {'energy': None, 'full': False, 'minimal': False, 'plan': None, 'seen': ['s0', 's1']}, 'toured': True, 'v': 7, 'week': {'due': 1798398000000, 'postponed': 0, 'score': []}, 'wins': []},ensure_ascii=False),ensure_ascii=False)+");localStorage.setItem('sova-sofia-v1-news','v62.11');sessionStorage.setItem('sova-browser','1')}}")
   p=c.new_page();p.set_default_timeout(10000);errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
   initial=datetime(2026,12,25,11,0,0,tzinfo=timezone.utc)
   p.clock.install(time=initial);p.clock.pause_at(initial+timedelta(seconds=1));p.clock.set_fixed_time(initial);p.goto('http://127.0.0.1:'+str(serv.server_port)+'/')
   room=p.frame_locator('#homeRoom')
   def data():return p.evaluate("k=>JSON.parse(localStorage.getItem(k))",KEY)
   def setup(h=36,sleep=False):
    p.clock.set_fixed_time(datetime(2026,12,25,2 if sleep else 11,0,0,tzinfo=timezone.utc))
    p.evaluate("""([k,h])=>{let s=JSON.parse(localStorage.getItem(k)), day='2026-12-25';Object.assign(s,{offset:0,day,startDay:day,toured:true,onboarded:true,owlName:'Филя',sick:null,gone:null,pause:null,hunger:h,lastTick:Date.now(),lastFed:Date.now(),jar:[],pauseHint:Date.now(),pantry:{bug:3,fish:2,mouse:2},diary:[{id:'safe',text:'не трогать'}],lists:[{id:'t',name:'Проверка',color:'var(--calm)'}],tasks:['Первое','Последнее'].map((title,i)=>({id:'s'+i,list:'t',title,steps:[],done:false,planned:day,created:Date.now()})),medals:{tasks:[1,3,7],read:[]},lib:{key:1,norm:10,books:[{id:'book',title:'Проба книги',kind:'paper',status:'reading',pos:8,pages:10}],shelves:2,log:{},logs:3,streak:0}});sessionStorage.setItem('sova-test-fixture',JSON.stringify(s));localStorage.setItem(k+'-news',location.href.includes('no-such')?'none':'v62.11');sessionStorage.setItem('sova-browser','1') }""",[KEY,h])
    p.reload();p.clock.run_for(6500);n=p.locator('#newsOK')
    if n.is_visible():n.click()
    fr=p.locator('#homeRoom').element_handle().content_frame();pass
    expect(room.locator('#bird')).to_have_attribute('data-standing','',timeout=13000)
    return fr
   def msg():return p.locator('#say').inner_text()
   def hungry():return any(x in msg() for x in ('Я проголодалась','кушать','Покормишь','Животик'))
   def tap(selector,in_room=False):
    fr=p.locator('#homeRoom').element_handle().content_frame() if in_room else p
    el=fr.locator(selector);expect(el).to_be_visible()
    box=p.locator('#homeRoom').bounding_box() if in_room else {'x':0,'y':0,'width':W,'height':Hg}
    coords=el.evaluate('''(e,limit)=>{const r=e.getBoundingClientRect();const a=Math.max(0,r.left),b=Math.max(0,r.top),c=Math.min(limit.width,r.right),d=Math.min(limit.height,r.bottom);for(const u of [.5,.3,.7,.15,.85])for(const v of [.5,.3,.7,.15,.85]){const x=a+(c-a)*u,y=b+(d-b)*v;if((e.closest('.fixedSpine')?e.closest('#shelf'):e).contains(document.elementFromPoint(x,y)))return[x,y]}return null}''',box)
    assert coords is not None,selector
    x,y=box['x']+coords[0],box['y']+coords[1]
    assert 0<x<W and 0<y<Hg,(selector,coords,box)
    if in_room:assert p.evaluate('([x,y])=>document.elementFromPoint(x,y)?.id==="homeRoom"',[x,y]),selector
    p.touchscreen.tap(x,y);p.clock.run_for(100)
   def visible_tap(selector):tap(selector)
   def eyes(fr,document=False):
    # Report the actual visible pink pixels in each pupil, not merely a CSS class.
    visible="""()=>{let x=Array.from(document.querySelectorAll('.joy .j-heart'));return x.length===2&&x.every(n=>Number(getComputedStyle(n).opacity)>.6&&Number(getComputedStyle(n.closest('.joy')).opacity)>.6)}"""
    # Advance real application timers and requestAnimationFrame in finite 100 ms steps.
    # The same reaction must actually render; no direct injection of hearts/pose classes.
    for _ in range(70):
     if fr.evaluate(visible):break
     p.clock.run_for(100)
    assert fr.evaluate(visible),'both eyes never became visible within 7 seconds of application time' 
    # Hold the already visible animation in the same frame while taking the screenshot and
    # measuring both eyes. Sequential DOM reads on a moving head give mismatched coordinates.
    fbox=p.locator('#homeRoom').bounding_box()
    rects=fr.evaluate('''()=>{window.__testAnim=document.getAnimations().filter(a=>a.playState==='running');for(const a of __testAnim)a.pause();stopFrame();return Array.from(document.querySelectorAll('.joy .j-heart'),n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})}''')
    boxes=[dict(x=fbox['x']+a[0],y=fbox['y']+a[1],width=a[2],height=a[3]) for a in rects]
    if os.getenv('CAPTURE_WALL_DELAY'):time.sleep(float(os.environ['CAPTURE_WALL_DELAY']))
    assert fr.evaluate(visible),'heart opacity changed while application clock paused'
    im=Image.open(io.BytesIO(p.screenshot())).convert('RGB'); counts=[]
    fr.evaluate("()=>{for(const a of __testAnim)a.play();interactionWake()}")
    for box in boxes:
     box={k:int(v*2) for k,v in box.items()}
     crop=im.crop((box['x']-4,box['y']-4,box['x']+box['width']+5,box['y']+box['height']+5))
     counts.append(sum(1 for r,g,b in crop.getdata() if r>200 and b>g+8 and r>g+40 and 85<g<195))
    if not baseline:assert min(counts)>12,(counts,boxes)
    print('Rendered pink pixels L/R',counts,flush=True)
    if document:im.save(out/f'hearts-{W}.png')
   fr=setup()
   print('INITIAL',W,msg(),flush=True)
   if baseline:
    assert not hungry(),msg()
   else:
    assert hungry(),msg()
    expect(room.locator('#mealThought')).to_be_visible()
    p.screenshot(path=str(out/f'hungry-{W}.png'))
    # The task stays available; a rerender cannot repeatedly overwrite a new interaction.
    m=msg(); p.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); assert msg()==m
    tap('#bird',True);expect(p.locator('#care')).to_be_visible()
    expect(p.locator('#hungerTag')).to_have_attribute('aria-label','Сытость: хочет есть, 2 из 5')
    visible_tap('#care [data-care="open"]')
    visible_tap('#care [data-care="fish"]')
    expect(p.locator('#care')).to_be_hidden()
    assert data()['pantry']['fish']==1 and data()['hunger']>40
    m=msg();p.evaluate("document.dispatchEvent(new Event('visibilitychange'))");assert msg()==m and not hungry()
    p.reload();p.clock.run_for(6500);expect(room.locator('#bird')).to_have_attribute('data-standing','',timeout=13000)
    assert data()['pantry']['fish']==1 and not hungry()
    for val,pips in [(12,1),(0,0),(60,3)]:
     fr=setup(val);assert hungry()==(pips<3),(pips,msg());tap('#bird',True);assert p.locator('#hungerPips .on').count()==pips
    fr=setup(43);assert not hungry()
    p.clock.set_fixed_time(datetime(2026,12,25,12,0,0,tzinfo=timezone.utc));p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    assert 20<data()['hunger']<=40 and hungry(),(data()['hunger'],msg())
    fr=setup(38,True);assert not hungry() and room.locator('#bird').get_attribute('data-mood')=='sleep'
    fr=setup(80)
   # Complete a real task: ordinary completion sparks; finishing the day brings hearts.
   tap('#todayBody [data-act="done"][data-id=s0]')
   expect(room.locator('#bird')).to_have_attribute('data-reaction','spark',timeout=6000)
   p.clock.run_for(900)
   tap('#todayBody [data-act="done"][data-id=s1]')
   eyes(fr,True);p.clock.run_for(3700)
   if not baseline:assert room.locator('.j-heart').first.evaluate("n=>Number(getComputedStyle(n).opacity)")<.1
   assert all(x['done'] for x in data()['tasks'])
   # Mark last today task from a list; return to main, not a forever-spark.
   fr=setup(80)
   tap('#todayBody [data-act="done"][data-id=s0]');p.clock.run_for(1000)
   tap('#dock [data-view="lists"]')
   tap('.lrow[data-list=t]:visible')
   tap('#listTasks [data-act="done"][data-id=s1]')
   p.clock.run_for(1100)
   tap('#dock [data-view="lists"]');tap('#dock [data-view="lists"]')
   if baseline:
    p.clock.run_for(900); print('OLD after returning from list, reaction=',room.locator('#bird').get_attribute('data-reaction'),flush=True)
   else:
    fr=p.locator('#homeRoom').element_handle().content_frame();eyes(fr)
    assert data()['diary'][0]['text']=='не трогать' and data()['pantry']['fish']==2 and data()['lib']['books'][0]['pos']==8
    fr=setup(80)
    tap('#shelf [data-room-row="0"] .fixedSpine:nth-of-type(4)',True)
    expect(room.locator('#library')).to_be_visible()
    tap('#logBook',True)
    room.locator("#finishedPos").fill("10");tap("#finishedForm button[type=submit]",True)
    p.clock.run_for(1000);expect(room.locator('#progressAck')).to_contain_text('Прогресс сохранён',timeout=7000)
    p.clock.run_for(3550);assert data()['lib']['books'][0]['pos']==10
    tap('#dismiss',True)
    fr=p.locator('#homeRoom').element_handle().content_frame();eyes(fr)
   assert not errors,errors
   print('PASS',W,Hg,'baseline' if baseline else 'candidate',flush=True);c.close()
  b.close()
run()
