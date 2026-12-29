"""D-2/D-4/R-2 import regression: Chromium, server build or offline HTML.
Run: python tests/import-browser.py CHROME [standalone.html]
Synthetic data only; the browser profile is disposable.
"""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,time,copy
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
url=Path(sys.argv[2]).resolve().as_uri() if len(sys.argv)>2 else f'http://127.0.0.1:{server.server_port}/'
def task(i,prompt='x<a',type='number',answers=None,**extra):return dict(id='q'+str(i),type=type,prompt=prompt,answers=['5'] if answers is None else answers,hints=[],images=[],options=[],**extra)
def bank(ts):return dict(schemaVersion=1,title='Проверка x<a',tasks=ts,settings=dict(count=len(ts),shuffle=False,frequency='normal'))
def wait(p,expr):
 end=time.monotonic()+45
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(80)
 raise AssertionError(expr+' / '+p.locator('#panelBody').inner_text()[:250])
def title(p,t):wait(p,'document.querySelector("#modalTitle").textContent==='+json.dumps(t,ensure_ascii=False))
def upload(p,val,name='bank.json',raw=False):
 if not p.locator('#bankFile').is_visible():p.evaluate('teacher()')
 p.locator('#bankFile').set_input_files(dict(name=name,mimeType='text/plain',buffer=(val if raw else json.dumps(val,ensure_ascii=False)).encode()))
def reset(p):p.evaluate('teacher()');title(p,'Банк учителя')
def fail(p,val,needle,raw=False,name='bank.json'):
 reset(p);upload(p,val,name,raw);wait(p,"document.querySelector('#panelBody').textContent.includes('Импорт отменён:')")
 txt=p.locator('#panelBody').inner_text();assert needle in txt,txt;assert 'TypeError' not in txt and 'Cannot read' not in txt and 'Unexpected token' not in txt,txt

def click(p,label):p.get_by_role('button',name=label,exact=True).click()
print('Opening Chromium',flush=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 print('Chromium launched',flush=True)
 ctx=browser.new_context(viewport=dict(width=1200,height=800),accept_downloads=True)
 ctx.add_init_script('''(()=>{window.workerStarts=0;window.workerMessages=0;const Native=window.Worker;window.Worker=class extends Native{constructor(...a){super(...a);window.workerStarts++;this.addEventListener('message',()=>window.workerMessages++)}}})()''')
 p=ctx.new_page();errors=[];dialogs=[];p.on('pageerror',lambda e: errors.append(str(e)));p.on('dialog',lambda a:(dialogs.append(a.message),a.accept()));p.goto(url,wait_until='domcontentloaded');wait(p,'!loading');print('Title ready',flush=True)
 p.click('#demo');wait(p,'assignment?.isDemo&&wa.mode==="world"');old=p.evaluate('assignment.assignmentId');p.click('#home');wait(p,"!document.querySelector('#titleScreen').hidden")
 count=p.evaluate('(async()=> (await store.list()).length)()');assert count==1;print('Demo stored',flush=True)
 # JSON preview: rejected indices 2 (HTML), 4 (broken image), 5 (manual).
 ts=[task(1,r'Реши: $x<a$, ответ 5'),task(2,'<img src=x>'),task(3,'x<a',type='text',answers=['x<a']),task(4),task(5,'manual','manual',[])];ts[3]['images']=[dict(alt='broken',dataUrl='data:image/png;base64,AAAA')]
 reset(p);upload(p,bank(ts));title(p,'Предпросмотр импорта');txt=p.locator('#panelBody').inner_text();assert 'Принято 2' in txt and 'Отклонено 3' in txt,txt
 for msg in ['Задание 2 · Недопустимый HTML/JS','Задание 4 · Изображение повреждено','Задание 5 · Ручная проверка']:assert msg in txt,txt
 assert p.evaluate('previewData.acceptedIndices.join(",")==="1,3"');assert p.evaluate('previewData.rejected.map(x=>x.index).join(",")==="2,4,5"')
 print('JSON preview ready',flush=True);assert not p.locator('#acceptPartial').is_checked();assert p.evaluate('(async()=> (await store.list()).length)()')==count
 p.check('#acceptPartial');click(p,'Запустить назначение');wait(p,'assignment&&!assignment.isDemo&&wa.mode==="world"');aid=p.evaluate('assignment.assignmentId');print('Partial bank launched',flush=True);assert p.evaluate('assignment.bank.tasks.map(t=>t.id).join(",")==="q1,q3"')
 # Render equation with real KaTeX, wrong answer then correct, fixed persists.
 p.evaluate("worldAPI.snapFor('P01')");p.wait_for_timeout(350);p.click('#interact');assert p.locator('math').count()>0
 p.fill('#answer','4');p.click('#submit');wait(p,'part().docs[0].attempts.length===1');assert not p.evaluate('part().docs[0].fixed')
 p.fill('#answer','5');p.click('#submit');wait(p,'part().docs[0].fixed&&part().docs[0].attempts.length===2');p.click('#skip');p.click('#home');wait(p,"!document.querySelector('#titleScreen').hidden")
 p.reload(wait_until='domcontentloaded');wait(p,'!loading');assert p.evaluate('assignment.assignmentId')==aid;assert p.evaluate('part().docs[0].fixed&&part().docs[0].attempts.length===2');count=2
 print('JSON: inequality + KaTeX, partial confirmation, source indices incl. image, correct/wrong, reload PASS',flush=True)
 # Both table dialects + physical lines. No import writes until user confirms.
 for sep in (';',',','\t'):
  reset(p);raw='условие'+sep+'ответ'+sep+'тип\n\n"x<a\nи y<b"'+sep+'5'+sep+'number\nошибка'+sep+'abc'+sep+'number\nВыбор'+sep+'A'+sep+'singleChoice\nНоль'+sep+'0'+sep+'number';upload(p,raw,'bank.tsv' if sep=='\t' else 'bank.csv',True);title(p,'Предпросмотр импорта');txt=p.locator('#panelBody').inner_text();assert 'Принято 2' in txt and 'Отклонено 2' in txt and 'Строка 5' in txt and 'Строка 6' in txt and 'используйте JSON' in txt,txt;assert p.evaluate('previewData.acceptedIndices.join(",")==="3,7"')
 for val,needle in [('null','объект JSON'),('[]','объект JSON'),('{oops','корректным JSON')]:fail(p,val,needle,True)
 print('CSV comma/semicolon, TSV, blank/multiline rows, choice hint, malformed JSON PASS',flush=True)
 # Real >512 KiB Worker (not main-thread fallback). Check both successful and invalid file.
 large=bank([task(i,'x<a · '+str(i)+' '+('a'*6000)) for i in range(100)])
 assert len(json.dumps(large).encode())>512*1024
 before=p.evaluate('workerMessages');reset(p);upload(p,large);title(p,'Предпросмотр импорта');assert p.evaluate('workerMessages')==before+1;assert p.evaluate('previewData.bank.tasks.length')==100
 fail(p,'null'+(' '*530000),'объект JSON',True);assert p.evaluate('workerMessages')==before+2
 print('Worker large bank 100 tasks, malformed large JSON: actual Worker replies PASS',flush=True)
 # Generate a genuine export using the teacher UI; reject malformed structure and hash before touching data.
 reset(p);upload(p,bank([task(1),task(2)]));title(p,'Предпросмотр импорта');p.select_option('#sceneMode','random')
 with p.expect_download() as dl:click(p,'Экспорт пакета со сценарием')
 pkg=json.loads(dl.value.path().read_text());print('Exported valid package',flush=True)
 cases=[('mapping_null','список привязок'),('mapping_element','ID задания'),('part_null','Часть 1'),('part_id','ID'),('assignment_id','ID назначения'),('nickname','псевдоним'),('hash','Не совпадает хэш банка'),('snapshot','Не совпадает хэш снимка')]
 for case,needle in cases:
  x=copy.deepcopy(pkg)
  if case=='mapping_null':x['parts'][0]['mapping']=None
  elif case=='mapping_element':x['parts'][0]['mapping'][0]=None
  elif case=='part_null':x['parts'][0]=None
  elif case=='part_id':x['parts'][0]['partId']=123
  elif case=='assignment_id':x['assignmentId']=None
  elif case=='nickname':x['nickname']={}
  elif case=='hash':x['bankHash']='0'*64
  elif case=='snapshot':x['snapshotHash']='0'*64
  fail(p,x,needle)
 assert p.evaluate('(async()=> (await store.list()).length)()')==count;assert p.evaluate('assignment.assignmentId')==aid
 # Legacy role absent: only explicit role selection may write; then exact mapping and hash preserved.
 legacy=copy.deepcopy(pkg);legacy.pop('isDemo');reset(p);upload(p,legacy);title(p,'Старый пакет назначения');assert p.evaluate('(async()=> (await store.list()).length)()')==count
 click(p,'Импортировать как учебное');wait(p,'assignment?.assignmentId==='+json.dumps(pkg['assignmentId'])+'&&wa.mode==="world"');assert p.evaluate('R.verifySnapshot(assignment)');assert p.evaluate('assignment.bankHash')==pkg['bankHash'];assert p.evaluate('assignment.parts[0].docs.map(d=>d.bugId)')==[m['bugId'] for m in pkg['parts'][0]['mapping']]
 assert p.evaluate('(async()=> (await store.list()).length)()')==count+1
 assert p.evaluate('(async id=>{const a=await store.read(id);return a.parts[0].docs[0].fixed&&a.parts[0].docs[0].attempts.length===2})',aid)
 assert p.evaluate('(async id=>!!await store.read(id))',old)
 print('Malformed packages: 8 guards, unchanged prior progress; exported legacy role / exact mapping PASS',flush=True)
 assert not errors,errors;assert not dialogs,dialogs;print('PAGE ERRORS: 0',flush=True);browser.close()
server.shutdown()
