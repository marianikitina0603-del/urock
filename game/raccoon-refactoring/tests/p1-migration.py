"""Pass Chromium path and a directory containing P0 v0.1.5. Uses one origin for actual IndexedDB upgrade."""
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import threading,time,sys
def wait(p,expr):
 end=time.monotonic()+20
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(100)
 raise AssertionError(expr)
root=Path(__file__).resolve().parents[1]
legacy=Path(sys.argv[2]).resolve()
class H(SimpleHTTPRequestHandler):
 def translate_path(self,path):
  if path.startswith('/legacy/'):
   return str(legacy/path.removeprefix('/legacy/'))
  return str(root/path.split('?')[0].lstrip('/'))
s=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 c=b.new_context(viewport={'width':1366,'height':768});p=c.new_page();p.goto(url+'legacy/index.html');wait(p,'!loading');p.click('#demo');wait(p,'assignment!==null');p.evaluate("worldAPI.snapFor('P01')");p.wait_for_timeout(160);p.click('#interact');p.fill('#answer','5');p.click('#submit');wait(p,"dFor('P01').fixed")
 a=p.evaluate("({id:assignment.assignmentId,part:part().partId,bankHash:assignment.bankHash})");p.close();p=c.new_page();p.goto(url+'index.html');wait(p,'!loading');assert p.evaluate('assignment.assignmentId')==a['id'];assert p.evaluate('part().partId')==a['part'];assert p.evaluate('assignment.bankHash')==a['bankHash'];assert p.evaluate("dFor('P01').fixed");assert p.evaluate("(async()=>!!await store.get('progress','current'))()");assert p.evaluate("(async()=>!!await store.get('meta','migrated-v2'))()")
 print('MIGRATION ID, PART, HASH, FIXED AND ORIGINAL RESERVE PASS',flush=True)
 b.close()
