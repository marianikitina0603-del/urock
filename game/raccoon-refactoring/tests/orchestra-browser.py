"""T02: real answer, six-second active rhythm, cue, skip, reduced, replay."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,time,json,statistics
root=Path(__file__).resolve().parents[1]
if len(sys.argv)>2:url=Path(sys.argv[2]).resolve().as_uri()
else:
    s=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
    Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}/'
def wait(p,e,timeout=25):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        if p.evaluate(e):return
        p.wait_for_timeout(75)
    raise AssertionError(e+' '+str(p.evaluate("({mode:wa.mode,repair:wa.repair,target:wa.target()?.id,pose:TheatreScenes.orchestraWorldPose(),cue:TheatreScenes.cue&&{t:TheatreScenes.cue.currentTime,paused:TheatreScenes.cue.paused}})")))
def submit(p,v):
    p.fill('#answer',str(v));p.click('#submit')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    errors=[]
    def fresh(variant='sound',route=False):
        p=b.new_page(viewport={'width':390,'height':844} if variant=='reduced' else {'width':1366,'height':768})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url);wait(p,'!loading');p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&wa.active('T02')")
        p.evaluate("Prefs.set('music',false);Prefs.set('effects',true);Prefs.set('effectsVolume',70);Prefs.set('reduced',false)")
        if route:
            p.evaluate("wa.poseAtStart({x:3450,y:540});wa.navigate('T02')")
            wait(p,"wa.nearest().some(x=>x.id==='T02')&&!wa.walking")
        else:p.evaluate("wa.poseAtStart(R.anchors.T02);wa.snapFor('T02');hud()")
        p.evaluate("wa.resetSelection();hud()")
        for _ in range(12):
            if p.evaluate("wa.target()?.id==='T02'"):break
            p.click('#cycleTarget')
        assert p.evaluate("wa.target()?.id==='T02'")
        if variant=='reduced':p.evaluate("Prefs.set('reduced',true)")
        elif variant=='muted':p.evaluate("Prefs.set('effects',false)")
        elif variant=='zero':p.evaluate("Prefs.set('effectsVolume',0)")
        return p
    def open_bug(p):
        p.click('#interact');wait(p,"currentTask?.doc.bugId==='T02'")
        p.locator('canvas.scene-preview').wait_for()
    def capture(p):
        p.evaluate("""()=>{window.cap=[];window.rec=true;function f(){if(!rec)return;let a=TheatreScenes.cue;cap.push({clock:wa.clock,repair:wa.repair?.id,start:wa.repair?.start,...TheatreScenes.orchestraWorldPose(),audio:a?{t:a.currentTime,paused:a.paused,ready:a.readyState,ended:a.ended,v:a.volume}:null});requestAnimationFrame(f)}requestAnimationFrame(f)}""")
    p=fresh(route=True)
    assert p.evaluate("OrchestraRig.rigs.length===3&&OrchestraRig.rigs.every(r=>r.frames.length===48&&new Set(r.frames.map(c=>c.toDataURL())).size>=24)")
    capture(p);p.wait_for_timeout(6200);p.evaluate("rec=false")
    data=p.evaluate('cap');assert len(data)>100
    assert any(max(z['phases'])-min(z['phases'])>.3 for z in data)
    assert all(z['mode']=='active' and not z['audio'] for z in data)
    intervals=[(y['clock']-x['clock'])*1000 for x,y in zip(data,data[1:])]; print('ACTIVE',len(data),'frames, p95',round(sorted(intervals)[int(len(intervals)*.95)],2),flush=True)
    open_bug(p);submit(p,'0');wait(p,"dFor('T02').attempts.length===1&&!pending&&!busy")
    assert p.evaluate("wa.active('T02')&&!wa.repair&&!TheatreScenes.cue")
    capture(p);submit(p,p.evaluate("currentTask.task.answers[0]"))
    wait(p,"wa.repair?.id==='T02'&&!wa.active('T02')")
    wait(p,"!!TheatreScenes.cue&&!TheatreScenes.cue.paused&&TheatreScenes.cue.currentTime>.3")
    wait(p,"!wa.repair")
    wait(p,"TheatreScenes.cue.ended")
    p.evaluate("rec=false");data=p.evaluate('cap')
    repair=[x for x in data if x.get('repair')=='T02']
    assert len(repair)>100
    aligned=[x for x in repair if x['clock']-x['start']>=1.8]
    assert aligned and all(max(x['phases'])-min(x['phases'])<1e-8 for x in aligned)
    assert all(not x['audio'] for x in repair if x['clock']-x['start']<1.799)
    heard=[x['audio'] for x in data if x['audio'] and x['audio']['t']>.1]
    assert heard and max(x['t'] for x in heard)>4 and all(abs(x['v']-.7)<.001 for x in heard)
    print('REPAIR',len(repair),'frames,',len(aligned),'aligned frames; actual media advanced to',round(max(x['t'] for x in heard),2),'sec; ended',flush=True)
    assert p.evaluate("dFor('T02').fixed&&dFor('T02').attempts.length===2")
    p.reload();wait(p,"!loading&&!!assignment");p.click('#resume');wait(p,"wa.mode==='world'")
    assert p.evaluate("dFor('T02').fixed&&dFor('T02').attempts.length===2&&!wa.repair&&!TheatreScenes.cue&&TheatreScenes.orchestraWorldPose().mode==='fixed'")
    p.click('#album');card=p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · T02',exact=True))
    card.get_by_role('button',name='Посмотреть статичную диагностику',exact=True).click()
    canvas=p.locator('canvas.scene-preview');canvas.wait_for();p.wait_for_timeout(200)
    pic=canvas.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(350);assert pic==canvas.evaluate('(c)=>c.toDataURL()')
    p.get_by_role('button',name='Назад',exact=True).click()
    snap=p.evaluate("JSON.stringify({d:dFor('T02'),player:wa.player,bear:wa.bear,clock:wa.clock})")
    card.get_by_role('button',name='Повторить ремонт',exact=True).click()
    p.wait_for_timeout(1000);pic=canvas.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(1000)
    assert pic!=canvas.evaluate('(c)=>c.toDataURL()') and p.evaluate('!TheatreScenes.cue')
    wait(p,"!!TheatreScenes.cue&&TheatreScenes.cue.currentTime>.2",20)
    p.get_by_role('button',name='Назад',exact=True).click()
    assert p.evaluate('TheatreScenes.cue.paused&&TheatreScenes.cue.currentTime===0')
    assert snap==p.evaluate("JSON.stringify({d:dFor('T02'),player:wa.player,bear:wa.bear,clock:wa.clock})")
    print('RELOAD, STATIC, ISOLATED REPLAY AND STOP PASS',flush=True);p.close()
    for variant in ['skip','skip-playing','muted','zero','reduced']:
        q=fresh(variant)
        if variant=='reduced':
            state=q.evaluate("JSON.stringify(TheatreScenes.orchestraWorldPose())");q.wait_for_timeout(300)
            assert state==q.evaluate("JSON.stringify(TheatreScenes.orchestraWorldPose())")
            assert q.evaluate("TheatreScenes.orchestraWorldPose().marks.join()==='2,3,4'")
        open_bug(q);submit(q,q.evaluate('currentTask.task.answers[0]'));wait(q,"!wa.active('T02')")
        if variant in ('skip','skip-playing'):
            if variant=='skip-playing':wait(q,"!!TheatreScenes.cue&&TheatreScenes.cue.currentTime>.15")
            else:wait(q,"wa.repair?.id==='T02'");assert q.evaluate("!TheatreScenes.cue")
            q.click('#skip')
        elif variant in ('muted','zero'):wait(q,"!wa.repair")
        wait(q,"!wa.repair")
        assert q.evaluate("dFor('T02').fixed&&TheatreScenes.orchestraWorldPose().marks.join()==='6,6,6'&&(!TheatreScenes.cue||TheatreScenes.cue.paused)")
        q.wait_for_timeout(300);assert q.evaluate("!TheatreScenes.cue||TheatreScenes.cue.paused")
        print(variant.upper(),'PASS',flush=True);q.close()
    assert not errors,errors;b.close()
    print('PASS: no JavaScript errors.',flush=True)
