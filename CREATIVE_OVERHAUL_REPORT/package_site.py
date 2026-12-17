from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from hashlib import sha256
import re
root=Path(__file__).resolve().parent
app=root.parent/'app'
dist=app/'web/dist'
files=sorted(f for f in dist.rglob('*') if f.is_file())
target=app/'curious-press-static.zip'
with ZipFile(target,'w',ZIP_DEFLATED,compresslevel=9) as z:
    for f in files:z.write(f,f.relative_to(dist).as_posix())
with ZipFile(target) as z:
    assert z.testzip() is None
    names=set(z.namelist())
    for f in ('licenses/NOTICE','licenses/LICENSE','portrait.jpg','contact-mobile.jpg','index.html'):
        assert f in names
    for f in (app/'web/public').rglob('*'):
        if f.is_file():assert z.read(f.relative_to(app/'web/public').as_posix())==f.read_bytes()
    for uri in re.findall(r'(?:src|href)="\./(.*?)"',z.read('index.html').decode()):
        assert uri in names,uri
result=f'{target.name} · {len(files)} files · {target.stat().st_size} bytes · SHA256 {sha256(target.read_bytes()).hexdigest()}'
(root/'package.txt').write_text(result,encoding='utf8')
print(result)
