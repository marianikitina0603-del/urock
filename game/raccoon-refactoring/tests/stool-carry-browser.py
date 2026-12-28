"""Carry rendering regression: no artificial brown segment, one prop, same sockets.
Usage: python tests/stool-carry-browser.py /path/to/chromium standalone.html
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time,base64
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
    p.click('#demo');wait(p,"wa.mode==='world'")
    p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',true)")
    p.evaluate("""()=>{window.stoolInspect={lines:0,props:[],push:0};
      const l=line,pr=paintProp,pu=paintPush;
      line=function(g,pts,col,w){if(col==='#876544')stoolInspect.lines++;return l(g,pts,col,w)};
      paintProp=function(g,v){stoolInspect.props.push({...v});return pr(g,v)};
      paintPush=function(...a){stoolInspect.push++;return pu(...a)};
      window.inspectFrame=()=>{stoolInspect={lines:0,props:[],push:0};draw();return stoolInspect}
    }""")
    for d in [1,-1]:
        info=p.evaluate("""d=>{wa.poseAtStart({x:330,y:470});wa.player.dir=d;return inspectFrame()}""",d)
        assert info['lines']==0,info
        assert len(info['props'])==1 and info['props'][0]['carried'],info
        v=info['props'][0];assert abs(v['x']-(330-d*32))<.01 and abs(v['y']-441)<.01 and v['scale']==.68,info
        if d==1:
            pic=p.evaluate("""()=>{const p=wa.player,c=canvas(180,160),g=c.getContext('2d');g.drawImage(C,(p.x-95-cam.x)*scale*renderDpr,(p.y-140-cam.y)*scale*renderDpr,180*scale*renderDpr,160*scale*renderDpr,0,0,180,160);return c.toDataURL()}""")
            Path('/tmp/stool-no-stick.png').write_bytes(base64.b64decode(pic.split(',')[1]))
    print('Both carry directions, one stool, unchanged sockets, no segment PASS',flush=True)
    p.evaluate("Prefs.set('reduced',false);wa.poseAtStart({x:330,y:470});document.querySelector('#world').focus()")
    for key in ['d','a']:
        p.keyboard.down(key);p.wait_for_timeout(800)
        info=p.evaluate('inspectFrame()');assert info['lines']==0 and len(info['props'])==1 and info['props'][0]['carried'],info
        assert p.evaluate("wa.player.moving&&R.free(wa.player.x,wa.player.y)")
        p.keyboard.up(key)
    wait(p,"wa.prop.state==='ground'")
    p.wait_for_timeout(280)
    info=p.evaluate('inspectFrame()');assert info['lines']==0 and len(info['props'])==1 and not info['props'][0]['carried'],info
    p.evaluate("wa.poseAtStart({x:330,y:470})");wait(p,"wa.prop.state==='ground'")
    p.evaluate("wa.prop.idle=19.95");wait(p,"wa.prop.state==='autonomy'")
    wait(p,"wa.prop.phase==='Толкание'")
    info=p.evaluate("inspectFrame()");assert info['lines']==0 and len(info['props'])==1 and not info['props'][0]['carried'] and info['push']==1,info
    p.keyboard.down('ArrowDown');wait(p,"wa.prop.state==='carried'");p.keyboard.up('ArrowDown')
    info=p.evaluate("inspectFrame()");assert info['lines']==0 and len(info['props'])==1 and info['props'][0]['carried'],info
    print('Actual walking, automatic placement, push and interruption PASS',flush=True)
    assert not errors,errors;b.close()
    print('PASS: no JavaScript errors.',flush=True)
