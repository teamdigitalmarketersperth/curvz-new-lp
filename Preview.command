#!/bin/zsh
set -eu
cd "${0:A:h}"
python3 - <<'PY'
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from urllib.request import build_opener, ProxyHandler
import errno, threading, webbrowser

handler = partial(SimpleHTTPRequestHandler, directory='dist')
try:
    server = ThreadingHTTPServer(('127.0.0.1', 8080), handler)
except OSError as error:
    if error.errno != errno.EADDRINUSE:
        raise
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
url = f'http://127.0.0.1:{server.server_port}/'
with server:
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    with build_opener(ProxyHandler({})).open(url, timeout=5) as response:
        if response.status != 200 or b'CURVZ' not in response.read():
            raise RuntimeError('Preview check failed')
    print(f'HTTP 200   {url}   Press Control-C to stop.', flush=True)
    webbrowser.open(url)
    try:
        thread.join()
    except KeyboardInterrupt:
        server.shutdown()
PY
