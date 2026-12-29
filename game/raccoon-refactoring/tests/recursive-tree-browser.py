"""A02 end-to-end: actual world frames, answer, reload, old recipe and replay."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,time,base64,json
if len(sys.argv)>2:
    url=Path(sys.argv[2]).resolve().as_uri()
else:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1])))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
def wait(p, expr,timeout=30):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        if p.evaluate(expr):return
        p.wait_for_timeout(50)
    raise AssertionError(expr+' / '+str(p.evaluate("({mode:wa.mode,repair:wa.repair,target:wa.target()?.id,pose:P1Scenes.treeWorldPose(),player:wa.player,bear:wa.bear})")))
def submit(p,value):
    p.evaluate("v=>{const el=document.querySelector('#answer');el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(value))
    p.click('#submit')
def photo(p,name):
    shot=p.evaluate("""()=>{const c=canvas(430,300);c.getContext('2d').drawImage(C,(1100-cam.x)*scale*renderDpr,(0-cam.y)*scale*renderDpr,430*scale*renderDpr,300*scale*renderDpr,0,0,430,300);return c.toDataURL()}""")
    Path('/tmp/a02-'+name+'.png').write_bytes(base64.b64decode(shot.split(',')[1]))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    errors=[]
    def fresh(viewport=None):
        p=b.new_page(viewport=viewport or {'width':1366,'height':768})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url);wait(p,'!loading');p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&wa.active('A02')")
        p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',false)")
        return p
    def approach(p,route=False):
        if route:
            p.evaluate("wa.poseAtStart({x:1150,y:480});wa.navigate('A02')")
            wait(p,"wa.nearest().some(x=>x.id==='A02')&&!wa.walking")
        else:p.evaluate("wa.poseAtStart(R.anchors.A02);wa.snapFor('A02');hud()")
        p.evaluate("wa.resetSelection();hud()")
        for _ in range(10):
            if p.evaluate("wa.target()?.id==='A02'"):break
            p.click('#cycleTarget')
        assert p.evaluate("wa.target()?.id==='A02'")
    def open_bug(p):
        p.click('#interact');wait(p,"currentTask?.doc.bugId==='A02'")
        p.locator('canvas.scene-preview').wait_for()
    def capture(p):
        p.evaluate("""()=>{window.cap=[];window.rec=true;function f(){if(!rec)return;cap.push({clock:wa.clock,...P1Scenes.treeWorldPose(),repair:wa.repair?.id});requestAnimationFrame(f)}requestAnimationFrame(f)}""")
    def finish(p):
        wait(p,"!wa.repair");p.evaluate('rec=false');return p.evaluate('cap')
    p=fresh();approach(p,True)
    # Both plateaus are sampled from actual gameplay, not the static panel.
    for phase,count,name in [(1.4,4,'level1'),(3.2,8,'level2')]:
        wait(p,f"Math.abs(P1Scenes.treeWorldPose().phase-{phase})<.12")
        assert p.evaluate("P1Scenes.treeWorldPose().trees.filter(t=>t.alpha>.99).length")==count
        assert p.evaluate("""()=>{const tr=R.gardenObjects.find(o=>o.id==='garden-tree-1');return P1Scenes.treeWorldPose().trees.filter(t=>t.alpha>.01).every(t=>tr.y+t.y-t.w*RecursiveTree.ASPECT>=8&&tr.x+t.x-t.w/2>=cam.x&&tr.x+t.x+t.w/2<=cam.x+vw/scale)}""")
        photo(p,name)
    print('WORLD: 4 -> 8 distinct copies; whole trees inside world and camera',flush=True)
    open_bug(p);submit(p,'0');wait(p,"dFor('A02').attempts.length===1&&!pending&&!busy")
    assert p.evaluate("wa.active('A02')&&!wa.repair")
    capture(p);submit(p,p.evaluate("currentTask.task.answers[0]"))
    wait(p,"wa.repair?.id==='A02'&&!wa.active('A02')")
    data=finish(p)
    repair=[x for x in data if x['mode']=='repair'];assert len(repair)>30
    assert any(any(f['alpha']>.2 for f in x['fruit']) for x in repair)
    assert all(len([t for t in x['trees'] if t['alpha']>.005])<=8 for x in repair)
    assert p.evaluate("P1Scenes.treeWorldPose().mode==='fixed'&&P1Scenes.treeWorldPose().trees.length===0&&P1Scenes.treeWorldPose().fruit.length===8")
    photo(p,'fixed');print('REPAIR',len(repair),'frames; one original tree and 8 fruit',flush=True)
    assert p.evaluate("dFor('A02').fixed&&dFor('A02').attempts.length===2")
    p.reload();wait(p,"!loading&&!!assignment");p.click('#resume');wait(p,"wa.mode==='world'")
    assert p.evaluate("dFor('A02').fixed&&dFor('A02').attempts.length===2&&!wa.repair&&P1Scenes.treeWorldPose().mode==='fixed'")
    # Persist a literal v0.5.8 recipe, just as a previous repaired save
    # would contain. Only A02's old exact parameters are accepted.
    p.evaluate("""async()=>await mutate(a=>{let d=a.parts[0].docs.find(x=>x.bugId==='A02');d.recipe.params={districtId:'A',anchorId:'A02-anchor',target:{x:1355,y:120},approach:{x:1350,y:175}}})""")
    p.reload();wait(p,"!loading&&!!assignment");p.click('#resume');wait(p,"wa.mode==='world'")
    assert p.evaluate("dFor('A02').fixed&&dFor('A02').attempts.length===2&&dFor('A02').recipe.params.target.x===1355&&P1Scenes.treeWorldPose().mode==='fixed'")
    print('RELOAD & LEGACY v0.5.8 RECIPE PASS',flush=True)
    p.click('#album')
    card=p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · A02',exact=True))
    card.get_by_role('button',name='Посмотреть статичную диагностику',exact=True).click()
    canvas=p.locator('canvas.scene-preview');canvas.wait_for();p.wait_for_timeout(150)
    img=canvas.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(250)
    assert img==canvas.evaluate('(c)=>c.toDataURL()')
    p.get_by_role('button',name='Назад',exact=True).click()
    snap=p.evaluate("JSON.stringify({d:dFor('A02'),player:wa.player,bear:wa.bear,clock:wa.clock})")
    card.get_by_role('button',name='Повторить ремонт',exact=True).click();canvas=p.locator('canvas.scene-preview');canvas.wait_for()
    p.wait_for_timeout(1500);one=canvas.evaluate('(c)=>c.toDataURL()')
    p.wait_for_timeout(1800);two=canvas.evaluate('(c)=>c.toDataURL()');assert one!=two
    p.wait_for_timeout(3500);p.wait_for_timeout(200)
    final=canvas.evaluate('(c)=>c.toDataURL()');assert final!=two
    p.wait_for_timeout(400);assert final==canvas.evaluate('(c)=>c.toDataURL()')
    assert p.evaluate("JSON.stringify({d:dFor('A02'),player:wa.player,bear:wa.bear,clock:wa.clock})")==snap
    print('STATIC & ISOLATED REPLAY PASS',flush=True);p.close()
    for variant in ['skip','reduced']:
        q=fresh({'width':390,'height':844} if variant=='reduced' else None);approach(q)
        if variant=='reduced':
            q.evaluate("Prefs.set('reduced',true)")
            pose=q.evaluate("JSON.stringify(P1Scenes.treeWorldPose())")
            q.wait_for_timeout(300)
            assert pose==q.evaluate("JSON.stringify(P1Scenes.treeWorldPose())")
            assert q.evaluate("P1Scenes.treeWorldPose().trees.filter(t=>t.alpha===1).length===8")
        open_bug(q);submit(q,q.evaluate("currentTask.task.answers[0]"));wait(q,"!wa.active('A02')")
        if variant=='skip':
            wait(q,"wa.repair?.id==='A02'");q.click('#skip')
        wait(q,"!wa.repair")
        assert q.evaluate("dFor('A02').fixed&&P1Scenes.treeWorldPose().mode==='fixed'&&P1Scenes.treeWorldPose().fruit.length===8")
        print(variant.upper(),'PASS',flush=True);q.close()
    assert not errors,errors
    b.close();print('PASS: no JavaScript errors.',flush=True)
