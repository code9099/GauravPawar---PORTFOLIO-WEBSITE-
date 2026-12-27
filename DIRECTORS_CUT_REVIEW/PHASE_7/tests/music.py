"""Audio rules and real provider state. Uses Spotify's public embed, muted."""
import sys,os
offline=os.environ.get("OFFLINE_PLAYER")=="1"
from playwright.sync_api import sync_playwright
base,out=sys.argv[1],sys.argv[2];fail=[]
def ok(n,c,v=''):print('ok  ' if c else 'FAIL',n,v,flush=True);c or fail.append(n)
SPY="""window.AC=[];const N=AudioContext;window.AudioContext=class extends N{constructor(){super();AC.push(this)}};
const cg=N.prototype.createGain;N.prototype.createGain=function(){const g=cg.call(this);(this.G??=[]).push(g);return g};window.src=0;const cb=N.prototype.createBufferSource;N.prototype.createBufferSource=function(){const s=cb.call(this),st=s.start.bind(s),sp=s.stop.bind(s);s.start=()=>{if(s.loop)src++;st()};s.stop=()=>{if(s.loop)src--;sp()};return s}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio'])
    c=b.new_context(viewport={'width':1440,'height':900});c.add_init_script(SPY);g=c.new_page();third=[];g.on('request',lambda r:third.append(r.url) if not r.url.startswith(base.rstrip('/')+'/') and not r.url.startswith(('data:','blob:')) else None)
    if offline:
        print("Offline Spotify protocol fixture, no media")
        api="""window.onSpotifyIframeApiReady({createController(slot,opts,cb){
          const listeners={},frame=document.createElement('iframe')
          frame.src='https://open.spotify.com/embed/fixture'
          slot.replaceWith(frame)
          let paused=true
          function togglePlay(){
            paused=!paused
            listeners.playback_update({data:{isPaused:paused,isBuffering:false,position:500}})
          }
          window.addEventListener('message',event=>{if(event.source===frame.contentWindow)togglePlay()})
          cb({togglePlay,addListener(k,fn){listeners[k]=fn},destroy(){frame.remove()},loadUri(){}})
          listeners.ready()
        }})"""
        g.route('**/open.spotify.com/**',lambda r:r.fulfill(content_type='application/javascript',body=api) if r.request.resource_type=='script' else r.fulfill(content_type='text/html',body="""<button data-testid="play-pause-button" onclick="parent.postMessage('toggle','*')">Test</button>"""))
    g.goto(base+'cafe/');g.wait_for_selector('canvas[data-ready]');g.wait_for_timeout(600)
    ok('no audio context and no third-party request before interaction',g.evaluate('AC.length')==0 and not third,third[:2])
    def wait_for_loop():
        for _ in range(80):
            if g.evaluate('window.src===1'):return
            g.wait_for_timeout(100)
    g.click('text=Rain sound');wait_for_loop();ok('one ambience loop',g.evaluate('src')==1 and g.evaluate('AC.length')==1)
    for _ in range(3):g.click('text=Mute');g.click('text=Rain sound')
    g.wait_for_timeout(1000);wait_for_loop();ok('repeated toggling leaves one loop and one context',g.evaluate('[src,AC.length]')==[1,1],g.evaluate('[src,AC.length]'))
    g.click('.place-menu >> text=Record player');g.wait_for_selector('dialog[open]');g.wait_for_timeout(700);g.screenshot(path=out+'/deck-idle.png')
    g.click('text=Flip through the records');g.wait_for_selector('.music-layer[open]');g.wait_for_timeout(500);ok('still no third-party request with On Repeat open',not third,third[:2])
    g.click('text=Load the Spotify player')
    g.locator('.onrepeat[data-status=ready]').wait_for(timeout=15000);ok('player ready, not playing',True);g.wait_for_timeout(500);g.screenshot(path=out+'/repeat-ready.png')
    f=next((f for f in g.frames if 'spotify.com/embed' in f.url),None);f.click('[data-testid=play-pause-button]',timeout=8000)
    try:
        g.locator('.onrepeat[data-status=playing]').wait_for(timeout=12000);ok('simulated playback reported' if offline else 'real playback reported',True)
        g.wait_for_timeout(1500);ok('ambience ducked',g.evaluate('AC[0].G[0].gain.value')<.2,g.evaluate('AC[0].G[0].gain.value'));g.screenshot(path=out+'/repeat-playing.png')
        g.click('.music-close');g.wait_for_timeout(1600);ok('returned to the inspection',g.evaluate("location.hash===''&&document.querySelector('.place dialog').open"));ok('status in room',('Playing from Spotify' in g.inner_text('.place dialog')),'');g.screenshot(path=out+'/deck-playing.png')
        g.click('text=Lift the needle');g.wait_for_timeout(1500);ok('needle lifts, status paused',g.evaluate("document.querySelector('.onrepeat').dataset.status")=='paused');ok('ambience restored',g.evaluate('AC[0].G[0].gain.value')>.8,g.evaluate('AC[0].G[0].gain.value'))
        g.go_back();g.wait_for_timeout(700);ok('Back closes the inspection',not g.evaluate("document.querySelector('.place dialog').open"));g.screenshot(path=out+'/now-room.png')
    except Exception as e:ok('playback',False,str(e)[:160])
    c.close()
    # blocked provider
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True);g=c.new_page();g.route('**/open.spotify.com/**',lambda r:r.abort());g.goto(base+'on-repeat/');g.click('text=Load the Spotify player');g.wait_for_selector('text=Try the player again',timeout=12000);ok('blocked provider falls back to links',g.locator('.elsewhere a').count()==3);g.screenshot(path=out+'/repeat-blocked-390.png');b.close()
print('FAILED' if fail else 'PASS',fail);sys.exit(bool(fail))
