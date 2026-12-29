"""Simulate temporary and lasting image failures, then verify safe startup.
Usage: python tests/asset-retry-browser.py CHROME [OLD_WORLD_JS]
No learner data; creates a local demo assignment for the recovery check.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import re,sys,time

ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def end_headers(self):
  self.send_header('Cache-Control','no-store')
  super().end_headers()

def wait(p,expr,seconds=75):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate("typeof loading!=='undefined' && ("+expr+")"):return
  p.wait_for_timeout(80)
 raise AssertionError(expr+' / '+str(p.locator('#launchStatus').inner_text()))

with sync_playwright() as pw:
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
 Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}/'
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 mat=re.compile(r'/assets/workshop-matryoshka\.webp(?:\?.*)?$')
 bench=re.compile(r'/assets/park-bench\.webp(?:\?.*)?$')
 if len(sys.argv)>2:
  c=b.new_context()
  c.route(re.compile(r'/world\.js\?'),lambda route:route.fulfill(status=200,content_type='text/javascript',body=Path(sys.argv[2]).read_text()))
  c.route(mat,lambda route:route.fulfill(status=503,content_type='text/plain',body='synthetic failure'))
  p=c.new_page();p.goto(url,wait_until='domcontentloaded')
  wait(p,"document.querySelector('#launchStatus').textContent.includes('Не загружен workshop-matryoshka')")
  assert p.locator('#retryStartup').is_visible() and p.locator('#demo').is_disabled()
  print('BASELINE: reproduced the reported startup error with a simulated HTTP 503',flush=True)
  c.close()
 c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,reduced_motion='reduce')
 errors=[];requests={'mat':[],'bench':[]};phase='transient'
 def fail_mat(route):
  requests['mat'].append(route.request.url)
  if phase=='fallback':route.fulfill(status=503,content_type='text/plain',body='synthetic unavailable')
  elif phase=='transient' and len(requests['mat'])==1:route.fulfill(status=503,content_type='text/plain',body='synthetic temporary failure')
  elif phase=='transient' and len(requests['mat'])==2:route.abort('connectionreset')
  else:route.continue_()
 def fail_bench(route):
  requests['bench'].append(route.request.url)
  if phase=='permanent':route.fulfill(status=503,content_type='text/plain',body='synthetic unavailable')
  elif phase=='transient' and len(requests['bench'])==1:route.abort('connectionreset')
  else:route.continue_()
 c.route(mat,fail_mat);c.route(bench,fail_bench)
 p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url,wait_until='domcontentloaded');wait(p,"!loading")
 assert p.evaluate("images['workshop-matryoshka'].naturalWidth&&images['park-bench'].naturalWidth")
 assert p.locator('#demo').is_enabled() and not p.locator('#retryStartup').is_visible()
 assert len(requests['mat'])==3 and len(requests['bench'])==2,requests
 assert all('?retry=' in x for x in requests['mat'][1:]+requests['bench'][1:]),requests
 print('TRANSIENT: 503 + connection reset on matryoshka and reset on bench; startup recovered automatically',flush=True)
 p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',true)")
 p.click('#demo');wait(p,"wa.mode==='world'&&part()?.docs.length===12")
 p.evaluate("wa.snapFor('P01');hud()");p.click('#interact');wait(p,"currentTask?.doc.bugId==='P01'")
 val=p.evaluate('currentTask.task.answers[0]');p.fill('#answer',val);p.click('#submit');wait(p,"dFor('P01').fixed&&!busy&&!pending&&wa.mode==='world'")
 saved=p.evaluate("({id:assignment.assignmentId,hash:assignment.bankHash,attempts:dFor('P01').attempts})")
 p.click('#home');wait(p,"wa.mode!=='world'")
 phase='fallback';requests['mat'].clear()
 p.reload(wait_until='domcontentloaded');wait(p,"!loading")
 assert len(requests['mat'])==3,requests
 assert p.evaluate("images['workshop-matryoshka'].src===MATRYOSHKA_FALLBACK&&images['workshop-matryoshka'].naturalWidth>0")
 assert p.evaluate("assignment.assignmentId") == saved['id']
 print('FALLBACK: all three matryoshka requests failed; byte-identical embedded image loaded and existing assignment retained',flush=True)
 phase='permanent';requests['bench'].clear()
 p.reload(wait_until='domcontentloaded')
 wait(p,"document.querySelector('#launchStatus').textContent.includes('Не загружен park-bench')")
 assert len(requests['bench'])==3,requests
 assert p.locator('#retryStartup').is_visible() and p.locator('#demo').is_disabled()
 assert p.evaluate("store.db===null&&assignment===null&&loading")
 print('PERMANENT: stops after three attempts; no premature save access or starting',flush=True)
 phase='fixed';p.click('#retryStartup');wait(p,"!loading");p.click('#resume');wait(p,"wa.mode==='world'")
 actual=p.evaluate("({id:assignment.assignmentId,hash:assignment.bankHash,attempts:dFor('P01').attempts})")
 assert actual==saved,(saved,actual)
 assert p.evaluate("dFor('P01').fixed&&R.verifySnapshot(assignment)")
 assert not errors,errors
 print('RETRY: original assignment and committed answer preserved / zero JavaScript errors',flush=True)
 b.close()
