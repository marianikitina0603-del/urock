"""Real Chromium regression: keyboard, frame-by-frame movement and M01.
Run from game directory: python tests/companion-browser.py /usr/bin/chromium [standalone.html]"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys, json, math, time
server=None
if len(sys.argv)>2:
    url=Path(sys.argv[2]).resolve().as_uri()
else:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1])))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
results={};errors=[]
def wait(page,expression,timeout=30):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        if page.evaluate(expression):return
        page.wait_for_timeout(100)
    raise AssertionError('Timeout: '+expression)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    page=browser.new_page(viewport={'width':1366,'height':768})
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url);wait(page,'!loading')
    page.evaluate("start({...demoBank,settings:{...demoBank.settings,count:1},tasks:demoBank.tasks.slice(0,1)},1,true)");wait(page,"worldAPI.mode==='world'&&!worldAPI.active('M01')")
    page.evaluate("""() => {
      window.startCapture=()=>{window.capture=[];window.recording=true;function record(){if(!window.recording)return;const {bear,player,clock}=worldAPI;window.capture.push({x:bear.x,y:bear.y,dir:bear.dir,dist:bear.dist,moving:bear.moving,state:bear.state,px:player.x,py:player.y,t:clock,free:Refactor.free(bear.x,bear.y,20)});requestAnimationFrame(record)}requestAnimationFrame(record)};
      window.finishCapture=()=>{window.recording=false;return window.capture};
    }""")
    def place(p,e,active=False):
        page.evaluate("""([p,e,active])=>{worldAPI.setMode('idle');worldAPI.poseAtStart({x:p[0],y:p[1]});Object.assign(worldAPI.player,{x:p[0],y:p[1],dir:p[2],moving:false});Object.assign(worldAPI.bear,{x:e[0],y:e[1],dir:e[2],moving:false,dist:0,state:'follow'});worldAPI.setMode('world');document.querySelector('#world').focus();startCapture()}""",[p,e,active])
    def capture(name,stationary=False):
        a=page.evaluate('finishCapture()')
        assert len(a)>10,(name,len(a))
        turns=sum(x['dir']!=y['dir'] for x,y in zip(a,a[1:]))
        steps=[math.hypot(x['x']-y['x'],x['y']-y['y']) for x,y in zip(a,a[1:])]
        for x,y,step in zip(a,a[1:],steps):
            assert y['free'],(name,y)
            assert step<=255*(y['t']-x['t'])+.02,(name,x,y,step)
            assert abs(y['dist']-x['dist']-step)<.02,(name,'gait',step)
            if x['dir']!=y['dir']:assert step>0,(name,'blocked turn')
        assert turns<=4,(name,turns)
        if stationary:assert max(steps)==0 and turns==0 and not any(x['moving'] for x in a),name
        else:assert not a[-1]['moving'],(name,'did not settle')
        results[name]={'frames':len(a),'turns':turns,'travel':round(sum(steps),2),'max_step':round(max(steps),2),'min_gap':round(min(math.hypot(x['x']-x['px'],x['y']-x['py']) for x in a),2),'end_gap':round(math.hypot(a[-1]['x']-a[-1]['px'],a[-1]['y']-a[-1]['py']),2)}
        print(name,results[name],flush=True)
    place([1680,550,1],[1725,554,1]);page.wait_for_timeout(3000);capture('garden street seam',True)
    place([1390,250,-1],[1345,254,-1]);page.wait_for_timeout(2500);capture('rotunda near blocked slot',True)
    place([500,500,1],[610,500,1]);page.keyboard.down('d');page.wait_for_timeout(1850);page.keyboard.up('d');page.wait_for_timeout(2700);capture('keyboard approach, pass, stop')
    assert results['keyboard approach, pass, stop']['min_gap']>=37
    place([1640,270,1],[1385,270,1]);page.wait_for_timeout(5200);capture('rotunda obstacle detour')
    assert results['rotunda obstacle detour']['end_gap']<=132
    page.evaluate("start(testBank,R.ACTIVE_LIMIT,true)");wait(page,"worldAPI.mode==='world'&&worldAPI.active('M01')")
    place([1490,465,1],[1370,460,1],True)
    wait(page,"worldAPI.m01Ready()",timeout=15)
    page.evaluate("finishCapture()")
    assert page.evaluate("R.dist(worldAPI.bear,BearSeat.GOAL)<.7&&!worldAPI.bear.moving&&Refactor.free(worldAPI.bear.x,worldAPI.bear.y,20)")
    page.click('#interact');wait(page,"currentTask?.doc.bugId==='M01'")
    answer=page.evaluate("currentTask.task.answers[0]")
    page.fill('#answer',answer);page.click('#submit');wait(page,"!worldAPI.active('M01')")
    wait(page,"worldAPI.bear.state==='follow'",timeout=15)
    page.evaluate('startCapture()');page.wait_for_timeout(1100);a=page.evaluate('finishCapture()')
    assert all(x['state']=='follow' for x in a), a[:2]
    assert all(x['free'] for x in a) and not a[-1]['moving']
    results['M01']={'seat':True,'return_to_follow':True}
    print('M01 seat and return PASS',flush=True)
    browser.close()
if server:server.shutdown()
assert not errors,errors
print(json.dumps({'results':results,'page_errors':errors},ensure_ascii=False,indent=2))
