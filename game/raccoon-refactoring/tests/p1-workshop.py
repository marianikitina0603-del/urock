"""Block 8 real Chromium integration, 34 repair forms and in-place v0.2.1 -> v0.3.0 upgrade.
Run: python tests/p1-workshop.py /path/to/chrome NEW.html OLD.html
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,shutil,sys,time,json,statistics
errors=[];results={}
def wait(p, expr,timeout=25):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(100)
 raise AssertionError('Timeout '+expr+' / '+str(p.evaluate("({status:document.querySelector('#saveStatus')?.textContent, feedback:document.querySelector('#feedback')?.textContent, value:document.querySelector('#answer')?.value, current:currentTask?.task?.id, pending,busy, doc:currentTask?.doc?.bugId, step:worldAPI.mode})")))
def enter(p,value):
 field=p.locator('#answer')
 # The bundled Chromium's synthetic text input can drop text in modal
 # dialogs; use the real form value + bubbling input event, then UI submit.
 field.evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(value))
 assert field.input_value()==str(value),(value,field.input_value())
def solve(p,id,wrong=True,finish=False):
 wait(p,f"worldAPI.target()?.id==='{id}'")
 p.click('#interact');wait(p,f"currentTask?.doc.bugId==='{id}'")
 if wrong:
  enter(p,'0');p.click('#submit');wait(p,"document.querySelector('#feedback').textContent.includes('не получилось')")
  assert p.evaluate('(id)=>!dFor(id).fixed&&worldAPI.active(id)',id)
 answer=p.evaluate("(id)=>assignment.bank.tasks.find(t=>t.id===dFor(id).taskId).answers[0]",id)
 enter(p,answer);p.click('#submit');wait(p,f"dFor('{id}').fixed&&!worldAPI.active('{id}')")
 assert p.evaluate("(id)=>dFor(id).recipe.bugId===id&&dFor(id).attempts.length===2",id) if wrong else p.evaluate("(id)=>dFor(id).attempts.length===1",id)
 if finish:wait(p,"worldAPI.repair===null",18)
 else:
  if p.locator('#skip').is_visible():p.click('#skip')
 print('REPAIR',id,'PASS',flush=True)
with tempfile.TemporaryDirectory(prefix='raccoon-p18-') as d, sync_playwright() as pw:
 path=Path(d)/'upgrade.html';shutil.copyfile(Path(sys.argv[3]),path)
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 c=b.new_context(viewport={'width':1366,'height':768},accept_downloads=True)
 p=c.new_page();p.on('pageerror',lambda e: errors.append(str(e)));p.on('dialog',lambda a:a.accept());p.goto(path.as_uri());wait(p,'!loading')
 p.click('#test29');wait(p,"assignment?.algorithm==='p1-ready-29'&&document.querySelector('#titleScreen').hidden")
 p.evaluate("worldAPI.snapFor('P01')");p.wait_for_timeout(250);solve(p,'P01',wrong=False)
 oldid=p.evaluate('assignment.assignmentId');oldmap=p.evaluate('part().docs.map(d=>[d.taskId,d.bugId,d.fixed,d.attempts])')
 # Replace only temporary file, same path/origin/browser. Preserve real IDB.
 shutil.copyfile(Path(sys.argv[2]),path);p.reload();wait(p,"!loading&&assignment?.algorithm==='p1-ready-29'")
 assert p.evaluate('assignment.assignmentId')==oldid
 assert p.evaluate('part().docs.map(d=>[d.taskId,d.bugId,d.fixed,d.attempts])')==oldmap
 print('ACTUAL V0.2.1 -> V0.3.0 UPGRADE PASS',flush=True)
 # New demo also uses normative, not the old fixture.
 p.click('#demo');wait(p,"assignment?.algorithm===R.READY_ALGORITHM&&part()?.docs.length===12")
 assert p.evaluate('part().docs.map(d=>d.bugId).join()===R.activeNormative(12).join()')
 p.click('#home');p.click('#catalog');p.click('#test36');wait(p,"assignment?.algorithm===R.READY_ALGORITHM&&part()?.docs.length===34&&document.querySelector('#titleScreen').hidden")
 assert p.evaluate('R.ACTIVE_ORDER.every(id=>worldAPI.active(id))&&R.districts.length===5')
 # Independent pure-state and reduced motion regression.
 assert p.evaluate("""()=>{const S=WorkshopScenes.state;
  if(S('D01',1.5,0).swap < .95||S('D01',1.5,1).swap!==0)return false;
  if(!S('D02',1.5,0).roll.some(x=>x>0)||S('D02',1.5,1).roll.some(x=>x!==0))return false;
  if(!S('D03',4.9,0).copies||S('D03',4.9,0).copies>8||S('D03',4.9,1).copies!==0)return false;
  if(Math.abs(S('D04',1,0).angle)<1||S('D04',1,1).angle!==0)return false;
  if(Math.abs(S('D05',2.5,0).scale-1.4)>.0001||S('D05',2.5,1).scale!==1)return false;
  if(S('D06',1,0).paint===S('D06',1,0).ink||S('D06',1,1).paint!==S('D06',1,1).ink)return false;
  if(S('D07',2,0).leak<.95||S('D07',2,1).leak!==0)return false;
  return Object.keys(WorkshopScenes.cfg).every(id=>S(id,1,0,true).t===S(id,99,0,true).t)
 }""")
 # Seam and companion real walk from fourth to fifth district.
 p.evaluate("worldAPI.poseAtStart({x:3950,y:540})")
 p.click('#objects');p.get_by_role('button',name='Идти: Дымковская мастерская',exact=True).click()
 wait(p,"R.dist(worldAPI.player,R.districts[4].walk)<12",25)
 wait(p,"worldAPI.bear.x>4400&&R.free(worldAPI.bear.x,worldAPI.bear.y,17)",15)
 p.wait_for_timeout(900);p.screenshot(path='/tmp/d8-world-active.png')
 p.evaluate('frameTimes=[]');p.wait_for_timeout(7000)
 raw=p.evaluate('worldAPI.stats().intervals');results['frame_sample']={'count':len(raw),'p95_ms':round(sorted(raw)[int(len(raw)*.95)-1],1),'p99_ms':round(sorted(raw)[int(len(raw)*.99)-1],1),'gt33_3_pct':round(100*sum(x>33.3 for x in raw)/len(raw),2),'mean_fps':round(1000/statistics.mean(raw),1)}
 print('WALK FIFTH DISTRICT PASS',flush=True)
 # Each new target is actually approached with the public map; no snap for D scenes.
 for id in ['D01','D02','D03','D04','D07','D06','D05']:
  title=p.evaluate('(id)=>R.names[id]',id)
  p.click('#objects');p.locator('.object-row').filter(has_text='Дымковская мастерская').filter(has_text=title).get_by_role('button',name='Подойти',exact=True).click()
  wait(p,f"R.dist(worldAPI.player,R.anchors.{id})<12",25)
  solve(p,id,finish=True)
  if id=='D07':p.screenshot(path='/tmp/d8-tigress-fixed.png')
 # All previous 27 active objectives reached at safe anchors (the same operation the
 # explicit map transition uses) then solved through real inputs/buttons.
 for id in p.evaluate("R.ACTIVE_ORDER.filter(id=>!id.startsWith('D'))"):
  assert p.evaluate('(id)=>worldAPI.snapFor(id)',id)
  solve(p,id,finish=False)
 assert p.evaluate("part().docs.length===34&&part().docs.every(d=>d.fixed&&d.attempts.length===2)&&R.completed(assignment)&&R.verifySnapshot(assignment)")
 mainid=p.evaluate('assignment.assignmentId')
 p.reload();wait(p,"!loading&&part()?.docs.every(d=>d.fixed)");assert p.evaluate('assignment.assignmentId')==mainid
 p.click('#resume');p.click('#album');assert p.locator('#panelBody .card').count()==34
 # Replay each D scene in full, distinct recipe with no repeat attempt.
 for id in ['D01','D02','D03','D04','D05','D06','D07']:
  p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · '+id,exact=True)).get_by_role('button',name='Повторить ремонт',exact=True).click()
  wait(p,"!!document.querySelector('canvas.scene-preview')")
  dur=p.evaluate("(id)=>WorkshopScenes.duration(id)",id)
  p.wait_for_timeout(int((dur+1.1+(4 if id=='D01' else 5 if id=='D07' else 0))*1000))
  p.get_by_role('button',name='Назад',exact=True).click()
 assert p.evaluate("part().docs.every(d=>d.fixed&&d.attempts.length===2)")
 print('34 REPAIRS + RELOAD + 7 FULL REPLAYS PASS',flush=True)
 p.click('#close');p.click('#settings')
 with p.expect_download() as dl:p.get_by_role('button',name='Отчёт учителю (JSON)',exact=True).click()
 report=json.loads(Path(dl.value.path()).read_text())
 assert report['parts'][0]['total']==34 and report['parts'][0]['fixed']==34
 assert all(len(r['attempts'])==2 for r in report['parts'][0]['results'])
 p.get_by_text('Уменьшить движение',exact=True).click();assert p.evaluate('worldAPI.reduced')
 p.click('#close');p.evaluate("worldAPI.snapFor('D07')");p.wait_for_timeout(500);p.set_viewport_size({'width':360,'height':640});p.wait_for_timeout(400)
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');p.click('#objects');assert p.get_by_role('button',name='Идти: Дымковская мастерская').is_visible();p.click('#close')
 # Teacher: fresh 34-task JSON, normative mapping after reload, "L=34" enabled.
 p.set_viewport_size({'width':1366,'height':768});p.click('#home');p.click('#teacher')
 bank=p.evaluate('testBank');p.locator('#bankFile').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(bank).encode()})
 wait(p,"document.querySelector('#modalTitle').textContent==='Предпросмотр импорта'")
 p.locator('#partSize').evaluate("el=>{el.value='34';el.dispatchEvent(new Event('input',{bubbles:true}))}");p.locator('#nickname').evaluate("el=>{el.value='Мастерская: 34 цели';el.dispatchEvent(new Event('input',{bubbles:true}))}")
 assert p.get_by_role('button',name='Запустить назначение').is_enabled()
 p.get_by_role('button',name='Запустить назначение').click()
 wait(p,"assignment?.nickname==='Мастерская: 34 цели'&&document.querySelector('#titleScreen').hidden")
 assert p.evaluate("!assignment.isDemo&&assignment.algorithm===R.SCENARIO&&part().docs.map(d=>d.bugId).join()===R.ACTIVE_ORDER.join()")
 assert p.evaluate("(async()=>{const a=await store.read('"+mainid+"');return a.parts[0].docs.every(d=>d.fixed)})()")
 p.reload();wait(p,"!loading&&assignment?.nickname==='Мастерская: 34 цели'")
 assert p.evaluate('part().docs.map(d=>d.bugId).join()===R.ACTIVE_ORDER.join()')
 print('TEACHER 34, REPORT AND ISOLATION PASS',flush=True)
 assert not errors,errors
 results.update({'repaired':34,'wrong_correct_attempts':68,'new_targets_walked':7,'old_targets_safe_anchor':27,'full_new_replays':7,'upgrade_old29':True,'teacher_34':True,'mobile_360':True,'pageerrors':errors})
 print(json.dumps(results,ensure_ascii=False),flush=True);b.close()
