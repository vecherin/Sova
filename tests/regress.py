"""Regression run for the Sova prototype.

Usage: python3 regress.py <url> <out_dir>
Runs fixed scenarios with a frozen clock (Europe/Riga) and seeded Math.random,
and writes for every checkpoint: state JSON (ids normalised), visible text, screenshot.
Compare two runs with compare.py.
"""
import asyncio, json, re, sys, os, datetime
from playwright.async_api import async_playwright

URL, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
KEY = 'sova-proto-v7'
SEED = r"""(()=>{let a=20261106;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();"""
T0 = datetime.datetime(2026, 11, 9, 10, 0, 0)  # Monday 10:00

def norm_ids(state):
    """Replace random ids with their order of first appearance so runs compare."""
    s = json.dumps(state, ensure_ascii=False, sort_keys=True)
    ids = {}
    def rep(m):
        v = m.group(2)
        if v not in ids: ids[v] = f'ID{len(ids)}'
        return f'{m.group(1)}"{ids[v]}"'
    s = re.sub(r'("(?:id|list|key)":\s*)"([a-z0-9]{5,9})"', rep, s)
    for v, k in list(ids.items()):
        s = s.replace(f'"{v}"', f'"{k}"')
    return json.loads(s)

class Run:
    def __init__(self, page, name):
        self.p, self.name, self.n, self.log = page, name, 0, []

    async def js(self, code, arg=None):
        return await self.p.evaluate(code, arg)

    async def click(self, sel):
        ok = await self.js("s=>{const e=document.querySelector(s);if(!e)return false;e.click();return true}", sel)
        if not ok: self.log.append(f'missing {sel}')
        await self.p.wait_for_timeout(250)

    async def opt(self, text, timeout=6000):
        """Click a conversation answer (option, pick or primary) by its visible text.
        Since v37 the owl may pause on a «Дальше» button (the week picture): step over it first."""
        for _ in range(3):
            have = await self.js("()=>[...document.querySelectorAll('#answers button')].map(b=>b.innerText.trim())")
            if text not in ' | '.join(have) and 'Дальше' in have:
                await self.p.locator('#answers button', has_text='Дальше').first.click(); await self.p.wait_for_timeout(900)
            else: break
        try:
            loc = self.p.locator('#answers button', has_text=text).first
            await loc.wait_for(state='visible', timeout=timeout)
            await loc.click()
        except Exception:
            have = await self.js("()=>[...document.querySelectorAll('#answers button')].map(b=>b.innerText)")
            self.log.append(f'no answer "{text}", have {have}')
        await self.p.wait_for_timeout(300)

    async def type_answer(self, text):
        try:
            inp = self.p.locator('#answers input').first
            await inp.wait_for(state='visible', timeout=6000)
            await inp.fill(text); await inp.press('Enter')
        except Exception:
            self.log.append(f'no input for "{text}"')
        await self.p.wait_for_timeout(300)

    async def drive(self, prefer=('Дальше', 'Да', 'Не сегодня', 'Пропустить', 'В другой раз', 'Потом'), limit=30):
        """Walk a conversation to its end: the first preferred answer, else the first one; picks — the first; text — «Тест»."""
        idle = 0
        for _ in range(limit):
            await self.p.wait_for_timeout(700)
            have = await self.js("()=>[...document.querySelectorAll('#answers button')].filter(b=>b.offsetParent).map(b=>b.innerText.trim())")
            inp = self.p.locator('#answers input:visible')
            if await inp.count():
                if await inp.first.get_attribute('type')=='date':
                    await inp.first.fill('2026-11-25')
                    await self.p.locator('#answers form button[type=submit]').first.click()
                else:
                    await inp.first.fill('Тест'); await inp.first.press('Enter')
                idle = 0; continue
            if not have:
                idle += 1
                if idle >= 2: return
                continue
            idle = 0
            picks = self.p.locator('#answers .pick')
            if await picks.count() and await self.p.locator('#pickDone').count():
                await picks.nth(0).click(); await self.p.locator('#pickDone').click(); continue
            choice = next((p for p in prefer if p in have), have[0])
            self.log_drive = getattr(self, 'log_drive', []) + [choice]
            await self.p.locator('#answers button:visible', has_text=choice).first.click()
        self.log.append('drive: conversation did not end')

    async def wait_finish(self):
        try:
            b = self.p.locator('#answers button.primary').last
            await b.wait_for(state='visible', timeout=6000)
            await b.click()
        except Exception:
            self.log.append('no finish button')
        await self.p.wait_for_timeout(400)

    async def snap(self, label, full=True):
        self.n += 1
        tag = f'{self.name}-{self.n:02d}-{label}'
        st = await self.js(f"()=>localStorage.getItem('{KEY}')")
        st = json.loads(st) if st else None
        if st and 'jar' in st: st['jar'] = len(st['jar'])  # v59: the firefly jar repeats task ids; keep only how many, so ids number as before
        st = norm_ids(st) if st else None
        # visible text without the live clock
        txt = await self.js("""()=>{const c=document.getElementById('clock');const old=c?c.textContent:'';if(c)c.textContent='';
          const t=document.body.innerText;if(c)c.textContent=old;return t}""")
        with open(f'{OUT}/{tag}.json', 'w') as f: json.dump(st, f, ensure_ascii=False, indent=1, sort_keys=True)
        with open(f'{OUT}/{tag}.txt', 'w') as f: f.write(txt)
        await self.p.screenshot(path=f'{OUT}/{tag}.png', full_page=full, animations='disabled')

async def new_page(b, scheme='light'):
    ctx = await b.new_context(viewport={'width': 430, 'height': 932}, color_scheme=scheme, locale='ru-RU',
                              timezone_id='Europe/Riga', reduced_motion='reduce')
    await ctx.add_init_script(SEED)
    page = await ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    await page.clock.set_fixed_time(T0)
    return ctx, page, errs

async def boot(r, clear=True):
    await r.p.goto(URL)
    if clear:
        await r.js("()=>localStorage.clear()")
        await r.p.reload()
    await r.p.wait_for_timeout(1300)

async def skip_tour(r):
    await r.js("()=>{const s=document.getElementById('coachSkip');if(s&&!document.getElementById('coach').hidden)s.click()}")
    await r.p.wait_for_timeout(300)

async def sample(r):
    await skip_tour(r)
    await r.click('[data-act="fillSample"]')

# ---------- scenarios ----------
async def sc_tour(r):
    await boot(r)
    await r.snap('tour1', full=False)
    await r.p.fill('#coachNameIn', 'Филя')
    await r.click('#coachName button[type="submit"], [form="coachName"]')
    await r.p.wait_for_timeout(600)
    for i in range(12):
        hidden = await r.js("()=>document.getElementById('coach').hidden")
        if hidden: break
        if i == 2: await r.snap('tour-step', full=False)
        has_lists = await r.js("()=>!!document.getElementById('coachMake')")
        if has_lists:
            await r.click('#coachUi .chipsel[data-n="Дом"]'); await r.click('#coachUi .chipsel[data-n="Работа"]')
            await r.click('#coachMake')
        elif await r.js("()=>!!document.getElementById('coachGo')"):
            await r.click('#coachGo')
        else:
            await r.click('#coachNext')
        await r.p.wait_for_timeout(500)
    await r.p.wait_for_timeout(600)
    await r.snap('after-tour')

async def sc_rooms(r):
    await boot(r); await sample(r)
    await r.js("()=>window.scrollTo(0,0)")
    await r.snap('home')
    # Mars's shop is the screen to the left of the owl; the goods stand under the room
    await r.click('.rdot[data-pane="2"]'); await r.p.wait_for_timeout(300); await r.snap('shop')
    await r.js("()=>document.getElementById('mars').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(300); await r.snap('shop-mars', full=False)
    await r.click('[data-act="buy"][data-food="bed"]'); await r.snap('shop-lack', full=False)
    await r.click('.rdot[data-pane="0"]'); await r.p.wait_for_timeout(300)
    for v in ['calendar', 'mail', 'lists']:
        await r.click(f'.dk[data-view="{v}"]')
        await r.snap(v)
        await r.click(f'#v-{v} [data-act="go"][data-view="home"]')
    await r.click('.dk[data-view="lists"]'); await r.click('.lrow[data-list]:not([data-list="inbox"])'); await r.snap('one-list')
    await r.click('#v-list [data-act="go"]'); await r.click('#v-lists [data-act="go"]')
    # tap the owl: care panel
    await r.js("()=>window.scrollTo(0,0)")
    await r.p.click('#owlSvg', position={'x': 120, 'y': 110}, force=True); await r.p.wait_for_timeout(400)
    await r.snap('care', full=False)
    # v55: the shop sells no books or room shelves any more (the library has them); the lantern is the streak
    await r.click('[data-act="rich"]'); await r.click('[data-act="rich"]'); await r.click('#walletChip'); await r.p.wait_for_timeout(300)
    await r.snap('shop-books')
    await r.click('.rdot[data-pane="0"]'); await r.p.wait_for_timeout(300); await r.snap('home-shelf', full=False)
    await r.js("()=>document.getElementById('lantern').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(300); await r.snap('lantern', full=False)

async def sc_morning(r):
    await boot(r); await sample(r)
    # a fresh morning: next morning with an unread morning letter
    await r.click('[data-act="nextMorning"]')
    await r.click('.dk[data-view="mail"]'); await r.snap('mail-morning')
    await r.click('#v-mail [data-act="openLetter"][data-kind="morning"]')
    await r.opt('Средне')
    await r.p.wait_for_timeout(1200)
    # keep or choose
    if await r.js("()=>[...document.querySelectorAll('#answers button')].some(b=>b.innerText.trim()==='Поменять')"):
        await r.opt('Поменять')
    await r.p.wait_for_timeout(600)
    picks = r.p.locator('#answers .pick')
    if await picks.count():
        await picks.nth(0).click(); await picks.nth(1).click()
        await r.click('#pickDone')
    await r.p.wait_for_timeout(1200)
    if await r.js("()=>[...document.querySelectorAll('#answers .opt')].some(b=>b.innerText.trim()==='Да')"):
        await r.opt('Да')
    await r.snap('morning-chat', full=False)
    await r.drive()
    await r.snap('after-morning')

async def sc_tasks(r):
    await boot(r); await sample(r)
    await r.js("()=>window.scrollTo(0,0)")
    # complete two tasks of today
    for i in range(2):
        await r.click('#todayBody .row:not(.done) .check')
        await r.p.wait_for_timeout(1200)
    await r.snap('two-done')
    # editor: new task with due, list and steps
    await r.click('.dk-plus'); await r.p.wait_for_timeout(300)
    await r.p.fill('#edTitle', 'Купить подарок')
    await r.click('[data-ed="open-due"]'); await r.snap('ed-due', full=False)
    await r.click('[data-ed="dueset"]')
    await r.click('[data-ed="open"][data-v="list"]'); await r.click('[data-ed="list"][data-v]:nth-of-type(2)')
    await r.click('[data-ed="open-steps"]')
    try:
        await r.p.fill('#edStep', 'Выбрать магазин'); await r.p.press('#edStep', 'Enter')
    except Exception: r.log.append('no edStep')
    await r.click('[data-ed="plan"]'); await r.snap('ed-full', full=False)
    await r.click('[data-ed="save"]'); await r.p.wait_for_timeout(400)
    # finish everything for today
    for i in range(6):
        if not await r.js("()=>!!document.querySelector('#todayBody .row:not(.done) .check')"): break
        await r.click('#todayBody .row:not(.done) .check'); await r.p.wait_for_timeout(1100)
    await r.js("()=>window.scrollTo(0,0)")
    await r.snap('all-done')

async def sc_evening(r):
    await boot(r); await sample(r)
    await r.click('#todayBody .row:not(.done) .check'); await r.p.wait_for_timeout(1200)
    await r.click('[data-act="eveningNow"]')
    await r.click('.dk[data-view="mail"]'); await r.snap('mail-evening')
    await r.click('#v-mail [data-act="openLetter"][data-kind="evening"]')
    await r.opt('Не очень'); await r.opt('Нормально'); await r.opt('Не хватило времени')
    await r.opt('Разобрать по одному')
    await r.opt('На завтра'); await r.opt('В календарь'); await r.opt('На завтра')
    await r.p.wait_for_timeout(1000)
    # v46: a line for the diary before tomorrow
    inp = r.p.locator('#answers input:visible')
    if await inp.count():
        await r.snap('evening-diary', full=False)
        await inp.first.fill('Дошла до бассейна впервые за месяц'); await inp.first.press('Enter'); await r.p.wait_for_timeout(1500)
    if await r.js("()=>!!document.querySelector('#answers .pick')"):
        await r.p.locator('#answers .pick').first.click(); await r.click('#pickDone')
    await r.p.wait_for_timeout(1000)
    if await r.js("()=>[...document.querySelectorAll('#answers .opt')].some(b=>b.innerText.trim()==='Да, хватит')"):
        await r.opt('Да, хватит')
    await r.snap('evening-chat', full=False)
    await r.wait_finish()
    await r.snap('after-evening')
    await r.click('#diaryThing'); await r.p.wait_for_timeout(300); await r.snap('diary')

async def sc_days(r):
    await boot(r); await sample(r)
    await r.click('[data-act="ff"][data-h="4"]'); await r.click('[data-act="ff"][data-h="4"]')
    await r.js("()=>window.scrollTo(0,0)"); await r.snap('evening-nothing-done')
    await r.click('[data-act="nextMorning"]'); await r.js("()=>window.scrollTo(0,0)"); await r.snap('next-morning')
    await r.click('[data-act="ff"][data-h="24"]'); await r.js("()=>window.scrollTo(0,0)"); await r.snap('two-days')
    # sick: buy medicine in the shop
    await r.click('[data-act="rich"]'); await r.click('#walletChip'); await r.snap('shop-sick')
    await r.click('#v-shop [data-act="buy"][data-food="med"], #v-shop [data-act="buy"][data-item="med"], #shopCare button')
    await r.p.wait_for_timeout(600); await r.snap('after-med')
    await r.click('.rdot[data-pane="0"]')
    for i in range(4): await r.click('[data-act="ff"][data-h="24"]')
    await r.p.wait_for_timeout(400); await r.snap('gone', full=False)

async def sc_hunger(r):
    await boot(r); await sample(r)
    await r.click('[data-act="starve"][data-h="15"]'); await r.js("()=>window.scrollTo(0,0)")
    await r.snap('angry')
    await r.p.click('#owlSvg', position={'x': 120, 'y': 110}, force=True); await r.p.wait_for_timeout(400)
    await r.click('[data-care="open"]'); await r.p.wait_for_timeout(300); await r.snap('feed-panel', full=False)
    await r.click('#careFeed [data-food], #careFeed button'); await r.p.wait_for_timeout(1500)
    await r.snap('fed', full=False)

async def sc_week(r):
    await boot(r); await sample(r)
    await r.click('[data-act="weekNow"]'); await r.click('.dk[data-view="mail"]')
    await r.click('#v-mail [data-act="openLetter"][data-kind="week"]')
    await r.opt('Да, давай'); await r.p.wait_for_timeout(1500)
    if await r.js("()=>!!document.querySelector('#answers .pick')"):
        await r.p.locator('#answers .pick').first.click()
    await r.p.wait_for_timeout(800); await r.opt('Всё важно')  # v32: «что самое важное?» instead of «чем ещё гордишься»
    await r.p.wait_for_timeout(800)
    for i in range(14):
        done = await r.js("()=>document.getElementById('chat').hidden")
        if done: break
        if await r.js("()=>!!document.querySelector('#answers button.primary:not([disabled])')") and not await r.js("()=>!!document.querySelector('#answers .pick')"):
            break
        if await r.js("()=>!!document.querySelector('#answers .pick')"):
            await r.p.locator('#answers .pick').first.click()
            if await r.js("()=>!!document.getElementById('pickDone')"): await r.click('#pickDone')
        elif await r.js("()=>!!document.querySelector('#answers .scale')"):
            await r.p.locator('#answers .scale .opt').nth(3).click()
        elif await r.js("()=>!!document.querySelector('#answers input')"):
            await r.type_answer('Позвонить')
        else:
            opts = await r.js("()=>[...document.querySelectorAll('#answers .opt')].map(b=>b.innerText.trim())")
            if not opts: await r.p.wait_for_timeout(700); continue
            pref = [o for o in opts if o in ('Оставить на следующую неделю', 'Не хватило времени', 'Не сейчас', 'Остаётся', 'Оставить пока')]
            await r.opt(pref[0] if pref else opts[0])
        await r.p.wait_for_timeout(700)
    await r.snap('week-chat', full=False)
    await r.wait_finish()
    await r.snap('after-week')

async def sc_goals(r):
    await boot(r); await sample(r)
    await r.js("()=>window.scrollTo(0,0)")
    # the window screen: pots on the sill (one droops: a task is overdue) and every goal listed under the room
    await r.click('.rdot[data-pane="1"]'); await r.p.wait_for_timeout(300); await r.snap('window')
    await r.js("()=>document.querySelector('.pot[data-act=\"goal\"]')?.dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    await r.p.wait_for_timeout(400); await r.snap('goal-sheet', full=False)
    await r.click('#goalSheet [data-g="askdel"]'); await r.click('#goalSheet [data-g="del"]')
    await r.click('.rdot[data-pane="1"]'); await r.p.wait_for_timeout(300)
    await r.js("()=>document.querySelector('.pot[data-act=\"goal\"]')?.dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    await r.p.wait_for_timeout(400); await r.snap('goal-wilting', full=False)
    await r.js("()=>document.getElementById('goalSheet').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(300)
    # a new goal through «+» → «Цель»: why, how, three new tasks, a deadline; no seed yet, so it waits
    await r.click('.rdot[data-pane="0"]')
    await r.click('.dk-plus'); await r.p.wait_for_timeout(400)
    await r.p.fill('#edTitle', 'Связать шарф'); await r.click('#editor [data-ed="asgoal"]')
    await r.p.wait_for_timeout(1200)
    await r.opt('Для радости'); await r.type_answer('Шарф готов'); await r.opt('Вполне реально')
    await r.opt('Придумаем новые')
    await r.type_answer('Купить пряжу'); await r.type_answer('Связать половину'); await r.type_answer('Связать вторую половину'); await r.opt('Это все дела')
    await r.opt('Через два месяца')
    for day in ['2026-11-12','2026-11-20','2026-12-01']:
        await r.p.fill('#answers input[aria-label="Срок дела"]',day,timeout=5000)
        await r.p.locator('#answers form button[type=submit]').click()
    await r.p.wait_for_timeout(2400); await r.opt('Потом'); await r.p.wait_for_timeout(700)  # v31: no seed — «В лавку / Потом»
    await r.snap('goal-chat', full=False)
    await r.drive(); await r.p.wait_for_timeout(400); await r.snap('goal-created')
    # buy a seed and plant the waiting goal from the list under the window
    await r.click('#walletChip'); await r.p.wait_for_timeout(300)
    await r.click('[data-act="buy"][data-food="seed_lemon"]'); await r.snap('seed-bought')
    await r.click('.rdot[data-pane="1"]'); await r.p.wait_for_timeout(300)
    await r.js("()=>[...document.querySelectorAll('#goalsList .grow')].find(b=>b.textContent.includes('Связать шарф'))?.click()")
    await r.p.wait_for_timeout(400); await r.snap('goal-waiting', full=False)
    await r.click('#goalSheet [data-g="plant"]'); await r.p.wait_for_timeout(500); await r.snap('planted')
    # all its tasks done: the star is lit
    await r.js("()=>[...document.querySelectorAll('#goalsList .grow')].find(b=>b.textContent.includes('Связать шарф'))?.click()")
    await r.p.wait_for_timeout(400)
    for i in range(3):
        await r.click('#goalSheet .gstep:not(.done) .box'); await r.p.wait_for_timeout(250)
    await r.snap('all-steps', full=False)
    await r.click('#goalSheet [data-g="harvest"]'); await r.p.wait_for_timeout(700); await r.opt('Горжусь собой')
    await r.p.wait_for_timeout(600); await r.wait_finish(); await r.p.wait_for_timeout(400); await r.snap('star')
    if await r.p.locator('#fruitShelf').count():
        await r.click('#fruitDialog button')
        assert not await r.p.locator('#basketRows button').count()
        await r.click('.rdot[data-pane="0"]')
        await r.p.wait_for_timeout(650)
        await r.click('#hudHunger')
        await r.click('#careFeed [data-fruit="lemon"]')
        assert 'мясо' in await r.p.inner_text('#say')
        await r.click('.rdot[data-pane="1"]')
        await r.p.wait_for_timeout(650)
        await r.click('[data-act="fruitShop"]')
        await r.p.wait_for_timeout(650)
        balance=int(await r.p.inner_text('#feathers'))
        await r.click('#marketRows [data-fruit="lemon"]')
        assert int(await r.p.inner_text('#feathers'))==balance+25
        assert 'Лимон' not in await r.p.text_content('#basketRows')
        await r.snap('fruit-sold', full=False)
        await r.click('.rdot[data-pane="1"]')
        await r.p.wait_for_timeout(600)
    # gather tasks of a list into a goal
    await r.click('.dk[data-view="lists"]'); await r.p.wait_for_timeout(300)
    await r.click('.lrow[data-view="list"]:not([data-list="inbox"])'); await r.p.wait_for_timeout(300)
    await r.click('[data-act="listMenu"]'); await r.click('[data-act="gatherList"]')
    for i in range(3):
        await r.click('[data-act="gatherPick"][aria-pressed="false"]')
    await r.snap('gather', full=False)
    await r.click('[data-act="gatherGo"]'); await r.p.wait_for_timeout(1200)
    await r.type_answer('Порядок дома'); await r.opt('Для радости'); await r.type_answer('Дома чисто'); await r.opt('Страшновато, но хочу')
    await r.p.wait_for_timeout(900); await r.opt('Через месяц'); await r.p.wait_for_timeout(800)
    for _ in range(3):
        if not await r.p.locator('#answers input[type=date]').count(): break
        await r.p.locator('#answers button.link').first.click()
    await r.p.wait_for_timeout(1600); await r.opt('Потом')
    await r.drive(); await r.p.wait_for_timeout(400); await r.snap('gathered')

async def sc_extras(r):
    await boot(r); await sample(r)
    # plenty of leaves: buy the shelves, books, every new seed; the shelf in the room; swap a goal on the sill
    await r.click('[data-act="rich500"]'); await r.click('#walletChip'); await r.p.wait_for_timeout(300)
    for k in ['seed_mandarin', 'seed_avocado', 'seed_mango', 'seed_cactus']:
        await r.click(f'[data-act="buy"][data-food="{k}"]')
    await r.snap('shop-books')
    await r.click('.rdot[data-pane="0"]'); await r.p.wait_for_timeout(400); await r.snap('owl-shelves', full=False)
    await r.click('.rdot[data-pane="1"]'); await r.p.wait_for_timeout(300)
    await r.js("()=>document.querySelector('.pot[data-act=\"goal\"]')?.dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(400)
    await r.click('#goalSheet [data-g="unpotask"]'); await r.click('#goalSheet [data-g="unpot"]'); await r.p.wait_for_timeout(300)  # v29: asks first, the plant is lost
    await r.js("()=>[...document.querySelectorAll('#goalsList .grow')].find(b=>b.textContent.includes('Выучить'))?.click()"); await r.p.wait_for_timeout(400)
    await r.click('#goalSheet [data-g="plant"]'); await r.click('#goalSheet [data-g="seed"][data-v="mango"]'); await r.p.wait_for_timeout(400)
    # a third goal from a list fills the sill; then the goal taken off can come back in place of another
    await r.click('.dk[data-view="lists"]'); await r.p.wait_for_timeout(300)
    await r.click('.lrow[data-view="list"]:not([data-list="inbox"])'); await r.p.wait_for_timeout(300)
    await r.click('[data-act="listMenu"]'); await r.click('[data-act="gatherList"]')
    for i in range(3):
        await r.click('[data-act="gatherPick"][aria-pressed="false"]')
    await r.click('[data-act="gatherGo"]'); await r.p.wait_for_timeout(1200)
    await r.type_answer('Порядок дома'); await r.opt('Для радости'); await r.type_answer('Дома чисто'); await r.opt('Вполне реально')
    await r.p.wait_for_timeout(900); await r.opt('Через месяц'); await r.drive(prefer=('Авокадо', 'Дальше', 'Да', 'Не сейчас')); await r.p.wait_for_timeout(400)
    await r.js("()=>[...document.querySelectorAll('#goalsList .grow')].find(b=>b.textContent.includes('Пробежать'))?.click()"); await r.p.wait_for_timeout(400)
    await r.snap('goal-off-sill', full=False)
    await r.click('#goalSheet [data-g="swapstart"]'); await r.snap('goal-swap', full=False)
    await r.click('#goalSheet [data-g="swap"]'); await r.p.wait_for_timeout(500); await r.snap('swapped', full=False)
    await r.click('[data-act="blooms"]'); await r.p.wait_for_timeout(500); await r.snap('blooms', full=False); await r.click('[data-act="blooms"]')
    await r.click('.rdot[data-pane="0"]'); await r.p.wait_for_timeout(300)
    # a list's colour
    await r.click('.dk[data-view="lists"]'); await r.p.wait_for_timeout(300)
    await r.click('.lrow[data-view="list"]:not([data-list="inbox"])'); await r.p.wait_for_timeout(300)
    await r.click('[data-act="listMenu"]'); await r.click('[data-act="colorList"]'); await r.snap('list-colors', full=False)
    await r.click('[data-act="listColor"][data-c="#8C6A8E"]'); await r.snap('list-colored', full=False)
    # repeating on chosen weekdays
    await r.click('#listTasks .rbody'); await r.p.wait_for_timeout(400)
    await r.click('#editor [data-ed="open-due"]'); await r.click('#editor [data-ed="open"][data-v="repeat"]')
    await r.click('#editor [data-ed="repset"][data-v="1,2,3,4,5"]'); await r.click('#editor [data-ed="open"][data-v="repeat"]')
    await r.click('#editor [data-ed="repday"][data-v="5"]'); await r.snap('repeat-days', full=False)
    await r.click('#editor [data-ed="save"]'); await r.p.wait_for_timeout(300); await r.snap('repeat-row', full=False)
    # v46: repeat by a 2/2 shift schedule — set the schedule once, then «в рабочие дни»
    await r.click('#listTasks .rbody'); await r.p.wait_for_timeout(400)
    await r.click('#editor [data-ed="open"][data-v="repeat"]'); await r.click('#editor [data-ed="shiftedit"]'); await r.snap('shift-setup', full=False)
    await r.click('#editor [data-ed="shiftsave"]'); await r.snap('shift-options', full=False)
    await r.click('#editor [data-ed="shiftset"][data-v="work"]'); await r.click('#editor [data-ed="save"]'); await r.p.wait_for_timeout(300)
    r.log.append('shift days: %s' % await r.js("()=>{const s=JSON.parse(localStorage.getItem('sova-proto-v7'));const x=s.tasks.find(y=>y.shift);return [s.shift, x&&x.shift, x&&x.planned]}"))
    await r.snap('shift-row', full=False)
    # the lantern: a task done and the rest moved — the day counts; tapping gives advice
    await r.click('.dk[data-view="lists"]'); await r.click('.dk[data-view="lists"]'); await r.p.wait_for_timeout(300)
    await r.js("()=>window.scrollTo(0,0)")
    await r.js("()=>document.getElementById('lantern').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(300); await r.snap('lantern-wait', full=False)
    await r.click('#todaySec .check'); await r.p.wait_for_timeout(900); await r.snap('lantern-partial', full=False)
    await r.js("()=>document.querySelectorAll('#todaySec [data-act=\"done\"]').forEach((b,i)=>{if(i>0)b.click()})"); await r.p.wait_for_timeout(1200)
    await r.js("()=>window.scrollTo(0,0)"); await r.snap('lantern-full', full=False)
    for i in range(3):
        await r.js("()=>document.getElementById('lantern').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(200)
    await r.snap('lantern-tip', full=False)
    # the bell: Mars away, then back
    await r.click('[data-act="marsAway"]'); await r.p.wait_for_timeout(700); await r.snap('mars-away', full=False)
    await r.js("()=>document.querySelector('.bell').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(700); await r.snap('bell', full=False)

async def sc_dark(r):
    await boot(r); await sample(r)
    await r.js("()=>window.scrollTo(0,0)"); await r.snap('dark-home')
    await r.click('.dk[data-view="calendar"]'); await r.snap('dark-cal')
    await r.click('#v-calendar [data-act="go"]')
    await r.click('[data-act="eveningNow"]'); await r.click('.dk[data-view="mail"]')
    await r.click('#v-mail [data-act="openLetter"][data-kind="evening"]')
    await r.p.wait_for_timeout(2000); await r.snap('dark-chat', full=False)

async def sc_moods(r):
    await boot(r); await sample(r)
    for m in ['happy', 'sad', 'hungry', 'sulky', 'angry', 'sick', 'sleep']:
        await r.click(f'[data-act="preview"][data-mood="{m}"]'); await r.p.wait_for_timeout(500)
        await r.js("()=>window.scrollTo(0,0)")
        el = r.p.locator('#scene')
        r.n += 1
        await el.screenshot(path=f'{OUT}/{r.name}-{r.n:02d}-mood-{m}.png', animations='disabled')

async def sc_rest(r):
    # a day off (v42): «Сегодня отдохну» in the morning, one reminder about an overdue task, then a calm evening
    await boot(r); await sample(r)
    await r.click('[data-act="nextMorning"]')
    await r.click('.dk[data-view="mail"]'); await r.click('#v-mail [data-act="openLetter"][data-kind="morning"]')
    await r.opt('Мало'); await r.p.wait_for_timeout(1200)
    if await r.js("()=>[...document.querySelectorAll('#answers button')].some(b=>b.innerText.trim()==='Не сейчас')"):
        await r.opt('Не сейчас'); await r.p.wait_for_timeout(1200)
    await r.opt('Сегодня отдохну'); await r.p.wait_for_timeout(1500); await r.snap('rest-remind', full=False)
    await r.opt('Сегодня отдыхаю'); await r.p.wait_for_timeout(2000); await r.snap('rest-ok', full=False)
    await r.wait_finish(); await r.click('.rdot[data-pane="0"]'); await r.snap('rest-room', full=False)
    await r.js("()=>document.getElementById('lantern').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(300); await r.snap('rest-lantern', full=False)
    await r.click('[data-act="eveningNow"]'); await r.click('.dk[data-view="mail"]')
    await r.click('#v-mail [data-act="openLetter"][data-kind="evening"]'); await r.p.wait_for_timeout(2500)
    await r.snap('rest-evening', full=False)
    await r.p.wait_for_timeout(1500); await r.snap('rest-after')

async def sc_closex(r):
    # v45: the talk reached «Завершить», she closes it with ✕ — the letter counts as read and does not come back
    await boot(r); await sample(r)
    await r.click('[data-act="eveningNow"]'); await r.click('.dk[data-view="mail"]')
    await r.click('#v-mail [data-act="openLetter"][data-kind="evening"]')
    for _ in range(30):
        await r.p.wait_for_timeout(800)
        have = await r.js("()=>[...document.querySelectorAll('#answers button')].filter(b=>b.offsetParent).map(b=>b.innerText.trim())")
        if any(h.startswith('Завершить') for h in have): break
        inp = r.p.locator('#answers input:visible')
        if await inp.count(): await inp.first.fill('Тест'); await inp.first.press('Enter'); continue
        if await r.p.locator('#pickDone:enabled').count(): await r.p.locator('#pickDone').click(); continue
        if await r.p.locator('#answers .pick').count(): await r.p.locator('#answers .pick').first.click(); continue
        if have: await r.p.locator('#answers button:visible').first.click()
    await r.click('[data-act="chatClose"]'); await r.p.wait_for_timeout(500)
    st = await r.js("()=>JSON.parse(localStorage.getItem('sova-proto-v7')).letters.filter(l=>l.kind==='evening').map(l=>l.read)")
    r.log.append('evening letters after ✕: %s' % st)
    await r.click('.dk[data-view="mail"]'); await r.snap('closex-mail', full=False)

async def sc_coach(r):
    # v47: the owl-coach bridge — copy the opening (with the diary), paste a plan back: a new goal, then new tasks for it
    await boot(r); await sample(r)
    try: await r.p.context.grant_permissions(['clipboard-read','clipboard-write'])
    except Exception: pass
    await r.js("()=>{(JSON.parse(localStorage.getItem('sova-proto-v7')));}")
    await r.js("()=>{const s=JSON.parse(localStorage.getItem('sova-proto-v7'));s.diary=[{id:'d1',day:s.day,text:'Сходила на пробное занятие по рисованию',at:Date.now()}];localStorage.setItem('sova-proto-v7',JSON.stringify(s))}")
    await r.p.reload(); await r.p.wait_for_timeout(800)
    await r.click('.rdot[data-pane="1"]'); await r.p.wait_for_timeout(500)
    await r.js("()=>{window.__opened=[];window.open=u=>{window.__opened.push(u);return null}}")  # v49: the chat opens right away
    await r.click('#goalsSec [data-act="coach"]'); await r.p.wait_for_timeout(600)
    r.log.append('opened: %s' % await r.js("()=>window.__opened"))
    clip = await r.js("()=>navigator.clipboard.readText().catch(()=>'')")
    r.log.append('first copy: %d chars, setup %s, data %s, diary %s' % (len(clip), 'Сова-коуч' in clip, 'Из совы' in clip, 'рисованию' in clip))
    await r.click('#goalsSec [data-act="coach"]'); await r.p.wait_for_timeout(600)
    clip2 = await r.js("()=>navigator.clipboard.readText().catch(()=>'')")
    r.log.append('next copy: %d chars, setup %s, data %s' % (len(clip2), 'Как говорить' in clip2, 'Из совы' in clip2))
    await r.snap('coach-copied', full=False)
    plan = "Отлично, вот итог!\n\n**ПЛАН ДЛЯ СОВЫ**\nЦель: Научиться рисовать акварелью\nЗачем: чтобы было своё спокойное хобби\nКак пойму: нарисую открытку маме\nСрок: 2027-02-28\nДела:\n- Купить краски и бумагу\n- Пройти первый урок\n- Нарисовать три пейзажа\nКОНЕЦ\n\nСкопируй блок!"
    await r.click('#goalsSec [data-act="pastePlan"]'); await r.p.wait_for_timeout(500)
    await r.p.fill('#planIn', plan); await r.click('#planSheet [data-p="read"]'); await r.snap('coach-preview', full=False)
    await r.click('#planSheet [data-p="add"]'); await r.p.wait_for_timeout(900); await r.snap('coach-added', full=False)
    await r.click('#goalSheet [data-g="close"]'); await r.p.wait_for_timeout(400)
    await r.click('#goalsSec [data-act="pastePlan"]'); await r.p.wait_for_timeout(500)
    await r.p.fill('#planIn', "ПЛАН ДЛЯ СОВЫ\nЦель: научиться рисовать акварелью\nСрок: 2027-03-15\nДела:\n1. Пройти первый урок\n2. Найти кружок рядом с домом\nКОНЕЦ")
    await r.click('#planSheet [data-p="read"]'); await r.snap('coach-update', full=False); await r.click('#planSheet [data-p="add"]'); await r.p.wait_for_timeout(600)
    st = await r.js("()=>{const s=JSON.parse(localStorage.getItem('sova-proto-v7'));const g=s.goals.find(x=>x.title==='Научиться рисовать акварелью');return [s.goals.filter(x=>/акварел/i.test(x.title)).length,g&&g.due,s.tasks.filter(x=>g&&x.goal===g.id).map(x=>x.title)]}")
    r.log.append('goal: %s' % st)
    await r.click('#planSheet [data-p="close"]') if await r.js("()=>!document.getElementById('planSheet').hidden") else None
    await r.click('#goalsSec [data-act="pastePlan"]'); await r.p.fill('#planIn', 'просто текст без плана'); await r.click('#planSheet [data-p="read"]'); await r.snap('coach-bad', full=False)

async def sc_duemove(r):
    # v50: a task due today moves into today by itself in the morning, and the owl says so
    await boot(r); await sample(r)
    await r.js("()=>{const s=JSON.parse(localStorage.getItem('sova-proto-v7'));const d=new Date(Date.now()+s.offset+86400000);const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');s.tasks.push({id:'due1',title:'Оплатить кружок',list:s.lists[0].id,due:k,reminder:null,reminded:false,repeat:false,steps:[],planned:null,done:false,doneAt:null,created:Date.now()});localStorage.setItem('sova-proto-v7',JSON.stringify(s))}")
    await r.p.reload(); await r.p.wait_for_timeout(600)
    await r.click('[data-act="nextMorning"]'); await r.p.wait_for_timeout(600)
    r.log.append('due task: %s' % await r.js("()=>{const s=JSON.parse(localStorage.getItem('sova-proto-v7'));const x=s.tasks.find(y=>y.id==='due1');return [x.due,x.planned,document.getElementById('say').textContent]}"))
    await r.snap('due-moved', full=False)

async def sc_library(r):
    # v55: Mars's note → the key → the round door → the hall → the library; books, the norm, the log into the fire, the woodpile, medals
    await boot(r); await sample(r)
    await r.js("()=>{const s=JSON.parse(localStorage.getItem(KEYNAME));s.startDay='2026-11-01';localStorage.setItem(KEYNAME,JSON.stringify(s))}".replace('KEYNAME', repr(KEY)))
    await r.p.reload(); await r.p.wait_for_timeout(900)
    await r.click('.dk[data-view="mail"]'); await r.snap('mars-letter', full=False)
    await r.click('[data-act="openLetter"][data-kind="mars"]'); await r.p.wait_for_timeout(1800)
    await r.drive(); await r.p.wait_for_timeout(600)
    r.log.append('key: %s' % await r.js("()=>!!JSON.parse(localStorage.getItem(%r)).lib" % KEY))
    await r.js("()=>window.scrollTo(0,0)"); await r.snap('door', full=False)
    await r.js("()=>document.querySelector('.hobbit-door').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(400); await r.snap('hall', full=False)
    await r.js("()=>document.querySelector('.hall-door').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(400); await r.snap('library-empty')
    room=r.p.frame_locator('#homeRoom')
    async def open_shelf():
        if not await room.locator('#library').is_visible():
            await room.locator('[data-room-row="0"] .fixedSpine:nth-of-type(4)').click()
        await room.locator('#addTitle').wait_for()
    for t, a, k, n, st in [('Три товарища', 'Ремарк', 'paper', '480', 'reading'), ('Маленький принц', 'Экзюпери', 'paper', '96', 'want'), ('Война и мир', 'Толстой', 'ebook', '', 'reading')]:
        await open_shelf(); await room.locator('#addTitle').click()
        await r.p.fill('#bkTitle',t); await r.p.fill('#bkAuthor',a)
        if k=='ebook': await r.click('#libSheet [data-kind="ebook"]')
        if n: await r.p.fill('#bkPages',n)
        if st=='want': await r.click('#libSheet [data-st="want"]')
        await r.click('#libSheet [type=submit]');await r.p.wait_for_timeout(450)
    await open_shelf()
    await room.locator('#fullLib').click();await room.locator('#fullNorm').click()
    await r.click('#libSheet [data-norm="20"]');await r.click('#libSheet [type=submit]');await r.p.wait_for_timeout(450)
    await open_shelf()
    await room.locator('#titles .cover',has_text='Три товарища').click()
    await room.locator('#logBook').click();await room.locator('#finishedPos').fill('45');await room.locator('#finishedSave').click()
    await room.locator('#progressAck').wait_for()
    state=await r.js("()=>JSON.parse(localStorage.getItem(%r))" % KEY)
    assert state['lib']['books'][0]['pos']==45 and state['lib']['norm']==20 and state['lib']['logs']==2
    assert state['lib']['log'][state['day']]==45 and 1 in state['medals']['read']
    r.log.append('after log: 45 страниц, норма 20, два запасных полена, медаль за чтение')
    await r.snap('library-norm')
    await room.locator('#dismiss').click()
    await room.locator('#hearthTap').evaluate("e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    await r.p.wait_for_timeout(500)
    r.log.append('fire: %s' % await r.js("()=>[window.SovaHome.fire,document.getElementById('say').textContent]"))
    await r.snap('library-fire')

async def sc_inbox(r):
    # v53: a task written without a list or date is easy to find — «Входящие» in Lists, and in the calendar
    await boot(r); await sample(r)
    await r.click('.dk-plus'); await r.p.wait_for_timeout(400)
    await r.p.fill('#edTitle', 'Позвонить в ателье'); await r.click('#editor [data-ed="save"]'); await r.p.wait_for_timeout(400)
    r.log.append('say: %s' % await r.js("()=>document.getElementById('say').textContent"))
    await r.click('.dk[data-view="lists"]'); await r.p.wait_for_timeout(300); await r.snap('lists-inbox', full=False)
    await r.click('#listCards [data-list="inbox"]'); await r.p.wait_for_timeout(300)
    r.log.append('inbox list has it: %s' % await r.js("()=>document.getElementById('listTasks').textContent.includes('Позвонить в ателье')"))
    await r.snap('inbox-list', full=False)
    await r.click('.dk[data-view="calendar"]'); await r.p.wait_for_timeout(300)
    r.log.append('calendar has it: %s' % await r.js("()=>document.getElementById('v-calendar').textContent.includes('Позвонить в ателье')"))

async def sc_tree(r):
    # v59: in December — buy both garlands in Mars's shop, open the tree sheet in the hall, take toys off, switch how the lights shine
    await r.p.clock.set_fixed_time(datetime.datetime(2026, 12, 7, 10, 0, 0))
    await boot(r); await sample(r)
    await r.js("()=>{const s=JSON.parse(localStorage.getItem(KEYNAME));s.startDay='2026-11-01';s.feathers=80;localStorage.setItem(KEYNAME,JSON.stringify(s))}".replace('KEYNAME', repr(KEY)))
    await r.p.reload(); await r.p.wait_for_timeout(900)
    await r.click('.dk[data-view="mail"]'); await r.click('[data-act="openLetter"][data-kind="mars"]'); await r.p.wait_for_timeout(1800)
    await r.drive(); await r.p.wait_for_timeout(600)
    await r.js("()=>{window.scrollTo(0,0);document.querySelector('.rdot[data-pane=\"2\"]').click()}"); await r.p.wait_for_timeout(500)
    for k in ['gar_warm', 'gar_multi', 'orn_red', 'orn_star']:
        await r.js("k=>{const b=document.querySelector('[data-act=\"buy\"][data-food=\"'+k+'\"]');if(b)b.click()}", k)
        await r.p.wait_for_timeout(250)
    r.log.append('bought: %s' % await r.js("()=>JSON.stringify(JSON.parse(localStorage.getItem(%r)).xmas)" % KEY))
    await r.snap('tree-shop', full=False)
    await r.js("()=>{window.scrollTo(0,0);document.querySelector('.rdot[data-pane=\"0\"]').click()}"); await r.p.wait_for_timeout(500)
    await r.js("()=>document.querySelector('.hobbit-door').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(400)
    await r.snap('tree-hall', full=False)
    await r.js("()=>document.querySelector('.xmas').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); await r.p.wait_for_timeout(500)
    await r.snap('tree-sheet', full=False)
    for sel in ['[data-tr="lights"]', '[data-tr="gar_multi"]', '[data-gm="chase"]']:
        await r.js("s=>document.querySelector(s).click()", sel); await r.p.wait_for_timeout(200)
    r.log.append('hall: orn=%s mode=%s' % (await r.js("()=>document.getElementById('hallScene').dataset.orn"), await r.js("()=>document.getElementById('hallScene').dataset.gmode")))
    await r.js("()=>document.querySelector('[data-tr=\"close\"]').click()"); await r.p.wait_for_timeout(400)
    await r.snap('tree-after', full=False)

async def sc_pause(r):
    # v59: «Пуховые дни» — start from the care panel, three days pass: no hunger, no illness, no letters, the lantern waits;
    # «Мне лучше» — goal deadlines move on by the days of the pause
    await boot(r); await sample(r)
    st = lambda: r.js("()=>{const s=JSON.parse(localStorage.getItem(%r));return {h:Math.round(s.hunger),streak:s.streak,sick:!!s.sick,gone:s.gone||null,pause:!!s.pause,letters:s.letters.filter(l=>!l.read).map(l=>l.kind).join(','),due:(s.goals||[]).filter(g=>!g.doneAt).map(g=>g.due).join(','),today:s.tasks.filter(x=>x.planned===s.day).length}}" % KEY)
    r.log.append('before: %s' % await st())
    await r.click('.dk[data-view="lists"]'); await r.p.wait_for_timeout(300); await r.snap('pause-entry', full=False)
    await r.click('#pauseBtn'); await r.p.wait_for_timeout(400)
    await r.click('[data-pk="sick"]'); await r.p.wait_for_timeout(500); await r.snap('pause-sheet', full=False)
    await r.click('[data-ps="0"]'); await r.p.wait_for_timeout(900)
    r.log.append('started: %s' % await st())
    await r.js("()=>window.scrollTo(0,0)"); await r.snap('pause-room', full=False)
    await r.p.clock.set_fixed_time(T0 + datetime.timedelta(days=3, hours=9))
    await r.p.reload(); await r.p.wait_for_timeout(1200)
    r.log.append('3 days later: %s say=%s' % (await st(), await r.js("()=>document.getElementById('say').textContent")))
    await r.click('[data-act="pauseBetter"]'); await r.p.wait_for_timeout(500)
    r.log.append('better? say=%s' % await r.js("()=>document.getElementById('say').textContent"))
    await r.js("()=>window.scrollTo(0,0)"); await r.snap('pause-better', full=False)
    await r.click('[data-act="pauseEnd"]'); await r.p.wait_for_timeout(900)
    r.log.append('ended: %s say=%s' % (await st(), await r.js("()=>document.getElementById('say').textContent")))
    await r.js("()=>window.scrollTo(0,0)"); await r.snap('pause-end', full=False)

async def sc_trip(r):
    # v59: «Отпуск» — the owl flies off with her suitcase; a postcard on the third day; «Я вернулась» — she is home
    await boot(r); await sample(r)
    st = lambda: r.js("()=>{const s=JSON.parse(localStorage.getItem(%r));return {h:Math.round(s.hunger),streak:s.streak,pause:s.pause&&s.pause.kind,letters:s.letters.filter(l=>!l.read).map(l=>l.kind).join(',')}}" % KEY)
    await r.click('.dk[data-view="lists"]'); await r.p.wait_for_timeout(300); await r.snap('pause-entry', full=False)
    await r.click('#pauseBtn'); await r.p.wait_for_timeout(400); await r.snap('pause-kinds', full=False)
    await r.click('[data-pk="trip"]'); await r.p.wait_for_timeout(400); await r.snap('trip-sheet', full=False)
    await r.click('[data-ps="0"]'); await r.p.wait_for_timeout(900)
    r.log.append('started: %s' % await st())
    await r.js("()=>window.scrollTo(0,0)"); await r.snap('trip-room', full=False)
    await r.p.clock.set_fixed_time(T0 + datetime.timedelta(days=2, hours=1))
    await r.p.reload(); await r.p.wait_for_timeout(1200)
    r.log.append('2 days later: %s say=%s' % (await st(), await r.js("()=>document.getElementById('say').textContent")))
    await r.click('[data-act="pauseEnd"]'); await r.p.wait_for_timeout(900)
    r.log.append('back: %s' % await st())

async def sc_pauseread(r):
    # v59.4: «Пуховые дни» with a library — the owl may come to the fire; at 20:00 a quiet letter «Читала сегодня?»;
    # not reading does not put the fire out
    await r.p.clock.set_fixed_time(T0 + datetime.timedelta(hours=8))
    await boot(r); await sample(r)
    await r.click('.dk[data-view="mail"]'); await r.click('[data-act="openLetter"][data-kind="mars"]'); await r.p.wait_for_timeout(1800)
    await r.drive(); await r.p.wait_for_timeout(500)
    await r.js("()=>{const s=JSON.parse(localStorage.getItem(KEYNAME));s.lib.norm=10;s.lib.streak=4;s.lib.fireDay=s.day;s.lib.books=(s.lib.books||[]).concat([{id:'bk1',title:'Маленький принц',author:'',kind:'paper',pages:120,pos:30,status:'reading',added:Date.now()}]);localStorage.setItem(KEYNAME,JSON.stringify(s))}".replace('KEYNAME', repr(KEY)))
    await r.p.reload(); await r.p.wait_for_timeout(900)
    await r.click('.dk[data-view="lists"]'); await r.p.wait_for_timeout(300)
    await r.click('#pauseBtn'); await r.p.wait_for_timeout(400); await r.click('[data-pk="sick"]'); await r.p.wait_for_timeout(400)
    await r.click('[data-ps="0"]'); await r.p.wait_for_timeout(900)
    st = lambda: r.js("()=>{const s=JSON.parse(localStorage.getItem(%r));return {fire:s.lib.streak,fireDay:s.lib.fireDay,letters:s.letters.filter(l=>!l.read).map(l=>l.kind).join(',')}}" % KEY)
    await r.p.clock.set_fixed_time(T0 + datetime.timedelta(days=1, hours=10, minutes=30))
    await r.p.reload(); await r.p.wait_for_timeout(1200)
    r.log.append('next evening: %s' % await st())
    await r.click('.dk[data-view="mail"]'); await r.p.wait_for_timeout(300); await r.snap('pread-mail', full=False)
    await r.click('[data-act="openLetter"][data-kind="pread"]'); await r.p.wait_for_timeout(2500); await r.snap('pread-chat', full=False)
    await r.drive(); await r.p.wait_for_timeout(500)
    await r.p.clock.set_fixed_time(T0 + datetime.timedelta(days=3, hours=1))
    await r.p.reload(); await r.p.wait_for_timeout(1200)
    r.log.append('two days on: %s' % await st())

SCENARIOS = [('tour', sc_tour, 'light'), ('rooms', sc_rooms, 'light'), ('morning', sc_morning, 'light'),
             ('tasks', sc_tasks, 'light'), ('evening', sc_evening, 'light'), ('days', sc_days, 'light'),
             ('hunger', sc_hunger, 'light'), ('week', sc_week, 'light'), ('goals', sc_goals, 'light'), ('extras', sc_extras, 'light'),
             ('dark', sc_dark, 'dark'), ('rest', sc_rest, 'light'), ('closex', sc_closex, 'light'), ('coach', sc_coach, 'light'), ('duemove', sc_duemove, 'light'), ('inbox', sc_inbox, 'light'), ('tree', sc_tree, 'light'), ('pause', sc_pause, 'light'), ('trip', sc_trip, 'light'), ('pauseread', sc_pauseread, 'light'), ('library', sc_library, 'light'), ('moods', sc_moods, 'light')]

async def main():
    only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    report = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for name, fn, scheme in SCENARIOS:
            if only and name not in only: continue
            ctx, page, errs = await new_page(b, scheme)
            r = Run(page, name)
            try:
                await fn(r)
            except Exception as e:
                r.log.append(f'CRASH {type(e).__name__}: {str(e)[:200]}')
            report[name] = {'log': r.log, 'errors': errs}
            await ctx.close()
        await b.close()
    with open(f'{OUT}/_report.json', 'w') as f: json.dump(report, f, ensure_ascii=False, indent=1)
    for k, v in report.items():
        print(k, 'OK' if not v['log'] and not v['errors'] else v)

asyncio.run(main())
