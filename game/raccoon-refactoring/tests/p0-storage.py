"""Actual IndexedDB fallback lease fencing with Web Locks intentionally unavailable."""
import pathlib,threading,sys,time,json
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
def wait(p,expr):
 end=time.monotonic()+15
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(100)
 raise AssertionError(expr)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 c=b.new_context();c.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
 p=c.new_page();p.goto(url);wait(p,'!loading');assert p.evaluate('store.locked');p.click('#demo');wait(p,'assignment!==null')
 # Freeze the heartbeat and extend the lease while the second page loads.
 # Expire it explicitly below; slow CI asset loading must not expire it early.
 p.evaluate("""async()=>{clearInterval(store.heartbeat);wa.setMode("idle");await store.tx(['meta'],'readwrite',async t=>{const s=t.objectStore('meta'),key=store.key(),lease=await request(s.get(key));s.put({...lease,expires:Date.now()+120000},key)})}""")
 q=c.new_page();q.goto(url);wait(q,'!loading');assert not q.evaluate('store.locked')
 q.evaluate("""async()=>await new Promise((ok,no)=>{const tx=store.db.transaction('meta','readwrite'),os=tx.objectStore('meta'),r=os.get(store.key());r.onsuccess=()=>{os.put({...r.result,expires:0},store.key())};tx.oncomplete=ok;tx.onerror=()=>no(tx.error)})""")
 assert q.evaluate('store.lease()')
 code=p.evaluate("""async()=>{const a=structuredClone(assignment);a.revision++;try{await store.write(a,assignment.revision);return 'unexpected'}catch(e){return e.code}}""")
 assert code=='WRITER' and p.evaluate('!store.locked&&!store.memory'),code
 # The new writer can still perform an ordinary checked transaction.
 assert q.evaluate("""async()=>{let a=await store.read();let n=structuredClone(a);n.revision++;let r=await store.write(n,a.revision);return r.revision===a.revision+1}""")
 c.close()
 # Simulated blocked-open request verifies that startup cannot offer a writer bypass.
 r=b.new_page();dialogs=[];r.on('dialog',lambda d:(dialogs.append(d.message),d.dismiss()))
 r.add_init_script("""Object.defineProperty(indexedDB,'open',{value:()=>{const request={};setTimeout(()=>request.onblocked?.(),0);return request}})""")
 r.goto(url);wait(r,"document.querySelector('#saveStatus').textContent.includes('Ошибка запуска')");assert not dialogs and r.evaluate('!store.memory&&!memory')
 b.close()
server.shutdown();print('PASS: IDB fallback lease fencing / takeover, old owner rejected, simulated blocked open did not offer memory.')
