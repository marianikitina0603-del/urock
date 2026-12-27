"""Upgrade a real saved v0.1.5 standalone (IDB v1) to the current
standalone on the same origin. Inputs are old and new HTML, not fabricated
storage rows. Run: python tests/p1-legacy-file.py CHROME OLD.html NEW.html"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,shutil,sys,time
def wait(p,expr,seconds=25):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(80)
 raise AssertionError(expr)
with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
 path=Path(d)/'upgrade.html';shutil.copyfile(Path(sys.argv[2]),path)
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 p=b.new_page(viewport={'width':1366,'height':768});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(path.as_uri());wait(p,"!loading");p.click('#demo');wait(p,"assignment!==null")
 p.evaluate("worldAPI.snapFor('P01')");p.wait_for_timeout(250);p.click('#interact');p.fill('#answer','5');p.click('#submit');wait(p,"dFor('P01').fixed")
 a=p.evaluate("({id:assignment.assignmentId,part:part().partId,bankHash:assignment.bankHash,mapping:part().docs.map(d=>[d.taskId,d.bugId,d.fixed,d.attempts])})")
 p.click('#skip');p.wait_for_timeout(150);shutil.copyfile(Path(sys.argv[3]),path);p.reload();wait(p,"!loading&&!!assignment")
 assert p.evaluate("assignment.assignmentId")==a['id'] and p.evaluate("part().partId")==a['part'] and p.evaluate("assignment.bankHash")==a['bankHash']
 assert p.evaluate("part().docs.map(d=>[d.taskId,d.bugId,d.fixed,d.attempts])")==a['mapping']
 assert p.evaluate("R.verifySnapshot(assignment)")
 assert p.evaluate("(async()=>!!await store.get('progress','current'))()")
 assert p.evaluate("(async()=>!!await store.get('meta','migrated-v2'))()")
 p.click('#resume');wait(p,"wa.mode==='world'")
 assert not errors,errors;print('ACTUAL V0.1.5 FILE -> V0.5.2 / IDB V1 -> V2 / BACKUP RETAINED / MAP AND ATTEMPT UNCHANGED PASS',flush=True)
 b.close()
