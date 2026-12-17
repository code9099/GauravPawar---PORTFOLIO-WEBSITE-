from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
a=Path(__file__).parent/'screenshots'
css={
'press':"""
.hero{--ink:#1538af;color:var(--ink)}
h1{font-weight:850;letter-spacing:-.071em}
h1 em{font-family:var(--serif);font-size:1.18em;font-weight:400;font-style:italic;letter-spacing:-.044em}
.hand{width:17vw;color:#dd3e21;transform:rotate(-6deg)}
.sticker{right:0%;bottom:16%;--butter:#ff502f}
.explore{background:#1538af;color:white;border:0;border-radius:0;box-shadow:4px 4px 0 #fb4d2a}
header{border-bottom:1px solid;padding-bottom:9px}
.motion{border-radius:0}
.intro:after{content:'✦';position:absolute;left:108%;top:12%;font-size:6vw;color:#ff5126}
""",
'film':"""
.hero{color:#fff1de;box-shadow:inset 0 74px #10151a,inset 0 -74px #10151a;--inset:14px}
.nameplate{margin-top:40px}
.brand,.motion{color:inherit;background:none}
h1{font:400 14vw/.79 var(--serif);letter-spacing:-.038em}
h1 em{font-style:italic;margin-left:13vw;color:#ffb57a}
.sticker{display:none}
.hand{color:#ffb57a;width:12vw;transform:none}
.intro{margin-left:-2vw}
.about p{margin:5vh 0 0 13vw}
.explore{margin:2vh 0 0 13vw;background:none;border:0;border-bottom:1px solid;border-radius:0;padding:0}
""",
'folio':"""
.about{margin-left:4vw}
h1{font-size:10.1vw;font-weight:900;text-transform:uppercase;line-height:.9;transform:rotate(-5deg)!important}
h1 em{letter-spacing:-.023em}
.hand{width:16vw;color:#1b2924;transform:rotate(-5deg)}
.nameplate{margin:6vh 0}
.sticker{background:#f8f4e9;bottom:-40%;right:0;border:2px solid;rotate:16deg}
.intro:before{content:"FIELD NOTES  /  01";font:bold 12px monospace;letter-spacing:2px;position:absolute;top:-5vh}
.intro:after{position:absolute;content:"";width:18vw;height:8vh;bottom:4vh;left:34vw;rotate:-23deg;background:repeating-linear-gradient(0deg,#ebe3d1bb,#ebe3d1bf 2px,#fff8e2b0 3px)}
.explore{border-radius:0}
.about p{font:italic 2.1vw var(--serif)}
"""}
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1280,height=800))
 p.on('console',lambda m:print(m.text[:400]) if m.type=='error' else None)
 for study in ['press','film','folio']:
  p.goto('http://127.0.0.1:5192/?pose=3.24&portrait=v2&study='+study)
  p.add_style_tag(content=css[study])
  p.wait_for_selector('canvas[data-ready]')
  p.wait_for_timeout(1300)
  p.screenshot(path=a/(study+'.png'))
  print(study)
 b.close()
