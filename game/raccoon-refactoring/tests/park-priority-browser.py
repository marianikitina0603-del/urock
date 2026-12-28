"""Real renders and end-to-end P01/P03/P05 regression.
python tests/park-priority-browser.py /path/to/chromium [standalone.html]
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
    def fresh(reduced=False):
        p=b.new_page(viewport={'width':390,'height':844} if reduced else {'width':1366,'height':768})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url);wait(p,'!loading');p.click('#test36');wait(p,"wa.mode==='world'&&wa.active('P01')&&wa.active('P03')&&wa.active('P05')")
        p.evaluate("(r)=>{Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',r);wa.poseAtStart({x:330,y:470})}",reduced)
        return p
    p=fresh()
    # Pixel sets of four independently composited combinations at six phases,
    # including reduced motion. Check the real render path, not only model flags.
    results=p.evaluate("""()=>{const out=[];for(let less of [false,true])for(const t of [0,.5,1.5,2.4,3.8,5.1]){
      const c=canvas(780,420),g=c.getContext('2d',{willReadFrequently:true}),states=[];
      for(let [bad,swapped] of [[false,false],[true,false],[false,true],[true,true]]){g.drawImage(scene,0,0,780,420,0,0,780,420);drawPond(g,{bad,swapped,fix:bad?0:1,less,time:t});states.push(g.getImageData(0,0,780,420).data)}
      let duck=0,swap=0,overlap=0,wrong=0;const [ff,af,fa,aa]=states;
      for(let i=0;i<ff.length;i+=4){const same=(a,b)=>a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2]&&a[i+3]===b[i+3],d=!same(ff,af),s=!same(ff,fa);if(d)duck++;if(s)swap++;if(d&&s)overlap++;if(!same(aa,d?af:s?fa:ff))wrong++}
      out.push({less,t,duck,swap,overlap,wrong})
    }return out}""")
    assert all(r['duck']>200 and r['swap']>10000 and r['overlap']==0 and r['wrong']==0 for r in results),results
    print('P01/P03',len(results),'four-combination pixel checks; duck min',min(r['duck'] for r in results),'swap min',min(r['swap'] for r in results),'overlap 0',flush=True)
    pixels=p.evaluate("""()=>{const c=canvas(800,650),g=c.getContext('2d',{willReadFrequently:true}),old=clock;
      const frame=t=>{clock=t;g.drawImage(scene,0,0,800,650,0,0,800,650);P1Scenes.ground(g,(x,y)=>x===500&&y===474);return g.getImageData(320,400,360,145).data};
      const a=frame(.21),b=frame(4.21),c1=frame(3.99),c2=frame(4.01),d=frame(2);
      clock=old;const delta=(a,b)=>{let n=0,mae=0;for(let i=0;i<a.length;i+=4){if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;mae+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])}return {pixels:n,mae:mae/(a.length*.75)}};
      return {exact:delta(a,b),seam:delta(c1,c2),half:delta(c1,d)}}""")
    assert pixels['exact']['pixels']==0 and pixels['seam']['mae']<pixels['half']['mae']*.5,pixels
    print('P05 real texture render: exact 4 s repeat;',pixels,flush=True)
    # P01 first, P03 still active; full UI repair.
    approach(p,'P01',True);fix(p,'P01');assert p.evaluate("wa.active('P03')&&wa.active('P05')")
    # P03 then skip: never resets P01.
    approach(p,'P03',True);fix(p,'P03',skip=True);assert p.evaluate("!wa.active('P01')&&wa.active('P05')")
    # P05: inspect actual frame-derived phase and speed through end of repair.
    approach(p,'P05',True);submit(p,'0');wait(p,"dFor('P05').attempts.length===1&&!pending&&!busy")
    p.evaluate("""()=>{window.cap=[];window.rec=true;function f(){if(!rec)return;cap.push({clock:wa.clock,repair:wa.repair?.id,...P1Scenes.tileWorldPose()});requestAnimationFrame(f)}requestAnimationFrame(f)}""")
    submit(p,p.evaluate("currentTask.task.answers[0]"));wait(p,"wa.repair?.id==='P05'");wait(p,"!wa.repair");p.wait_for_timeout(220);p.evaluate("rec=false")
    data=p.evaluate('cap');r=[x for x in data if x.get('repair')=='P05']
    assert len(r)>35 and r[0]['velocity']>45 and r[-1]['velocity']<1.5 and all(y['velocity']<=x['velocity']+1e-8 for x,y in zip(r,r[1:])),r
    stable=[x for x in data if x['clock']>r[-1]['clock'] and not x.get('repair')]
    assert stable and all(x['velocity']==0 and x['offset']==stable[0]['offset'] for x in stable)
    assert p.evaluate("dFor('P05').fixed&&dFor('P05').attempts.length===2")
    print('P05 actual braking',len(r),'frames; stationary fixed texture',flush=True)
    p.reload();wait(p,"!loading&&!!assignment");p.click('#resume');wait(p,"wa.mode==='world'")
    assert p.evaluate("['P01','P03','P05'].every(id=>dFor(id).fixed&&dFor(id).attempts.length===2&&!wa.active(id))&&!wa.repair&&P1Scenes.tileWorldPose().velocity===0")
    p.click('#album')
    for id in ['P01','P03','P05']:
        c=card(p,id);c.get_by_role('button',name='Посмотреть статичную диагностику',exact=True).click()
        view=p.locator('canvas.scene-preview');view.wait_for();p.wait_for_timeout(150)
        a=view.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(300);assert a==view.evaluate('(c)=>c.toDataURL()')
        p.get_by_role('button',name='Назад',exact=True).click()
        before=p.evaluate("JSON.stringify({d:part().docs,player:wa.player,bear:wa.bear,clock:wa.clock})")
        c.get_by_role('button',name='Повторить ремонт',exact=True).click()
        view.wait_for();p.wait_for_timeout(300);a=view.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(1200)
        mid=view.evaluate('(c)=>c.toDataURL()')
        p.wait_for_timeout({'P01':4400,'P03':2900,'P05':6600}[id])
        end=view.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(330)
        assert a!=mid or mid!=end,id
        assert end==view.evaluate('(c)=>c.toDataURL()'),id
        assert before==p.evaluate("JSON.stringify({d:part().docs,player:wa.player,bear:wa.bear,clock:wa.clock})")
        p.get_by_role('button',name='Назад',exact=True).click();print(id,'STATIC AND ISOLATED FULL REPLAY PASS',flush=True)
    p.close()
    # Reverse order in reduced-motion viewport; P03 repair must not repair P01.
    q=fresh(True);approach(q,'P03');fix(q,'P03',wrong=False)
    assert q.evaluate("wa.active('P01')&&!wa.active('P03')&&wa.active('P05')")
    a=q.evaluate("JSON.stringify(P1Scenes.tileWorldPose())");q.wait_for_timeout(300)
    assert a==q.evaluate("JSON.stringify(P1Scenes.tileWorldPose())")
    approach(q,'P01');fix(q,'P01',wrong=False);approach(q,'P05');fix(q,'P05',wrong=False)
    assert q.evaluate("['P01','P03','P05'].every(id=>dFor(id).fixed)&&P1Scenes.tileWorldPose().velocity===0")
    assert q.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print('Reverse order, reduced motion 390×844, all fixed PASS',flush=True)
    q.close();assert not errors,errors;b.close()
    print('PASS: no JavaScript errors.',flush=True)
