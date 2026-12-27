"""Café on a phone: from the seat the table fills the view, so step back first, then tap the floor. floor.py BASE"""
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']);c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);g=c.new_page();g.set_default_timeout(5000)
    g.goto(sys.argv[1]+'cafe/');g.wait_for_selector('.place canvas[data-ready]',timeout=30000);g.wait_for_timeout(2600)
    walking=lambda:g.evaluate("document.querySelector('.place canvas').hasAttribute('data-walking')")
    for _ in range(3):g.get_by_label('Step back').tap();g.wait_for_timeout(500)
    print('step back walks:',walking(),flush=True);assert walking()
    ok=[]
    for x,y in((196,640),(90,600),(310,600),(196,560),(60,520)):
        if g.evaluate("([x,y])=>document.elementFromPoint(x,y)?.tagName",[x,y])!='CANVAS':continue
        before=g.screenshot();g.touchscreen.tap(x,y);g.wait_for_timeout(900)
        if g.locator('dialog[open]').count():g.keyboard.press('Escape');g.wait_for_timeout(300);print((x,y),'object');continue
        moved=before!=g.screenshot();ok.append(moved);print((x,y),'moved' if moved else 'no change',flush=True)
    if len(sys.argv)>2:g.screenshot(path=sys.argv[2])
    g.get_by_role('button',name='Reset view').tap();g.wait_for_timeout(900);print('reset returns to the seat:',not walking());assert any(ok) and not walking();b.close();print('PASS')
