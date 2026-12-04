"""Frames of Mars's shop and the owl's room details: python3 tools/mars-look.py <url> <out_dir>
Light and dark theme; day, purr, night doze; the lantern in its three states; the bookshelf."""
import asyncio, sys, os
from playwright.async_api import async_playwright
from PIL import Image
URL, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        for scheme in ['light', 'dark']:
            ctx = await b.new_context(viewport={'width': 430, 'height': 932}, color_scheme=scheme, locale='ru-RU', timezone_id='Europe/Riga', device_scale_factor=2)
            p = await ctx.new_page(); await p.goto(URL); await p.wait_for_timeout(1200)
            await p.evaluate("()=>{const s=document.getElementById('coachSkip');if(s)s.click()}")
            await p.evaluate("()=>document.querySelector('[data-act=\"fillSample\"]').click()"); await p.wait_for_timeout(300)
            shots = []
            async def shot(name):
                f = f'{OUT}/{scheme}-{name}.png'; await p.locator('#scene').screenshot(path=f); shots.append(f)
            await shot('owl-wait')
            for i in range(3): await p.evaluate("()=>document.querySelector('[data-act=\"rich\"]').click()")
            await p.evaluate("()=>document.getElementById('walletChip').click()"); await p.wait_for_timeout(700)
            await shot('shop')
            await p.evaluate("()=>document.querySelector('[data-act=\"buy\"][data-food=\"shelf\"]').click()"); await p.wait_for_timeout(350)
            await shot('shop-purr')
            for i in range(5): await p.evaluate("()=>document.querySelector('[data-act=\"buy\"][data-food=\"book\"]').click()")
            await p.evaluate("()=>document.querySelector('.rdot[data-pane=\"0\"]').click()"); await p.wait_for_timeout(700)
            await p.evaluate("()=>document.querySelector('.check').click()"); await p.wait_for_timeout(1500)
            await p.evaluate("()=>window.scrollTo(0,0)"); await shot('owl-shelf-lit')
            await p.evaluate("()=>document.querySelector('[data-act=\"ff\"][data-h=\"4\"]').click()")
            for i in range(2): await p.evaluate("()=>document.querySelector('[data-act=\"ff\"][data-h=\"4\"]').click()")
            await p.wait_for_timeout(300); await shot('owl-night')
            await p.evaluate("()=>document.querySelector('.rdot[data-pane=\"2\"]').click()"); await p.wait_for_timeout(700)
            await shot('shop-night')
            ims = [Image.open(f) for f in shots]; w = sum(i.width for i in ims[:3]); h = max(i.height for i in ims)
            sheet = Image.new('RGB', (ims[0].width*3, h*2), '#888')
            for k, im in enumerate(ims): sheet.paste(im, ((k % 3)*ims[0].width, (k//3)*h))
            sheet.save(f'{OUT}/_{scheme}.png'); await ctx.close()
        await b.close()
asyncio.run(main())

