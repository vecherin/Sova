"""v62.7: observed touch, all 3 finite yarn variants, camera and two-task readability."""
import os,datetime,math
from playwright.sync_api import sync_playwright
url=os.getenv('TEST_URL','http://127.0.0.1:8765/sofia/')
with sync_playwright() as pw:
 for w,h in [(375,667),(390,844),(430,932)]:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
  c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,locale='ru',timezone_id='Europe/Moscow',color_scheme='light' if w==375 else 'dark',has_touch=True,is_mobile=True,service_workers='block');p=c.new_page();p.set_default_timeout(10000);p.clock.set_fixed_time(datetime.datetime(2026,12,24,10,tzinfo=datetime.timezone.utc));errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.goto(url)
  p.evaluate("""()=>{const k='sova-sofia-v1',s=JSON.parse(localStorage[k]),d=s.day;Object.assign(s,{toured:true,onboarded:true,pauseHint:Date.now(),owlName:'Проверка',decor:{yarn:true},feathers:77,startDay:d,owlFound:d,xmas:{mode:'blink',orn:['orn_star','gar_warm'],hide:[]},lib:{key:1,norm:10,books:[{id:'book-test',title:'Книга для проверки',kind:'paper',status:'reading',pos:12,pages:120}],shelves:2,log:{},logs:2,fireDay:d,streak:1,free:true}});s.tasks=['Прогуляться','Прочитать одну главу'].map((title,i)=>({id:'trial'+i,title,list:'inbox',steps:[],done:false,created:Date.now(),planned:d}));localStorage[k]=JSON.stringify(s);localStorage[k+'-news']='v62.12'}""")
  p.reload();f=p.locator('#homeRoom').element_handle().content_frame();f.locator('#roomYarn').wait_for();f.wait_for_function('route===3.3',timeout=15000);p.wait_for_timeout(2400);assert 'scale(-1 1)' in f.locator('#roomYarn').get_attribute('transform')
  def tap():
   fr=p.locator('#homeRoom').bounding_box();x,y,hit=f.locator('#yarnHomeHit').evaluate('(e)=>{let r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return [x,y,document.elementFromPoint(x,y)?.closest("#roomYarn")?.id]}');assert hit=='roomYarn';p.touchscreen.tap(fr['x']+x,fr['y']+y)
  def geom():return p.evaluate("""()=>{let q=s=>document.querySelector(s),box=e=>{let r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,r.bottom]},b=q('#bubbleCopy'),dock=q('#dock'),rows=[...document.querySelectorAll('#todayBody .row')].map(box);return [box(q('#bubble')),box(q('#homeRoom')),rows,box(dock),getComputedStyle(q('#say')).fontSize,getComputedStyle(q('.rtitle')).fontSize,b.scrollHeight,b.clientHeight,box(q('#todaySec')),getComputedStyle(q('#todaySec')).overflowY,q('#todaySec').clientHeight,q('#todaySec').scrollHeight]}""")
  for phrase in ['Лови!','Такое бывает. Давай возьмём одно дело. Больше сегодня и не нужно.','Осталось «Подготовить большой список интересных книг для чтения в новогодние каникулы, разобраться с заметками и отметить новые планы». Успеем до 23:00?']:
   p.evaluate('(s)=>document.getElementById("say").textContent=s',phrase);p.wait_for_timeout(200);g=geom();assert g[4:6]==['16px','16px'] and g[8][-1]<=g[3][1]+1 and g[9]=='auto',(w,g)
   if 'base' in locals():assert g[:6]==base,(w,g,base)
   base=g[:6]
  p.locator('#todayBody .row').nth(1).scroll_into_view_if_needed();g=geom();assert g[2][1][-1]<=g[8][-1]+1 and g[2][1][-1]<=g[3][1]+1 and g[:2]==base[:2],(w,g)
  p.locator('#todaySec').evaluate('(e)=>e.scrollTop=0');del base
  def observed():return f.evaluate("""()=>{let c=$('yarnTravel').querySelector('.yarn-ball circle'),m0=c.getScreenCTM(),r=14*Math.hypot(m0.a,m0.b),e=$('earsRear').getBoundingClientRect(),m=pupils[0].transform.baseVal.consolidate().matrix;return {ball:[m0.e-r,m0.f-r,m0.e+r,m0.f+r],ears:e.top,gaze:[m.e,m.f],age:now()-yarnGame.start,frame:[innerWidth,innerHeight],view:stage.getAttribute('viewBox'),cam:$('camera').getAttribute('transform'),thread:+$('yarnLoose').getAttribute('opacity')}}""")
  saved=p.evaluate("localStorage['sova-sofia-v1']")
  for v in range(3):
   f.evaluate('(v)=>{window.savedRnd=Math.random;Math.random=()=>v/3+.1}',v);tap();f.evaluate('Math.random=window.savedRnd');f.wait_for_function(f'ball.dataset.variant==="{v+1}"');a=observed();tap();assert f.evaluate('!!yarnGame') and observed()['age']>=a['age']
   moments=[[1.55,2.4,3.05],[1.5,2.2,2.8],[1.4,1.81,2.49]][v]
   for moment in moments:
    f.wait_for_function(f'yarnGame && now()-yarnGame.start>={moment}');g=observed();assert g['view']==a['view'] and g['cam']==a['cam']
    if v==0:assert g['gaze'][0]<0 and g['gaze'][1]>0,(w,moment,g)
    if v==2 and moment==1.81:assert g['ball'][3]<g['ears']-8 and g['ball'][1]>1 and g['ball'][0]>0 and g['ball'][2]<g['frame'][0] and g['gaze'][1]<-3 and g['thread']>.9,(w,g)
    if v==2 and moment==1.4:assert g['gaze'][1]<0,(w,g)
    if v==2 and moment==2.49:assert g['gaze'][1]>0,(w,g)
   f.wait_for_function('!yarnGame && !ball.hasAttribute("aria-busy")');assert f.evaluate("$('yarnTravel').getAttribute('transform')==='translate(300 609) scale(1.75 1.75) '")
  tap();f.wait_for_function('!!yarnGame');f.locator('#shelf [data-room-row="0"] .fixedSpine:nth-of-type(4)').tap();f.locator('#library').wait_for();f.wait_for_function('!yarnGame && raf===null && idleFrame===null');f.locator('#dismiss').tap();p.emulate_media(reduced_motion='reduce');p.wait_for_timeout(300);tap();p.wait_for_timeout(850);assert f.evaluate('!yarnGame');assert saved==p.evaluate("localStorage['sova-sofia-v1']");assert not errs,errs
  print('PASS yarn, arc above head, gaze floor/air, repeat, park, reduced motion, two tasks and unchanged state',w,h,flush=True);b.close()
