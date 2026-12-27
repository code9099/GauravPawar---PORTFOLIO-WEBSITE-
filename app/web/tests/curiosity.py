"""Exercise the sticker, mood controller, clipboard branches, fallback and re-entry."""
from playwright.sync_api import sync_playwright
import sys

base = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4173/'
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':1440,'height':900}, reduced_motion="no-preference")
    p.goto(base)
    p.wait_for_selector('canvas[data-ready]')
    p.wait_for_selector('canvas[data-mood=Idle]')
    p.mouse.move(110,110)
    p.wait_for_selector('canvas[data-mood=Curious]')
    p.locator('.sticker').focus()
    p.keyboard.press("Enter")
    p.wait_for_selector('canvas[data-mood=Surprised]')
    for target,mood in [('#focus-1','Focused'),('#works','Working')]:
        p.locator(target).evaluate("el=>el.scrollIntoView({behavior:'instant'})")
        p.wait_for_selector('canvas[data-mood="'+mood+'"]')
    p.evaluate("scrollTo({top:0,behavior:'instant'})")
    p.wait_for_selector('canvas[data-frame="0"]')
    # Capture short poses even when the browser is busy completing a hash navigation.
    p.locator('canvas[data-ready]').evaluate('''canvas=>{
        window.callMoods=[]
        window.callObserver=new MutationObserver(()=>{
            if(canvas.getBoundingClientRect().width>0) window.callMoods.push(canvas.dataset.mood)
        })
        window.callObserver.observe(canvas,{attributes:true,attributeFilter:['data-mood']})
    }''')
    p.locator('nav a[href="#contact"]').click()
    p.wait_for_selector('canvas[data-call=hold][data-mood=ContactIdle]')
    moods=p.evaluate('()=>{callObserver.disconnect();return callMoods}')
    print('Observed contact sequence',moods)
    assert 'AnsweringPhone' in moods and moods.index('AnsweringPhone')<moods.index('ContactIdle'),moods
    print('Seven moods observed')
    p.evaluate("""()=>{Object.defineProperty(navigator, "clipboard", {configurable:true,value:{writeText:async s=>window.copied=s}})}""")
    p.locator('.address button').click()
    assert p.evaluate('window.copied')==p.locator('.address a').inner_text()
    assert p.locator('.address [role=status]').inner_text()=='Copied'
    p.evaluate("()=>{navigator.clipboard.writeText=async()=>{throw Error('Not allowed')}}")
    p.locator('.address button').click()
    assert p.evaluate("getSelection().toString()")==p.locator('.address a').inner_text()
    print('Copy success and failure feedback passed')
    p.evaluate("scrollTo({top:0,behavior:'instant'})")
    p.wait_for_selector('canvas[data-frame="0"]')
    for w,h in [(1440,900),(390,844),(360,800),(1366,768),(768,1024),(1920,1080)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(650)
        small=p.evaluate("""()=>Array.from(document.querySelectorAll('header a, .address button,.socials a,.sticker,.explore,.settings-button,.print,.keepsake')).filter(a=>a.offsetHeight<43||a.offsetWidth<42).map(e=>[e.className,e.innerText,e.offsetWidth,e.offsetHeight])""")
        assert not small, (w,small)
    p.locator('canvas').evaluate("el=>el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
    p.wait_for_selector('[data-mode=poster]')
    print('Lost context recovered')
    p.goto(base+'?test=direct#contact')
    p.wait_for_timeout(3600)
    print(p.evaluate("()=>[scrollY,location.hash,document.querySelector('footer').getBoundingClientRect().top,document.querySelector('[data-mode]').dataset.mode,document.querySelector('canvas')?.dataset.call,document.querySelector('canvas')?.dataset.frame]"))

    p.wait_for_selector('canvas[data-call=hold]',timeout=20000)
    print('Deep link ok')
    for _ in range(3):
        p.evaluate("scrollTo({top:0,behavior:'instant'})")
        p.wait_for_timeout(145)
        p.evaluate("scrollTo({top:document.body.scrollHeight,behavior:'instant'})")
        p.wait_for_timeout(380)
    p.wait_for_selector('canvas[data-call=hold]')
    print('Rapid replay ok')
    b.close()
