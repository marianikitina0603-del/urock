"""One world scheduler, frozen world in panels/visibility, live preview,
real route/attempts, framebuffer cap and updated standalone Worker.
Run: python tests/performance-scheduler-browser.py CHROME HTML
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time,json
def wait(p,expr,seconds=35):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(80)
 raise AssertionError(expr+' / '+str(p.evaluate("({mode:wa.mode,modalType,player:wa.player,repair:wa.repair})")))
def frozen(p,ms=450):
 p.wait_for_timeout(300)
 before=p.evaluate('({f:wa.stats().frames,t:wa.clock,p:wa.stats().scheduled})');assert not before['p'],before
 p.wait_for_timeout(ms)
 after=p.evaluate('({f:wa.stats().frames,t:wa.clock,p:wa.stats().scheduled})');assert before==after,(before,after)
def click(p,label):p.get_by_role('button',name=label,exact=True).click()
url=Path(sys.argv[2]).resolve().as_uri() if not sys.argv[2].startswith('http') else sys.argv[2]
with sync_playwright() as pw:
 print('Opening Chromium',flush=True)
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,reduced_motion='no-preference')
 ctx.add_init_script('''(()=>{window.startedWorkers=0;window.workerReplies=0;const Native=window.Worker;window.Worker=class extends Native{constructor(...a){super(...a);window.startedWorkers++;this.addEventListener('message',()=>window.workerReplies++)}}})()''')
 p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url,wait_until='domcontentloaded');wait(p,'!loading')
 p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',false)")
 frozen(p);assert p.evaluate('C.width===Math.floor(C.clientWidth*2)&&wa.stats().backingPixels<=5000000')
 print('TITLE frozen / normal mobile DPR preserved',flush=True)
 p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&part()?.docs.length===34")
 assert p.evaluate("wa.stats().bitmapGround===true")
 p.evaluate("wa.snapFor('P01');hud()");p.click('#interact');wait(p,"currentTask?.doc.bugId==='P01'")
 frozen(p);p.fill('#answer','0');p.click('#submit');wait(p,"dFor('P01').attempts.length===1&&!busy");assert p.evaluate("!dFor('P01').fixed")
 p.fill('#answer',p.evaluate('currentTask.task.answers[0]'));p.click('#submit');wait(p,"dFor('P01').fixed&&wa.mode==='world'&&!!wa.repair")
 p.click('#settings');wait(p,"wa.mode==='menu'");frozen(p);assert p.evaluate('wa.repair?.id==="P01"')
 p.click('#close');wait(p,"wa.mode==='world'&&wa.stats().scheduled");p.click('#skip');wait(p,'!wa.repair')
 assert p.evaluate('dFor("P01").attempts.length===2&&R.verifySnapshot(assignment)')
 print('TASK / wrong and right / pause and skip ordinary repair / persisted attempts PASS',flush=True)
 p.click('#album')
 card=p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · P01',exact=True));card.get_by_role('button',name='Повторить ремонт',exact=True).click()
 wait(p,"!!document.querySelector('canvas.scene-preview')");p.wait_for_timeout(300)
 a=p.locator('canvas.scene-preview').evaluate('c=>c.toDataURL()');frozen(p,800);z=p.locator('canvas.scene-preview').evaluate('c=>c.toDataURL()');assert a!=z
 click(p,'Назад');p.click('#close');wait(p,"wa.mode==='world'&&wa.stats().scheduled")
 print('ALBUM preview animates while world frame count and clock stay frozen PASS',flush=True)
 # Exercise the actual visibilitychange handler with isolated synthetic
 # hidden state. Not a real mobile OS backgrounding test.
 p.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))")
 before=p.evaluate('({f:wa.stats().frames,t:wa.clock})');p.wait_for_timeout(600);assert p.evaluate('({f:wa.stats().frames,t:wa.clock})')==before and not p.evaluate('wa.stats().scheduled')
 p.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
 wait(p,'wa.stats().scheduled&&wa.clock>'+str(before['t']))
 for _ in range(10):
  p.click('#settings');wait(p,"wa.mode==='menu'");frozen(p,180)
  p.click('#close');wait(p,"wa.mode==='world'&&wa.stats().scheduled")
 print('SYNTHETIC hidden handler / ten actual menu cycles PASS',flush=True)
 # Import a >512KiB bank through real file input. The standalone worker
 # must embed the exact updated model version (and HTTP worker same model).
 p.click('#home');p.click('#teacher')
 tasks=[dict(id='long'+str(i),type='number',prompt='Условие '+str(i)+' '+('текст '*650),answers=['2'],options=[],hints=[],images=[]) for i in range(100)]
 bank=dict(schemaVersion=1,title='Worker profile test',tasks=tasks,settings=dict(count=100,shuffle=False,frequency='normal'))
 data=json.dumps(bank,ensure_ascii=False).encode();assert len(data)>512*1024
 p.locator('#bankFile').set_input_files(dict(name='large.json',mimeType='application/json',buffer=data))
 wait(p,"document.querySelector('#modalTitle').textContent==='Предпросмотр импорта'")
 assert p.evaluate('startedWorkers===1&&workerReplies===1')
 assert 'Принято 100' in p.locator('#panelBody').inner_text()
 print('WORKER actual message for 100-task bank / 0 JS errors PASS',flush=True);assert not errors,errors
 b.close()
