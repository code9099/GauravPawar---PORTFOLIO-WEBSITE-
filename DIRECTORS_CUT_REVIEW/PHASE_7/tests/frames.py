"""Sample frames from each recording into one sheet, to check the clips show what they claim. frames.py DIR OUT.png [count]"""
import sys,cv2
from pathlib import Path
from PIL import Image,ImageDraw
N=int(sys.argv[3]) if len(sys.argv)>3 else 9;rows=[]
for f in sorted(Path(sys.argv[1]).glob('*.webm')):
    v=cv2.VideoCapture(str(f));F=[]
    while True:
        ok,x=v.read()
        if not ok:break
        F.append(cv2.resize(x,(int(x.shape[1]*126/x.shape[0]),126)))
    ims=[Image.fromarray(cv2.cvtColor(F[min(len(F)-1,round((i+.5)*len(F)/N))],cv2.COLOR_BGR2RGB)) for i in range(N)];rows.append((f.stem,len(F),ims));print(f.stem,len(F),'frames',round(len(F)/25,1),'s')
s=Image.new('RGB',(N*228+8,len(rows)*150),'#faf2dc');d=ImageDraw.Draw(s)
for r,(n,k,ims) in enumerate(rows):
    d.text((6,r*150+4),f'{n}  {k/25:.0f} s',fill='#172241')
    for i,m in enumerate(ims):s.paste(m,(4+i*228,r*150+20))
s.save(sys.argv[2])
