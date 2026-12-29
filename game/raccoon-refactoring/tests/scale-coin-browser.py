"""Actual P06 cabin drawing and S07 arm/coin end-to-end regression.
python tests/scale-coin-browser.py /path/to/chromium [standalone.html]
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
        p.goto(url);wait(p,'!loading');p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&wa.active('P06')&&wa.active('S07')")
        p.evaluate("(r)=>{Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',r);wa.poseAtStart({x:785,y:502})}",less)
        return p
    p=fresh()
    for id in ['P06','S07']:
        approach(p,id,True)
        view=p.locator('canvas.scene-preview');p.wait_for_timeout(200)
        a=view.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(300)
        assert a==view.evaluate('(c)=>c.toDataURL()')
        if len(sys.argv)>2:view.screenshot(path='/tmp/scale-coin-'+id+'-active.png')
        submit(p,'0');wait(p,f"dFor('{id}').attempts.length===1&&!pending&&!busy")
        assert p.evaluate(f"wa.active('{id}')&&!wa.repair")
        # Observe the actual render calls, not just independently recomputed model values.
        p.evaluate("""(id)=>{window.cap=[];window.originalBox=PaintedArt.box;window.originalArm=BayunRig.arm;window.originalSleeve=BayunRig.sleeve;window.originalBody=BayunRig.body;window.order=[];
        PaintedArt.box=function(g,n,x,y,w,h){if(n==='wheel-cabin'&&id==='P06'&&wa.repair?.id===id&&wa.mode==='world'){
          let a=cap.at(-1);if(!a||a.clock!==wa.clock){a={clock:wa.clock,pose:P1Scenes.wheelWorldPose(),draws:[]};cap.push(a)}a.draws.push({x,y,w,h})}
          return originalBox(g,n,x,y,w,h)};
        BayunRig.sleeve=function(g,pose){if(id==='S07'&&wa.repair?.id===id&&wa.mode==='world')order=['sleeve'];return originalSleeve(g,pose)};
        BayunRig.body=function(g,pose){if(id==='S07'&&wa.repair?.id===id&&wa.mode==='world')order.push('body');return originalBody(g,pose)};
        BayunRig.arm=function(g,pose){if(id==='S07'&&wa.repair?.id===id&&wa.mode==='world')cap.push({clock:wa.clock,pose,order:[...order,'paw']});return originalArm(g,pose)};
        }""",id)
        submit(p,p.evaluate("currentTask.task.answers[0]"));wait(p,f"wa.repair?.id==='{id}'")
        wait(p,"!wa.repair");p.wait_for_timeout(150)
        data=p.evaluate("()=>{PaintedArt.box=originalBox;BayunRig.arm=originalArm;BayunRig.sleeve=originalSleeve;BayunRig.body=originalBody;return cap}")
        assert len(data)>30,(id,len(data))
        if id=='P06':
            assert all(len(q['draws'])==8 for q in data)
            widths=[d['w'] for q in data for d in q['draws']]
            assert max(widths)-min(widths)<1e-8,widths
            for q in data:
                for d,c in zip(q['draws'],q['pose']['cabins']):
                    assert abs(d['w']-c['w']*183)<1e-8 and abs(d['h']-c['h']*183)<1e-8
                    assert abs(d['x']+d['w']/2-(845+c['x']*183))<1e-8
            f=[q['pose']['f'] for q in data]
            assert f[0]<.1 and f[-1]>.99 and all(b>=a for a,b in zip(f,f[1:]))
            assert p.evaluate("P1Scenes.wheelWorldPose().cabins.every(c=>c.scaleY===1&&c.scaleX===1)&&wa.active('S07')")
            print('P06',len(data),'actual rendered frames; width',widths[0],'; vertical scale only PASS',flush=True)
        else:
            assert all(q['order']==['sleeve','body','paw'] for q in data)
            poses=[q['pose'] for q in data]
            held=[q for q in poses if q.get('coin') and q['coin']['held']]
            falling=[q for q in poses if q.get('coin') and not q['coin']['held']]
            assert len(held)>20 and len(falling)>4 and any(q['coin'] is None for q in poses)
            assert all(abs(q['hand']['x']-q['coin']['x']+8)<1e-7 and abs(q['hand']['y']-q['coin']['y']-2)<1e-7 for q in held)
            assert all(q['coin']['roundness']==1 for q in falling)
            assert all(a['coin']['y']<=b['coin']['y'] for a,b in zip(falling,falling[1:]))
            assert p.evaluate("bayunWorldPose().coin===null&&bayunWorldPose().stack===1&&!wa.active('P06')")
            print('S07',len(data),'actual rendered arm poses;',len(held),'held;',len(falling),'falling; exact grip PASS',flush=True)
        assert p.evaluate(f"dFor('{id}').fixed&&dFor('{id}').attempts.length===2")
    p.reload();wait(p,"!loading&&!!assignment");p.click('#resume');wait(p,"wa.mode==='world'")
    assert p.evaluate("['P06','S07'].every(id=>dFor(id).fixed&&dFor(id).attempts.length===2&&!wa.active(id))&&!wa.repair&&P1Scenes.wheelWorldPose().cabins.every(c=>c.scaleY===1)&&bayunWorldPose().coin===null&&bayunWorldPose().stack===1")
    print('Save / reload both repairs PASS',flush=True)
    p.click('#album')
    for id in ['P06','S07']:
        c=card(p,id);c.get_by_role('button',name='Посмотреть статичную диагностику',exact=True).click()
        view=p.locator('canvas.scene-preview');view.wait_for();p.wait_for_timeout(250)
        if len(sys.argv)>2:view.screenshot(path='/tmp/scale-coin-'+id+'-fixed.png')
        a=view.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(300);assert a==view.evaluate('(c)=>c.toDataURL()')
        p.get_by_role('button',name='Назад',exact=True).click()
        before=p.evaluate("JSON.stringify({d:part().docs,player:wa.player,bear:wa.bear,clock:wa.clock})")
        c.get_by_role('button',name='Повторить ремонт',exact=True).click()
        view.wait_for();p.wait_for_timeout(350);a=view.evaluate('(c)=>c.toDataURL()')
        p.wait_for_timeout(1400);mid=view.evaluate('(c)=>c.toDataURL()');assert a!=mid
        p.wait_for_timeout(10000)
        end=view.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(350);assert end==view.evaluate('(c)=>c.toDataURL()')
        assert before==p.evaluate("JSON.stringify({d:part().docs,player:wa.player,bear:wa.bear,clock:wa.clock})")
        p.get_by_role('button',name='Назад',exact=True).click();print(id,'static and isolated replay PASS',flush=True)
    p.close()
    q=fresh(True)
    for id in ['S07','P06']:
        approach(q,id);fix(q,id,wrong=False)
        assert q.evaluate(f"!wa.active('{id}')&&!wa.repair")
    a=q.evaluate("JSON.stringify([P1Scenes.wheelWorldPose(),bayunWorldPose()])");q.wait_for_timeout(350)
    assert a==q.evaluate("JSON.stringify([P1Scenes.wheelWorldPose(),bayunWorldPose()])") and q.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print('Reduced motion, 390×844, reverse order PASS',flush=True);q.close()
    q=fresh()
    for id in ['S07','P06']:
        approach(q,id);fix(q,id,wrong=False,skip=True)
        assert q.evaluate("!wa.repair")
    assert q.evaluate("P1Scenes.wheelWorldPose().cabins.every(c=>c.scaleY===1)&&bayunWorldPose().coin===null&&bayunWorldPose().stack===1")
    print('Skip, both final poses PASS',flush=True);q.close()
    assert not errors,errors;b.close()
    print('PASS: no JavaScript errors.',flush=True)
