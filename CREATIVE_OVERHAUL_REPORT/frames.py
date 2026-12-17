from pathlib import Path
import cv2,numpy as np
root=Path(__file__).parent
for path in (root/'recordings').glob('*.webm'):
 c=cv2.VideoCapture(str(path))
 frames=[]
 mobile='mobile' in path.name
 n=6 if mobile else 4
 while True:
  ok,f=c.read()
  if not ok:break
  frames.append(cv2.resize(f,(185,400) if mobile else (288,180),interpolation=cv2.INTER_AREA))
 print(path.name,len(frames),c.get(cv2.CAP_PROP_FPS))
 indices=np.linspace(len(frames)*.23,len(frames)-1,n*(2 if mobile else 4))
 cv2.imwrite(str(root/(path.stem+'-frames.jpg')),np.vstack([np.hstack([frames[int(i)] for i in a]) for a in indices.reshape(-1,n)]))
