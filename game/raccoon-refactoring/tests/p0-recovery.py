"""Regression for P0.0 and two P0.1 audit defects, real Chromium/IndexedDB.
Run: python tests/p0-recovery.py /path/to/chromium [optional URL]
Quota and revision faults are injected, not real disk exhaustion."""
import json,sys,time,threading,copy,pathlib
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
server=None
if len(sys.argv)>2:url=sys.argv[2]
else:
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
def wait(p,expr,seconds=15):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(100)
 raise AssertionError(expr+' / '+p.locator('#saveStatus').inner_text()+' / '+p.locator('#panelBody').inner_text()[:250])
def upload(p,data,name='test.json'):
 p.locator('#bankFile').set_input_files({'name':name,'mimeType':'application/json','buffer':json.dumps(data,ensure_ascii=False).encode() if not isinstance(data,str) else data.encode()})
def task(p,id):
 p.evaluate(f"worldAPI.snapFor('{id}')");p.wait_for_timeout(250);p.click('#interact')
def download(p,label):
 with p.expect_download() as e:p.get_by_role('button',name=label,exact=True).click()
 return json.loads(pathlib.Path(e.value.path()).read_text())
errors=[];out={}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 def page(accept=True):
  p=b.new_page(viewport={'width':1366,'height':768});p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept() if accept else d.dismiss());p.goto(url);wait(p,'!loading');return p
 def demo(p):
  p.evaluate("start(demoBank,5,true,'p0-fixture-2')");wait(p,'assignment!==null && document.querySelector("#titleScreen").hidden')
 p=page();demo(p)
 task(p,'P01');before=p.evaluate('part().activeSeconds');p.wait_for_timeout(3600);after=p.evaluate('part().activeSeconds');assert after-before>=2.0,(before,after)
 p.click('#close');p.click('#settings');p.wait_for_timeout(1300);m=p.evaluate('part().activeSeconds');p.wait_for_timeout(2300);assert p.evaluate('part().activeSeconds')==m
 p.click('#close');task(p,'P01');p.fill('#answer','5')
 p.evaluate("()=>{const real=store.write.bind(store);store.write=async(...args)=>{if(store.memory)return real(...args);throw new DOMException('injected quota','QuotaExceededError')}}");p.click('#submit');wait(p,'pending!==null&&!busy');assert p.evaluate('!part().docs[0].fixed')
 backup=download(p,'Резервная копия');assert backup['pending']['value']=='5';assert backup['assignment']['isDemo']
 out['task_seconds']=round(after-before,2);out['menu_seconds']=0
 # Three injected quota failures must not silently enable memory; explicit consent only.
 for _ in range(2):
  p.get_by_role('button',name='Повторить запись',exact=True).click();wait(p,'!busy')
 assert p.evaluate('!memory&&!store.memory&&pending!==null')
 p.get_by_role('button',name='Продолжить без сохранения').click();wait(p,'pending===null')
 assert p.evaluate('memory&&store.memory&&part().docs[0].fixed')
 out['quota_explicit_memory']=True;p.close()
 q=page();q.click('#teacher');upload(q,backup);wait(q,'pending!==null && modalType==="menu"');assert q.evaluate('!part().docs[0].fixed')
 q.get_by_role('button',name='Продолжить сохранение ответа').click();wait(q,'pending===null&&part().docs[0].fixed');assert q.evaluate('part().docs[0].attempts.length===1')
 assert q.evaluate('part().docs[0].attempts[0].attemptId!==part().docs[0].attempts[0].operationId')
 q.reload();wait(q,'!loading');q.click('#resume');assert q.evaluate('part().docs[0].fixed && part().docs[0].attempts.length===1')
 # Already applied operation in an exported backup: no second attempt.
 q.click('#settings');fixed_backup=download(q,'Резервная копия прогресса');package=download(q,'Экспорт назначения');q.click('#close')
 fixed_backup['pending']=backup['pending'];z=page();z.click('#teacher');upload(z,fixed_backup);wait(z,'pending!==null');z.get_by_role('button',name='Продолжить сохранение ответа').click();wait(z,'pending===null');assert z.evaluate('part().docs[0].attempts.length===1');z.close()
 out['pending_transfer_reload_duplicate']=True
 # New package preserves demo role. Old package requires explicit role.
 z=page();z.click('#teacher');upload(z,package);wait(z,'assignment!==null');assert z.evaluate('assignment.isDemo');z.close()
 old=copy.deepcopy(package);del old['isDemo'];z=page();z.click('#teacher');upload(z,old);wait(z,'document.querySelector("#modalTitle").textContent==="Старый пакет назначения"');assert z.evaluate('assignment===null');z.get_by_role('button',name='Импортировать как учебное').click();wait(z,'assignment!==null');assert not z.evaluate('assignment.isDemo')
 # Start demo then return to existing study record without replacing it.
 old_id=z.evaluate('assignment.assignmentId');z.click('#home');z.click('#demo');wait(z,'assignment.isDemo');z.click('#home');z.click('#resumeOther');wait(z,'!assignment.isDemo && document.querySelector("#titleScreen").hidden');assert z.evaluate('assignment.assignmentId')==old_id;z.close()
 out['roles_and_archive']=True
 # Reject altered pending and duplicate parts without changing old session.
 q.click('#home');q.click('#teacher');bad=copy.deepcopy(backup);bad['pending']['taskId']='other';upload(q,bad);wait(q,"document.querySelector('#panelBody').textContent.includes('Импорт отменён')");assert q.evaluate('pending===null&&part().docs[0].fixed')
 q.click('#close');q.click('#teacher');bad=copy.deepcopy(backup);bad['assignment']['L']=0;upload(q,bad);wait(q,"document.querySelector('#panelBody').textContent.includes('Импорт отменён')");q.click('#close')
 # Confirm cancellation of overwrite of the same assignment (other IDs import independently).
 q.click('#resume');q.click('#home');q.click('#teacher')
 # separate context dismisses confirmations (no need to manipulate listeners)
 w=page(False);w.click('#teacher');upload(w,fixed_backup);wait(w,'pending!==null');w.get_by_role('button',name='Продолжить сохранение ответа').click();wait(w,'pending===null');saved_id=w.evaluate('assignment.assignmentId');w.click('#home');w.click('#teacher');current=w.evaluate('backupObject(assignment)');upload(w,current);w.wait_for_timeout(1000);assert w.evaluate('pending===null&&assignment.assignmentId=== '+json.dumps(saved_id));w.close()
 out['invalid_cancel_unchanged']=True
 q.click('#close');q.click('#resume');q.evaluate("worldAPI.poseAtStart({x:705,y:404})");q.wait_for_timeout(250);assert q.evaluate("!worldAPI.nearest().some(x=>x.id==='P07') && !worldAPI.enterRepair('P07')")
 # Revision and writer errors cannot continue in memory by retry.
 q.evaluate("worldAPI.snapFor('P07')");q.wait_for_timeout(200)
 result=q.evaluate("""async()=>{let a=structuredClone(assignment);a.revision++;try{await store.write(a,-1);return 'unexpected'}catch(e){return e.code}}""");assert result=='REVISION',result
 task(q,'P07');q.fill('#answer','1');q.evaluate("()=>{store.locked=false}");q.click('#submit');q.wait_for_timeout(400);wait(q,'pending!==null&&!busy')
 for _ in range(3):
  q.get_by_role('button',name='Повторить запись',exact=True).click();wait(q,'!busy')
 assert q.evaluate('pending!==null&&!memory&&!store.memory')
 assert q.get_by_role('button',name='Продолжить без сохранения').count()==0
 out['blocked_context_and_revision']=True
 q.close()
 v=page();demo(v)
 result=v.evaluate("""async()=>{await new Promise((ok,no)=>{const r=indexedDB.open('urock-raccoon-p0',3);r.onsuccess=()=>{r.result.close();ok()};r.onerror=()=>no(r.error)});return [store.invalidated,store.locked,store.memory]}""")
 assert result==[True,False,False],result
 out['versionchange_no_writer']=True;v.close();b.close()
if server:server.shutdown()
print(json.dumps(out,ensure_ascii=False,indent=2));assert not errors,errors
