"""Regression: the tail/pelvis socket stays opaque through all gait phases.
Usage: python tests/raccoon-tail-browser.py /path/to/chromium [standalone.html]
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

def wait(page,expression,timeout=20):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        if page.evaluate(expression):return
        page.wait_for_timeout(60)
    raise AssertionError(expression)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    page=browser.new_page(viewport={'width':1366,'height':768})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url);wait(page,'!loading')
    # Precisely calibrate the socket against the canonical standing art. Avoid
    # antialiased edge pixels and simulate the same body roll and lift as the rig.
    results=page.evaluate("""()=>{
      const c=canvas(512,512),g=c.getContext('2d');g.drawImage(images['raccoon-idle'],0,0,512,512);
      const a=g.getImageData(0,0,512,512).data,alpha=(d,x,y)=>d[(Math.round(y)*512+Math.round(x))*4+3];
      const out=[];
      for(let i=0;i<16;i++)for(const dir of [1,-1]){
        const m=canvas(512,512),q=m.getContext('2d');
        if(dir<0){q.translate(512,0);q.scale(-1,1)}q.drawImage(gait.raccoon[i],0,0);
        const d=q.getImageData(0,0,512,512).data,phase=i/16,roll=.013*Math.cos(phase*2*Math.PI),l=4*Math.sin(phase*2*Math.PI)**2;
        let missed=0,n=0;
        for(let y=395;y<=461;y++)for(let x=185;x<=232;x++){
          if((x>219&&y>449)||alpha(a,x,y)<230)continue;
          const xx=319+(x-319)*Math.cos(roll)-(y-386)*Math.sin(roll),yy=386-l+(x-319)*Math.sin(roll)+(y-386)*Math.cos(roll);
          if(alpha(d,dir>0?xx:511-Math.round(xx),yy)<150)missed++;
          n++;
        }
        out.push({phase:i,dir,missed,n});
      }return out
    }""")
    assert len(results)==32 and all(r['n']>2900 and r['missed']==0 for r in results),results
    print('Tail joint: 32 phase/direction combinations,',sum(r['n'] for r in results),'opaque samples, no missing pixels.',flush=True)
    page.click('#demo');wait(page,"wa.mode==='world'")
    page.evaluate("wa.poseAtStart({x:330,y:500});wa.setMode('world');document.querySelector('#world').focus()")
    page.evaluate("""()=>{window.walkFrames=[];window.recordWalk=true;function f(){if(!recordWalk)return;const {player,prop}=wa;if(player.moving)walkFrames.push({dir:player.dir,phase:Math.floor((player.dist/44%1)*16+16)%16,carried:prop.state==='carried',free:R.free(player.x,player.y)});requestAnimationFrame(f)}requestAnimationFrame(f)}""")
    for key in ['d','a']:
        page.keyboard.down(key);page.wait_for_timeout(1250);page.keyboard.up(key);page.wait_for_timeout(200)
    page.evaluate('recordWalk=false')
    data=page.evaluate('walkFrames')
    assert all(f['carried'] and f['free'] for f in data),data
    for direction in [1,-1]:
        phases={f['phase'] for f in data if f['dir']==direction}
        assert len(phases)>=12,(direction,phases)
        print('Walking with stool',direction,':',len(phases),'phases, no collision',flush=True)
    assert not errors,errors
    browser.close()
    print('PASS: no JavaScript errors.')
