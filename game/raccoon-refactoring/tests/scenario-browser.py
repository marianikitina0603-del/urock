from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json,time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1024,'height':768})
 page.set_default_timeout(15000)
 errors=[]
 page.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',e,flush=True)))
 def wait(expr):
  for _ in range(160):
   if page.evaluate(expr):return
   page.wait_for_timeout(60)
  raise AssertionError(expr)
 def click(label):page.get_by_role('button',name=label,exact=True).first.click()
 def upload(obj):
  page.click('#teacher')
  page.locator('#bankFile').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(obj).encode()})
 page.goto(Path(sys.argv[2]).resolve().as_uri())
 wait('!loading')
 assert not page.locator('#test36').is_visible()
 page.click('#catalog');click('Галерея анимаций')
 page.wait_for_timeout(500)
 assert page.locator('.scene-tile canvas').count()==34
 page.screenshot(path='/tmp/gall18.png')
 for i in range(34):
  page.evaluate("(i)=>document.querySelectorAll('.scene-tile button')[i].click()",i)
  page.wait_for_timeout(75)
  assert page.locator('#panelBody canvas').count()==1,i
  page.evaluate("()=>{for(const t of ['До ремонта','После ремонта','← Назад']) [...body.querySelectorAll('button')].find(b=>b.textContent===t).click()}")
 assert page.evaluate('!assignment')
 page.click('#close');assert 'Кабинет' in page.locator('#modalTitle').inner_text()
 print('34 previews, before/after, no assignment',flush=True)
 page.click('#close')
 bank=page.evaluate('testBank')
 upload(bank)
 page.fill('#partSize','12')
 page.select_option('#sceneMode','random')
 page.select_option('#sceneMode','auto')
 assert 'разных сцен 34' in page.locator('.scene-editor').inner_text()
 page.select_option('#scenePart','1')
 page.select_option('#sceneMode','manual')
 click('Выбрать анимации');click('Снять выбор')
 page.locator('[data-scene="D07"]').check()
 page.click('#close')
 assert page.get_by_text('Запустить назначение',exact=True).is_disabled()
 click('Выбрать анимации');click('Дополнить');click('← Назад')
 page.locator('.scene-editor summary').click()
 page.locator('.scene-task select').first.select_option('T04')
 page.set_viewport_size({'width':768,'height':1024})
 assert page.evaluate('panel.scrollWidth<=panel.clientWidth')
 with page.expect_download() as dl:click('Экспорт пакета со сценарием')
 pkg=json.loads(dl.value.path().read_text())
 assert pkg['parts'][1]['mapping'][0]['bugId']=='T04'
 page.click('#close');upload(pkg)
 wait("assignment?.algorithm===R.SCENARIO&&wa.mode==='world'")
 assert page.evaluate('R.verifySnapshot(assignment)&&assignment.parts[1].docs[0].bugId==="T04"')
 page.reload();wait('!loading&&assignment?.parts[1].docs[0].bugId==="T04"')
 page.click('#catalog')
 with page.expect_download() as dl:click('Копия для ученика')
 copy=json.loads(dl.value.path().read_text())
 assert copy['assignmentId']!=pkg['assignmentId'] and copy['bank']==pkg['bank'] and not copy['nickname'] and 'attempts' not in str(copy['parts'])
 page.click('#test36');wait("assignment.isDemo&&wa.mode==='world'&&part().docs.length===34")
 assert not errors,errors
 print('PASS manual, auto, random switch, export/import, reload, clean copy, teacher test')
 b.close()
