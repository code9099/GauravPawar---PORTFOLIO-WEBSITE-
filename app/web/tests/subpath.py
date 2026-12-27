"""Serve only dist/ at a non-root URL and exercise the production build."""
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import sys
import threading

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith('/portfolio/'):
            self.send_error(404)
            return
        self.path = self.path[len('/portfolio'):]
        super().do_GET()

    def log_message(self, *args):
        pass

# Accept simultaneous module preloads and font requests on Windows too.
ThreadingHTTPServer.request_queue_size = 128
handler = functools.partial(Handler, directory=str(Path('dist').resolve()))
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/portfolio/'
    print(url,flush=True)
    try:
        result = subprocess.run([sys.executable,'-u','tests/smoke.py',url,*sys.argv[1:]])
    finally:
        server.shutdown()
    raise SystemExit(result.returncode)
