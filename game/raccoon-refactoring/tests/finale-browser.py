"""Full P1.10 teacher import, parts, recovery, finale, album, report in Chromium."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,time,json,csv,io
url=Path(sys.argv[2]).resolve().as_uri() if not sys.argv[2].startswith('http') else sys.argv[2]
def wait(p,expr,seconds=25):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(100)
 raise AssertionError('Timeout: '+expr)
def passed(msg):print(msg+' PASS',flush=True)
def bank(n):return {'schemaVersion':1,'title':'P1.10 test','settings':{'count':n,'shuffle':False,'frequency':'normal'},'tasks':[{'id':'final-'+str(i),'type':'number','prompt':'Вычисли 1−3. '+str(i),'answers':['-2'],'options':[],'hints':['  =подсказка "кавычки"\nвторая строка'],'images':[]} for i in range(n)]}
def start(p,n):
 p.click('#home');p.click('#teacher');p.locator('#bankFile').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(bank(n)).encode()});wait(p,"document.querySelector('#modalTitle').textContent==='Предпросмотр импорта'");p.fill('#partSize','1');p.fill('#nickname','  =Тест "учителя"');p.get_by_role('button',name='Запустить назначение').click();wait(p,"assignment?.bank.title==='P1.10 test'&&wa.mode==='world'")
def choose(p,i):
 p.click('#objects');p.get_by_role('button',name='Часть '+str(i+1)+' · ',exact=False).click();wait(p,f"assignment.partIndex==={i}&&wa.mode==='world'")
def solve(p,wrong=False):
 p.evaluate("worldAPI.snapFor('P01');worldAPI.resetSelection();document.querySelector('#world').focus()");p.wait_for_timeout(300);p.keyboard.press('e');wait(p,"currentTask?.doc.bugId==='P01'")
 if wrong:
  p.get_by_role('button',name='Подсказка',exact=True).click();wait(p,'dFor("P01").hints.length===1')
  p.fill('#answer','abc');p.click('#submit');assert p.evaluate('dFor("P01").attempts.length===0')
  p.fill('#answer','0');p.click('#submit');wait(p,'dFor("P01").attempts.length===1')
 p.fill('#answer','-2');p.click('#submit');wait(p,'dFor("P01").fixed&&wa.mode==="world"')
 if p.evaluate('wa.reduced'):assert p.evaluate('!wa.repair&&document.querySelector("#skip").hidden')
 else:p.click('#skip')
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 c=b.new_context(viewport={'width':1366,'height':768},accept_downloads=True);p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda a:a.accept());p.goto(url);wait(p,'!loading')
 start(p,3);choose(p,2);solve(p);assert p.evaluate("R.finalState(assignment)==='incomplete'&&assignment.homeOffset===0");choose(p,0);solve(p,True);assert p.evaluate("R.finalState(assignment)==='incomplete'");choose(p,1);solve(p)
 assert p.evaluate("R.finalState(assignment)==='finalPending'&&assignment.homeOffset===0")
 wait(p,"modalType==='finale'&&!!finalPlaying");p.wait_for_timeout(600);assert p.evaluate("assignment.finalState==='finalPending'&&wa.mode==='menu'")
 p.screenshot(path='/tmp/p10-finale.png')
 p.reload();wait(p,'!loading');assert p.evaluate("R.finalState(assignment)==='finalPending'&&assignment.homeOffset===0");p.click('#resume');wait(p,"wa.mode==='world'")
 # simulate a failed atomic finale write, then close, explicitly ask Bear and retry
 p.evaluate("""()=>{const original=store.write.bind(store);store.write=(a,...args)=>a.finalShown?Promise.reject(Error('Тестовый отказ записи')):original(a,...args);window.restoreWrite=()=>store.write=original}""")
 p.click('#finalRequest');wait(p,"modalType==='finale'");p.click('#finalSkip');wait(p,"finalPlaying?.failed===true");assert p.evaluate("assignment.homeOffset===0&&R.finalState(assignment)==='finalPending'")
 p.click('#close');wait(p,"wa.mode==='world'&&!finalPlaying");p.wait_for_timeout(2400);assert p.evaluate("modalType===''&&assignment.homeOffset===0")
 p.evaluate("restoreWrite();askGuide()");p.locator('#panel').get_by_role('button',name='Посмотреть финал',exact=True).click();wait(p,"modalType==='finale'");p.keyboard.press('Escape');wait(p,"assignment.finalShown&&wa.mode==='world'");assert p.evaluate("assignment.homeOffset===.02&&wa.homeOffset===.02&&assignment.finalRecipe.assignmentId===assignment.assignmentId")
 passed('TEACHER IMPORT / OUT OF ORDER / AUTO PENDING / RELOAD / FAILED WRITE / BEAR REQUEST / ESC SKIP')
 # album all special repair and final, isolated world state and no extra attempts
 p.click('#album');assert p.get_by_text('Большой финал',exact=True).is_visible();assert p.get_by_role('button',name='Повторить ремонт',exact=True).count()==3
 before=p.evaluate("JSON.stringify({parts:assignment.parts.map(p=>p.docs),offset:assignment.homeOffset,recipe:assignment.finalRecipe,prop:wa.prop,player:wa.player})")
 p.get_by_role('button',name='Повторить ремонт',exact=True).first.click();p.wait_for_timeout(1100);assert p.locator('.scene-preview').is_visible();p.get_by_role('button',name='Назад',exact=True).click()
 p.get_by_role('button',name='Повторить финал',exact=True).click();p.wait_for_timeout(1500);p.screenshot(path='/tmp/p10-replay.png');p.get_by_role('button',name='Назад',exact=True).click();assert p.evaluate("JSON.stringify({parts:assignment.parts.map(p=>p.docs),offset:assignment.homeOffset,recipe:assignment.finalRecipe,prop:wa.prop,player:wa.player})")==before
 p.click('#close');p.reload();wait(p,'!loading');assert p.evaluate("assignment.finalShown&&assignment.homeOffset===.02&&R.verifySnapshot(assignment)");p.click('#resume');wait(p,"wa.mode==='world'");p.wait_for_timeout(2500);assert p.evaluate("!panel.open&&wa.homeOffset===.02")
 passed('ALBUM REPAIR AND FINALE REPLAY / WORLD UNCHANGED / RELOAD / NO SECOND FINALE')
 p.click('#settings');p.get_by_role('button',name='Сводный отчёт').click();wait(p,"modalType==='report'");assert p.get_by_text('Всего исправлено: 3 из 3',exact=True).is_visible()
 with p.expect_download() as dl:p.get_by_role('button',name='Скачать JSON').click()
 r=json.loads(Path(dl.value.path()).read_text());assert r['summary']['attempts']==4 and r['summary']['firstCorrect']==2 and r['summary']['hints']==1 and r['summary']['finalState']=='finalShown' and r['summary']['activeSeconds']>0
 with p.expect_download() as dl:p.get_by_role('button',name='Скачать CSV').click()
 raw=Path(dl.value.path()).read_bytes();assert raw.startswith(b'\xef\xbb\xbf');rows=list(csv.reader(io.StringIO(raw.decode('utf-8-sig'))));assert len(rows)==5 and all(len(row)==len(rows[0]) for row in rows);assert all(row[1].startswith("'=") for row in rows[1:]);assert any(row[10]=='-2' and row[11]=='correct' for row in rows[1:]);assert any('вторая строка' in row[14] for row in rows[1:])
 p.evaluate("window.print=()=>{window.printInvoked=true}");p.get_by_role('button',name='Печать').click();assert p.evaluate("printInvoked&&Array.from(body.querySelectorAll('details')).every(d=>d.open)");p.emulate_media(media='print');assert not p.locator('.report-controls').is_visible();p.pdf(path='/tmp/p10-print.pdf');p.emulate_media(media='screen');p.click('#close')
 passed('REPORT JSON / CSV BOM, NEGATIVE NUMBER, FORMULA ESCAPE, MULTILINE / PRINT')
 start(p,2);choose(p,1);solve(p);choose(p,0);p.click('#settings');p.get_by_role('button',name='Учитель: досрочно закрыть часть').click();wait(p,'part().closedEarly');p.click('#close');p.wait_for_timeout(3000);assert p.evaluate("R.finalState(assignment)==='incomplete'&&!panel.open")
 passed('EARLY CLOSE DOES NOT TRIGGER FINALE')
 start(p,1);solve(p);wait(p,"modalType==='finale'");wait(p,"document.querySelector('.finale-speech')?.textContent.includes('передвигает')");p.screenshot(path='/tmp/p10-push.png');wait(p,"assignment.finalShown&&wa.mode==='world'",30);assert p.evaluate('assignment.homeOffset===.02&&wa.homeOffset===.02')
 passed('ONE PART NATURAL ANIMATED FINISH')
 # Reduced motion on minimum viewport: no countdown selection required.
 start(p,1);p.set_viewport_size({'width':360,'height':640});p.evaluate("Prefs.set('reduced',true)");solve(p)
 wait(p,"modalType==='finale'&&document.querySelector('.finale-speech')?.textContent.includes('оптимально')")
 assert p.evaluate("!assignment.finalShown&&document.documentElement.scrollWidth<=innerWidth")
 p.screenshot(path='/tmp/p10-mobile.png');p.get_by_role('button',name='Завершить',exact=True).click();wait(p,"assignment.finalShown&&wa.mode==='world'")
 passed('REDUCED MOTION / 360x640 / EXPLICIT FINISH')
 # Generate a valid completed fixture via model, not via a bypass in game code.
 p.set_viewport_size({'width':1366,'height':768});p.evaluate("""async()=>{let a=R.createAssignment(testBank,R.ACTIVE_LIMIT,true);a.bankHash=await R.hash(a.bank);for(const d of a.parts[0].docs)a=R.applyAttempt(a,a.parts[0].partId,d.taskId,a.bank.tasks.find(t=>t.id===d.taskId).answers[0],crypto.randomUUID()).next;R.finishFinale(a);a.parts[0].docs[0].recipe.controllerVersion=2;if(!R.verifySnapshot(a))throw Error('fixture');await installAssignment(a);launch()}""")
 p.click('#album');assert p.get_by_role('button',name='Повторить ремонт',exact=True).count()==34
 # All 34 recipes, one incompatible version must fall back to static diagnostic.
 for i in range(34):
  p.get_by_role('button',name='Повторить ремонт',exact=True).nth(i).click();wait(p,"!!document.querySelector('canvas.scene-preview')")
  wait(p,"document.querySelector('canvas.scene-preview').getContext('2d').getImageData(300,125,1,1).data[3]>0")
  if i==0:assert p.get_by_text('Эта версия контроллера недоступна.',exact=True).is_visible()
  p.get_by_role('button',name='Назад',exact=True).click()
 assert p.evaluate("assignment.parts[0].docs.every(d=>d.attempts.length===1)&&assignment.homeOffset===.02")
 passed('34 ALBUM REPLAYS / STATIC FALLBACK / NO MUTATION')
 assert not errors,errors;print('PAGE ERRORS: 0',flush=True);b.close()
