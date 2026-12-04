"""Visual check with motion ON: mood poses at chosen animation times, tap and food reactions frame by frame."""
import asyncio, sys, datetime
from playwright.async_api import async_playwright
from PIL import Image
URL=sys.argv[1]; OUT=sys.argv[2]; scheme=sys.argv[3] if len(sys.argv)>3 else 'light'
import os; os.makedirs(OUT,exist_ok=True)
MOODS=['ok','happy','sad','hungry','sulky','angry','sick','sleep']
async def shot(p,name,clip=None):
    el=p.locator('.room-wrap'); await el.screenshot(path=f'{OUT}/{name}.png')
def sheet(names,out,cols=4):
    ims=[Image.open(f'{OUT}/{n}.png') for n in names]; w,h=ims[0].size
    rows=(len(ims)+cols-1)//cols; s=Image.new('RGB',(w*cols,h*rows),'white')
    for i,im in enumerate(ims): s.paste(im,((i%cols)*w,(i//cols)*h))
    s.save(f'{OUT}/{out}.png')
FREEZE="""(t)=>{document.getAnimations().forEach(a=>{try{const d=a.effect.getComputedTiming();a.pause();if(t!=null&&d.iterations===Infinity)a.currentTime=t}catch(e){}})}"""
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':430,'height':932},color_scheme=scheme,locale='ru-RU',timezone_id='Europe/Riga',device_scale_factor=1)
        p=await ctx.new_page(); errs=[]; p.on('pageerror',lambda e:errs.append(str(e)))
        await p.clock.set_fixed_time(datetime.datetime(2026,11,9,10,0,0))
        await p.goto(URL); await p.evaluate("()=>localStorage.clear()"); await p.reload(); await p.wait_for_timeout(1200)
        await p.evaluate("()=>{const s=document.getElementById('coachSkip');if(s)s.click()}"); await p.wait_for_timeout(300)
        await p.evaluate("()=>document.querySelector('[data-act=fillSample]').click()"); await p.wait_for_timeout(400)
        await p.add_style_tag(content='#care{opacity:0!important}')
        async def mood(m):
            await p.evaluate("m=>document.querySelector(`[data-act=preview][data-mood=${m}]`).click()",m); await p.wait_for_timeout(900)
            await p.evaluate("()=>window.scrollTo(0,0)"); await p.wait_for_timeout(200)
        names=[]
        for m in MOODS:
            await mood(m); await p.evaluate(FREEZE,0); await p.wait_for_timeout(100); await shot(p,f'mood-{m}'); names.append(f'mood-{m}')
            await p.evaluate("()=>document.getAnimations().forEach(a=>a.play())")
        sheet(names,'_moods')
        # idle: head tilt left, right, breath
        await mood('ok'); fr=[]
        for t in (0,2000,5200,10700):
            await p.evaluate(FREEZE,t); await p.wait_for_timeout(80); await shot(p,f'idle-{t}'); fr.append(f'idle-{t}')
        await p.evaluate("()=>document.getAnimations().forEach(a=>a.play())")
        # idle acts
        for cls,ms in (('i-twitch',220),('i-shuffle',450),('i-peek',700),('i-blink2',110)):
            await p.evaluate("c=>{const s=document.getElementById('scene');s.classList.add(c)}",cls); await p.wait_for_timeout(ms); await shot(p,f'act-{cls}'); fr.append(f'act-{cls}')
            await p.evaluate("c=>document.getElementById('scene').classList.remove(c)",cls); await p.wait_for_timeout(100)
        sheet(fr,'_idle')
        # mood acts
        fr=[]
        for m,cls,ms in (('sad','i-sniff',200),('sulky','i-glance',900),('hungry','i-bowl',800),('sick','i-sneeze',450),('sleep','i-snore',1200)):
            await mood(m); await p.evaluate("c=>document.getElementById('scene').classList.add(c)",cls); await p.wait_for_timeout(ms); await shot(p,f'act-{m}'); fr.append(f'act-{m}')
            await p.evaluate("c=>document.getElementById('scene').classList.remove(c)",cls)
        # taps
        for m,ms in (('ok',160),('ok',420),('sad',450),('hungry',250),('sulky',200),('angry',150),('sick',420),('sleep',800)):
            await mood(m); await p.evaluate("()=>document.getElementById('owlSvg').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await p.wait_for_timeout(ms)
            await shot(p,f'tap-{m}-{ms}'); fr.append(f'tap-{m}-{ms}'); await p.wait_for_timeout(1500)
            await p.evaluate("()=>document.getElementById('date').click()"); await p.wait_for_timeout(200)
        sheet(fr,'_acts')
        # tickle
        await mood('ok')
        for i in range(3):
            await p.evaluate("()=>document.getElementById('owlSvg').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await p.wait_for_timeout(120)
        await p.wait_for_timeout(250); await p.locator('#scene').screenshot(path=f'{OUT}/tickle.png')
        await p.evaluate("()=>document.getElementById('date').click()"); await p.wait_for_timeout(1200)
        # eating: make hungry for real, feed a mouse
        await p.evaluate("()=>document.querySelector('[data-act=preview][data-mood=\"\"]').click()"); await p.wait_for_timeout(200)
        await p.evaluate("()=>document.querySelector('[data-act=starve][data-h=\"50\"]').click()"); await p.wait_for_timeout(600)
        await p.evaluate("()=>window.scrollTo(0,0)")
        await p.evaluate("()=>document.getElementById('hudHunger').click()"); await p.wait_for_timeout(500)
        await p.locator('#scene').screenshot(path=f'{OUT}/eat-0-care.png')
        await p.evaluate("()=>document.querySelector('[data-care=mouse]').click()")
        fr=[]; t0=0
        for t in (350,650,900,1150,1450,1750,2150,2500,3200):
            await p.wait_for_timeout(t-t0-60 if t-t0>60 else 1); t0=t
            await shot(p,f'eat-{t}'); fr.append(f'eat-{t}')
        sheet(fr,'_eat',3)
        await p.locator('#scene').screenshot(path=f'{OUT}/eat-end.png')
        print('errors',errs); await b.close()
asyncio.run(main())

