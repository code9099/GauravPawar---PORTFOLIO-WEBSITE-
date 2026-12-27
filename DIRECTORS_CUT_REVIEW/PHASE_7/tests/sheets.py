"""Build comparison images and the contact sheet from saved screenshots. sheets.py PHASE_7_DIR"""
import sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
D=Path(sys.argv[1]);A,B,P=D/'after',D/'before',D/'regression/logs/shots'
def font(n):
    try:return ImageFont.truetype('arial.ttf',n)
    except OSError:return ImageFont.load_default()
def grid(items,out,cols,w,h,label=26,crop=True):
    items=[(t,p) for t,p in items if p.exists()];rows=-(-len(items)//cols);s=Image.new('RGB',(cols*(w+14)+14,rows*(h+label+14)+14),'#faf2dc');d=ImageDraw.Draw(s)
    for i,(t,p) in enumerate(items):
        m=Image.open(p).convert('RGB');x,y=14+(i%cols)*(w+14),14+(i//cols)*(h+label+14)
        if crop and m.width/m.height<w/h and m.width>700:m=m.crop((0,0,m.width,int(m.width*h/w)))
        m.thumbnail((w,h));s.paste(m,(x+(w-m.width)//2,y+label));d.text((x,y+4),t,fill='#172241',font=font(15))
    s.save(out,quality=88);print(out.name,len(items),'images',s.size)
for size in('1536x730','1920x945'):
    grid([(f'Phase 6, motion on  {size}',B/f'{size}-on.png'),(f'Phase 6, motion off  {size}',B/f'{size}-off.png'),(f'Phase 7, full motion  {size}',P/f'parity/{size}-full.png'),(f'Phase 7, reduced motion  {size}',P/f'parity/{size}-reduced.png')],A/f'compare-{size}.png',2,768,378)
N=[('Homepage','home-1440-full'),('Homepage, reduced motion','home-1440-reduced'),('Settings','settings-desktop'),('Life in Photographs','photographs-hover'),('Between the sections','interlude'),('Phone call','contact'),
('On Repeat: Seedhe Maut','on-repeat-seedhe-maut'),('On Repeat: 21 Savage','on-repeat-21-savage'),('On Repeat: Taylor Swift','on-repeat-taylor-swift'),('On Repeat: Olivia Rodrigo','on-repeat-olivia-rodrigo'),('Coffee Shop','cafe'),('Record player','record-player'),
('Reading Room headphones','library-headphones'),('Workshop','workshop'),('Memory Wall','memory-wall'),('Professional review','review-desktop')]
grid([(t,A/(f+'.png')) for t,f in N]+[('Rooms menu',P/'exp/directory.png'),('Café music answer',P/'exp/cafe-music-answer.png'),('Playing from Spotify',P/'music/deck-playing.png')],D/'contact-sheet-desktop.png',4,480,300)
grid([(t,A/(f+'.png')) for t,f in(('Home','home-390-full'),('Reduced motion','home-390-reduced'),('320 px','home-320'),('Tablet','home-768'),('Settings','settings-phone'),('On Repeat','on-repeat-phone'),('Coffee Shop','cafe-phone'),('Review','review-phone'))],D/'contact-sheet-phone.png',8,230,500,crop=False)
