"""Offline review only. No credentials, scraping or copying to the site."""
import csv, datetime, hashlib, json, re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[3] / "private"
TAGS = {
    "Hackathons": r"hackathon|hack-a-|bhashini|finalist",
    "Literature and creative writing": r"poem|poetry|literary|writer|kavyarang",
    "Certifications": r"credential|certificate|certified",
    "Entrepreneurship": r"founder|startup|customer|launch",
    "Leadership": r"head boy|leadership|president|captain",
    "Professional development": r"internship|workshop|training",
    "Engineering and AI": r"developer|engineer|machine learning|\bai\b",
}
def post_url(raw):
    try:
        u = urlsplit(raw.strip())
        if (u.scheme in ("http","https") and u.hostname in
            ("linkedin.com","in.linkedin.com","www.linkedin.com") and
            re.fullmatch(r"/(?:posts|feed/update)/[\w:./%_-]+",u.path) and '..' not in u.path):
            return "https://www.linkedin.com"+u.path.rstrip("/")
    except ValueError:
        pass
    return ""

def date(raw):
    for fmt in ("%Y-%m-%d","%Y/%m/%d","%m/%d/%Y","%d %b %Y","%b %d, %Y"):
        for s in (raw.strip(),raw[:10],raw.split('T')[0].split(' ')[0]):
            try:
                return datetime.datetime.strptime(s,fmt).date().isoformat()
            except ValueError:
                pass
    return None

def review(folder=ROOT):
    raw=folder/"raw"
    raw.mkdir(parents=True,exist_ok=True)
    candidates,restricted,assets,seen=[],[],[],{}
    def add(origin,row):
        def field(*keys):
            return next((row[k].strip() for k in keys if row.get(k)), "")
        source=field("sharelink","posturl","postlink","permalink","url","link")
        url=post_url(source)
        body=" ".join(field("sharecommentary","commentary","posttext","content","text","post").split())
        day=date(field("date","createdat","sharedate","postedat","postdate"))
        audience=field("visibility","sharedwith","audience").lower()
        sensitive=bool(re.search(r"@|(?:\d[ -]?){9}|confidential|private|password|credential|api key|token",body,re.I))
        private=audience not in {"public","anyone","everyone"} or sensitive or not url
        origin=dict(file=origin,link=source,media=field("mediaurl","sharedurl"))
        key=url or (str(day)+body.casefold() if body else str(origin))
        if key in seen:
            old=seen[key]
            old["sources"].append(origin)
            if private and old in candidates:
                candidates.remove(old)
                old.pop("proposal",None)
                restricted.append(old)
            return
        entry=dict(id=hashlib.sha256(key.encode()).hexdigest()[:16],date=day,url=url,
                   approved=False,verified=False,sources=[origin],
                   category=next((c for c,rx in TAGS.items() if re.search(rx,body,re.I)),"Personal milestones"),
                   milestoneCandidate=bool(re.search(r"awarded|rank|medal|won|selected|launch|top \d+|joined|finalist",body,re.I)))
        seen[key]=entry
        if private:
            entry["reason"]="Check visibility, source and personal data manually"
            restricted.append(entry)
        else:
            entry["proposal"]=re.split(r"(?<=[.!?]) ",body)[0][:220]
            candidates.append(entry)

    for f in sorted(raw.iterdir()):
        if f.is_symlink() or not f.is_file(): continue
        if f.name.casefold() in ("shares.csv","posts.csv"):
            with f.open(encoding="utf-8-sig",newline="") as file:
                reader=csv.DictReader(file)
                headers={re.sub("[^a-z]","",x.lower()) for x in reader.fieldnames or []}
                if headers.intersection({"sender","recipient","connections","messageid","conversationid","from","to"}): continue
                for i,row in enumerate(reader,2):
                    add(f"{f.name}:{i}",{re.sub("[^a-z]","",k.lower()):v for k,v in row.items() if k})
        if f.name.casefold()=="urls.txt":
            for i,url in enumerate(f.read_text(encoding="utf8").splitlines(),1):
                if url.strip(): add(f"{f.name}:{i}",{"url":url})
    media=raw/"evidence"
    if media.is_dir() and not media.is_symlink():
        hashes=set()
        for f in sorted(media.iterdir()):
            if not f.is_file() or f.is_symlink() or f.suffix.lower() not in {".png",".jpg",".jpeg",".webp",".pdf"}:continue
            with f.open("rb") as stream:
                h=hashlib.file_digest(stream,"sha256").hexdigest()
            if h not in hashes:assets.append(dict(file=f.name,sha256=h,approved=False))
            hashes.add(h)
    report=dict(review=candidates,quarantine=restricted,evidence=assets)
    (folder/"review.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
    return report

if __name__=="__main__":
    print({k:len(v) for k,v in review().items()})
