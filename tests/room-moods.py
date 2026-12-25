"""Runtime smoke of the new owl rig, using only fake state on a loopback origin.
After python3 build.py sofia: CHROME=/path/to/chromium python3 tests/room-moods.py
"""
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def main():
    directory=Path(__file__).resolve().parents[1]/'dist/sofia'
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(directory))) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-dev-shm-usage'])
        context=b.new_context(has_touch=True,is_mobile=True,viewport={'width':390,'height':844},timezone_id='UTC',service_workers='block',locale='ru')
        pg=context.new_page()
        errors=[];pg.on('pageerror',lambda e: errors.append(str(e)))
        pg.goto('http://127.0.0.1:'+str(server.server_port)+'/')
        room=pg.frame_locator('#homeRoom')
        pg.set_default_timeout(7000)
        def touch_visible(button):
            # Real touch at the visible button, without Playwright's centering scroll.
            # The care menu deliberately closes on a deliberate page scroll. An absent,
            # off-screen or occluded button remains a hard failure, not a bypass.
            expect(button).to_be_visible()
            rect=button.bounding_box();x=rect['x']+rect['width']/2;y=rect['y']+rect['height']/2
            assert 0<x<390 and 0<y<844,(button,rect)
            assert button.evaluate('(b,xy)=>b.contains(document.elementFromPoint(...xy))',[x,y]),(button,rect)
            pg.touchscreen.tap(x,y)
        def boot(mood,hour=11,reduce=False):
            pg.emulate_media(reduced_motion='reduce' if reduce else 'no-preference')
            pg.clock.set_fixed_time(datetime(2026,12,21,hour,15,0,9000,tzinfo=timezone.utc))  # deterministic first idle for the normal owl; clock still ticks
            pg.evaluate("""([mood])=>{const key='sova-sofia-v1',s=JSON.parse(localStorage.getItem(key)),today='2026-12-21';
              Object.assign(s,{toured:true,onboarded:true,owlName:'Филя',startDay:today,day:today,offset:0,hunger:mood==='hungry'?0:80,
                decor:{yarn:true},lastTick:Date.now(),lastFed:Date.now(),missStreak:0,pause:null,sick:null,pantry:{bug:2,mouse:1,fish:1,pill:1},tasks:[],letters:[],gone:null,
                lib:{key:1,norm:10,books:[{id:'one',title:'Проверочная книга',kind:'paper',status:'reading',pos:12,pages:120}],shelves:2,log:{},logs:3,streak:0,free:true}});
              if(mood==='happy'||mood==='sad'||mood==='sulky')
               s.tasks=[{id:'one',title:'Проверочная задача',list:'inbox',steps:[],done:mood==='happy',planned:today,created:Date.now(),doneAt:mood==='happy'?Date.now():null}];
              if(mood==='sick')s.sick={since:Date.now()};
              if(mood==='cozy'||mood==='trip')s.pause={kind:mood==='trip'?'trip':'sick',start:today,until:null};
              localStorage.setItem(key,JSON.stringify(s));localStorage.setItem(key+'-news','v62.10');
            }""",[mood])
            pg.reload()
            if pg.locator('#install').is_visible():pg.locator('#install [data-skip]').click()
            fr=pg.locator('#homeRoom').element_handle().content_frame()
            fr.wait_for_function('document.getElementById("bird")?.dataset.mood')
            expect(room.locator('#bird')).to_have_attribute('data-mood',mood)
            fr.wait_for_function('route===3.3',timeout=6500)
            return fr
        def opacity(fr,sel,val,timeout=6000):
            fr.wait_for_function('([sel,min])=>parseFloat(document.querySelector(sel)?.getAttribute("opacity"))>=min',arg=[sel,val],timeout=timeout)
        def moves(fr,sel,ms=280):
            original=room.locator(sel).get_attribute('transform')
            pg.wait_for_timeout(ms)
            assert room.locator(sel).get_attribute('transform')!=original,sel
        fr=boot('ok')
        # Real ACTS scheduler (no direct bridge injection): both tufts including their amber
        # inner feathers move. Right tuft starts 80 ms later and mirrors the left.
        fr.wait_for_function("document.getElementById('bird').dataset.reaction==='i-twitch'",timeout=14500)
        data=fr.evaluate("""()=>['l','r'].map(side=>{
          const el=document.querySelector('.ear-'+side), anim=el.getAnimations()[0];
          const timing=anim.effect.getTiming(), frames=anim.effect.getKeyframes();anim.pause();
          anim.currentTime=timing.delay+210;
          return {delay:timing.delay,duration:timing.duration,angle:getComputedStyle(el).rotate,
                  offset:frames[1].offset,pathCount:el.querySelectorAll('path').length}
        })""")
        assert data==[{'delay':0,'duration':700,'angle':'-16deg','offset':.3,'pathCount':1},
                      {'delay':80,'duration':700,'angle':'16deg','offset':.3,'pathCount':1}],data
        assert fr.evaluate("!!document.querySelector('#body #earsRear .ear-l path')&&!!document.querySelector('#body #earsRear .ear-r path')")
        print('actual idle scheduler moved both revised rear-layer tufts at the original 0/80ms delay, ±16°, 700ms')
        # Build 6 intentionally stabilizes an idle standing head. The wing still breathes;
        # Exercise the retained animation through its private QA bridge only; there is no menu in production.
        moves(fr,'.wing-l')
        assert room.locator('#roomExit').count()==0
        pg.evaluate('window.SovaHome.meet()')
        fr.wait_for_function('route>0.1 && route<2.8',timeout=8000)
        moves(fr,'#face')
        fr.wait_for_function('route===3.3',timeout=9000)
        for _ in range(3):room.locator('#bird').tap(force=True)
        expect(room.locator('#bird')).to_have_attribute('data-reaction','tickle')
        opacity(fr,'#roomSmile',.86,1100)
        print('normal breath, wing and gaze + real triple-tap response')
        fr=boot('happy')
        assert fr.evaluate("getComputedStyle(document.getElementById('lifeBob')).animationName==='hop'")
        assert fr.evaluate("getComputedStyle(document.getElementById('roomSmile')).animationDuration==='11s'")
        a=fr.evaluate("getComputedStyle(document.getElementById('lifeBob')).transform")
        pg.wait_for_timeout(200)
        assert fr.evaluate("getComputedStyle(document.getElementById('lifeBob')).transform")!=a
        # v62.7: the purchased toy remains visible; the approved finite scene replaces
        # the previous rapid triple-tap tangle only in the new room. The mood survives.
        room.locator('#yarnHomeHit').tap()
        expect(room.locator('#bird')).to_have_attribute('data-reaction','yarn-scene')
        started=fr.evaluate('yarnGame.start');variant=fr.evaluate('yarnGame.variant')
        assert variant in (0,1,2)
        room.locator('#yarnHomeHit').tap()
        assert fr.evaluate('yarnGame.start')==started and fr.evaluate('yarnGame.variant')==variant
        opacity(fr,'#roomSmile',.7,7600)
        fr.wait_for_function('!yarnGame && !ball.hasAttribute("aria-busy")',timeout=8000)
        expect(room.locator('#bird')).to_have_attribute('data-mood','happy')
        assert fr.evaluate("getComputedStyle(document.getElementById('lifeBob')).animationName==='hop'")
        print('happy hop, purchased yarn finite scene, repeat ignored, smile and mood restored')
        fr=boot('hungry');opacity(fr,'#beakOpen',.8);opacity(fr,'#roomPulse',.7,4500)
        room.locator('#bird').tap(force=True)
        touch_visible(pg.get_by_role('button',name='Покормить',exact=True));touch_visible(pg.get_by_role('button',name='Дать: Жучок'))
        expect(room.locator('#bird')).to_have_attribute('data-reaction','eat')
        opacity(fr,'#roomSnack',.8,750);opacity(fr,'#beakOpen',.4,1100);opacity(fr,'#roomSmile',.8,1500)
        assert pg.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1')).pantry.bug")==1
        print('hungry open beak and belly growl; snack swoop, chew, smile and inventory once')
        fr=boot('sad',15);opacity(fr,'#roomTear',.75)
        assert float(room.locator('#roomWorry').get_attribute('opacity'))>=.9
        room.locator('#bird').tap(force=True)
        fr.wait_for_function("document.querySelector('.ear-r').getAnimations().length>0")
        assert fr.evaluate("['l','r'].every(s=>document.querySelector('.ear-'+s).getAnimations()[0].effect.getTiming().delay===0)")
        print('sad droop and tear; actual sad poke twitches both tufts simultaneously')
        fr=boot('sulky',20);opacity(fr,'#roomBrow',.8)
        room.locator('#yarnHomeHit').tap();expect(room.locator('#roomYarn')).to_have_class('nudge')
        assert fr.evaluate('!yarnGame') and 'Не хочу играть' in pg.locator('#say').inner_text()
        f0=room.locator('#roomFume').get_attribute('opacity')
        assert float(f0)==0
        # The planner does not choose angry. Preview ONLY the DOM emotion on fake data.
        pg.locator('#scene').evaluate("(el)=>el.dataset.mood='angry'")
        expect(room.locator('#bird')).to_have_attribute('data-mood','angry');opacity(fr,'#roomFume',.75);moves(fr,'#bird',310)
        print('sulky static frown/ruffle + huff without steam; legacy angry preview distinct steam/stomp')
        fr=boot('sick');opacity(fr,'#roomWorry',.8)
        room.locator('#yarnHomeHit').tap();expect(room.locator('#roomYarn')).to_have_class('nudge')
        assert fr.evaluate('!yarnGame') and 'Сейчас не до игр' in pg.locator('#say').inner_text()
        room.locator('#bird').tap(force=True)
        opacity(fr,'#roomSneeze',.75,1300)
        touch_visible(pg.get_by_role('button',name='Вылечить',exact=True));touch_visible(pg.get_by_role('button',name='Дать лекарство'))
        expect(room.locator('#bird')).to_have_attribute('data-reaction','heal')
        opacity(fr,'#roomHeart',.6,1300)
        assert pg.evaluate("JSON.parse(localStorage.getItem('sova-sofia-v1')).sick") is None
        print('sick droop and sneeze, real pill restores health and triggers affectionate feedback')
        fr=boot('sleep',23);opacity(fr,'#roomZ',.58);opacity(fr,'.shut',.95)
        assert fr.evaluate("route===3.3 && !reading && !book")
        room.locator('#yarnHomeHit').tap();expect(room.locator('#roomYarn')).to_have_class('nudge')
        assert fr.evaluate('!yarnGame') and 'Поиграем утром' in pg.locator('#say').inner_text()
        print('standing sleep, breathing, closed eyes, floating z and sleepy yarn nudge')
        assert room.locator('.eye-l').get_attribute('opacity')=='0'
        assert room.locator('.eye-r').get_attribute('opacity')=='0'
        room.locator('#bird').tap(force=True)
        expect(room.locator('#bird')).to_have_attribute('data-reaction','poke')
        fr.wait_for_function("""()=>{const left=document.querySelector('.eye-l'),right=document.querySelector('.eye-r');
          return left.getAttribute('opacity')==='0' && right.getAttribute('opacity')==='1'
            && right.transform.baseVal.consolidate().matrix.d>.8}""",timeout=1400)
        expect(room.locator('.shut').first).to_have_attribute('opacity','1')
        expect(room.locator('.eye-r')).to_have_attribute('opacity','0',timeout=3300)
        expect(room.locator('.eye-l')).to_have_attribute('opacity','0')
        assert room.locator('#nearRocker path').count()==3
        assert fr.evaluate("!!document.querySelector('#chair #nearRocker')")
        print('sleep tap: only right eye opens wide, other stays shut, then both close; rocker is in chair')

        fr=boot('cozy');opacity(fr,'.blush',.54)
        fr=boot('trip');assert room.locator('#bird').get_attribute('opacity')=='0';opacity(fr,'#awayNote',.95)
        print('cozy and away preserve existing paused-state semantics')
        fr=boot('hungry',reduce=True);opacity(fr,'#beakOpen',.8)
        pose=room.locator('#bird').get_attribute('transform');pg.wait_for_timeout(555);assert room.locator('#bird').get_attribute('transform')==pose
        assert room.locator('#roomPulse').get_attribute('opacity')=='0'
        print('reduce motion: hungry pose remains expressive without moving')
        fr=boot('ok');pg.locator('.rdot[data-pane="2"]').tap()
        pg.wait_for_timeout(120);assert fr.evaluate('raf===null')
        pg.locator('.rdot[data-pane="0"]').tap();fr=pg.locator('#homeRoom').element_handle().content_frame();fr.wait_for_function('raf!==null')
        print('inactive iframe stops drawing; returning resumes it')
        assert not errors,errors
        b.close()

if __name__=='__main__':main()
