"""29-task teacher upload and legacy storage from independent assignments; standalone."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,time,json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 p=b.new_page(viewport={'width':1366,'height':768},accept_downloads=True);errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
 def wait(e):
  end=time.monotonic()+25
  while time.monotonic()<end:
   if p.evaluate(e):return
   p.wait_for_timeout(100)
  raise AssertionError(e)
 p.goto(Path(sys.argv[2]).resolve().as_uri());wait('!loading')
 p.click('#teacher');bank=p.evaluate('testBank29');p.locator('#bankFile').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(bank).encode()})
 wait("document.querySelector('#modalTitle').textContent==='Предпросмотр импорта'")
 p.fill('#partSize','29');p.fill('#nickname','Театр: 29 заданий')
 assert p.get_by_role('button',name='Запустить назначение').is_enabled()
 p.get_by_role('button',name='Запустить назначение').click()
 wait("assignment?.nickname==='Театр: 29 заданий'&&document.querySelector('#titleScreen').hidden")
 assert p.evaluate("!assignment.isDemo&&assignment.algorithm===R.READY_ALGORITHM&&part().docs.length===29&&R.verifySnapshot(assignment)")
 old=p.evaluate('assignment.assignmentId');mapping=p.evaluate('part().docs.map(d=>[d.taskId,d.bugId])')
 p.reload();wait("!loading&&assignment?.nickname==='Театр: 29 заданий'");assert p.evaluate('part().docs.map(d=>[d.taskId,d.bugId])')==mapping
 p.click('#resume');p.click('#settings')
 with p.expect_download() as dl:p.get_by_role('button',name='Отчёт учителю (JSON)',exact=True).click()
 report=json.loads(Path(dl.value.path()).read_text())
 assert report['kind']=='report'
 assert not errors,errors;print('TEACHER JSON 29 + exact mapping after reload + report PASS',flush=True);b.close()
