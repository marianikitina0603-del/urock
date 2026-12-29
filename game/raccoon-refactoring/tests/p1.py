"""P1 real Chromium integration, isolated local HTTP origin. Run: python tests/p1.py /path/to/chrome"""
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import threading,sys,time,json,base64,io,random
from PIL import Image
root=Path(__file__).resolve().parents[1]
s=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
if len(sys.argv)>2:url=Path(sys.argv[2]).resolve().as_uri()
results={};errors=[]
def wait(p, expr):
 end=time.monotonic()+20
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(100)
 raise AssertionError("Timeout "+expr)
def click(p,name):p.get_by_role('button',name=name,exact=True).click()
def upload(p, obj, name='test.json'):
 p.locator('#bankFile').set_input_files({'name':name,'mimeType':'application/json','buffer':json.dumps(obj,ensure_ascii=False).encode()})
def page(c):
 p=c.new_page();p.on('pageerror',lambda e: errors.append(str(e)));p.on('dialog',lambda d:d.accept());p.goto(url);wait(p,'!loading');return p
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 c=b.new_context(viewport={'width':1366,'height':768},accept_downloads=True)
 p=page(c);p.evaluate("start(testBank22,22,true,R.LEGACY_READY_ALGORITHM,'Проверка 22 сцен')");wait(p,"assignment?.parts[0]?.docs.length===22 && document.querySelector('#titleScreen').hidden")
 ids=p.evaluate('part().docs.map(d=>d.bugId)')
 assert p.evaluate("R.READY22.every(b=>R.isRetired(b)?!worldAPI.active(b):worldAPI.active(b))")
 for i,id in enumerate(ids):
  if id in ['P05','S03']:
   p.click('#objects');p.locator('.object-row').filter(has=p.get_by_text(p.evaluate('(id)=>R.names[id]',id),exact=True)).get_by_role('button',name='Решить задание').click()
  else:
   p.evaluate('(id)=>worldAPI.snapFor(id)',id);p.wait_for_timeout(120);p.click('#interact')
  wait(p,"currentTask!==null")
  assert p.evaluate('currentTask.doc.bugId')==id
  p.fill('#answer','0');p.click('#submit');wait(p,"document.querySelector('#feedback').textContent.includes('не получилось')")
  assert p.evaluate('(id)=>!dFor(id).fixed&&(R.isRetired(id)?!worldAPI.active(id):worldAPI.active(id))',id)
  p.fill('#answer',str(i+2));p.click('#submit');wait(p,f"dFor('{id}').fixed")
  assert p.evaluate('(id)=>!worldAPI.active(id)&&dFor(id).attempts.length===2',id)
  print('REPAIR',id,'PASS',flush=True)
 p.reload();wait(p,"assignment?.parts[0].docs.every(d=>d.fixed) && !loading");p.click('#resume')
 p.click('#album');assert p.locator('#panelBody .card').count()==22
 revision=p.evaluate('assignment.revision');p.get_by_role('button',name='Повторить ремонт',exact=True).first.click();p.wait_for_timeout(3900);assert p.locator('.scene-preview').count()==1
 assert p.evaluate('assignment.parts[0].docs.every(d=>d.attempts.length===2&&d.fixed)')
 results['22_repairs']={'ids':ids,'wrong_then_correct':True,'reload':True,'album_replay':True}
 p.click('#close');p.click('#home');p.click('#teacher')
 # 100 tasks, >512 KiB, PNG resource dedup. Test real Worker path.
 img=Image.frombytes('RGB',(480,480),random.Random(42).randbytes(480*480*3));bio=io.BytesIO();img.save(bio,format='PNG');data='data:image/png;base64,'+base64.b64encode(bio.getvalue()).decode()
 bank={'schemaVersion':1,'title':'Большой проверочный банк','tasks':[{'id':f't{i}','type':'number','prompt':f'{i}+1 '+(' ' * 6000),'answers':[str(i+1)],'options':[],'hints':[],'images':[{'dataUrl':data,'alt':'Тест PNG'}] if i==0 else []} for i in range(100)],'settings':{'count':100,'shuffle':False,'frequency':'normal'}}
 worker=[];p.on('worker',lambda w:worker.append(w.url));upload(p,bank);wait(p,"document.querySelector('#modalTitle').textContent==='Предпросмотр импорта'")
 assert p.locator('#partSize').input_value()=='12';assert '12 + 11 + 11' in p.locator('#panelBody').inner_text();assert len(worker)>0,worker
 p.fill('#partSize','34');assert '34 + 33 + 33' in p.locator('#panelBody').inner_text();assert p.get_by_role('button',name='Запустить назначение').is_enabled()
 p.fill('#partSize','12');p.fill('#nickname','Учебное 1');click(p,'Запустить назначение');wait(p,"assignment?.nickname==='Учебное 1'")
 ids2=p.evaluate('assignment.assignmentId');assert p.evaluate('assignment.parts.length===9')
 # 5 large independent assignments; two distinct snapshot manifests; one shared resource.
 r=p.evaluate('''async()=>{const a=assignment,all=[a.assignmentId];for(let i=1;i<5;i++){let bank=i===4?{...a.bank,title:'Вариант с тем же ресурсом'}:a.bank;let n=R.createAssignment(bank,12,false,R.READY_ALGORITHM);n.nickname='Учебное '+(i+1);n.bankHash=await R.hash(bank);n=await store.install(n);all.push(n.assignmentId)};let counts=await store.tx(['assignments','snapshots','resources'],'readonly',async t=>Promise.all(['assignments','snapshots','resources'].map(n=>request(t.objectStore(n).count()))));const records=await store.list();return {all,counts,records:records.map(x=>[x.assignmentId,x.nickname])}}''')
 assert r['counts']==[6,3,1],r
 print('CATALOG FIVE LARGE',r['counts'],flush=True)
 # Store API test changed active writer; reload brings actual UI onto latest assignment.
 p.reload();wait(p,"!loading && assignment!==null");primary=p.evaluate('assignment.assignmentId');assert primary==r['all'][-1]
 q=page(c);assert not q.evaluate('store.locked')
 q.evaluate('(id)=>openAssignment(id)',r['all'][0]);assert q.evaluate('store.locked');assert p.evaluate('store.locked')
 q.evaluate("mutate(a=>{a.parts[0].activeSeconds+=2})")
 p.evaluate("mutate(a=>{a.parts[0].activeSeconds+=3})")
 # Different assignments independently write; force takeover same ID invalidates old writer.
 q.evaluate('(id)=>openAssignment(id,true)',primary)
 assert q.evaluate('store.locked');fault=p.evaluate("mutate(a=>{}).then(()=>null,e=>e.code)");assert fault=='WRITER',fault
 print('WRITER ISOLATION AND TAKEOVER PASS',flush=True)
 q.click('#settings');click(q,'Учитель: досрочно закрыть часть');wait(q,"part().closedEarly===true")
 assert q.evaluate("R.statusOf(part())==='closed'&&!R.completed(assignment)&&!worldAPI.active('P01')")
 # Export all 3 records via UI and bank; import report read-only.
 for name in ['Экспорт банка','Экспорт назначения','Резервная копия прогресса','Отчёт учителю (JSON)']:
  with q.expect_download() as dl:click(q,name)
  obj=json.loads(Path(dl.value.path()).read_text())
  if name=='Экспорт назначения':package=obj
  elif name=='Резервная копия прогресса':backup=obj
  elif name=='Отчёт учителю (JSON)':report=obj
 assert report['parts'][0]['status']=='closed';assert len(report['parts'])==9
 q.click('#close');q.click('#home');q.click('#teacher');upload(q,report);wait(q,"document.querySelector('#modalTitle').textContent==='Отчёт учителю'")
 assert q.evaluate('assignment.assignmentId')==primary
 q.click('#close');q.click('#teacher');upload(q,package);wait(q,"assignment.assignmentId!=="+json.dumps(primary)+" && document.querySelector('#titleScreen').hidden")
 assert q.evaluate('part().docs.every(d=>!d.fixed)&&!part().closedEarly')
 copy=q.evaluate('assignment.assignmentId')
 # Import backup into clean profile, original ID and status preserved.
 fresh=b.new_context(viewport={'width':1366,'height':768});z=page(fresh);z.click('#teacher');upload(z,backup);wait(z,'assignment?.parts[0].closedEarly===true');assert z.evaluate('assignment.assignmentId')==primary;fresh.close()
 # GC confirmation via actual catalogue UI (other tab closed).
 p.close();q.click('#home');q.click('#catalog');wait(q,"document.querySelector('#modalTitle').textContent.includes('назначения')")
 assert q.locator('#panelBody > .card').count()==7
 q.evaluate("(id)=>store.rename(id,'Удаляемый')",copy);q.evaluate('showCatalog()');q.locator('#panelBody > .card').filter(has_text='Удаляемый').get_by_role('button',name='Удалить',exact=True).click();wait(q,"document.querySelector('#panelBody').textContent.indexOf('Удаляемый')<0")
 for id in r['all'][:4]:q.evaluate('(id)=>store.remove(id)',id)
 counts=q.evaluate("store.tx(['assignments','snapshots','resources'],'readonly',async t=>Promise.all(['assignments','snapshots','resources'].map(n=>request(t.objectStore(n).count()))))")
 assert counts==[2,2,1],counts
 q.evaluate('(id)=>store.remove(id)',primary);counts=q.evaluate("store.tx(['assignments','snapshots','resources'],'readonly',async t=>Promise.all(['assignments','snapshots','resources'].map(n=>request(t.objectStore(n).count()))))")
 assert counts==[1,1,0],counts
 results['catalogue']={'five_banks_tasks':500,'counts_after_five':r['counts'],'worker':worker,'independent_writers':True,'takeover_fencing':True,'early_close':True,'package_copy':True,'clean_backup':True,'read_only_report':True,'gc_final_counts':counts}
 b.close()
assert not errors,errors
print(json.dumps(results,ensure_ascii=False,indent=2),flush=True)
