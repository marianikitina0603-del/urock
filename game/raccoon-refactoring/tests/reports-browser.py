"""R-1/S-4 browser regression: genuine UI report export, file input, CSV/PDF.
Run: python tests/reports-browser.py CHROME [standalone.html]
No personal data; isolated browser profile, ephemeral HTTP server and PDF.
"""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time,json,copy,csv,io,tempfile,subprocess
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
url=Path(sys.argv[2]).resolve().as_uri() if len(sys.argv)>2 else f'http://127.0.0.1:{server.server_port}/'
MARK='Внешний файл (не проверен)'
def wait(p,expr,seconds=35):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(80)
 raise AssertionError(expr+' / '+p.locator('#panelBody').inner_text()[:250])
def title(p,t):wait(p,"document.querySelector('#modalTitle').textContent==="+json.dumps(t,ensure_ascii=False))
def click(p,label):p.get_by_role('button',name=label,exact=True).click()
def upload(p,b,name='report.json'):
 p.locator('#bankFile').set_input_files(dict(name=name,mimeType='application/json',buffer=json.dumps(b,ensure_ascii=False).encode()))
def download(p,label):
 with p.expect_download() as dl:click(p,label)
 return Path(dl.value.path()).read_bytes()
def rows(raw):
 assert raw.startswith(b'\xef\xbb\xbf') and b'\r\n' in raw
 return list(csv.reader(io.StringIO(raw.decode('utf-8-sig'))))
def teacher(p):
 p.evaluate('teacher()');title(p,'Банк учителя')
def fixture():
 tasks=[dict(id='q'+str(i),type='number',prompt='Вычисли 1−3.',answers=['-2'],options=[],hints=['Подсказка "кавычки"\nВторая строка'],images=[]) for i in range(2)]
 return dict(schemaVersion=1,title='Тест отчёта',tasks=tasks,settings=dict(count=2,shuffle=False,frequency='normal'))
def actual_report(p):
 click(p,'Загрузить банк учителя');upload(p,fixture(),'bank.json');title(p,'Предпросмотр импорта')
 p.fill('#partSize','1');p.fill('#nickname','  =Тест "учителя"');click(p,'Запустить назначение')
 wait(p,'assignment?.bank.title==="Тест отчёта"&&wa.mode==="world"')
 p.evaluate("worldAPI.snapFor('P01');worldAPI.resetSelection();document.querySelector('#world').focus()")
 p.wait_for_timeout(180);p.keyboard.press('e');wait(p,"currentTask?.doc.bugId==='P01'")
 click(p,'Подсказка');wait(p,'dFor("P01").hints.length===1')
 p.fill('#answer','abc');p.click('#submit');assert p.evaluate('dFor("P01").attempts.length===0')
 p.fill('#answer','0');p.click('#submit');wait(p,'dFor("P01").attempts.length===1')
 p.fill('#answer','-2');p.click('#submit');wait(p,'dFor("P01").fixed&&wa.mode==="world"')
 p.click('#objects');p.get_by_role('button',name='Часть 2 · ',exact=False).click();wait(p,'assignment.partIndex===1&&wa.mode==="world"')
 p.click('#settings');click(p,'Учитель: досрочно закрыть часть');wait(p,'part().closedEarly')
 p.click('#close');p.click('#settings');click(p,'Сводный отчёт');title(p,'Отчёт учителю')
 assert p.locator('.report-local').is_visible() and p.locator('.report-origin').count()==0
 b=json.loads(download(p,'Скачать JSON'))
 assert 'origin' not in b and b['summary']['attempts']==2 and b['summary']['firstCorrect']==0 and b['summary']['hints']==1 and b['summary']['closedEarly']==1
 rr=rows(download(p,'Скачать CSV'));assert all(len(row)==19 for row in rr)
 assert rr[1][1].startswith("'=") and rr[2][10]=='-2' and rr[2][11]=='correct'
 p.click('#close');p.click('#home');wait(p,"!document.querySelector('#titleScreen').hidden")
 p.evaluate('flushClock()')
 return b
def snapshot(p):return p.evaluate('(async()=>JSON.stringify({records:await store.list(),current:await store.read(assignment.assignmentId)}))()')
print('Opening Chromium',url,flush=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 ctx=browser.new_context(viewport=(dict(width=1366,height=768) if len(sys.argv)>2 else dict(width=390,height=844)),reduced_motion='reduce',accept_downloads=True)
 ctx.add_init_script('''(()=>{window.reportWorkerStarts=0;window.reportWorkerMessages=0;const Native=window.Worker;window.Worker=class extends Native{constructor(...a){super(...a);window.reportWorkerStarts++;this.addEventListener('message',()=>window.reportWorkerMessages++)}}})()''')
 p=ctx.new_page();errors=[];dialogs=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda a:(dialogs.append(a.message),a.accept()))
 p.goto(url,wait_until='domcontentloaded');wait(p,'!loading')
 b=actual_report(p);before=snapshot(p);print('REAL UI / local JSON CSV 19 / wrong format omitted / hint / early closure PASS',flush=True)
 # Cabinet local view must never carry an external label.
 click(p,'Кабинет учителя');click(p,'Отчёт');title(p,'Отчёт учителю')
 assert p.locator('.report-local').is_visible() and not p.locator('.report-origin').count()
 p.click('#close')
 # Import a genuine report with forged local origin and hostile text fields.
 external=copy.deepcopy(b);external['origin']='local';external['nickname']='=1+1';rr=external['parts'][0]['results'][0];rr['taskId']=' @x';rr['usedHints'][0]['text']='<img src=x onerror=alert(1)>'
 teacher(p);upload(p,external);title(p,'Отчёт учителю')
 assert p.locator('.report-origin').is_visible() and MARK in p.locator('.report-origin').inner_text() and not p.locator('.report-local').count()
 p.locator('.report-part details').first.locator('summary').click()
 assert '<img src=x onerror=alert(1)>' in p.locator('#panelBody').inner_text() and p.locator('#panelBody img').count()==0
 assert p.evaluate("body.scrollWidth<=body.clientWidth+1")
 data=json.loads(download(p,'Скачать JSON'));assert data['origin']=='external-file' and data['summary']==b['summary']
 rr=rows(download(p,'Скачать CSV'));assert all(len(row)==20 for row in rr) and rr[0][-1]=='Источник отчёта'
 assert all(row[-1]==MARK for row in rr[1:]);assert rr[1][1]=="'=1+1" and rr[1][5]=="' @x" and rr[2][10]=='-2'
 # Direct browser printing (beforeprint) plus print button; actual PDF extraction.
 p.evaluate("window.print=()=>{window.printInvoked=true}");click(p,'Печать');assert p.evaluate("printInvoked&&[...body.querySelectorAll('details')].every(d=>d.open)")
 p.evaluate("body.querySelectorAll('details').forEach(d=>d.open=false);window.dispatchEvent(new Event('beforeprint'))")
 assert p.evaluate("[...body.querySelectorAll('details')].every(d=>d.open)")
 p.emulate_media(media='print');assert not p.locator('.report-controls').is_visible() and p.locator('.report-origin').is_visible() and p.locator('.report-print-origin').first.is_visible()
 with tempfile.TemporaryDirectory() as td:
  pdf=Path(td)/'report.pdf';p.pdf(path=str(pdf));txt=subprocess.check_output(['pdftotext',str(pdf),'-'],text=True)
  assert MARK in txt and 'Источник отчёта' not in txt and 'Всего исправлено' in txt,txt
 p.emulate_media(media='screen');assert snapshot(p)==before
 print('EXTERNAL / typed CSV and mark in each row / JSON provenance / actual PDF marker / harmless literal markup / read-only PASS',flush=True)
 # Genuine re-export and old P0-shaped report re-import.
 teacher(p);upload(p,data);title(p,'Отчёт учителю');assert p.locator('.report-origin').is_visible()
 old=copy.deepcopy(b);del old['summary'];del old['nickname']
 for pt in old['parts']:
  del pt['status']
  for r in pt['results']:del r['taskType'];del r['usedHints']
 teacher(p);upload(p,old);title(p,'Отчёт учителю');assert 'Старый формат' in p.locator('#panelBody').inner_text() and 'Статус не записан' in p.locator('#panelBody').inner_text()
 print('P0 schema / re-export re-import PASS',flush=True)
 bads=[
  ('duplicate task',lambda v:v['parts'][1]['results'][0].update(taskId=v['parts'][0]['results'][0]['taskId']),'повтор ID задания'),
  ('duplicate part',lambda v:v['parts'][1].update(partId=v['parts'][0]['partId']),'повтор ID части'),
  ('forged total',lambda v:v['summary'].update(attempts=0),'поле attempts'),
  ('after repair',lambda v:v['parts'][0]['results'][0]['attempts'].append({'attemptId':'new','value':'0','result':'wrong','time':9999}),'после правильного'),
  ('false status',lambda v:v['parts'][1].update(status='completed'),'статус завершения'),
  ('first mismatch',lambda v:v['parts'][0]['results'][0]['first'].update(result='correct'),'первая попытка'),
  ('duplicate hints',lambda v:v['parts'][0]['results'][0].update(hints=[0,0]),'номера подсказок'),
  ('fake finale',lambda v:v['summary'].update(finalState='finalShown'),'финал'),
  ('unknown bug',lambda v:v['parts'][0]['results'][0].update(bugId='X99'),'сцена'),
  ('negative time',lambda v:v['parts'][0].update(activeSeconds=-1),'активное время')
 ]
 for name,edit,needle in bads:
  val=copy.deepcopy(b);edit(val);teacher(p);upload(p,val);wait(p,"document.querySelector('#panelBody').textContent.includes('Импорт отменён:')")
  message=p.locator('#panelBody').inner_text();assert needle in message,(name,message);assert not p.locator('.report-controls').count()
 assert snapshot(p)==before
 print(f'{len(bads)} BAD FILES blocked / no progress or catalog change PASS',flush=True)
 # Worker path: a large but internally consistent report.
 big=copy.deepcopy(b);big['padding']=' '*600000;worker=p.evaluate('[reportWorkerStarts,reportWorkerMessages]')
 teacher(p);upload(p,big);title(p,'Отчёт учителю')
 assert p.locator('.report-origin').is_visible() and 'padding' not in json.loads(download(p,'Скачать JSON'))
 assert p.evaluate('[reportWorkerStarts,reportWorkerMessages]')==[worker[0]+1,worker[1]+1]
 assert snapshot(p)==before and not errors and len(dialogs)==1 and dialogs[0].startswith('Досрочно закрыть эту часть?'),(errors,dialogs)
 print('LARGE FILE >512 KiB / actual Worker message / unknown field excluded / 0 JS errors, 0 unexpected dialogs PASS',flush=True)
 browser.close()
server.shutdown()
