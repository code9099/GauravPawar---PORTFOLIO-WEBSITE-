"""Sample frame delivery during native scrolling on a local production server."""
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", headless=True, args=['--enable-unsafe-swiftshader'])
    for w,h in [(1440,900),(390,844)]:
        page = browser.new_page(viewport={'width':w,'height':h},has_touch=w<700)
        errors = []
        page.on('console',lambda msg: errors.append(msg.text[:500]) if msg.type=='error' or 'GL_INVALID' in msg.text else None)
        page.goto(sys.argv[1])
        page.wait_for_selector('canvas[data-ready]')
        page.wait_for_timeout(1400)
        print(page.evaluate("""async () => {
          const canvas = document.querySelector('canvas')
          const gl = canvas.getContext('webgl2')
          const ext = gl.getExtension('WEBGL_debug_renderer_info')
          const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'
          const frames = []
          const steady = []
          const next = () => new Promise(requestAnimationFrame)
          const y = document.querySelector('#works').getBoundingClientRect().top
          const start = await next()
          let previous = start
          while (previous - start < 5000) {
            scrollTo({top:y*(previous-start)/5000,behavior:'instant'})
            const now = await next()
            frames.push(now-previous)
            if (previous-start > 1800) steady.push(now-previous)
            previous = now
          }
          const sorted = frames.sort((a,b)=>a-b)
          return {gpu, viewport:[innerWidth,innerHeight], resolution:[canvas.width,canvas.height],
            fps:Math.round(frames.length*10000/(previous-start))/10,
            steady:Math.round(steady.length*10000/steady.reduce((sum,x)=>sum+x,0))/10,
            effects:canvas.dataset.quality||'full',
            p95ms:Math.round(sorted[Math.floor(.95*sorted.length)])}
        }"""),flush=True)
        assert not errors, errors[:2]
        page.close()
    browser.close()
