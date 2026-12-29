"""Regression for cold-load start races, blocked IDB and non-destructive retry.
Run: python tests/startup-browser.py /path/to/chromium [standalone.html]"""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time,functools

ROOT=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.path.startswith('/assets/park-terrain.webp'):time.sleep(2.5)
  super().do_GET()
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)));Thread(target=s.serve_forever,daemon=True).start()
url=Path(sys.argv[2]).resolve().as_uri() if len(sys.argv)>2 else f'http://127.0.0.1:{s.server_port}/'
def wait(p,expr,seconds=25):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(80)
 raise AssertionError('timeout '+expr)
def passed(message):print(message+' PASS',flush=True)
errors=[];dialogs=[]
def observe(p):
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('dialog',lambda a:(dialogs.append(a.message),a.dismiss()))
 return p
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 c=b.new_context(viewport={'width':1366,'height':768})
 # Delay the success event of real IndexedDB.open, including offline HTML.
 c.add_init_script("""(()=>{const original=indexedDB.open.bind(indexedDB);Object.defineProperty(indexedDB,'open',{value:(...args)=>{const r=original(...args),proxy={get result(){return r.result},get error(){return r.error}};for(const e of ['upgradeneeded','error','blocked'])r['on'+e]=x=>proxy['on'+e]?.(x);r.onsuccess=x=>setTimeout(()=>proxy.onsuccess?.(x),1800);return proxy}})})()""")
 p=observe(c.new_page());p.goto(url,wait_until='domcontentloaded');wait(p,"typeof loading!=='undefined'&&loading")
 assert p.evaluate("store.db===null&&['demo','resume','resumeOther','teacher','catalog','test36','settings','home'].every(id=>document.getElementById(id).disabled)")
 assert p.locator('#launchStatus').is_visible()
 assert 'NOT_READY'==p.evaluate("""async()=>{try{await store.list();return 'unexpected'}catch(e){return e.code}}""")
 # Synthetic event also exercises the handler guard (native disabled button
 # cannot dispatch a user click in the first place).
 p.evaluate("document.getElementById('test36').dispatchEvent(new MouseEvent('click',{bubbles:true}));document.getElementById('demo').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
 assert p.evaluate("assignment===null&&!starting")
 wait(p,'typeof loading!=="undefined"&&!loading');assert p.locator('#test36').is_enabled();assert not p.locator('#launchStatus').is_visible()
 assert p.evaluate('(async()=> (await store.list()).length)()')==0
 passed('COLD LOAD / DISABLED UI / DIRECT STORAGE GUARD / NO PREMATURE ASSIGNMENT')
 # First play an existing demo and save a real response.
 p.click('#demo');wait(p,'assignment?.parts[0]?.docs.length===12&&wa.mode==="world"')
 old_id=p.evaluate('assignment.assignmentId');p.evaluate("worldAPI.snapFor('P01')");p.wait_for_timeout(250);p.click('#interact');p.fill('#answer','5');p.click('#submit');wait(p,"dFor('P01').fixed")
 p.click('#skip');p.click('#home');wait(p,"!document.querySelector('#titleScreen').hidden")
 # Simultaneous events, same event loop: start must be single-flight.
 p.evaluate("""()=>{const el=document.getElementById('test36');el.dispatchEvent(new MouseEvent('click',{bubbles:true}));el.dispatchEvent(new MouseEvent('click',{bubbles:true}));}""")
 wait(p,'assignment?.parts[0]?.docs.length===34&&wa.mode==="world"&&!starting')
 assert p.evaluate("R.verifySnapshot(assignment)&&assignment.isDemo&&assignment.parts.length===1&&assignment.parts[0].docs.length===34")
 assert p.evaluate('(async()=> (await store.list()).length)()')==2
 assert p.evaluate("(async id=>{const a=await store.read(id);return a.parts[0].docs[0].fixed&&a.parts[0].docs[0].attempts.length===1})",old_id)
 test_id=p.evaluate('assignment.assignmentId')
 p.reload(wait_until='domcontentloaded');wait(p,'typeof loading!=="undefined"&&!loading');assert p.evaluate('assignment.assignmentId')==test_id
 p.click('#resume');wait(p,'wa.mode==="world"');assert p.evaluate('part().docs.length===34')
 assert not dialogs,dialogs
 passed('34 REPAIRS / DOUBLE CLICK / ORIGINAL DEMO PRESERVED / RELOAD')
 c.close()
 # Block only first opening. Verify no false memory fallback, then a real
 # reload through the new retry button recovers the normal storage path.
 c=b.new_context(viewport={'width':360,'height':640})
 c.add_init_script("""(()=>{const original=indexedDB.open.bind(indexedDB);Object.defineProperty(indexedDB,'open',{value:(...args)=>{if(sessionStorage.getItem('startupBlockedOnce'))return original(...args);sessionStorage.setItem('startupBlockedOnce','1');const r={};setTimeout(()=>r.onblocked?.(),0);return r}})})()""")
 q=observe(c.new_page());q.goto(url);wait(q,"document.querySelector('#saveStatus').textContent.includes('Ошибка запуска')")
 assert q.locator('#retryStartup').is_visible() and q.locator('#test36').is_disabled()
 assert 'Закройте другие вкладки' in q.locator('#launchStatus').inner_text()
 assert q.evaluate("!store.memory&&loading&&assignment===null")
 q.evaluate("document.getElementById('test36').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
 assert not dialogs,dialogs
 q.click('#retryStartup');wait(q,'typeof loading!=="undefined"&&!loading');q.click('#catalog');q.click('#test36');wait(q,'assignment?.parts[0]?.docs.length===34&&wa.mode==="world"')
 assert q.evaluate('document.documentElement.scrollWidth<=innerWidth')
 passed('BLOCKED STORAGE / NO WRITER BYPASS / RETRY / MOBILE')
 assert not errors,errors;print('PAGE ERRORS: 0',flush=True)
 b.close()
s.shutdown()
