"""Actual Chromium bank UI and clock cases. Visibility event is simulated explicitly."""
import sys,json,time,threading,pathlib,base64,io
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
 raise AssertionError(expr+' / '+p.locator('#panelBody').inner_text()[:250])
def upload(p,raw,name):
 p.locator('#bankFile').set_input_files({'name':name,'mimeType':'text/plain','buffer':raw if isinstance(raw,bytes) else raw.encode()})
errors=[];out={}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 p=b.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept());p.goto(url);wait(p,'!loading')
 p.evaluate("start(demoBank,5,true,'p0-fixture-2')");wait(p,'assignment!==null');p.wait_for_timeout(2400);p.click('#objects')
 p.get_by_role('button',name='Часть 2 · 0/4').click();wait(p,'assignment.partIndex===1');t0=p.evaluate('assignment.parts[0].activeSeconds');assert t0>=1.5
 p.wait_for_timeout(2400);assert p.evaluate('part().activeSeconds')>=1.5;assert p.evaluate('assignment.parts[0].activeSeconds')==t0
 p.evaluate("()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}")
 p.wait_for_timeout(1300);h=p.evaluate('part().activeSeconds');p.wait_for_timeout(2200);assert p.evaluate('part().activeSeconds')==h
 p.evaluate("()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}")
 p.click('#album');p.wait_for_timeout(1300);a=p.evaluate('part().activeSeconds');p.wait_for_timeout(1500);assert p.evaluate('part().activeSeconds')==a;p.click('#close')
 out['part_clock_album_simulated_visibility']=True
 p.click('#home');p.click('#teacher')
 # Browser decode the valid PNG and reject invalid bytes with valid data URL syntax.
 png=p.evaluate("""()=>{const c=document.createElement('canvas');c.width=c.height=2;return c.toDataURL('image/png')}""")
 tasks=[{'id':'zero','type':'number','prompt':'$\\frac{0}{3}$','answers':['0'],'options':[],'hints':['Ноль, делённый на ненулевое число.'],'images':[{'dataUrl':png,'alt':'Тест'}]},{'id':'corrupt','type':'number','prompt':'Сломанное изображение','answers':['0'],'options':[],'hints':[],'images':[{'dataUrl':'data:image/png;base64,AAAA','alt':'Тест'}]}]
 bank={'schemaVersion':1,'title':'Тест','tasks':tasks,'settings':{'count':2,'shuffle':False,'frequency':'normal'}}
 upload(p,json.dumps(bank,ensure_ascii=False),'image-bank.json');wait(p,'document.querySelector("#modalTitle").textContent==="Предпросмотр импорта"');assert 'Отклонено 1' in p.locator('#panelBody').inner_text()
 p.check('#acceptPartial');p.get_by_role('button',name='Запустить назначение').click();wait(p,'!assignment.isDemo')
 p.evaluate("worldAPI.snapFor('P01')");p.wait_for_timeout(200);p.click('#interact');assert p.locator('math').count()>0;assert p.locator('.task-img').count()==1
 p.get_by_role('button',name='Подсказка').click();wait(p,'part().docs[0].hints.length===1')
 p.fill('#answer','0');p.click('#submit');wait(p,'part().docs[0].fixed');out['image_math_hint_zero_partial']=True
 p.click('#home');p.click('#teacher');upload(p,'условие;ответ;тип\n"Сколько?";0;number','task.csv');wait(p,'document.querySelector("#modalTitle").textContent==="Предпросмотр импорта"');p.get_by_role('button',name='Запустить назначение').click();wait(p,"assignment.bank.title==='Импорт заданий'");p.click('#home');p.click('#teacher');upload(p,'условие\tответ\tтип\nСколько?\t0\tnumber','task.tsv');wait(p,'document.querySelector("#modalTitle").textContent==="Предпросмотр импорта"');p.get_by_role('button',name='Запустить назначение').click();wait(p,'document.querySelector("#titleScreen").hidden')
 p.click('#home');p.click('#teacher');upload(p,'{bad','bad.json');wait(p,"document.querySelector('#panelBody').textContent.includes('Импорт отменён')")
 p.click('#close');p.click('#teacher');empty={**bank,'tasks':[],'settings':{'count':0,'shuffle':False,'frequency':'normal'}};upload(p,json.dumps(empty),'empty.json');wait(p,'document.querySelector("#modalTitle").textContent==="Предпросмотр импорта"');assert p.get_by_role('button',name='Запустить назначение').is_disabled()
 out['csv_tsv_broken_empty']=True;b.close()
server.shutdown();print(json.dumps(out,ensure_ascii=False,indent=2));assert not errors,errors
