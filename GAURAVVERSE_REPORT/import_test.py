from pathlib import Path
from tempfile import TemporaryDirectory
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'app/web/scripts'))
from import_linkedin import review

with TemporaryDirectory() as folder:
    base=Path(folder)
    raw=base/'raw'
    evidence=raw/'evidence'
    evidence.mkdir(parents=True)
    (raw/'Shares.csv').write_text("""Date,ShareLink,ShareCommentary,Visibility
2025-02-04 00:00:00,https://www.linkedin.com/posts/example?query=123,Demo hackathon award.,Public
2025-02-04,https://in.linkedin.com/posts/example/,Demo hackathon award.,Public
2025-03-04,https://www.linkedin.com/posts/private,Secret text.,Connections
""")
    (raw/'Posts.csv').write_text("""Date,Post URL,Post Text,Visibility
2025-04-11,https://linkedin.com/posts/other,Example@example.org,Public
""")
    (raw/'urls.txt').write_text('https://www.linkedin.com/posts/unseen/')
    (raw/'Messages.csv').write_text('do_not_import')
    (raw/'Connections.csv').write_text('do_not_import')
    (evidence/'test.jpg').write_bytes(b'fixture')
    (evidence/'duplicate.jpg').write_bytes(b'fixture')
    result=review(base)
    assert len(result['review'])==len(result['evidence'])==1
    assert len(result['quarantine'])==3
    row=result['review'][0]
    assert len(row['sources'])==2 and row['date']=='2025-02-04'
    assert row['category']=='Hackathons' and not row['approved']
    assert 'do_not_import' not in str(result) and 'Secret text' not in str(result)
    print('PASS deduplication, classification, private quarantine and evidence hashing')
