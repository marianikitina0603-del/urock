"""Actual D01/D07 ornament drawing and end-to-end regression.
python tests/ornament-browser.py /path/to/chromium [standalone.html]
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
    if route and not p.evaluate('wa.reduced'):wait(p,f"WorkshopScenes.worldPose('{id}').ornament.v>.96")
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
        p.goto(url);wait(p,'!loading');p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&wa.active('D01')&&wa.active('D07')")
        p.evaluate("(r)=>{Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',r);wa.poseAtStart({x:4120,y:540})}",less)
        return p
    p=fresh()
    # Pixel-level check on the actual drawing path, using luminance alone.
    # No progress, model clock, or game world modifications.
    pixels=p.evaluate("""()=>{
      function check(id){
        const cx=id==='D01'?4250:5000,cy=id==='D01'?340:607,z=1.6,w=800,h=360;
        const c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});
        function frame(f){
          g.setTransform(1,0,0,1,0,0);g.fillStyle='#eee1cb';g.fillRect(0,0,w,h);
          g.translate(w/2,h/2);g.scale(z,z);g.translate(-cx,-cy);g.drawImage(scene,0,0);
          WorkshopScenes.drawScene(g,id,WorkshopScenes.state(id,id==='D01'?1.5:2.75,f,false));
          return g.getImageData(0,0,w,h).data
        }
        const a=frame(0),b=frame(1),poly=OrnamentMotion.D07.apronMask,lum=(d,k)=>.2126*d[k]+.7152*d[k+1]+.0722*d[k+2];
        function inside(x,y){let v=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)v=!v}return v}
        const model=id==='D01'?OrnamentMotion.D01:OrnamentMotion.D07;
        const regions=id==='D01'?model.origins.map(d=>({...d,w:49,h:34})):OrnamentMotion.frame('D07',2.75,0).decals;
        let counts=regions.map(()=>0),sampleChanges=0,outsideApron=0;
        for(let py=0;py<h;py++)for(let px=0;px<w;px++){
          const k=(py*w+px)*4,wx=cx+(px+.5-w/2)/z,wy=cy+(py+.5-h/2)/z;
          if(Math.abs(lum(a,k)-lum(b,k))<12)continue;
          regions.forEach((d,i)=>{if(Math.abs(wx-d.x)<=d.w/2&&Math.abs(wy-d.y)<=d.h/2)counts[i]++});
          if(id==='D01'&&model.samples.some(d=>Math.abs(wx-d.x)<32&&Math.abs(wy-d.y)<15))sampleChanges++;
          if(id==='D07'&&wx>4850&&wx<4983&&wy>520&&wy<695&&!inside(wx,wy))outsideApron++;
        }
        return {counts,sampleChanges,outsideApron}
      }return {D01:check('D01'),D07:check('D07')}
    }""")
    assert min(pixels['D01']['counts'])>100 and pixels['D01']['sampleChanges']==0,pixels
    assert min(pixels['D07']['counts'])>30 and pixels['D07']['outsideApron']<5,pixels
    print('GRAYSCALE rendered pixels:',pixels,flush=True)
    for id in ['D01','D07']:
        approach(p,id,True)
        view=p.locator('canvas.scene-preview');p.wait_for_timeout(200)
        a=view.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(300)
        assert a==view.evaluate('(c)=>c.toDataURL()')
        if len(sys.argv)>2:view.screenshot(path='/tmp/ornament-test-'+id+'-active.png')
        submit(p,'0');wait(p,f"dFor('{id}').attempts.length===1&&!pending&&!busy")
        assert p.evaluate(f"wa.active('{id}')&&!wa.repair")
        # Observe all actual drawn decal groups and sample tiles each RAF.
        p.evaluate("""(id)=>{window.cap=[];window.originalPaint=OrnamentArt.paint;
        OrnamentArt.paint=function(g,d){if(wa.repair?.id===id&&wa.mode==='world'&&(id==='D01'?d.x<4600:d.x>4800)){
          let a=cap.at(-1);if(!a||a.clock!==wa.clock){a={clock:wa.clock,p:WorkshopScenes.worldPose(id).ornament,draws:[]};cap.push(a)}a.draws.push({...d})}
          return originalPaint(g,d)};
        }""",id)
        submit(p,p.evaluate("currentTask.task.answers[0]"));wait(p,f"wa.repair?.id==='{id}'")
        wait(p,"!wa.repair");p.wait_for_timeout(150)
        data=p.evaluate("()=>{OrnamentArt.paint=originalPaint;return cap}")
        assert len(data)>30,(id,len(data))
        count=4 if id=='D01' else 3
        assert all(len(q['draws'])==count for q in data),(id,[(q['clock'],len(q['draws'])) for q in data[:10]])
        for q in data:
            same=q['p']['samples']+q['p']['decals'] if id=='D01' else q['p']['decals']
            assert q['draws']==same
        v=[q['p']['v'] for q in data]
        assert v[0]>.8 and v[-1]<.01 and all(b<=a+1e-8 for a,b in zip(v,v[1:])),(id,v[0],v[-1])
        assert p.evaluate(f"WorkshopScenes.worldPose('{id}').ornament.v===0")
        assert p.evaluate(f"dFor('{id}').fixed&&dFor('{id}').attempts.length===2")
        print(id,len(data),'actual rendered frames; unique groups, continuous return PASS',flush=True)
    p.reload();wait(p,"!loading&&!!assignment");p.click('#resume');wait(p,"wa.mode==='world'")
    assert p.evaluate("['D01','D07'].every(id=>dFor(id).fixed&&dFor(id).attempts.length===2&&!wa.active(id)&&WorkshopScenes.worldPose(id).ornament.v===0)&&!wa.repair")
    print('Save / reload both repairs PASS',flush=True)
    p.click('#album')
    for id in ['D01','D07']:
        c=card(p,id);c.get_by_role('button',name='Посмотреть статичную диагностику',exact=True).click()
        view=p.locator('canvas.scene-preview');view.wait_for();p.wait_for_timeout(250)
        if len(sys.argv)>2:view.screenshot(path='/tmp/ornament-test-'+id+'-fixed.png')
        a=view.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(300);assert a==view.evaluate('(c)=>c.toDataURL()')
        p.get_by_role('button',name='Назад',exact=True).click()
        before=p.evaluate("JSON.stringify({d:part().docs,player:wa.player,bear:wa.bear,clock:wa.clock})")
        c.get_by_role('button',name='Повторить ремонт',exact=True).click()
        view.wait_for();p.wait_for_timeout(350);a=view.evaluate('(c)=>c.toDataURL()')
        p.wait_for_timeout(2100);mid=view.evaluate('(c)=>c.toDataURL()');assert a!=mid
        p.wait_for_timeout(8000)
        end=view.evaluate('(c)=>c.toDataURL()');p.wait_for_timeout(350);assert end==view.evaluate('(c)=>c.toDataURL()')
        assert before==p.evaluate("JSON.stringify({d:part().docs,player:wa.player,bear:wa.bear,clock:wa.clock})")
        p.get_by_role('button',name='Назад',exact=True).click();print(id,'static and isolated replay PASS',flush=True)
    p.close()
    q=fresh(True)
    for id in ['D07','D01']:
        approach(q,id);fix(q,id,wrong=False)
        assert q.evaluate(f"!wa.active('{id}')&&!wa.repair")
    a=q.evaluate("JSON.stringify(['D01','D07'].map(id=>WorkshopScenes.worldPose(id).ornament))");q.wait_for_timeout(350)
    assert a==q.evaluate("JSON.stringify(['D01','D07'].map(id=>WorkshopScenes.worldPose(id).ornament))") and q.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print('Reduced motion, 390×844, reverse order PASS',flush=True);q.close()
    q=fresh()
    for id in ['D07','D01']:
        approach(q,id);fix(q,id,wrong=False,skip=True)
        assert q.evaluate("!wa.repair")
    assert q.evaluate("['D01','D07'].every(id=>WorkshopScenes.worldPose(id).ornament.v===0)")
    print('Skip, both final poses PASS',flush=True);q.close()
    assert not errors,errors;b.close()
    print('PASS: no JavaScript errors.',flush=True)
