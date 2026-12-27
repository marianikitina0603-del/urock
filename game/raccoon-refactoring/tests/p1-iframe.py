"""Real Chromium embedding on local origins, including an opaque sandbox.
Not a test of Safari/iOS, blocked third-party cookies on all browsers or
permanent persistence in an incognito profile.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import time,sys
ROOT=Path(__file__).resolve().parents[1]
class Game(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
g=ThreadingHTTPServer(('127.0.0.1',0),partial(Game,directory=str(ROOT)));Thread(target=g.serve_forever,daemon=True).start()
class Host(Game):
 def do_GET(self):
  if self.path.startswith('/same'):src=f'http://127.0.0.1:{self.server.server_port}/index.html';sandbox=''
  elif self.path.startswith('/cross'):src=f'http://localhost:{g.server_port}/index.html';sandbox=''
  elif self.path.startswith('/opaque'):src=f'http://localhost:{g.server_port}/index.html';sandbox=' sandbox="allow-scripts"'
  else:return super().do_GET()
  raw=f'<!doctype html><iframe title="Game" src="{src}"{sandbox} style="width:100%;height:90vh;border:0"></iframe>'.encode()
  self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(raw)
h=ThreadingHTTPServer(('127.0.0.1',0),partial(Host,directory=str(ROOT)));Thread(target=h.serve_forever,daemon=True).start()
def wait(f,expr,seconds=25):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  try:
   if f.evaluate(expr):return
  except Exception:pass
  time.sleep(.1)
 raise AssertionError(expr+' / '+str(f.url))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 for kind in ['same','cross']:
  c=b.new_context(viewport={'width':1366,'height':768})
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(f'http://127.0.0.1:{h.server_port}/{kind}')
  frame=p.frames[1];wait(frame,"typeof loading!=='undefined'&&!loading");frame.click('#demo');wait(frame,"wa.mode==='world'")
  frame.evaluate("wa.snapFor('P01');hud()");frame.click('#interact');frame.fill('#answer','5');frame.click('#submit');wait(frame,"dFor('P01').fixed")
  aid=frame.evaluate('assignment.assignmentId');p.reload();frame=p.frames[1];wait(frame,"typeof loading!=='undefined'&&!loading&&!!assignment");assert frame.evaluate("dFor('P01').fixed") and frame.evaluate('assignment.assignmentId')==aid
  assert not errors,errors;print(kind,'EMBEDDED REAL INDEXEDDB RELOAD PASS',flush=True);c.close()
 c=b.new_context();p=c.new_page();p.goto(f'http://127.0.0.1:{h.server_port}/opaque');f=p.frames[1]
 wait(f,"typeof loading!=='undefined'&&(!loading||document.querySelector('#launchStatus').classList.contains('startup-error'))")
 # Opaque origins are not promised persistence. They must not silently write
 # or display a misleading durable-storage state if security policy denies it.
 state=f.evaluate("({loading,memory,locked:store.locked,message:document.querySelector('#launchStatus').textContent,save:document.querySelector('#saveStatus').textContent,blocked:document.querySelector('#test36').disabled})")
 if state['loading']:
  assert not state['memory'] and state['blocked'] and 'Ошибка запуска' in state['message'] and 'Ошибка запуска' in state['save'],state
 print('OPAQUE',state,flush=True)
 b.close()
