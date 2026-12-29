from pathlib import Path
from playwright.sync_api import sync_playwright
import time,sys
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread

# Usage: python tests/bear-seat-browser.py /path/to/chromium [standalone.html or URL]
if len(sys.argv)>2:
 url=sys.argv[2] if sys.argv[2].startswith(("http://","https://")) else Path(sys.argv[2]).resolve().as_uri()
else:
 server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1])))
 Thread(target=server.serve_forever,daemon=True).start()
 url=f"http://127.0.0.1:{server.server_port}/"
def wait(p, expr,timeout=35):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(55)
 raise AssertionError(expr+' / '+str(p.evaluate("({mode:wa.mode,bear:wa.bear,player:wa.player,active:wa.active('M01'),ready:wa.m01Ready(),target:wa.target()?.id})")))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 p=b.new_page(viewport={'width':1366,'height':768});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url);wait(p,"!loading");p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&wa.active('M01')")
 p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',false);wa.setMode('idle')")
 # actual world from route, never snap to bench
 p.evaluate("wa.poseAtStart({x:1320,y:465});wa.setMode('world');wa.navigate('M01')")
 wait(p,"wa.m01Ready()")
 print('READY',p.evaluate("({bear:wa.bear,pose:wa.m01Visual(),target:wa.target()?.id,free:R.free(wa.bear.x,wa.bear.y,20)})"),flush=True)
 p.evaluate("wa.resetSelection();hud()")
 for n in range(8):
  if p.evaluate("wa.target()?.id==='M01'"):break
  p.click('#cycleTarget')
 assert p.evaluate("wa.target()?.id==='M01'")
 p.click('#interact');wait(p,"currentTask?.doc.bugId==='M01'")
 # Wrong, then correct submission.
 def submit(v):
  p.evaluate("v=>{const el=document.querySelector('#answer');el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(v));p.click('#submit')
 submit('0');wait(p,"dFor('M01').attempts.length===1&&!pending&&!busy");assert p.evaluate("wa.active('M01')")
 ans=p.evaluate("currentTask.task.answers[0]");submit(ans);wait(p,"!wa.active('M01')&&wa.repair?.id==='M01'")
 p.evaluate("""()=>{window.capture=[];window.rec=true;function f(){if(!rec)return;let b=wa.bear,p=wa.m01Visual();capture.push({t:wa.clock,x:b.x,y:b.y,state:b.state,dir:b.dir,free:R.free(b.x,b.y,20),dist:b.dist,visual:p});requestAnimationFrame(f)}requestAnimationFrame(f)}""")
 wait(p,"wa.m01Visual()?.stage==='rest'")
 wait(p,"wa.bear.state==='follow'&&wa.repair===null");p.evaluate("window.rec=false")
 frames=p.evaluate("capture")
 print('REPAIR',len(frames),{j['visual']['stage'] for j in frames if j['visual']},'maxload',max(j['visual']['load'] for j in frames if j['visual']),'unique physical positions',len(set((j['x'],j['y']) for j in frames if j['state']=='stuck')),flush=True)
 assert all(j['free'] for j in frames)
 assert len(set((j['x'],j['y']) for j in frames if j['state']=='stuck'))==1
 assert {'settle','compress','rest','rise','step-down'}.issubset({j['visual']['stage'] for j in frames if j['visual']})
 # walk away and check companion's return to actual follow/path
 p.evaluate("wa.navigateDistrict('S')");wait(p,"R.districtAt(wa.player.x).id==='S'&&R.districtAt(wa.bear.x).id==='S'&&R.dist(wa.bear,wa.player)<152")
 print('FOLLOW RESUMED',p.evaluate("({bear:wa.bear,player:wa.player})"),flush=True)
 p.reload();wait(p,"!loading&&!!assignment");assert p.evaluate("dFor('M01').fixed&&dFor('M01').attempts.length===2")
 p.click('#resume');wait(p,"wa.mode==='world'");assert p.evaluate("wa.bear.state==='follow'&&!wa.active('M01')&&wa.m01Visual()===null")
 p.click('#album');card=p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · M01',exact=True));card.get_by_role('button',name='Посмотреть статичную диагностику',exact=True).click();p.get_by_role('button',name='Назад',exact=True).click()
 before=p.evaluate("JSON.stringify({d:dFor('M01'),bear:wa.bear,player:wa.player})")
 card.get_by_role('button',name='Повторить ремонт',exact=True).click()
 preview=p.locator('canvas.finale-preview');preview.wait_for()
 p.wait_for_timeout(200)
 a=preview.evaluate("(c)=>c.toDataURL()")
 p.wait_for_timeout(1000);assert a!=preview.evaluate("(c)=>c.toDataURL()")
 p.wait_for_timeout(3900)
 assert p.evaluate("JSON.stringify({d:dFor('M01'),bear:wa.bear,player:wa.player})")==before
 print('ALBUM replay isolated PASS',flush=True)
 # Fresh browser contexts preserve original saved assignment while exercising skip and reduced.
 for less in [False,True]:
  q=b.new_page(viewport={'width':1366,'height':768});q.on('pageerror',lambda e:errors.append(str(e)))
  q.goto(url);wait(q,"!loading");q.click('#catalog');q.click('#test36');wait(q,"wa.mode==='world'&&wa.active('M01')")
  q.evaluate("v=>{wa.reduced=v;wa.snapFor('M01');hud()}",less)
  wait(q,"wa.m01Ready()");q.click('#interact');wait(q,"currentTask?.doc.bugId==='M01'")
  q.evaluate("()=>{const el=document.querySelector('#answer');el.value=currentTask.task.answers[0];el.dispatchEvent(new Event('input',{bubbles:true}))}")
  q.click('#submit');wait(q,"!wa.active('M01')")
  if not less:
   wait(q,"wa.repair?.id==='M01'");q.click('#skip')
  wait(q,"wa.bear.state==='follow'&&wa.repair===null")
  assert q.evaluate("dFor('M01').fixed&&R.free(wa.bear.x,wa.bear.y,20)&&wa.m01Visual()===null")
  print('REDUCED PASS' if less else 'SKIP PASS',flush=True);q.close()
 assert not errors,errors
 b.close()
