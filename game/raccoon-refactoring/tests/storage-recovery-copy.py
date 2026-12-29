"""Standalone browser test: a good backup of a damaged ID becomes an independent copy.
Also checks the diagnostic export with a shared image and conservative GC.
Usage: python tests/storage-recovery-copy.py CHROME STANDALONE
"""
import sys,time,json
from pathlib import Path
from playwright.sync_api import sync_playwright
def wait(p,expr,seconds=25):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(80)
 raise AssertionError(expr+' / '+str(p.evaluate("({status:document.querySelector('#launchStatus')?.textContent, modal:document.querySelector('#modalTitle')?.textContent})")))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 p=b.new_page(viewport={'width':1366,'height':768},accept_downloads=True)
 errors=[];confirmations=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def dialog(d):confirmations.append(d.message);d.accept()
 p.on('dialog',dialog)
 def btn(label):return p.get_by_role('button',name=label,exact=True)
 def download(label):
  with p.expect_download() as e:btn(label).click()
  return json.loads(e.value.path().read_text())
 p.goto(Path(sys.argv[2]).resolve().as_uri());wait(p,'!loading')
 p.evaluate("""async()=>{const bank=structuredClone(demoBank),c=document.createElement('canvas');c.width=c.height=2;c.getContext('2d').fillRect(0,0,2,2);bank.tasks[0].images=[{alt:'Тестовый ресурс',dataUrl:c.toDataURL()}];await start(bank,12,true,R.READY_ALGORITHM,'Тест восстановления')}""")
 wait(p,"wa.mode==='world'")
 assert p.evaluate("R.verifySnapshot(assignment)")
 p.evaluate("wa.snapFor('P01')");p.wait_for_timeout(250);p.click('#interact')
 p.locator('#answer').evaluate("(el)=>{el.value='5';el.dispatchEvent(new Event('input',{bubbles:true}))}");p.click('#submit');wait(p,"dFor('P01').fixed&&!busy")
 if p.locator('#skip').is_visible():p.click('#skip')
 p.click('#home');p.evaluate('flushClock()')
 bak=p.evaluate('backupObject(assignment)');aid=bak['assignmentId']
 raw=p.evaluate("""async id=>{await store.tx(['assignments'],'readwrite',async t=>{const s=t.objectStore('assignments'),r=await request(s.get(id));r.parts[0].docs[1].fixed=true;s.put(r,id)});return store.get('assignments',id)}""",aid)
 p.reload();wait(p,'!loading');assert p.evaluate('assignment===null&&store.damaged.length===1')
 p.click('#catalog');p.get_by_text('Изолированные сохранения',exact=True).wait_for()
 reserve=download('Скачать повреждённое сохранение')
 assert reserve['record']==raw and len(reserve['resources'])==1 and reserve['resources'][0]['value']['base64']
 p.click('#close');p.click('#teacher')
 p.locator('#bankFile').set_input_files({'name':'normal-progress.json','mimeType':'application/json','buffer':json.dumps(bak).encode()})
 wait(p,"wa.mode==='world'&&!!assignment&&dFor('P01').fixed")
 assert 'отдельное назначение' in confirmations[-1]
 new=p.evaluate('assignment.assignmentId');assert new!=aid
 assert p.evaluate("R.verifySnapshot(assignment)&&dFor('P01').attempts.length===1&&dFor('P01').recipe.assignmentId===assignment.assignmentId")
 assert p.evaluate("async ([id,value])=>R.canonical(await store.get('assignments',id))===R.canonical(value)",[aid,raw])
 p.click('#home');p.evaluate('flushClock()');p.click('#catalog')
 p.get_by_text('Изолированные сохранения',exact=True).wait_for()
 btn('Удалить').click();wait(p,"!assignment")
 p.get_by_text('Изолированные сохранения',exact=True).wait_for()
 reserve2=download('Скачать повреждённое сохранение')
 assert reserve2['record']==reserve['record'] and reserve2['snapshot']==reserve['snapshot'] and reserve2['resources']==reserve['resources']
 # A genuinely missing referenced resource is recorded as null, not invented.
 p.evaluate("(hash)=>store.tx(['resources'],'readwrite',t=>t.objectStore('resources').delete(hash))",reserve['resources'][0]['hash'])
 p.reload();wait(p,'!loading');p.click('#catalog');p.get_by_text('Изолированные сохранения',exact=True).wait_for()
 missing=download('Скачать повреждённое сохранение');assert missing['resources'][0]['value'] is None
 assert not errors,errors
 print('PASS: standalone / recovery copy with fixed task + recipe / raw backup including image / GC retention / missing resource / 0 page errors',flush=True)
 b.close()
