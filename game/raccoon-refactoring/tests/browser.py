"""Run: python tests/browser.py /path/to/chromium, from game directory.
Starts a local HTTP server in process and exercises real Chromium UI."""
import json, sys, time, threading, statistics, pathlib
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
server=None
if len(sys.argv)>2: url=sys.argv[2]
else:
 server=ThreadingHTTPServer(('127.0.0.1',8765),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}/'
out={}; errors=[]
def percentile(arr,n): return sorted(arr)[round((len(arr)-1)*n)]
def wait(page,expression,timeout=30000):
 end=time.monotonic()+timeout/1000
 while time.monotonic()<end:
  if page.evaluate(expression):return
  page.wait_for_timeout(100)
 raise AssertionError('Timeout: '+expression+' · '+page.locator('#saveStatus').inner_text())
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 context=b.new_context(viewport={'width':1366,'height':768})
 page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.goto(url);wait(page,"document.querySelector('#saveStatus').textContent.includes('готово')")
 page.evaluate("start(demoBank,5,true,'p0-fixture-2')");wait(page,"document.querySelector('#titleScreen').hidden")
 assert page.locator('#progressText').inner_text()=='Исправлено 0 из 4'
 page.keyboard.down('d');page.wait_for_timeout(650);page.keyboard.up('d')
 assert page.evaluate('worldAPI.player.x')>350
 assert page.evaluate('worldAPI.bear.dist')>0
 page.evaluate("worldAPI.snapFor('P01')");page.wait_for_timeout(200);page.click('#interact')
 page.fill('#answer','???');page.click('#submit');assert 'формат' in page.locator('#feedback').inner_text()
 page.fill('#answer','4');page.click('#submit');wait(page,"document.querySelector('#feedback').textContent.includes('не получилось')")
 page.fill('#answer','5');page.click('#submit');wait(page,"document.querySelector('#progressText').textContent.includes('1 из 4')")
 assert page.evaluate("!worldAPI.active('P01')")
 page.wait_for_timeout(500);assert page.evaluate("worldAPI.repair?.id==='P01'")
 page.evaluate("worldAPI.snapFor('P07')");page.wait_for_timeout(250);page.click('#interact')
 assert page.locator('math').count()>0
 page.fill('#answer','0,9');page.click('#close');page.wait_for_timeout(650)
 page.click('#interact');assert page.locator('#answer').input_value()=='0,9'
 page.fill('#answer','1');page.click('#submit');wait(page,"document.querySelector('#progressText').textContent.includes('2 из 4')")
 page.reload();wait(page,"!document.querySelector('#resume').hidden");page.click('#resume')
 assert '2 из 4' in page.locator('#progressText').inner_text()
 print('P01/P07 and reload passed',flush=True)
 out['P01_P07']={'fixed':2,'reload':True,'draft':True,'wrong_and_format':True,'mathml':True}
 # Real second tab must negotiate read-only.
 tab=context.new_page();tab.goto(url);wait(tab,"!document.querySelector('#resume').hidden")
 assert 'чтение' in tab.locator('#saveStatus').inner_text();tab.close();page.bring_to_front();out['single_writer']=True;print('writer passed',flush=True)
 # Real idle scheduling; no debug start.
 page.evaluate("worldAPI.poseAtStart({x:330,y:470})")
 wait(page,"worldAPI.prop.state==='ground'",timeout=5000)
 wait(page,"worldAPI.prop.state==='autonomy'",timeout=24000)
 wait(page,"worldAPI.prop.phase==='Толкание'",timeout=5000)
 assert page.evaluate('worldAPI.prop.origin!==null')
 # Settled time bucket must stop changing during the autonomous sequence.
 page.wait_for_timeout(1200);autotime=page.evaluate('part().activeSeconds')
 page.wait_for_timeout(1500);assert page.evaluate('part().activeSeconds')==autotime
 out['autonomy_time_excluded']=True
 page.keyboard.down('d');page.wait_for_timeout(200);page.keyboard.up('d')
 assert page.evaluate("worldAPI.prop.state==='carried' && worldAPI.prop.origin===null")
 page.wait_for_timeout(500)
 perf=page.evaluate('worldAPI.stats()'); vals=perf['intervals'][30:]
 out['idle_and_interruption']=True;print('autonomy passed',flush=True)
 out['frames']={'count':len(vals),'p95_ms':round(percentile(vals,.95),2),'p99_ms':round(percentile(vals,.99),2),'over_33_3_pct':round(100*sum(v>33.3 for v in vals)/len(vals),2),'mean_fps':round(1000/statistics.mean(vals),2),'scope':'headless Chromium 1366x768, approx. 25 seconds real idle + movement; not minimum device'}
 # Imported partial bank.
 page.click('#home');page.click('#teacher')
 tasks=[{'id':'teacher-1','type':'number','prompt':'$\\sqrt{16}$','answers':['4'],'options':[],'hints':[],'images':[]},{'id':'manual','type':'manual','prompt':'Proof','answers':[],'options':[],'hints':[],'images':[]}]
 bank={'schemaVersion':1,'title':'Тест','tasks':tasks,'settings':{'count':2,'shuffle':False,'frequency':'normal'}}
 page.locator('#bankFile').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(bank).encode()})
 wait(page,"document.querySelector('#modalTitle').textContent==='Предпросмотр импорта'")
 assert 'Отклонено 1' in page.locator('#panelBody').inner_text()
 page.check('#acceptPartial');page.get_by_role('button',name='Запустить назначение').click()
 wait(page,"document.querySelector('#progressText').textContent.includes('0 из 1')")
 page.evaluate("worldAPI.snapFor('P01')");page.wait_for_timeout(200);page.click('#interact');page.fill('#answer','4');page.click('#submit')
 wait(page,"document.querySelector('#progressText').textContent.includes('1 из 1')")
 print('import passed',flush=True)
 out['teacher_import']={'accepted':1,'rejected_manual':1,'completed':True}
 # Actual mobile viewport and touch buttons.
 mob=b.new_page(viewport={'width':360,'height':640},has_touch=True,is_mobile=True)
 mob.on('pageerror',lambda e:errors.append(str(e)));mob.goto(url);wait(mob,"document.querySelector('#saveStatus').textContent.includes('готово')")
 mob.click('#demo');wait(mob,"document.querySelector('#titleScreen').hidden")
 assert mob.evaluate("document.documentElement.scrollWidth <= innerWidth")
 assert mob.locator('#touchpad').is_visible()
 box=mob.locator('[data-dir=right]').bounding_box();mob.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
 # touch hardware dispatch tested as visible, not real tablet.
 mob.evaluate("worldAPI.snapFor('P01')");mob.wait_for_timeout(200);mob.click('#interact')
 assert mob.locator('#panel').is_visible();assert mob.locator('#panel').bounding_box()['width']<=360
 out['mobile_layout']=True
 out['page_errors']=errors
 b.close()
if server:server.shutdown()
print(json.dumps(out,ensure_ascii=False,indent=2))
assert not errors,errors
