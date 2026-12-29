"""P1.11 exhaustive UI state matrix and 100-task shuffled-part run.
Run: python tests/p1-acceptance.py /path/to/chrome game.html [matrix|100]
No real student names; fault injection emulates a failed durable write.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time,json,random,csv,io
url=Path(sys.argv[2]).resolve().as_uri() if not sys.argv[2].startswith('http') else sys.argv[2]
mode=sys.argv[3] if len(sys.argv)>3 else 'matrix'
def wait(p,expr,seconds=25):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(70)
 raise AssertionError('Timeout '+expr+' / '+str(p.evaluate("({mode:wa.mode,modalType,pending,busy,player:wa.player,target:wa.target()?.id,feedback:document.querySelector('#feedback')?.textContent})")))
def enter(p,val):
 p.locator('#answer').evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(val))
def open_task(p,id):
 assert p.evaluate("(id)=>wa.snapFor(id)",id)
 p.evaluate("hud()")
 wait(p,f"wa.target()?.id==='{id}'")
 p.click('#interact');wait(p,f"currentTask?.doc.bugId==='{id}'")
def skip(p):
 wait(p,"wa.repair!==null&&wa.mode==='world'")
 p.click('#skip');wait(p,"wa.repair===null")
def canvas(p):
 wait(p,"(()=>{let c=document.querySelector('canvas.scene-preview');return c&&c.getContext('2d').getImageData(300,125,1,1).data[3]>0})()")
 return p.locator('canvas.scene-preview').evaluate('c=>c.toDataURL()')
def passed(s): print(s+' PASS',flush=True)
errors=[];dialogs=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 ctx=b.new_context(viewport={'width':1366,'height':768},accept_downloads=True)
 p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda a:(dialogs.append(a.message),a.dismiss()));p.goto(url);wait(p,'!loading')
 p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',false)")
 if mode=='matrix':
  p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&part()?.docs.length===34")
  ids=p.evaluate("R.ACTIVE_ORDER.slice().sort((x,y)=>R.anchors[x].x-R.anchors[y].x)")
  aid=p.evaluate('assignment.assignmentId')
  assert p.evaluate("()=>{wa.setDocs([]);let ok=R.ACTIVE_ORDER.every(id=>!wa.active(id));wa.setDocs(part().docs);return ok&&R.ACTIVE_ORDER.every(id=>wa.active(id))}")
  passed('34 INACTIVE/ACTIVE')
  # Validate connected actual walk while every bug remains active. Safe snaps
  # below test the independent response/transaction state machine, not routes.
  for id in ids:
   assert p.evaluate("(id)=>wa.navigate(id)",id)
   wait(p,f"R.dist(wa.player,R.anchors['{id}'])<12",35)
   assert p.evaluate("(id)=>R.free(wa.player.x,wa.player.y)&&wa.nearest().some(x=>x.id===id&&x.active)",id)
   passed('WALK '+id)
  assert p.evaluate("R.ACTIVE_ORDER.every(id=>wa.active(id))")
  # Test every transaction, retry same operation, skip, and durable reload.
  for id in ids:
   open_task(p,id);canvas(p)
   enter(p,'abc');p.click('#submit');assert p.evaluate("(id)=>dFor(id).attempts.length===0",id)
   enter(p,'0');p.click('#submit');wait(p,f"dFor('{id}').attempts.length===1&&!pending&&!busy")
   assert p.evaluate("(id)=>!dFor(id).fixed&&wa.active(id)",id)
   answer=p.evaluate("(id)=>assignment.bank.tasks.find(t=>t.id===dFor(id).taskId).answers[0]",id)
   p.evaluate("""()=>{const original=store.write.bind(store);store.write=(a,...args)=>{if(args[2]){store.write=original;return Promise.reject(new DOMException('Synthetic quota failure','QuotaExceededError'))}return original(a,...args)}}""")
   enter(p,answer);p.click('#submit');wait(p,"!!pending&&!busy&&pending.tries===1")
   op=p.evaluate('pending.operationId')
   assert p.evaluate("(id)=>!dFor(id).fixed&&wa.active(id)&&dFor(id).attempts.length===1",id)
   p.get_by_role('button',name='Повторить запись',exact=True).click()
   wait(p,f"dFor('{id}').fixed&&!wa.active('{id}')&&!pending&&!busy")
   assert p.evaluate("([id,op])=>dFor(id).attempts.length===2&&dFor(id).attempts[1].operationId===op&&dFor(id).recipe.bugId===id",[id,op])
   skip(p)
   p.reload();wait(p,"!loading&&!!assignment");assert p.evaluate("([id,op,aid])=>assignment.assignmentId===aid&&dFor(id).fixed&&dFor(id).attempts.length===2&&dFor(id).attempts[1].operationId===op&&R.verifySnapshot(assignment)",[id,op,aid])
   p.click('#resume');wait(p,"wa.mode==='world'")
   passed('WRONG/PENDING/RETRY/FIX/SKIP/RELOAD '+id)
  # Finish final if automatic pending or playing.
  if not p.evaluate('assignment.finalShown'):
   wait(p,"modalType==='finale'||(!panel.open&&!!document.querySelector('#finalRequest')&&!document.querySelector('#finalRequest').hidden)")
   if not p.evaluate("modalType==='finale'"):p.click('#finalRequest')
   wait(p,"modalType==='finale'");p.click('#finalSkip');wait(p,'assignment.finalShown&&wa.mode==="world"')
  p.click('#album')
  before=p.evaluate("JSON.stringify([assignment.parts.map(p=>p.docs),assignment.homeOffset,assignment.finalRecipe,wa.prop,wa.player])")
  for id in ids:
   card=p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · '+id,exact=True))
   card.get_by_role('button',name='Посмотреть статичную диагностику',exact=True).click();fixed=canvas(p)
   assert p.locator('.scene-preview').get_attribute('aria-label')
   p.get_by_role('button',name='Назад',exact=True).click()
   card.get_by_role('button',name='Повторить ремонт',exact=True).click();first=canvas(p)
   dur=p.evaluate("(id)=>id.startsWith('T')?TheatreScenes.duration(id):id==='D01'?7.6:id==='D07'?9:id.startsWith('D')?WorkshopScenes.duration(id):id==='A07'?11:id==='P07'?8.5:id==='P01'?5.5:id==='A04'?8.5:id==='A06'?11.9:id==='P06'?10:id==='S07'?10.5:4.2",id)
   p.wait_for_timeout(900);middle=canvas(p)
   p.wait_for_timeout(int((dur+.8)*1000));last=canvas(p)
   assert first!=middle or middle!=last, 'No animation change '+id
   p.get_by_role('button',name='Назад',exact=True).click()
   passed('FIXED DIAGNOSTIC / FULL ANIMATED REPLAY '+id)
  assert p.evaluate("JSON.stringify([assignment.parts.map(p=>p.docs),assignment.homeOffset,assignment.finalRecipe,wa.prop,wa.player])")==before
  passed('34 FULL REPLAYS NO WORLD MUTATION')
 else:
  tasks=[{'id':f'qa-{i:03}','type':'number','prompt':f'{i} − {i+2}', 'answers':['-2'],'options':[],'hints':[],'images':[]} for i in range(100)]
  bank={'schemaVersion':1,'title':'QA synthetic 100','settings':{'count':100,'shuffle':False,'frequency':'normal'},'tasks':tasks}
  p.click('#teacher');p.locator('#bankFile').set_input_files({'name':'qa100.json','mimeType':'application/json','buffer':json.dumps(bank).encode()})
  wait(p,"document.querySelector('#modalTitle').textContent==='Предпросмотр импорта'");p.fill('#partSize','12');p.fill('#nickname','QA synthetic')
  p.get_by_role('button',name='Запустить назначение').click();wait(p,"wa.mode==='world'&&assignment?.bank.title==='QA synthetic 100'")
  sizes=p.evaluate('assignment.parts.map(p=>p.docs.length)');assert sum(sizes)==100 and max(sizes)<=12
  order=list(range(len(sizes)));random.Random(137).shuffle(order);print('PART SIZES',sizes,'ORDER',[x+1 for x in order],flush=True)
  count=0
  for i in order:
   if p.evaluate('assignment.partIndex')!=i:
    p.click('#objects');p.get_by_role('button',name='Часть '+str(i+1)+' · ',exact=False).click();wait(p,f"assignment.partIndex==={i}&&wa.mode==='world'")
   for id in p.evaluate("part().docs.map(d=>d.bugId)"):
    open_task(p,id)
    if count<20:
     enter(p,0);p.click('#submit');wait(p,f"dFor('{id}').attempts.length===1&&!pending&&!busy")
    enter(p,-2)
    if count==0:
     p.evaluate("()=>{const el=document.querySelector('#submit');for(let i=0;i<2;i++)el.dispatchEvent(new MouseEvent('click',{bubbles:true}))}")
    else:p.click('#submit')
    wait(p,f"dFor('{id}').fixed&&!pending&&!busy")
    assert p.evaluate("([id,n])=>dFor(id).attempts.length===n",[id,2 if count<20 else 1])
    skip(p);count+=1
   assert p.evaluate("part().docs.every(d=>d.fixed)")
   if count<100:assert p.evaluate("R.finalState(assignment)==='incomplete'")
   passed(f'PART {i+1} ({count}/100)')
  assert p.evaluate("R.completed(assignment)&&R.finalState(assignment)==='finalPending'")
  wait(p,"modalType==='finale'");p.click('#finalSkip');wait(p,'assignment.finalShown&&wa.mode==="world"')
  p.reload();wait(p,'!loading');assert p.evaluate("assignment.finalShown&&assignment.homeOffset===.02&&R.verifySnapshot(assignment)");p.click('#resume')
  p.click('#settings');p.get_by_role('button',name='Сводный отчёт').click();wait(p,"modalType==='report'")
  with p.expect_download() as dl:p.get_by_role('button',name='Скачать JSON').click()
  report=json.loads(Path(dl.value.path()).read_text())
  assert report['summary']['attempts']==120 and report['summary']['firstCorrect']==80 and report['summary']['finalState']=='finalShown',report['summary']
  with p.expect_download() as dl:p.get_by_role('button',name='Скачать CSV').click()
  data=Path(dl.value.path()).read_bytes();assert data.startswith(b'\xef\xbb\xbf')
  rows=list(csv.reader(io.StringIO(data.decode('utf-8-sig'))));assert len(rows)==121 and all(len(r)==len(rows[0]) for r in rows)
  p.evaluate("window.print=()=>window.qaPrinted=true");p.get_by_role('button',name='Печать').click();assert p.evaluate("qaPrinted")
  passed('100 TASKS / 120 ATTEMPTS / 80 FIRST CORRECT / JSON CSV PRINT')
 assert not errors,errors
 assert not dialogs,dialogs
 passed('NO PAGE ERRORS OR UNEXPECTED DIALOGS')
 b.close()
