import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':430,'height':932}, device_scale_factor=4, locale='ru-RU', reduced_motion='reduce')
        pg = await ctx.new_page()
        await pg.goto('http://localhost:8766/'); await pg.wait_for_timeout(1500)
        await pg.add_style_tag(content='*{animation:none!important;transition:none!important} .coach-card,.coach,#walletChip,#lantern,.lantern,.care-tag,.care-tags,#roomDots,#date,.top{visibility:hidden!important}')
        await pg.evaluate("document.querySelectorAll('[class*=coach]').forEach(e=>e.style.display='none');document.getElementById('scene').dataset.mood='ok'")
        await pg.wait_for_timeout(300)
        bb = await pg.evaluate("(()=>{const r=document.querySelector('#paneOwl .owl').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
        print(bb)
        x,y,w,h = bb; s = h*1.0; cx=x+w/2; cy=y+h*0.56
        await pg.screenshot(path='/tmp/icon-raw.png', clip={'x':cx-s/2,'y':cy-s/2,'width':s,'height':s})
        await b.close()
asyncio.run(main())
