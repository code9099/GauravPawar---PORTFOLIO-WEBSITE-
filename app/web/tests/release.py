# Run against npm run preview after a production build.
import sys
from playwright.sync_api import sync_playwright

base=sys.argv[1].rstrip('/')+'/'
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    page=browser.new_page()
    page.set_default_timeout(30000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
    page.on('request',lambda r:errors.append(r.url) if 'spotify.com/' in r.url else None)
    page.add_init_script('''for(const key of ['sessionStorage','localStorage'])
      Object.defineProperty(window,key,{get(){throw new DOMException('Storage disabled','SecurityError')}})''')
    for route in ['','review/','on-repeat/','library/','cafe/','work/','achievements/']:
        res=page.goto(base+route)
        assert res.ok and "frame-ancestors 'none'" in res.headers['content-security-policy']
        assert res.headers['x-content-type-options']=='nosniff'
        if route in ('review/','on-repeat/'):
            page.locator('main').first.wait_for()
        elif route=='achievements/':
            page.locator('.arrival').wait_for()
        else:
            page.locator('canvas[data-ready]').first.wait_for()
        if route in ('library/','cafe/'):
            page.get_by_text('Guided visit').click()
            page.locator('dialog[open]').wait_for()
            page.wait_for_timeout(2600)
        print(route or 'home',errors,flush=True)
    page.goto(base+'memories/?view=1#photo',wait_until='commit')
    page.wait_for_url(base+'achievements/?view=1#photo')
    for slug in ['anytimellm','zariya','janconnect']:
        page.goto(base+'work/#work/'+slug)
        page.locator('#work-title').wait_for()
        print(page.locator('#work-title').inner_text())
        page.keyboard.press('Escape')
    browser.close()
assert not errors,errors
