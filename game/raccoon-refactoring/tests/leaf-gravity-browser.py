"""A01 end-to-end: real navigation, answer commit, crown/ground, reload, replay."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,time,json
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
    raise AssertionError(expr+' / '+str(p.evaluate("({mode:wa.mode,repair:wa.repair,target:wa.target()?.id,pose:wa.leafWorldPose(),player:wa.player,bear:wa.bear})")))
def submit(p,value):
    p.evaluate("v=>{const el=document.querySelector('#answer');el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(value))
    p.click('#submit')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    errors=[]
    def fresh():
        p=b.new_page(viewport={'width':1366,'height':768})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url);wait(p,'!loading');p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&wa.active('A01')")
        p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',false)")
        return p
    def open_bug(p,route=False):
        if route:
            p.evaluate("wa.poseAtStart({x:1150,y:480});wa.navigate('A01')")
            wait(p,"wa.nearest().some(x=>x.id==='A01')&&!wa.walking")
        else:p.evaluate("wa.poseAtStart({x:1190,y:725});wa.snapFor('A01');hud()")
        p.evaluate("wa.resetSelection();hud()")
        for _ in range(10):
            if p.evaluate("wa.target()?.id==='A01'"):break
            p.click('#cycleTarget')
        assert p.evaluate("wa.target()?.id==='A01'")
        p.click('#interact');wait(p,"currentTask?.doc.bugId==='A01'")
    def capture(p):
        p.evaluate("""()=>{window.cap=[];window.rec=true;function f(){if(!rec)return;cap.push({clock:wa.clock,...wa.leafWorldPose(),player:{...wa.player},bear:{...wa.bear},repair:wa.repair?.id});requestAnimationFrame(f)}requestAnimationFrame(f)}""")
    def finish(p):
        wait(p,"!wa.repair");p.evaluate('rec=false');return p.evaluate('cap')
    p=fresh();open_bug(p,True)
    p.locator('canvas.scene-preview').wait_for()
    submit(p,'0');wait(p,"dFor('A01').attempts.length===1&&!pending&&!busy")
    assert p.evaluate("wa.active('A01')&&!wa.repair")
    capture(p);submit(p,p.evaluate("currentTask.task.answers[0]"))
    wait(p,"wa.repair?.id==='A01'&&!wa.active('A01')")
    wait(p,"wa.leafWorldPose().special?.contact===true",timeout=8)
    # Capture actual rendered crop (world coordinates within live canvas).
    shot=p.evaluate("""()=>{const c=canvas(420,270),g=c.getContext('2d');const x=(wa.player.x-135-cam.x)*scale*renderDpr,y=(wa.player.y-170-cam.y)*scale*renderDpr;g.drawImage(C,x,y,310*scale*renderDpr,200*scale*renderDpr,0,0,420,270);return c.toDataURL()}""")
    import base64
    Path('/tmp/a01-head.png').write_bytes(base64.b64decode(shot.split(',')[1]))
    data=finish(p)
    contact=[f for f in data if f['special'] and f['special']['contact']]
    count=sum(bool(f['special'] and f['special']['contact']) and (i==0 or not data[i-1]['special'] or not data[i-1]['special']['contact']) for i,f in enumerate(data))
    assert count==1 and contact
    for f in contact:assert abs(f['special']['x']-(f['player']['x']+f['player']['dir']*113*(-.63+.964*205/400)))<.01
    print('HEAD',len(data),'frames',count,'contact',len(contact),'contact frames',flush=True)
    assert p.evaluate("dFor('A01').fixed&&dFor('A01').attempts.length===2")
    p.reload();wait(p,"!loading&&!!assignment");p.click('#resume');wait(p,"wa.mode==='world'")
    assert p.evaluate("dFor('A01').fixed&&dFor('A01').attempts.length===2&&!wa.repair&&!wa.leafWorldPose().special&&wa.leafWorldPose().branch==='down'")
    p.click('#album')
    card=p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · A01',exact=True))
    card.get_by_role('button',name='Посмотреть статичную диагностику',exact=True).click()
    p.locator('canvas.scene-preview').wait_for();p.get_by_role('button',name='Назад',exact=True).click()
    snapshot=p.evaluate("JSON.stringify({d:dFor('A01'),player:wa.player,bear:wa.bear,clock:wa.clock})")
    card.get_by_role('button',name='Повторить ремонт',exact=True).click()
    canvas=p.locator('canvas.finale-preview');canvas.wait_for();p.wait_for_timeout(200)
    a=canvas.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(1900);assert a!=canvas.evaluate('(c)=>c.toDataURL()')
    p.wait_for_timeout(4300);assert p.evaluate("JSON.stringify({d:dFor('A01'),player:wa.player,bear:wa.bear,clock:wa.clock})")==snapshot
    print('RELOAD & ISOLATED REPLAY PASS',flush=True);p.close()
    for variant in ['move','skip','reduced']:
        q=fresh();open_bug(q)
        if variant=='reduced':q.evaluate("Prefs.set('reduced',true)")
        capture(q);submit(q,q.evaluate("currentTask.task.answers[0]"));wait(q,"!wa.active('A01')")
        if variant=='move':
            wait(q,"wa.repair?.id==='A01'")
            q.keyboard.down('ArrowLeft');q.wait_for_timeout(450);q.keyboard.up('ArrowLeft')
            wait(q,"wa.leafWorldPose().branch==='ground'")
            d=finish(q);special=[f['special'] for f in d if f['special']]
            assert special and not any(f['contact'] for f in special) and any(f['rest'] for f in special)
            assert all(q.evaluate("p=>R.free(p.x,p.y,12)",f) for f in special if f['rest'])
            print('GROUND',len(d),'frames; no crown contact; free landing',flush=True)
        elif variant=='skip':
            wait(q,"wa.repair?.id==='A01'");q.click('#skip');finish(q);assert q.evaluate("!wa.leafWorldPose().special")
            print('SKIP PASS',flush=True)
        else:
            wait(q,"!wa.repair");q.evaluate('rec=false');assert q.evaluate("wa.leafWorldPose().branch==='static'&&!wa.leafWorldPose().special")
            print('REDUCED PASS',flush=True)
        assert q.evaluate("dFor('A01').fixed");q.close()
    assert not errors,errors
    b.close();print('PASS: no JavaScript errors.',flush=True)
