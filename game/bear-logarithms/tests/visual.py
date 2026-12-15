"""Visual regression. Run from a scratch directory with Playwright and Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.environ.get('URL', (Path(__file__).resolve().parents[1]/'index.html').as_uri())
out = Path('frames')
out.mkdir(exist_ok=True)
errors = []
sizes = [(1280,720), (360,800), (390,844), (844,390)]

def press(a):
    page.locator('[data-action="'+a+'"]:visible').first.click()

def snap(name):
    page.screenshot(path=str(out/(name+'.jpg')), quality=89)

def probe():
    page.evaluate("""() => {
     window.probes=[];
     const guide=drawGuide,actor=drawBear,still=grounded;
     drawGuide=(c,image,x,y,h,d,path,moving)=>{
      window.frame={side:guideSide,p:S.position,walk:walking,x,y,h,d,path,moving};
      guide(c,image,x,y,h,d,path,moving)
     };
     grounded=(c,n,x,y,h)=>{
      window.npc={n,x,y,h};
      still(c,n,x,y,h)
     };
     drawBear=(c,bx,by,height,facing,t,dist,pose,gait,art,lift)=>{
      actor(c,bx,by,height,facing,t,dist,pose,gait,art,lift);
      if(window.frame)probes.push({...window.frame,bx,by,height,facing,pose,dist,wrapped:art!==bears,npc:window.npc})
     }
    }""")

def road(g):
    page.evaluate("""g=>{
     S=fresh();S.plan=routePlans[0].slice();S.scene='road';S.location=g;
     S.scrollSeen=Array.from({length:g},(_,j)=>j);S.rewards=S.scrollSeen.slice();
     S.cursor=S.plan.findIndex(id=>bank[id].group===g);
     S.position=.45;S.speech=1;stopWalk();render();save();probes=[]
    }""",g)
    page.wait_for_function("""()=>probes.length>1&&assets['bg'+S.location].naturalWidth&&
     (S.location<4||probes.at(-1).wrapped)""")
    page.wait_for_timeout(300)

def check_walk(g,d):
    page.evaluate("probes=[]")
    press('left' if d<0 else 'right')
    page.wait_for_function('probes.length>4 && !walking && !probes.at(-1).walk')
    rows=page.evaluate('probes')
    steps=0
    for a,r in zip(rows,rows[1:]):
        if not r['walk'] or abs(r['p']-a['p'])<1e-8:
            continue
        assert r['pose']=='walk' and r['moving']>0
        assert r['facing']==r['d']==d and (r['x']-r['bx'])*d>r['height']*.71
        assert abs(r['y']-r['by'])<.1
        assert r['wrapped']==(g==4)
        if g>=3:
            assert r['npc']['n']=='friend'+str(g-2) and r['npc']['y']==r['by']
            assert r['npc']['x']-r['x']>r['height']*.55
        if a['walk'] and a['pose']=='walk' and a['d']==d:
            assert abs((r['path']-a['path'])*r['h']/440-abs(r['x']-a['x']))<.01
        steps+=1
    assert steps>1 and rows[-1]['moving']==0 and rows[-1]['d']==d
    return steps

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    page=browser.new_page(viewport=dict(width=1280,height=720),reduced_motion='no-preference')
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    page.set_default_timeout(7000)
    page.goto(url)
    page.wait_for_timeout(250)
    snap('cover')
    press('choose');press('start');press('unseal');press('fold')
    page.wait_for_timeout(350)
    snap('panda')
    probe()
    for w,h in sizes:
        page.set_viewport_size(dict(width=w,height=h))
        for g in range(5):
            road(g)
            snap(str(w)+'-'+str(g)+'-start')
            if w in [360,1280] or g>=3:
                left=check_walk(g,-1)
                snap(str(w)+'-'+str(g)+'-left')
                if g==4:
                    page.reload()
                    probe()
                    page.wait_for_function('probes.length>1 && probes.at(-1).wrapped')
                    assert page.evaluate('probes.at(-1).d===-1 && S.position<.25 && !issue')
                    page.wait_for_timeout(300)
                right=check_walk(g,1)
                print(w,g,left,right)
            snap(str(w)+'-'+str(g)+'-right')
    page.set_viewport_size(dict(width=1280,height=720))
    road(4)
    press('walk')
    page.wait_for_timeout(450)
    snap('walking')
    press('map')
    page.wait_for_timeout(100)
    before=page.evaluate('[S.position,guideTravel]')
    page.wait_for_timeout(220)
    assert page.evaluate('[S.position,guideTravel]')==before
    press('close')
    page.wait_for_selector('#ui #lab')
    page.wait_for_timeout(200)
    assert page.evaluate("probes.slice(-3).every(f=>!f.walk&&!f.moving&&f.d===-1&&f.wrapped&&f.pose===2)")
    snap('reading')
    page.reload()
    probe()
    page.wait_for_function('probes.length>1 && probes.at(-1).wrapped')
    press('nextPage');press('nextPage');press('nextPage');press('practice')
    page.wait_for_timeout(120)
    snap('practice')
    press('read');press('close')
    page.wait_for_timeout(120)
    assert page.evaluate('probes.at(-1).wrapped && !probes.at(-1).moving')
    page.evaluate('react(4)')
    page.wait_for_timeout(490)
    snap('happy')
    assert page.evaluate('probes.at(-1).pose===4 && probes.at(-1).wrapped')
    press('pause');page.reload()
    assert not page.locator('.teaScene').count()
    press('continue')
    if url.startswith('file:'):
        # Playwright's HTTP interception does not intercept local files.
        page.evaluate("""() => {
         const markup=teaArt;
         teaArt=()=>markup().replace('assets/final-tea.webp','data:image/webp;base64,AA==')
        }""")
    else:
        page.route('**/final-tea.webp',lambda route:route.abort())
    press('teacher');press('finish');press('finishYes')
    page.wait_for_function("document.querySelector('.teaScene')?.hidden")
    press('report')
    assert 'Завершено частично' in page.locator('#report').input_value()
    press('close');press('bag');press('close');press('pause');press('continue')
    assert page.locator('[data-action="report"]:visible').count()
    assert not errors,errors
    print('Foot anchors, direction, steps, scarf reload, interruption and missing illustration passed.')
