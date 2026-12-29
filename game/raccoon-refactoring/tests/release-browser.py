"""Release smoke: same-origin upgrade v0.9.0 -> multi-file v1.0.0, saved
assignment/progress, real HTTP Worker. Standalone smoke independently exercised
by performance-scheduler-browser.py. Only generated test data.
Usage: python tests/release-browser.py CHROME OLD_STANDALONE_HTML
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,time,json,shutil

ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()

def wait(p, expr, seconds=45):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        if p.evaluate(expr):return
        p.wait_for_timeout(80)
    raise AssertionError(expr+' / '+str(p.evaluate("({loading,mode:wa.mode,modalType,repair:wa.repair,feedback:document.querySelector('#feedback')?.textContent})")))

with TemporaryDirectory() as tmp,sync_playwright() as pw:
    path=Path(tmp)/'index.html'
    shutil.copyfile(sys.argv[2],path)
    for f in ROOT.iterdir():
        if f.suffix in ('.js','.css') or f.name=='assets':
            (Path(tmp)/f.name).symlink_to(f)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=tmp))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    c=b.new_context(viewport={'width':1366,'height':768},reduced_motion='reduce')
    p=c.new_page();errors=[];failed=[];workers=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 else None)
    p.on('worker',lambda w:workers.append(w.url))
    p.goto(url,wait_until='domcontentloaded');wait(p,'!loading')
    assert 'v0.9.0' in p.locator('footer').inner_text()
    p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',true)")
    p.click('#demo');wait(p,"wa.mode==='world'&&part()?.docs.length===12")
    assert p.evaluate("wa.snapFor('P01')");p.evaluate('hud()');p.click('#interact');wait(p,"currentTask?.doc.bugId==='P01'")
    p.fill('#answer','0');p.click('#submit');wait(p,"dFor('P01').attempts.length===1&&!busy&&!pending")
    correct=p.evaluate('currentTask.task.answers[0]');p.fill('#answer',correct);p.click('#submit');wait(p,"dFor('P01').fixed&&!busy&&!pending&&wa.mode==='world'")
    saved=p.evaluate("({assignmentId:assignment.assignmentId,bankHash:assignment.bankHash,revision:assignment.revision,attempts:dFor('P01').attempts,valid:R.verifySnapshot(assignment)})")
    assert saved['valid'] and len(saved['attempts'])==2
    print('v0.9.0 verified persisted wrong and correct attempts',flush=True)
    # Replace HTML at exactly the same origin; source CSS/JS are served as
    # distinct files and the old IndexedDB stays intact.
    shutil.copyfile(ROOT/'index.html',path)
    p.reload(wait_until='domcontentloaded');wait(p,'!loading')
    assert 'v1.0.0' in p.locator('footer').inner_text()
    assert p.evaluate("R.ACTIVE_LIMIT===34&&R.RETIRED_IDS.join(',')==='P05,S03'&&typeof IMPORT_WORKER_SOURCE==='undefined'")
    p.click('#resume');wait(p,"wa.mode==='world'&&part()?.docs.length===12")
    current=p.evaluate("({assignmentId:assignment.assignmentId,bankHash:assignment.bankHash,revision:assignment.revision,attempts:dFor('P01').attempts,valid:R.verifySnapshot(assignment)})")
    assert current==saved,(saved,current)
    print('v1.0.0 HTTP upgrade: old assignment ID, hash, revision and attempts preserved',flush=True)
    p.click('#home');p.click('#teacher')
    tasks=[dict(id='release-'+str(i),type='number',prompt='Условие '+str(i)+' '+('текст '*650),answers=['2'],options=[],hints=[],images=[]) for i in range(100)]
    data=json.dumps(dict(schemaVersion=1,title='Release smoke fixture',tasks=tasks,settings=dict(count=100,shuffle=False,frequency='normal')),ensure_ascii=False).encode()
    assert len(data)>512*1024
    p.locator('#bankFile').set_input_files(dict(name='large.json',mimeType='application/json',buffer=data))
    wait(p,"document.querySelector('#modalTitle').textContent==='Предпросмотр импорта'")
    assert 'Принято 100' in p.locator('#panelBody').inner_text()
    assert any('import-worker.js?v=1.0.0' in w for w in workers),workers
    assert not errors,errors
    assert not failed,failed
    print('v1.0.0 HTTP Worker accepted 100 tasks; no JS errors or HTTP 4xx/5xx',flush=True)
    b.close()
