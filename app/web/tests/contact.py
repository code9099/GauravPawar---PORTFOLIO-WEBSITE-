"""Exercise the unpinned contact take, hysteresis and replay in Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import sys

base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4173/'
out=Path('test-results/call')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
    for w,h in [(1440,900),(390,844)]:
        page=browser.new_page(viewport=dict(width=w,height=h),is_mobile=w<500,has_touch=w<500,reduced_motion='no-preference')
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda m: errors.append(m.text[:200]) if m.type=='error' else None)
        page.goto(base)
        canvas=page.locator('canvas')
        expect(canvas).to_have_attribute('data-ready','true',timeout=30000)
        def reveal(f):
            page.locator('footer').evaluate("""(el,f)=>scrollBy({
              top:el.getBoundingClientRect().top-(1-f)*innerHeight,behavior:'instant'})""",f)
        def stage(value):
            expect(canvas).to_have_attribute('data-call',value,timeout=12000)
        def snap(name):
            page.screenshot(path=str(out/(str(w)+'-'+name+'.jpg')),type='jpeg',quality=93)
        reveal(.42)
        stage('enter')
        page.wait_for_timeout(500)
        snap('entry')
        reveal(.76)
        stage('lift')
        if w<500:
            expect(page.locator('.beacon')).to_have_css('opacity','0')
        reveal(1)
        stage('hold')
        expect(page.locator('footer h2')).to_be_in_viewport(ratio=.99)
        expect(page.locator('.beacon')).to_have_css('opacity','1')
        page.wait_for_timeout(320)
        snap('answer')
        reveal(.53)
        page.wait_for_timeout(350)
        stage('hold')
        reveal(.31)
        stage('lower')
        stage('enter')
        reveal(1)
        stage('lift')
        stage('hold')
        reveal(-.08)
        expect(page.locator('[data-call]')).to_have_count(0)
        page.locator('.progress button').last.focus()
        page.keyboard.press('ArrowLeft')
        expect(page.locator('.progress button').nth(2)).to_have_attribute('aria-current','step')
        page.keyboard.press('End')
        expect(page.locator('.progress button').last).to_have_attribute('aria-current','step')
        page.wait_for_timeout(750)
        # A seven-second RAF sample includes the entry, pickup and short hold.
        stats=page.evaluate("""async ()=>{
          const c=document.querySelector('canvas'),footer=document.querySelector('footer')
          const start=performance.now(),times=[],frames=[],states=[]
          let last=start,held=0
          const bottom=footer.getBoundingClientRect().top+scrollY
          while(performance.now()-start<7000){
            const now=await new Promise(requestAnimationFrame),t=now-start
            if(t<1150) scrollTo({top:bottom-innerHeight*Math.max(0,1-t/1050),behavior:'instant'})
            const state=c.dataset.call
            if(state!==states.at(-1)){states.push(state);times.push(Math.round(t))}
            if(state==='lift') frames.push(now-last)
            if(state==='hold'&&!held) held=t
            last=now
          }
          return {states,times,held,frames:frames.length,avgFps:Math.round(1000*frames.length/frames.reduce((a,b)=>a+b,0))}
        }""")
        print(w,stats,flush=True)
        assert stats['states'][-3:]==['enter','lift','hold'],stats
        assert 4950 <= stats['held']-stats['times'][-2] <= 6200,stats
        page.locator('.back').click()
        expect(canvas).to_have_attribute('data-frame','0',timeout=20000)
        expect(page.locator('[data-call]')).to_have_count(0)
        page.locator('nav a[href="#contact"]').click()
        stage('hold')
        expect(page.locator('footer .socials')).to_be_in_viewport()
        assert not errors,errors
        print('PASS',w,flush=True)
        page.close()
    browser.close()
