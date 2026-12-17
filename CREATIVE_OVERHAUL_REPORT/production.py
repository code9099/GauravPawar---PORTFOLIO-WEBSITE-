"""Serve the production bundle at an isolated nested path and exercise browser behavior."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import subprocess,sys
root=Path(__file__).resolve().parent
web=root.parent/'app/web'
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith('/portfolio/'):
            return self.send_error(404)
        self.path=self.path[len('/portfolio'):]
        super().do_GET()
    def log_message(self,*args):pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(web/'dist'))) as srv:
    Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_port}/portfolio/'
    try:
        for task in sys.argv[1:]:
            test=root/'interaction.py' if task=='interaction' else web/'tests'/(task+'.py')
            args=['--quick','--out','test-results/press-dist'] if task=='smoke' else []
            print(task,flush=True)
            subprocess.run([sys.executable,'-u',str(test),url,*args],cwd=web,check=True)
    finally:srv.shutdown()
