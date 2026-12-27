import sys,http.server,functools
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def end_headers(self):
        if '/assets/' in self.path or self.path.endswith(('.jpg','.webp','.ogg','.glb','.png','.woff2')): self.send_header('Cache-Control','max-age=3600')
        super().end_headers()
H.extensions_map.update({'.js':'text/javascript','.webp':'image/webp','.glb':'model/gltf-binary'})
http.server.ThreadingHTTPServer.request_queue_size=128 # The default of five refuses parallel page loads.
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[2])),functools.partial(H,directory=sys.argv[1])).serve_forever()
