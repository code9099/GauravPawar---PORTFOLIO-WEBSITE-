"""Playwright end-to-end checks. Run from app/web with the preview or dev server up."""
import argparse
from pathlib import Path
import json
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser()
parser.add_argument('url', nargs='?', default='http://127.0.0.1:5174/')
parser.add_argument('--channel', default='chrome', help='Use chromium for the bundled browser')
parser.add_argument('--out', default='test-results/dev')
parser.add_argument('--quick', action='store_true')
parser.add_argument('--only', help='Comma separated cases such as 390x844-still')
args = parser.parse_args()
out = Path(args.out)
out.mkdir(parents=True, exist_ok=True)
profile = json.loads(Path('../../specs/PROFILE.json').read_text(encoding='utf8'))
sizes = [(1440,900),(390,844),(320,568),(768,1024),(1920,1080),(1366,768),(360,800)]
failures = []
metrics = {}
observer = """
window.stats = {cls:0, lcp:0};
new PerformanceObserver(entries => {
  for (const e of entries.getEntries()) if (!e.hadRecentInput) stats.cls+=e.value
}).observe({type:'layout-shift',buffered:true});
new PerformanceObserver(entries => {
  for (const e of entries.getEntries()) stats.lcp=Math.round(e.startTime)
}).observe({type:'largest-contentful-paint',buffered:true});
"""

def capture(page, name):
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), name+' horizontal overflow'
    page.screenshot(path=str(out / (name+'.jpg')),type='jpeg',quality=91)

def reach(page, selector, frame, offset=0):
    page.locator(selector).first.evaluate("""(e, fraction) => scrollBy({
        top: e.getBoundingClientRect().top - fraction*innerHeight, behavior:'instant'})""",offset)
    if frame is not None:
        expect(page.locator('canvas')).to_have_attribute('data-frame',str(frame),timeout=23000)

def signal_midpoint(page):
    page.evaluate("""() => {
      const stops = [...document.querySelectorAll('[data-point]')].map(
        el=>el.getBoundingClientRect().top+scrollY-.3*innerHeight)
      scrollTo({top:(stops[0]+stops[1])/2, behavior:'instant'})
    }""")
    expect(page.locator('canvas')).to_have_attribute('data-frame','75',timeout=23000)
    if page.viewport_size['width'] < page.viewport_size['height']:
        expect(page.locator('#focus-2 .caption')).to_have_css('opacity','0')

def dialog_test(page, button, item, screenshot=None):
    button.focus()
    page.keyboard.press('Enter')
    dlg = page.get_by_role('dialog')
    expect(dlg).to_be_visible()
    expect(dlg.locator('h2')).to_have_text(item['title'])
    expect(dlg.locator('h3')).to_have_count(5)
    expect(dlg.locator('.role')).not_to_be_empty()
    close = dlg.get_by_role('button',name='Close case study')
    expect(close).to_be_focused()
    urls = [item['url']] if item.get('url') else []
    urls.append(item['repository'])
    if item['slug']!='anytimellm':
        expect(dlg.locator('.links a').last).to_contain_text('collaborators only')
    assert dlg.locator('a').evaluate_all('els=>els.map(el=>el.getAttribute("href"))') == urls
    if screenshot:
        page.wait_for_timeout(800)
        capture(page, screenshot)
    diagram=dlg.locator('.flow button')
    expect(diagram).to_have_count(4)
    diagram.last.click()
    expect(diagram.last).to_have_attribute('aria-pressed','true')
    expect(dlg.locator('#step-detail')).not_to_be_empty()
    if item.get('url'):
        dlg.locator('figure img').scroll_into_view_if_needed()
        expect(dlg.locator('figure img')).to_have_js_property('complete',True)
        assert dlg.locator('figure img').evaluate('el=>el.naturalWidth>0')
    close.focus()
    page.keyboard.press('Shift+Tab')
    expect(dlg.get_by_role('button',name='Back to gallery')).to_be_focused()
    page.keyboard.press('Tab')
    expect(close).to_be_focused()
    page.keyboard.press('Escape')
    expect(dlg).to_have_count(0)
    expect(button).to_be_focused()

def smoke(browser,w,h,mode):
    name = f'{w}x{h}-{mode}'
    print('Testing',name,flush=True)
    errors = []
    page = browser.new_page(viewport={'width':w,'height':h},has_touch=w<820,
        is_mobile=w<700,device_scale_factor=1,reduced_motion='reduce' if mode=='still' else 'no-preference')
    page.set_default_timeout(15000)
    page.on('console',lambda msg: errors.append(msg.text[:250]) if msg.type=='error' or 'GL_INVALID' in msg.text else None)
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    page.on('response',lambda r: errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    page.on('requestfailed',lambda req: errors.append(str(req.failure)+' '+req.url))
    page.add_init_script(observer)
    if mode=='poster':
        page.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(name,...opts) {
            return name.startsWith('webgl') ? null : get.call(this,name,...opts)
          }""")
    try:
        page.goto(args.url, wait_until='domcontentloaded')
        expect(page.locator('h1')).to_have_text(profile['name'])
        expect(page.locator('[data-mode]')).to_have_attribute('data-mode',mode)
        page.evaluate('document.fonts.ready')
        live = mode=='live'
        if live:
            expect(page.locator('canvas')).to_have_attribute('data-frame','0',timeout=25000)
        elif mode=='still':
            # Reduced motion holds the same live portrait instead of swapping in a flat plate.
            expect(page.locator('canvas')).to_have_attribute('data-motion','reduced',timeout=25000)
            expect(page.locator('canvas')).to_have_attribute('data-ready','true',timeout=25000)
        else:
            expect(page.locator('canvas')).to_have_count(0)
        page.wait_for_timeout(1350)
        metrics[name]=page.evaluate('stats')
        capture(page,name+'-hero')
        steps = page.locator('[data-point]').evaluate_all('els=>els.map(el=>[el.id,Number(el.dataset.stop)])')
        assert len(steps)==3 and steps == [[f'focus-{i}',i*50] for i in range(1,len(steps)+1)]
        if live and w==1440:
            page.mouse.move(160,165)
            page.wait_for_timeout(1300)
            capture(page,name+'-pointer')
            page.evaluate("document.documentElement.dispatchEvent(new PointerEvent('pointerleave'))")
        for i, (anchor,frame) in enumerate(steps):
            if live and i == 1:
                signal_midpoint(page)
                capture(page,name+'-signal')
            reach(page,'#'+anchor,frame if live else None,.3)
            if mode!='still':
                expect(page.locator('#'+anchor)).to_have_attribute('aria-current','step')
            if i==0 or (live and w==1440):
                page.wait_for_timeout(800)
                capture(page,name+'-'+anchor)
        if mode!='still':
            reach(page,'#works',200 if live else None)
            page.wait_for_timeout(300)
            capture(page,name+'-index')
            link=page.locator('.advance').bounding_box()
            rail=page.locator('.progress').bounding_box()
            assert rail['y']-link['y']-link['height'] >= 8, (link,rail)
            button = page.locator('.index button').first
            button.click()
            expect(page.get_by_role('dialog')).to_be_visible()
            page.locator('dialog .next-case').click()
            expect(page.locator('dialog h2')).to_have_text(profile['projects'][1]['title'])
            expect(page.get_by_role('button',name='Close case study')).to_be_focused()
            page.get_by_role('button',name='Close case study').click()
            expect(page.get_by_role('dialog')).to_have_count(0)
            page.locator('.advance').click()
            if live:
                expect(page.locator('canvas')).to_have_attribute('data-frame','250',timeout=20000)
            for _ in range(300):
                if abs(page.locator('.project').first.bounding_box()['x'])<3: break
                page.wait_for_timeout(100)
            else: raise AssertionError('First project did not align')
            expect(page.locator('.progress button').nth(1)).to_have_attribute('aria-current','step')
        else:
            reach(page,'#works',None)
        page.wait_for_timeout(450)
        capture(page,name+'-gallery')
        for i,item in enumerate(profile['projects']):
            button = page.locator('.project').nth(i)
            # Focus moves the horizontal track and triggers native lazy loading.
            if mode == 'still':
                button.scroll_into_view_if_needed()
            button.focus()
            expect(button).to_be_in_viewport(ratio=.8)
            expect(button.locator('img')).to_have_js_property('complete',True)
            assert button.locator('img').evaluate('el=>el.naturalWidth>0')
            dialog_test(page,button,item,name+'-dialog' if i==1 else None)
        if mode!='still':
            nav=page.locator('.progress button')
            nav.nth(2).click()
            expect(nav.nth(2)).to_have_attribute('aria-current','step')
            expect(page.locator('.project').nth(1)).to_be_in_viewport(ratio=.95)
        reach(page,'footer',None)
        expect(page.locator('footer h2')).to_have_text('Oh hey, it’s you.')
        expect(page.locator('footer h2')).to_be_in_viewport()
        expect(page.locator('.address a')).to_have_attribute('href','mailto:'+profile['links']['email'])
        if live:
            expect(page.locator('canvas')).to_have_attribute('data-call','hold',timeout=16000)
        page.wait_for_timeout(650)
        capture(page,name+'-contact')
        for key in ('github','linkedin'):
            expect(page.locator('footer a[href="'+profile['links'][key]+'"]')).to_have_count(1)
        if live:
            reach(page,'#focus-2',100,.3)
            signal_midpoint(page)
            reach(page,'#home',0)
            expect(page.locator('#home')).to_have_css('opacity','1')
        else:
            reach(page,'#home',None)
        page.wait_for_timeout(300)
        assert page.evaluate('scrollY')==0
        if mode=='live' and w==1440:
            for label,state in [('Reduced','reduced'),('Full','full')]:
                page.locator('.settings-button').click()
                page.locator('dialog.settings label').filter(has_text=label).first.click()
                expect(page.locator('html')).to_have_attribute('data-motion',state)
                page.keyboard.press('Escape')
                expect(page.locator('.settings-button')).to_be_focused()
                expect(page.locator('canvas')).to_have_attribute('data-ready','true')
        assert not errors, errors[:5]
        print('PASS', name, metrics[name],flush=True)
    except Exception as exc:
        failures.append(name)
        print('FAIL',name,repr(exc)[:1050],errors[:4],flush=True)
        page.screenshot(path=str(out/(name+'-failure.png')))
    finally:
        page.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(channel=args.channel,headless=True,args=['--enable-unsafe-swiftshader'])
    print('Chrome',b.version,flush=True)
    cases=[(w,h,'live') for w,h in (sizes[:2] if args.quick else sizes)]+[(390,844,'still'),(1440,900,'poster')]
    for w,h,mode in cases:
        if not args.only or f'{w}x{h}-{mode}' in args.only.split(','):
            smoke(b,w,h,mode)
    b.close()
(out/'metrics.json').write_text(json.dumps(metrics,indent=2),encoding='utf8')
if failures:
    raise SystemExit('Failed '+', '.join(failures))
print('All checks passed')
