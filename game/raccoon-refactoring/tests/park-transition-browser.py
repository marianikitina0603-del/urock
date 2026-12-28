"""Measure P01/P03 transition samples from actual world draw calls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time
def wait(p,e,timeout=20):
    stop=time.monotonic()+timeout
    while time.monotonic()<stop:
        if p.evaluate(e):return
        p.wait_for_timeout(60)
    raise AssertionError(e)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    p=b.new_page(viewport={'width':1366,'height':768})
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(Path(sys.argv[2]).resolve().as_uri());wait(p,'!loading')
    p.click('#test36');wait(p,"wa.mode==='world'")
    p.evaluate("""()=>{Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',false);
      window.samples={P01:[],P03:[]};let oldDuck=ParkMotion.duck,oldSwap=drawTextureSwap;
      ParkMotion.duck=(...args)=>{const pose=oldDuck(...args);if(wa.mode==='world'&&wa.repair?.id==='P01')samples.P01.push(pose.delay);return pose};
      drawTextureSwap=(g,alpha,less)=>{if(wa.mode==='world'&&wa.repair?.id==='P03')samples.P03.push(alpha);return oldSwap(g,alpha,less)}
    }""")
    for id in ['P03','P01','P05']:
        p.evaluate("(id)=>{wa.snapFor(id);wa.resetSelection();hud()}",id)
        for _ in range(10):
            if p.evaluate(f"wa.target()?.id==='{id}'"):break
            p.click('#cycleTarget')
        p.click('#interact');wait(p,f"currentTask?.doc.bugId==='{id}'")
        p.fill('#answer',str(p.evaluate('currentTask.task.answers[0]')));p.click('#submit');wait(p,f"wa.repair?.id==='{id}'")
        if id=='P05':p.click('#skip')
        wait(p,'!wa.repair')
        if id in ['P03','P01']:
            vals=p.evaluate(f"samples.{id}")
            assert len(vals)>30 and vals[0]>.98 and vals[-1]<.02
            assert all(y<=x+1e-8 for x,y in zip(vals,vals[1:]))
            print(id,len(vals),'actual rendered transition samples; first',round(vals[0],3),'last',round(vals[-1],3),flush=True)
        if id=='P03':assert p.evaluate("wa.active('P01')&&!wa.active('P03')")
        if id=='P01':assert p.evaluate("!wa.active('P03')&&!wa.active('P01')")
    assert p.evaluate("P1Scenes.tileWorldPose().velocity===0&&!wa.active('P05')")
    assert not errors,errors;b.close()
    print('PASS: full P03 and P01 transitions, P05 skip, no errors',flush=True)
