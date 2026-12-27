"""Offline architectural light masks in metres, deterministic and local."""
from pathlib import Path
import json
import numpy as np
from PIL import Image, ImageFilter
root=Path(__file__).resolve().parents[1]
out=root/'public/gallery'
out.mkdir(exist_ok=True)
photos=json.loads((root/'src/knowledge/photos.json').read_text())
photos.append(dict(originalSize=list(Image.open(out/'15.png').size)))
rng=np.random.default_rng(17)
tables=[4,-4]
layout=[]
def noise(w,h):
    return sum(np.array(Image.fromarray(rng.normal(0,1,(max(2,h//i),max(2,w//i))).astype('f')).resize((w,h),Image.Resampling.BICUBIC))*a for i,a in [(1,.45),(3,.23),(12,.18),(48,.18),(130,.2)])
def save(name,a):
    Image.fromarray(a.clip(0,255).astype('uint8')).save(out/(name+'.webp'),quality=92)
save('grain',130+noise(512,512)*54)
def glow(x): return np.exp(-x*x)
z,x=np.mgrid[-10:10:2048j,-4:4:820j]
n=noise(820,2048)
floor=32+11*n+12*glow(x/3)
# Trowel marks and narrow concrete joints
floor+=np.asarray(Image.fromarray(noise(205,60).astype('f')).resize((820,2048)))*6
for seam in [x-2,x+2,*[z-i for i in range(-8,9,4)]]:
    floor-=14*glow(seam/.009)-5*glow((seam-.014)/.008)
for name,width,ids in [('left',20,[2,13,11,9,8,12]),('right',20,[1,3,7,14,15,10]),('rear',8,[5,6,4]),('front',8,[])]:
    y,u=np.mgrid[4:0:513j,-width/2:width/2:complex(round(width*128))]
    wall=14+5*glow((y-1)/1.6)
    for i,id in enumerate(ids):
        c=(i-(len(ids)-1)/2)*(3.12 if name=='left' else 3.12 if name=='right' else 2.5)
        if name=='left': c=-c
        a,b=photos[id-1]['originalSize']
        w=min(1.64,1.28*a/b)*(1 if name!='rear' else .92)
        h=w*b/a
        layout.append(dict(id=id,wall=name,c=c,w=w,h=h))
        d=u-c
        # Approximate a feathered cone intersecting plaster at an oblique angle.
        r=3.52-y
        dist=1.35**2+r*r+d*d
        cos=(1.35**2+1.94*r)/np.sqrt(dist*(1.35**2+1.94**2))
        wall+=np.clip((cos-.82)/.165,0,1)**1.95*94/(.55+dist*.13)+9*glow(d/1.45)*glow((y-1.5)/1.8)
        for blur,strength in [(.16,.55),(.034,.69)]:
            wall*=1-strength*glow(np.maximum(abs(d)-w/2-.13,0)/blur)*glow(np.maximum(abs(y-1.52)-h/2-.13,0)/blur)
        side=name!='rear'
        edge=4+(x if name=='left' else -x) if side else 10+z
        off=z-c if side else x-c
        floor+=glow(off/(.64+.14*edge))*glow((edge-.85)/2)*40+glow(off/.55)*glow((edge-1)/.75)*11
    wall*=1-.67*np.exp(-y*6)-.57*np.exp(-(4-y)*4)
    wall*=1-.6*np.exp(-(width/2-abs(u))*6)
    wall*=1+.067*noise(u.shape[1],513)
    save(name,wall[:,:,None]*[1,.825,.67])
for t in tables:
    radius=np.hypot(x,z-t)
    floor+=glow(radius/1.65)*55
    floor*=1-.66*glow(radius/.98)-.32*glow(radius/.56)
floor*=1-.49*glow(x/.58)*glow((abs(z)-4.32)/.78)
floor*=1-.7*np.exp(-(4-abs(x))*6)-.5*np.exp(-(10-abs(z))*6)
save('floor',floor[:,:,None]*[1,.775,.58])
(root/'src/verse/hang.json').write_text(json.dumps(layout,indent=2))
