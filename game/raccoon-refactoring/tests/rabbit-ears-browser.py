"""Chromium P07: actual answer flow, one foreground contact, replay & recovery.
Run: python tests/rabbit-ears-browser.py /path/to/chromium [standalone.html]
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,time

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
        p.wait_for_timeout(60)
    raise AssertionError(expr+' / '+str(p.evaluate("({mode:wa.mode,repair:wa.repair,target:wa.target()?.id,pose:wa.rabbitWorldPose(),player:wa.player})")))

def submit(p,value):
    p.evaluate("v=>{const el=document.querySelector('#answer');el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(value))
    p.click('#submit')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    errors=[]
    def fresh():
        p=b.new_page(viewport={'width':1366,'height':768})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url);wait(p,'!loading');p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&wa.active('P07')")
        p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',false)")
        return p
    p=fresh()
    # Check cached pixels at the crown/roots against source. The logical
    # fixture does not replace the real route below.
    check=p.evaluate("""()=>{
     let pixels=0,miss=0,frames=0;
     for(let i=0;i<rabbitArt.length;i++){
      const a=rabbitArt[i],base=a.base.getContext('2d').getImageData(0,0,272,362).data;
      for(const [n,c] of a.frames){
       frames++;const d=c.getContext('2d').getImageData(0,0,272,a.top).data;
       for(let x=0;x<272;x++)for(let y=Math.ceil(RabbitEars.crown(i,x*2)/2);y<Math.min(a.top,Math.ceil(RabbitEars.crown(i,x*2)/2)+6);y++){
        const at=(y*272+x)*4;if(base[at+3]<230)continue;
        pixels++;if(base[at+3]!==d[at+3])miss++;
       }
      }
     }return {frames,pixels,miss}
    }""")
    assert check['pixels']>10000 and check['miss']==0,check
    print('CROWN',check,flush=True)
    p.evaluate("wa.navigate('P07')")
    wait(p,"wa.nearest().some(x=>x.id==='P07')&&!wa.walking")
    p.evaluate("wa.resetSelection();hud()")
    for i in range(10):
        if p.evaluate("wa.target()?.id==='P07'"):break
        p.click('#cycleTarget')
    assert p.evaluate("wa.target()?.id==='P07'")
    wait(p,"wa.rabbitWorldPose().phase>=2.60&&wa.rabbitWorldPose().phase<=3.0")
    p.click('#interact');wait(p,"currentTask?.doc.bugId==='P07'")
    p.locator('canvas.scene-preview').wait_for()
    submit(p,'0');wait(p,"dFor('P07').attempts.length===1&&!pending&&!busy")
    assert p.evaluate("wa.active('P07')&&!wa.repair")
    submit(p,p.evaluate("currentTask.task.answers[0]"))
    wait(p,"!wa.active('P07')&&wa.repair?.id==='P07'")
    p.evaluate("""()=>{window.cap=[];window.rec=true;function f(){if(!rec)return;let m=wa.rabbitWorldPose();cap.push({clock:wa.clock,...m,repair:wa.repair?.id});requestAnimationFrame(f)}requestAnimationFrame(f)}""")
    wait(p,"wa.repair===null");p.evaluate('rec=false')
    data=p.evaluate('cap')
    count=sum(f['contact'] and (i==0 or not data[i-1]['contact']) for i,f in enumerate(data))
    assert count==1 and any(f['gesture']=='clap' for f in data),data
    assert all(f['height']==0 and f['pose']==0 and f['artFrom']==f['artTo']==2 for f in data if f['contact'])
    print('REPAIR',len(data),'frames, contacts:',count,'gestures:',sorted(set(f['gesture'] for f in data)),flush=True)
    assert p.evaluate("dFor('P07').fixed&&dFor('P07').attempts.length===2")
    p.reload();wait(p,"!loading&&!!assignment");p.click('#resume');wait(p,"wa.mode==='world'")
    assert p.evaluate("dFor('P07').fixed&&dFor('P07').attempts.length===2&&!wa.repair&&!wa.rabbitWorldPose().contact")
    p.click('#album')
    card=p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · P07',exact=True))
    card.get_by_role('button',name='Посмотреть статичную диагностику',exact=True).click()
    p.locator('canvas.scene-preview').wait_for();p.get_by_role('button',name='Назад',exact=True).click()
    snapshot=p.evaluate("JSON.stringify({d:dFor('P07'),player:wa.player,bear:wa.bear,clock:wa.clock})")
    card.get_by_role('button',name='Повторить ремонт',exact=True).click()
    canvas=p.locator('canvas.finale-preview');canvas.wait_for();p.wait_for_timeout(200)
    a=canvas.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(1900)
    assert a!=canvas.evaluate('(c)=>c.toDataURL()')
    p.wait_for_timeout(6000)
    assert p.evaluate("JSON.stringify({d:dFor('P07'),player:wa.player,bear:wa.bear,clock:wa.clock})")==snapshot
    print('RELOAD & ISOLATED REPLAY PASS',flush=True)
    p.close()
    for less in [False,True]:
        q=fresh();q.evaluate("v=>{Prefs.set('reduced',v);wa.snapFor('P07');hud()}",less)
        if q.evaluate("wa.target()?.id!=='P07'"):q.click('#cycleTarget')
        q.click('#interact');wait(q,"currentTask?.doc.bugId==='P07'")
        submit(q,q.evaluate("currentTask.task.answers[0]"));wait(q,"!wa.active('P07')")
        if not less:
            wait(q,"wa.repair?.id==='P07'");q.click('#skip')
        wait(q,"wa.repair===null");assert q.evaluate("dFor('P07').fixed&&!wa.rabbitWorldPose().contact")
        if less:assert q.evaluate("wa.rabbitWorldPose().gesture==='static'&&wa.rabbitWorldPose().flex===0")
        print('REDUCED PASS' if less else 'SKIP PASS',flush=True);q.close()
    assert not errors,errors
    b.close()
    print('PASS: no JavaScript errors.',flush=True)
