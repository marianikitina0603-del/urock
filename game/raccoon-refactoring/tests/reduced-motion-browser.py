"""D-5/S-6: real answer commits, static diagnostics and gallery replays.
Run: python tests/reduced-motion-browser.py CHROME [standalone.html] [--baseline|--toggle]
No real student data. Safe anchors accelerate testing; this is not a walking test.
"""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time,json
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
args=[x for x in sys.argv[2:] if not x.startswith('--')];baseline='--baseline' in sys.argv;toggle='--toggle' in sys.argv
url=Path(args[0]).resolve().as_uri() if args else f'http://127.0.0.1:{server.server_port}/'
def wait(p,expr,seconds=25):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(65)
 raise AssertionError(expr+' / '+str(p.evaluate("({mode:wa.mode,modalType,repair:wa.repair,busy,pending,target:wa.target()?.id})")))
def click(p,label):p.get_by_role('button',name=label,exact=True).click()
def open_task(p,id):
 assert p.evaluate('(id)=>wa.snapFor(id)',id);p.evaluate('hud()')
 for _ in range(10):
  if p.evaluate('(id)=>wa.target()?.id===id',id):break
  p.click('#cycleTarget')
 assert p.evaluate('(id)=>wa.target()?.id===id',id),id
 p.click('#interact');wait(p,'currentTask?.doc.bugId==='+json.dumps(id))
def submit(p,v):p.fill('#answer',str(v));p.click('#submit')
def stable(p,id,fixed=False):
 wait(p,"(()=>{const c=document.querySelector('canvas.scene-preview');return c&&c.getContext('2d').getImageData(300,125,1,1).data[3]>0})()")
 c=p.locator('canvas.scene-preview');assert c.count()==1
 label=c.get_attribute('aria-label');assert label,id
 if fixed:assert p.evaluate('([id,label])=>label===Nav.finished[id]||label===R.names[id]+": объект исправлен"',[id,label]),(id,label)
 # Compare pixel hashes inside the browser; no screenshots or image files are created.
 assert c.evaluate("async c=>{const a=c.toDataURL();await new Promise(r=>setTimeout(r,140));return a===c.toDataURL()}"),id
 return label

def start(p):
 p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&part()?.docs.length===34")
 p.evaluate("""()=>{window.transitions=[];window.rings=0;const t=wa.transition;wa.transition=function(id){t(id);transitions.push({id,repair:wa.repair?.id??null,fraction:fraction(id),active:wa.active(id),prop:wa.prop.state,bear:wa.bear.state,fox:!!foxJourney,leaf:!!leafPlan})};const e=ctx.ellipse.bind(ctx);ctx.ellipse=function(x,y,rx,ry,...args){if(wa.repair&&Math.abs(rx-(20+35*fraction(wa.repair.id)))<1e-8&&Math.abs(ry-(10+12*fraction(wa.repair.id)))<1e-8)rings++;return e(x,y,rx,ry,...args)}}""")

with sync_playwright() as pw:
 print('Opening Chromium',flush=True)
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 print('Chromium launched',flush=True)
 c=b.new_context(viewport={'width':390,'height':844} if not toggle else {'width':1366,'height':768},reduced_motion='no-preference' if toggle else 'reduce')
 p=c.new_page();errors=[];dialogs=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda a:(dialogs.append(a.message),a.dismiss()));p.goto(url,wait_until='domcontentloaded');print('DOM ready',flush=True);wait(p,'!loading');print('Game ready',flush=True);assert p.evaluate('wa.reduced')== (not toggle)
 p.evaluate("Prefs.set('music',false);Prefs.set('effects',true)");start(p);print('Title and test assignment ready',flush=True)
 ids=['M01','T07'] if baseline else ['P01','P03','P07','A01','A07','M01','T02','T07','D02','D07'] if toggle else p.evaluate('R.ACTIVE_ORDER')
 aid=p.evaluate('assignment.assignmentId')
 for id in ids:
  open_task(p,id)
  if not baseline and not toggle:stable(p,id)
  if id in ['M01','T07'] and not toggle:
   submit(p,'0');wait(p,f"dFor('{id}').attempts.length===1&&!pending&&!busy");assert p.evaluate(f"wa.active('{id}')&&!wa.repair&&!dFor('{id}').fixed")
  before_start=p.evaluate('rings');ans=p.evaluate('currentTask.task.answers[0]');submit(p,ans);wait(p,f"dFor('{id}').fixed&&!pending&&!busy&&wa.mode==='world'")
  sample=p.evaluate('transitions.at(-1)');assert sample['id']==id and not sample['active'] and sample['prop']=='carried',sample
  if baseline:
   assert sample['repair']==id,sample
   p.wait_for_timeout(250);assert p.evaluate('wa.repair?.id')==id;print('BASELINE reproduced:',id,'repair persists',flush=True);p.evaluate('wa.clearRepair();hud()');continue
  if toggle:
   assert sample['repair']==id and sample['fraction']==0,sample
   if id=='T02':
    wait(p,"!!TheatreScenes.cue&&!TheatreScenes.cue.paused&&TheatreScenes.cue.currentTime>.1",20)
   else:p.wait_for_timeout(140)
   wait(p,'rings>'+str(before_start));before=p.evaluate('rings');assert before>before_start,id
   if id=='M01':
    p.click('#settings');assert p.evaluate("wa.mode==='menu'&&wa.repair?.id==='M01'")
    p.get_by_text('Уменьшить движение',exact=True).click();assert p.evaluate('wa.reduced&&!wa.repair&&wa.mode==="menu"');p.click('#close')
   state=p.evaluate("()=>{Prefs.set('reduced',true);hud();return {repair:wa.repair,bear:wa.bear.state,fox:!!foxJourney,leaf:!!leafPlan,cue:!TheatreScenes.cue||TheatreScenes.cue.paused,skip:document.querySelector('#skip').hidden,rings:window.rings}}")
   after_toggle=state.pop('rings')
   assert state==dict(repair=None,bear='follow',fox=False,leaf=False,cue=True,skip=True), (id,state)
   p.wait_for_timeout(160);assert p.evaluate('rings')==after_toggle
   p.evaluate("Prefs.set('reduced',false);hud()")
   assert p.evaluate('!wa.repair&&!foxJourney&&!leafPlan'),id
   print('NORMAL → REDUCED → NORMAL:',id,'PASS',flush=True)
  else:
   assert sample['repair'] is None and sample['fraction']==1 and not sample['fox'] and not sample['leaf'],sample
   assert p.evaluate("!wa.repair&&document.querySelector('#skip').hidden&&(!TheatreScenes.cue||TheatreScenes.cue.paused)"),id
   if id=='M01':assert sample['bear']=='follow' and p.evaluate('wa.m01Visual()===null&&R.free(wa.bear.x,wa.bear.y,20)')
   print('IMMEDIATE:',id,'PASS',flush=True)
 if toggle:
  p.click('#album');original=p.evaluate('R.canonical([assignment.parts.map(p=>p.docs),wa.player,wa.bear,wa.prop,wa.clock])')
  for id in ['T07','D02','P03']:
   card=p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · '+id,exact=True));card.get_by_role('button',name='Повторить ремонт',exact=True).click()
   wait(p,"!!document.querySelector('canvas.scene-preview')");p.wait_for_timeout(200);p.evaluate("Prefs.set('reduced',true)");wait(p,"document.querySelector('canvas.scene-preview').getAttribute('aria-label')===Nav.finished["+json.dumps(id)+"]");stable(p,id,True);p.evaluate("Prefs.set('reduced',false)");stable(p,id,True);click(p,'Назад')
  assert p.evaluate('R.canonical([assignment.parts.map(p=>p.docs),wa.player,wa.bear,wa.prop,wa.clock])')==original
  print('Mid-preview switch, three scene families; fixed captions and static final frames PASS',flush=True)
 if not baseline and not toggle:
  assert p.evaluate('rings===0&&part().docs.every(d=>d.fixed)&&R.verifySnapshot(assignment)&&finaleSafe()'),p.evaluate('rings')
  assert p.evaluate('assignment.finalState')=='finalPending';wait(p,"modalType==='finale'&&!!document.querySelector('.finale-preview')",12)
  wait(p,"document.querySelector('.finale-speech')?.textContent.includes('оптимально')")
  assert p.evaluate("!assignment.finalShown&&document.documentElement.scrollWidth<=innerWidth")
  click(p,'Завершить');wait(p,"assignment.finalShown&&wa.mode==='world'");assert p.evaluate('assignment.homeOffset===.02&&wa.homeOffset===.02');print('34/34, no repair rings; automatic reduced finale + explicit durable finish PASS',flush=True)
  p.click('#album');original=p.evaluate('R.canonical([assignment.parts.map(p=>p.docs),assignment.finalRecipe,assignment.homeOffset,wa.player,wa.bear,wa.prop,wa.clock])')
  for id in ids:
   card=p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · '+id,exact=True))
   card.get_by_role('button',name='Повторить ремонт',exact=True).click();stable(p,id,True);click(p,'Назад')
  assert p.evaluate('R.canonical([assignment.parts.map(p=>p.docs),assignment.finalRecipe,assignment.homeOffset,wa.player,wa.bear,wa.prop,wa.clock])')==original
  p.click('#close');p.reload(wait_until='domcontentloaded');wait(p,'!loading');assert p.evaluate('assignment.assignmentId')==aid;assert p.evaluate('assignment.finalShown&&assignment.homeOffset===.02&&part().docs.every(d=>d.fixed)&&R.verifySnapshot(assignment)');print('34 static album replays, no mutations; durable reload PASS',flush=True)
 assert not errors,errors;assert not dialogs,dialogs;print('PAGE ERRORS: 0',flush=True);b.close()
server.shutdown()
