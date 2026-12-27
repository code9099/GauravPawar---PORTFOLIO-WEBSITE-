import sys
from playwright.sync_api import sync_playwright,expect

base=sys.argv[1]
errors=[]
with sync_playwright() as pw:
    for engine in sys.argv[2:] or ['firefox','webkit','msedge']:
        browser = (pw.chromium.launch(channel=engine) if engine in ('msedge','chrome')
                   else getattr(pw,engine).launch())
        print(engine,browser.version,flush=True)
        p=browser.new_page(reduced_motion='reduce',viewport={'width':1280,'height':800})
        p.set_default_timeout(30000)
        p.set_default_navigation_timeout(45000)
        p.on('pageerror',lambda e:errors.append(str(e)[:180]))
        p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        for route in ['', 'review/', 'on-repeat/', 'cafe/', 'library/', 'achievements/', 'work/']:
            try:
                p.goto(base+route)
                p.locator('h1').first.wait_for(state='attached')
                assert p.locator('main').count()==1
                assert p.evaluate("document.documentElement.dataset.motion==='reduced'")
                tree=p.locator('main').aria_snapshot()
                assert 'heading ' in tree, (route,tree[:180])
                for button,selector in [('.settings-button','dialog.settings'),('.doorbell','dialog.directory')]:
                    trigger=p.locator(button+':visible').first
                    trigger.focus()
                    p.keyboard.press('Enter')
                    dialog=p.locator(selector+'[open]')
                    dialog.wait_for()
                    snapshot=dialog.aria_snapshot()
                    assert 'dialog "' in snapshot and 'button "Close' in snapshot, snapshot[:150]
                    assert dialog.evaluate('d=>d.contains(document.activeElement)')
                    p.keyboard.press('Escape')
                    dialog.wait_for(state='hidden')
                    expect(trigger).to_be_focused()
                if route not in ['review/','on-repeat/']:
                    p.locator('canvas[data-ready], [data-mode=poster], .place[data-fallback=true], .arrival p').first.wait_for(state='attached',timeout=25000)
                print(route or 'home',p.evaluate("document.querySelector('canvas[data-ready]')?'3D':document.querySelector('[data-mode]')?.dataset.mode||'HTML'"),flush=True)
            except Exception as e:errors.append((engine,route,str(e)[:210]))
        for name in ['anytimellm','zariya','janconnect']:
            p.goto(base+'work/#work/'+name)
            p.locator('#work-title').wait_for()
            p.keyboard.press('Escape')
            p.locator('#work-title').wait_for(state='hidden')
        browser.close()
print(errors)
if errors:sys.exit(1)
