"""Real garden rendering and end-to-end A04/A06 regression.
python tests/garden-priority-browser.py /path/to/chromium [standalone.html]
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,time,json,base64
root=Path(__file__).resolve().parents[1]
if len(sys.argv)>2:url=Path(sys.argv[2]).resolve().as_uri()
else:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
    Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
def wait(p,e,timeout=25):
    stop=time.monotonic()+timeout
    while time.monotonic()<stop:
        if p.evaluate(e):return
        p.wait_for_timeout(60)
    raise AssertionError(e+' '+str(p.evaluate("({mode:wa.mode,repair:wa.repair,target:wa.target()?.id,player:wa.player})")))
def approach(p,id,route=False):
    if route:
        p.evaluate("(id)=>wa.navigate(id)",id)
        wait(p,f"wa.nearest().some(x=>x.id==='{id}')&&!wa.walking")
    else:p.evaluate("(id)=>{wa.snapFor(id);hud()}",id)
    p.evaluate("wa.resetSelection();hud()")
    for _ in range(10):
        if p.evaluate(f"wa.target()?.id==='{id}'"):break
        p.click('#cycleTarget')
    assert p.evaluate(f"wa.target()?.id==='{id}'")
    p.click('#interact');wait(p,f"currentTask?.doc.bugId==='{id}'")
    p.locator('canvas.scene-preview').wait_for()
def submit(p,value):
    p.fill('#answer',str(value));p.click('#submit')
def fix(p,id,wrong=True,skip=False):
    if wrong:
        submit(p,'0');wait(p,f"dFor('{id}').attempts.length===1&&!pending&&!busy")
        assert p.evaluate(f"wa.active('{id}')&&!wa.repair")
    submit(p,p.evaluate("currentTask.task.answers[0]"))
    wait(p,f"!wa.active('{id}')&&dFor('{id}').fixed")
    if skip:
        wait(p,f"wa.repair?.id==='{id}'");p.click('#skip')
    else:wait(p,"!wa.repair")
    assert p.evaluate(f"dFor('{id}').fixed&&dFor('{id}').attempts.length==={2 if wrong else 1}")
def card(p,id):
    return p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · '+id,exact=True))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    errors=[]
    def fresh(less=False):
        p=b.new_page(viewport={'width':390,'height':844} if less else {'width':1366,'height':768})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url);wait(p,'!loading');p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&wa.active('A04')&&wa.active('A06')")
        p.evaluate("(r)=>{Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',r);wa.poseAtStart({x:1325,y:585})}",less)
        return p
    p=fresh()
    # Real target discovery and answer verification, with measured animation.
    for id in ['A04','A06']:
        approach(p,id,True)
        p.wait_for_timeout(200)
        preview=p.locator('canvas.scene-preview')
        if len(sys.argv)>2:preview.screenshot(path='/tmp/garden-'+id+'-active.png')
        a=preview.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(200)
        assert a==preview.evaluate('(c)=>c.toDataURL()')
        submit(p,'0');wait(p,f"dFor('{id}').attempts.length===1&&!pending&&!busy")
        assert p.evaluate(f"wa.active('{id}')&&!wa.repair")
        p.evaluate("""(id)=>{window.cap=[];window.rec=true;function f(){if(!rec)return;const pose=id==='A04'?P1Scenes.waterWorldPose():P1Scenes.butterflyWorldPose();let drawn=false;const list=[];P1Scenes.add(ctx,list,(x,y,r)=>x+r>=cam.x&&x-r<=cam.x+vw/scale&&y+r>=cam.y&&y-r<=cam.y+vh/scale);drawn=list.some(o=>o.id===id+'-target');cap.push({clock:wa.clock,repair:wa.repair?.id,camY:cam.y,drawn,...pose});requestAnimationFrame(f)}requestAnimationFrame(f)}""",id)
        submit(p,p.evaluate("currentTask.task.answers[0]"));wait(p,f"wa.repair?.id==='{id}'")
        wait(p,"!wa.repair");p.wait_for_timeout(350);p.evaluate("rec=false")
        data=p.evaluate('cap');r=[x for x in data if x.get('repair')==id]
        assert len(r)>30,(id,len(r))
        if id=='A04':
            assert r[0]['f']<.1 and r[-1]['f']>.99
            assert all(all(b>=a-1e-8 for a,b in zip(x['bloom'],y['bloom'])) for x,y in zip(r,r[1:]))
            assert p.evaluate("P1Scenes.waterWorldPose().bloom.every(k=>k===1)&&wa.active('A06')")
            print('A04 stream turns, buds open:',len(r),'actual RAF frames',flush=True)
        else:
            assert any(q['drawn'] for q in r[:20]) and any(not q['drawn'] and q['y']+25<0 for q in r)
            assert any(q['drawn'] for q in r[-20:]),r[-1]
            assert min(q['y'] for q in r)<-50
            assert not p.evaluate("wa.active('A04')")
            print('A06 visible → entirely outside world → visible:',len(r),'actual RAF frames; min y',min(q['y'] for q in r),flush=True)
        assert p.evaluate(f"dFor('{id}').fixed&&dFor('{id}').attempts.length===2")
    p.reload();wait(p,"!loading&&!!assignment");p.click('#resume');wait(p,"wa.mode==='world'")
    assert p.evaluate("['A04','A06'].every(id=>dFor(id).fixed&&dFor(id).attempts.length===2&&!wa.active(id))&&!wa.repair&&P1Scenes.waterWorldPose().bloom.every(k=>k===1)&&!P1Scenes.butterflyWorldPose().bad")
    print('Save / reload both repairs PASS',flush=True)
    p.click('#album')
    for id in ['A04','A06']:
        c=card(p,id);c.get_by_role('button',name='Посмотреть статичную диагностику',exact=True).click()
        view=p.locator('canvas.scene-preview');view.wait_for();p.wait_for_timeout(250)
        if len(sys.argv)>2:view.screenshot(path='/tmp/garden-'+id+'-fixed.png')
        a=view.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(300);assert a==view.evaluate('(c)=>c.toDataURL()')
        p.get_by_role('button',name='Назад',exact=True).click()
        before=p.evaluate("JSON.stringify({d:part().docs,player:wa.player,bear:wa.bear,clock:wa.clock})")
        c.get_by_role('button',name='Повторить ремонт',exact=True).click()
        view.wait_for();p.wait_for_timeout(350);a=view.evaluate('(c)=>c.toDataURL()')
        p.wait_for_timeout(1400);mid=view.evaluate('(c)=>c.toDataURL()')
        assert a!=mid
        p.wait_for_timeout(7800 if id=='A04' else 11200)
        end=view.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(350);assert end==view.evaluate('(c)=>c.toDataURL()')
        assert before==p.evaluate("JSON.stringify({d:part().docs,player:wa.player,bear:wa.bear,clock:wa.clock})")
        p.get_by_role('button',name='Назад',exact=True).click();print(id,'static and isolated replay PASS',flush=True)
    p.close()
    # Reduced motion / reverse order / skip in normal mode.
    q=fresh(True)
    for id in ['A06','A04']:
        approach(q,id);fix(q,id,wrong=False)
        assert q.evaluate(f"!wa.active('{id}')&&!wa.repair")
    a=q.evaluate("JSON.stringify([P1Scenes.waterWorldPose(),P1Scenes.butterflyWorldPose()])");q.wait_for_timeout(350)
    assert a==q.evaluate("JSON.stringify([P1Scenes.waterWorldPose(),P1Scenes.butterflyWorldPose()])") and q.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print('Reduced motion, 390×844, reverse order PASS',flush=True);q.close()
    q=fresh()
    for id in ['A06','A04']:
        approach(q,id);fix(q,id,wrong=False,skip=True)
        assert q.evaluate("!wa.repair")
    assert q.evaluate("P1Scenes.waterWorldPose().bloom.every(k=>k===1)&&!P1Scenes.butterflyWorldPose().bad")
    print('Skip, both final poses PASS',flush=True);q.close()
    assert not errors,errors;b.close()
    print('PASS: no JavaScript errors.',flush=True)
