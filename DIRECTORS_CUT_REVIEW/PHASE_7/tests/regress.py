"""Whole regression, two independent suites at a time so an 8 GB laptop keeps up. regress.py BASE OUTDIR [names,comma]
Needs serve.py running on BASE with the production build. Prints one line per suite; full logs in OUTDIR."""
import subprocess,sys,time,os,threading,queue
from pathlib import Path
BASE,OUT=sys.argv[1],Path(sys.argv[2]).resolve();OUT.mkdir(parents=True,exist_ok=True);pick=sys.argv[3].split(',') if len(sys.argv)>3 else None
ROOT=Path(__file__).resolve().parents[3];T=ROOT/'DIRECTORS_CUT_REVIEW/PHASE_7/tests';W=ROOT/'app/web';PY=[sys.executable,'-u'];SHOT=OUT/'shots';[(SHOT/d).mkdir(parents=True,exist_ok=True) for d in('parity','music','exp','subpath')]
smoke=lambda n,only:(n,PY+['tests/smoke.py',BASE,'--out',str(SHOT/n),'--only',only],W,{})
old=lambda n,script,*a,only='':(n,PY+[str(T/'legacy.py'),script,*a],ROOT,{'ONLY':only})
ROOM="for {0} in ['cafe','library']:=>for {0} in ['{1}']:"
SIZE="for w in (1280,390):=>for w in ({0},):"
JOBS=[
 ('parity',PY+[str(T/'parity.py'),BASE,str(SHOT/'parity')],ROOT,{}),
 ('music',PY+[str(T/'music.py'),BASE,str(SHOT/'music')],ROOT,{}),
 ('flat',PY+[str(T/'experience.py'),BASE,str(SHOT/'exp'),'flat'],ROOT,{}),
 ('home',PY+[str(T/'experience.py'),BASE,str(SHOT/'exp'),'home'],ROOT,{}),
 ('rooms',PY+[str(T/'experience.py'),BASE,str(SHOT/'exp'),'rooms'],ROOT,{}),
 smoke('smoke-desktop','1440x900-live,1920x1080-live,1366x768-live'),smoke('smoke-phones','390x844-live,320x568-live,360x800-live'),smoke('smoke-tablet-still-poster','768x1024-live,390x844-still,1440x900-poster'),
 ('subpath',PY+['tests/subpath.py','--out',str(SHOT/'subpath'),'--only','390x844-live,390x844-still,1440x900-poster'],W,{}),
 ('contact',PY+['tests/contact.py',BASE],W,{}),('curiosity',PY+['tests/curiosity.py',BASE],W,{}),
 ('direction',['node','--experimental-strip-types','--no-warnings','tests/direction.mjs'],W,{}),
 old('phase3-regression','ROOM_REVIEW/PHASE_3/regression.py'),old('phase6-controls','CHARACTER_REVIEW/PHASE_6/controls.py'),
 old('phase5-1280','WORKSHOP_REVIEW/PHASE_5/test.py',only=SIZE.format(1280)),old('phase5-390','WORKSHOP_REVIEW/PHASE_5/test.py',only=SIZE.format(390)),
 old('wall-final','MEMORY_WALL_REVIEW/PHASE_2/final.py'),old('wall-check','MEMORY_WALL_REVIEW/check.py'),old('wall-devices','MEMORY_WALL_REVIEW/PHASE_2/devices.py'),
 *[old(f'phase4-{r}','ROOM_REVIEW/PHASE_4/check.py','after',only=ROOM.format('room',r)) for r in('cafe','library')],
 ('cafe-floor',PY+[str(T/'floor.py'),BASE],ROOT,{}),
 *[old(f'phase3-{r}','ROOM_REVIEW/PHASE_3/test.py',only=ROOM.format('r',r)) for r in('cafe','library')],
 *[old(f'walk-{r}','ROOM_REVIEW/walk.py',only=ROOM.format('room',r)) for r in('cafe','library')],
]
ALONE=[('motion',PY+['tests/motion.py',BASE],W,{})] # Frame timing: nothing else may run.
WORKERS=int(os.environ.get('WORKERS','2'));rows=[]
def run(j):
    n,c,d,e=j;t=time.time()
    with open(OUT/(n+'.log'),'w',encoding='utf8') as f:
        try:r=subprocess.run(c,cwd=d,env={**os.environ,'PYTHONIOENCODING':'utf-8','BASE':BASE,'LEGACY_OUTPUT':(OUT/'legacy'/n).as_posix(),**e},stdout=f,stderr=subprocess.STDOUT,timeout=330).returncode
        except subprocess.TimeoutExpired:r='TIME LIMIT'
    rows.append((n,r));print(f"{'ok  ' if r==0 else 'FAIL'} {n} exit {r} {time.time()-t:.0f}s",flush=True)
if pick and set(pick)-{j[0] for j in JOBS+ALONE}:sys.exit('Unknown suite name')
q=queue.Queue();[q.put(j) for j in JOBS if not pick or j[0] in pick]
def worker():
    while True:
        try:run(q.get_nowait())
        except queue.Empty:return
W2=[threading.Thread(target=worker) for _ in range(WORKERS)];[t.start() for t in W2];[t.join() for t in W2]
for j in ALONE:
    if not pick or j[0] in pick:run(j)
print('ALL PASS' if all(r==0 for _,r in rows) else 'FAILURES: '+', '.join(n for n,r in rows if r!=0))

sys.exit(int(any(r!=0 for _,r in rows)))
