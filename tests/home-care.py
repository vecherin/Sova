import os, asyncio, datetime
from playwright.async_api import async_playwright, expect
URL=os.getenv('TEST_URL','http://127.0.0.1:8789/')
KEY='sova-sofia-v1'
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=os.getenv('CHROME'))
  c=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True,has_touch=True,locale='ru-RU',timezone_id='Europe/Moscow',reduced_motion='reduce')
  pg=await c.new_page()
  errors=[]
  pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.set_default_timeout(6500)
  async def st(): return await pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k))",KEY)
  async def hide_news():
   if await pg.locator('#newsOK').is_visible(): await pg.locator('#newsOK').click()
  async def swipe(x1,y,x2):
   cdp=await c.new_cdp_session(pg)
   await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x1,'y':y}]})
   for i in range(1,9):
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x1+(x2-x1)*i/8,'y':y}]})
   await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   await cdp.detach()
  async def on_stage(room,left):
   box=await room.locator('#stage').bounding_box()
   assert box
   y=box['y']+100
   await swipe(int(box['x']+box['width']*(.78 if left else .22)),int(y),int(box['x']+box['width']*(.22 if left else .78)))
  await pg.clock.set_fixed_time(datetime.datetime(2026,12,22,10,tzinfo=datetime.timezone.utc))
  await pg.goto(URL)
  await pg.wait_for_function("(k)=>!!localStorage.getItem(k)",arg=KEY)
  await pg.evaluate("""k=>{let s=JSON.parse(localStorage.getItem(k));
   s.toured=s.onboarded=true;s.owlName='Тестовая сова';s.started=Date.now();s.hunger=47;s.lastFed=Date.now();s.pantry={bug:2};
   s.tasks=[{id:'one',title:'Проверить сохранение',list:'inbox',steps:[],done:false}];
   s.diary=[{id:'d1',text:'Тестовая запись'}];
   s.lib={key:1,norm:10,books:[{id:'b1',title:'Тестовая книга',author:'Тест',kind:'paper',status:'reading',pos:3,pages:120}],shelves:2,log:{},logs:3,streak:0,free:true};
   localStorage.setItem(k,JSON.stringify(s));localStorage.setItem(k+'-news','v62.1');}""",KEY)
  await pg.reload()
  await hide_news()
  room=pg.frame_locator('#homeRoom')
  await expect(room.locator('#bird')).to_be_visible()
  tor=room.locator('#strand')
  before=bool((await st()).get('lightsOff'))
  await expect(tor).to_be_visible()
  assert await tor.count()==1
  assert bool((await st()).get('lightsOff'))==before
  frame=await pg.locator('#homeRoom').element_handle(); fr=await frame.content_frame()
  geom=lambda:fr.evaluate("()=>[document.querySelector('#stage').getAttribute('viewBox'),document.querySelector('#camera').getAttribute('transform')]")
  prior=await geom()
  # tap on real exposed light, not the bounding-box centre of the bent wire.
  bulb=tor.locator('.roomBulb').nth(3)
  pos=await bulb.bounding_box();assert pos
  await pg.touchscreen.tap(pos['x']+pos['width']/2,pos['y']+pos['height']/2)
  assert bool((await st()).get('lightsOff'))!=before and await geom()==prior
  await pg.touchscreen.tap(pos['x']+pos['width']/2,pos['y']+pos['height']/2)
  assert bool((await st()).get('lightsOff'))==before and await geom()==prior
  await expect(room.locator('#bird')).to_be_visible()
  await expect(room.locator('#fir')).to_be_visible()
  assert await pg.locator('#trialScenes').count()==0 and await room.locator('#showBar').count()==0
  print('PASS no test panel, living-room strand toggle preserves camera, lights state and tree remain',flush=True)
  await pg.locator('.rdot[data-pane="1"]').click()
  await expect(room.locator('#win')).to_be_visible()
  await pg.locator('.rdot[data-pane="0"]').click();await expect(room.locator('#win')).to_be_hidden()
  await expect(room.locator('#shelf')).to_be_visible()
  await on_stage(room,True)
  await expect(room.locator('#win')).to_be_visible()
  await on_stage(room,False)
  await expect(pg.locator('.rdot[data-pane="0"]')).to_have_attribute('aria-current','true')
  await on_stage(room,False)
  await expect(pg.locator('.rdot[data-pane="2"]')).to_have_attribute('aria-current','true')
  await expect(pg.locator('#homeRoom')).to_be_hidden()
  pager=await pg.locator('#pager').bounding_box()
  y=int(pager['y']+pager['height']*.56)
  await swipe(int(pager['x']+pager['width']*.75),y,int(pager['x']+pager['width']*.18))
  await expect(room.locator('#bird')).to_be_visible()
  print('PASS window click and swipes including return; Mars swipe and return',flush=True)
  await room.locator('#bird').evaluate('(n)=>n.dispatchEvent(new MouseEvent("click",{bubbles:true}))')
  await expect(pg.locator('#care')).to_be_visible()
  await expect(pg.locator('#hungerTag')).to_contain_text('Сытость')
  await expect(pg.locator('#moodTag')).to_contain_text('Настроение')
  await expect(pg.locator('#homeRoom')).to_be_visible()
  await pg.locator('#care [data-care="open"]').click()
  await expect(pg.locator('#care [data-care=bug]')).to_be_visible()
  hungry=(await st())['hunger']
  await pg.locator('#care [data-care=bug]').click()
  assert (await st())['hunger']>hungry and (await st())['pantry']['bug']==1
  await expect(pg.locator('#homeRoom')).to_be_visible()
  await pg.reload()
  assert (await st())['pantry']['bug']==1 and (await st())['tasks'][0]['title']=='Проверить сохранение'
  print('PASS owl tap, mood, satiety, feed exactly once, persistence, no classic room',flush=True)
  await pg.clock.set_fixed_time(datetime.datetime(2026,12,22,0,15,tzinfo=datetime.timezone.utc))
  await pg.reload()
  await expect(room.locator('#bird')).to_be_visible()
  assert await pg.evaluate('window.SovaHome.mood')=='sleep'
  lid=room.locator('.shut').first
  await expect(lid).to_have_attribute('opacity','1',timeout=6500)
  assert (await st())['lib']['books'][0]['pos']==3
  print('PASS sleeping owl has closed eyelids, stored reading progress intact',flush=True)
  assert not errors,errors
  await b.close()
asyncio.run(main())
