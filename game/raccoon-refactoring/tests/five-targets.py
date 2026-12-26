from playwright.sync_api import sync_playwright
import json,time,sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 page=b.new_page(viewport={'width':1366,'height':768})
 errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.goto(sys.argv[2] if len(sys.argv)>2 else 'http://127.0.0.1:8765');page.wait_for_timeout(1400)
 page.click('#teacher')
 tasks=[{'id':f't{i}','type':'number','prompt':f'{i}+1','answers':[str(i+1)],'options':[],'hints':[],'images':[]} for i in range(6)]
 bank={'schemaVersion':1,'title':'Тест шести целей','tasks':tasks,'settings':{'count':6,'shuffle':False,'frequency':'normal'}}
 page.locator('#bankFile').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(bank).encode()})
 page.get_by_role('button',name='Запустить назначение').click();page.wait_for_timeout(400)
 for i,bug in enumerate(page.evaluate('part().docs.map(d=>d.bugId)')):
  page.evaluate(f"worldAPI.snapFor('{bug}')");page.wait_for_timeout(200)
  page.click('#interact');print('opened',page.locator('#modalTitle').inner_text(),flush=True)
  page.fill('#answer',str(i+1));page.click('#submit');page.wait_for_timeout(350)
  assert f'{i+1} из 6' in page.locator('#progressText').inner_text(),page.locator('#progressText').inner_text()
  assert page.evaluate(f"!worldAPI.active('{bug}')")
 page.reload();page.wait_for_timeout(1300);page.click('#resume');page.wait_for_timeout(400)
 assert '6 из 6' in page.locator('#progressText').inner_text()
 page.click('#album');assert page.locator('#panelBody .card').count()==6
 print('6 targets, reload, album recipes, errors:',errors)
 b.close()
