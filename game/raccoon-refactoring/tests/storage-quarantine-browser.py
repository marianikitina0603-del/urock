"""Actual Chromium/IndexedDB, synthetic faults only in isolated test contexts.
Usage: python tests/storage-quarantine-browser.py CHROME [STANDALONE] [--baseline]
"""
import sys,time,json
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
standalone=Path(sys.argv[2]).resolve() if len(sys.argv)>2 and not sys.argv[2].startswith('--') else None
baseline='--baseline' in sys.argv
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=='/seed':
   self.send_response(200);self.send_header('Content-type','text/html');self.end_headers();self.wfile.write(b'<!doctype html><title>IDB test seed</title>');return
  if standalone and self.path=='/':
   self.send_response(200);self.send_header('Content-type','text/html');self.end_headers();self.wfile.write(standalone.read_bytes());return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
def wait(p,expr,seconds=25):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(80)
 raise AssertionError(expr+' / '+str(p.evaluate("({status:document.querySelector('#launchStatus')?.textContent, modal:document.querySelector('#modalTitle')?.textContent, msg:document.querySelector('#panelBody')?.innerText.slice(0,200)})")))
def button(p,t):return p.get_by_role('button',name=t,exact=True)
def upload(p,bak):
 p.click('#teacher');p.locator('#bankFile').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(bak,ensure_ascii=False).encode()})
def download(p,locator):
 with p.expect_download() as e:locator.click()
 return json.loads(e.value.path().read_text())
def home(p):
 p.click('#home');wait(p,"!document.querySelector('#titleScreen').hidden");p.evaluate('flushClock()');p.wait_for_timeout(200)
def print_pass(s):print(s+' PASS',flush=True)
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 def page():
  c=b.new_context(viewport={'width':1366,'height':768},accept_downloads=True);p=c.new_page();p.set_default_timeout(30000);p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url);wait(p,'!loading');return c,p
 def demo(p):
  p.click('#demo');wait(p,"wa.mode==='world'&&!!assignment&&!starting")
 c,p=page();demo(p)
 # Actual reserve import via teacher UI, wrong accepted answer, once only.
 backup=p.evaluate("""()=>{const a=assignment,d=part().docs[0];return backupObject(a,{assignmentId:a.assignmentId,bankHash:a.bankHash,partId:part().partId,taskId:d.taskId,bugId:d.bugId,value:'0',operationId:crypto.randomUUID(),tries:0})}""")
 fixtures=p.evaluate("""async()=>{const out=[];for(let i=0;i<3;i++){let a=R.createAssignment(demoBank,5,i!==2,'p0-fixture-1');a.bankHash=await R.hash(a.bank);a.nickname='Старое '+i;if(i===1){const d=a.parts[0].docs[0];const t=a.bank.tasks.find(t=>t.id===d.taskId);a=R.applyAttempt(a,a.parts[0].partId,d.taskId,t.answers[0],crypto.randomUUID()).next}out.push(a)}return out}""")
 c.close()
 c,p=page();upload(p,backup);wait(p,"pending!==null&&modalType==='menu'")
 button(p,'Продолжить сохранение ответа').click();wait(p,"pending===null&&!busy")
 assert p.evaluate("!panel.open&&wa.mode==='world'&&part().docs[0].attempts.length===1&&part().docs[0].attempts[0].result==='wrong'&&!part().docs[0].fixed")
 assert not button(p,'Продолжить сохранение ответа').is_visible()
 p.reload();wait(p,'!loading');assert p.evaluate("part().docs[0].attempts.length===1&&!part().docs[0].fixed")
 print_pass('D-3 wrong pending restored / exactly one attempt / modal closes / reload')
 c.close()
 c,p=page();demo(p);home(p)
 key=p.evaluate('assignment.assignmentId')
 raw=p.evaluate("""async id=>{await store.tx(['assignments'],'readwrite',async t=>{const s=t.objectStore('assignments'),r=await request(s.get(id));r.parts[0].docs[0].fixed=true;s.put(r,id)});return store.get('assignments',id)}""",key)
 p.reload()
 if baseline:
  wait(p,"document.querySelector('#launchStatus').textContent.includes('Ошибка запуска')")
  assert p.locator('#demo').is_disabled() and p.locator('#catalog').is_disabled()
  print_pass('Baseline D-1 reproduced (launch controls disabled)')
  c.close();b.close();server.shutdown();sys.exit(0)
 wait(p,'!loading')
 assert p.evaluate("assignment===null&&store.locked&&!memory&&store.damaged.length===1")
 assert p.locator('#demo').is_enabled() and p.locator('#teacher').is_enabled() and p.locator('#catalog').is_enabled()
 assert 'изолированы' in p.locator('#launchStatus').inner_text()
 p.click('#catalog');p.get_by_text('Изолированные сохранения',exact=True).wait_for()
 reserve=download(p,button(p,'Скачать повреждённое сохранение'))
 assert reserve['source']=='assignments' and reserve['record']==raw and reserve['snapshot'] is not None
 p.click('#close');demo(p);new=p.evaluate('assignment.assignmentId');assert new!=key
 home(p);p.reload();wait(p,'!loading');assert p.evaluate('assignment.assignmentId')==new
 assert p.evaluate("async ([id,value])=>R.canonical(await store.get('assignments',id))===R.canonical(value)",[key,raw])
 print_pass('D-1 sole corrupted active isolated / diagnostic reserve / fresh demo / reload')
 # Add a corrupted record with invalid shape and a record whose snapshot is missing.
 p.evaluate("""async()=>{await store.tx(['assignments','meta'],'readwrite',async t=>{const s=t.objectStore('assignments'),r=await request(s.get(assignment.assignmentId));s.put(null,'broken-null');s.put({...r,assignmentId:'missing-snapshot',snapshotKey:'f'.repeat(64),created:Date.now()+1000},'missing-snapshot');t.objectStore('meta').put('missing-snapshot','active-assignment')})}""")
 p.reload();wait(p,'!loading')
 assert p.evaluate("assignment.assignmentId=== "+json.dumps(new)+"&&store.damaged.length===3")
 assert p.evaluate("!memory&&!store.memory")
 p.click('#catalog');p.get_by_text('Изолированные сохранения',exact=True).wait_for();assert button(p,'Скачать повреждённое сохранение').count()==3
 assert button(p,'Продолжить').count()==1
 # Use the healthy saved record via UI, then open a task.
 button(p,'Продолжить').click();wait(p,"wa.mode==='world'")
 assert p.evaluate('assignment.assignmentId')==new
 print_pass('Mixed catalogue / null / missing snapshot / healthy fallback')
 c.close()
 # Real database version upgrade. Synthetic old records use existing historic
 # algorithm, with one corrupted and one genuinely solved task.
 c=b.new_context(accept_downloads=True);p=c.new_page();p.set_default_timeout(30000);p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url+'seed')
 fixtures[0]['parts'][0]['docs'][0]['fixed']=True
 p.evaluate("""async old=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('urock-raccoon-p0',1);r.onupgradeneeded=()=>{r.result.createObjectStore('progress');r.result.createObjectStore('meta')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});await new Promise((ok,no)=>{const t=db.transaction('progress','readwrite'),s=t.objectStore('progress');['current','archived-demo','archived-study'].forEach((key,i)=>s.put(old[i],key));t.oncomplete=ok;t.onerror=()=>no(t.error)});db.close()}""",fixtures)
 p.goto(url);wait(p,'!loading')
 assert p.evaluate("store.db.version===2&&store.damaged.length===1&&!!assignment")
 assert p.evaluate("async()=> (await store.list()).length")==2
 assert p.evaluate("async id=>{const a=await store.read(id);return a.parts[0].docs[0].fixed&&a.parts[0].docs[0].attempts.length===1}",fixtures[1]['assignmentId'])
 assert p.evaluate("async old=>{for(const [i,key] of ['current','archived-demo','archived-study'].entries())if(R.canonical(await store.get('progress',key))!==R.canonical(old[i]))return false;return true}",fixtures)
 assert p.evaluate("store.get('meta','migrated-v2')") is True
 p.click('#catalog');p.get_by_text('Изолированные сохранения',exact=True).wait_for();reserve=download(p,button(p,'Скачать повреждённое сохранение'));assert reserve['source']=='progress' and reserve['key']=='current' and reserve['record']==fixtures[0]
 p.click('#close');p.reload();wait(p,'!loading')
 assert p.evaluate("async()=> (await store.list()).length===2&&store.damaged.length===1")
 print_pass('R-3 actual v1→v2 migration / invalid original and both valid reserves retained / no duplicate migration')
 c.close();b.close()
assert not errors,errors
print('PAGE ERRORS: 0',flush=True);server.shutdown()
