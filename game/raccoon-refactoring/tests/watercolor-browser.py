"""Rendering regression: python tests/watercolor-browser.py CHROME STANDALONE."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time,json
def wait(p, expr, seconds=45):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        if p.evaluate(expr): return
        p.wait_for_timeout(80)
    raise AssertionError('Timeout: '+expr)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    p=b.new_page(viewport={'width':1366,'height':768})
    errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(Path(sys.argv[2]).resolve().as_uri());wait(p,"typeof loading!=='undefined'&&!loading");p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&part()?.docs.length===34")
    p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',true)")
    # Real opening and keyboard input remain functional.
    p.evaluate("worldAPI.snapFor('P01');worldAPI.resetSelection();document.querySelector('#world').focus()")
    p.keyboard.press('e');wait(p,"currentTask?.doc.bugId==='P01'");assert p.evaluate("document.activeElement.id==='answer'")
    # Here Chromium 131 does not insert text through CDP even in v0.5.2;
    # seed the draft via the same input event and test physical E/Escape.
    p.evaluate("document.querySelector('#answer').value='2';document.querySelector('#answer').dispatchEvent(new Event('input',{bubbles:true}))")
    p.keyboard.press('Escape');wait(p,"wa.mode==='world'&&dFor('P01').draft==='2'")
    print('TASK OPEN AND DRAFT SAVE PASS (input event)',flush=True)
    # Check every actual active and fixed diagnostic after final art revisions.
    pairs=p.evaluate("""async()=>{const out=[]; for(const id of R.ACTIVE_ORDER){let hashes=[];for(const fixed of [false,true]){const n=diagnostics(id,fixed);document.body.append(n);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const c=n.querySelector('canvas'),aria=c?.getAttribute('aria-label');if(!aria||!n.textContent.includes(fixed?Nav.finished[id]:R.descriptions[id]))throw Error('Missing '+id);const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let hash=0;for(let i=0;i<a.length;i+=4)hash=(Math.imul(hash,31)+a[i]*3+a[i+1]*5+a[i+2]*7+a[i+3])|0;hashes.push(hash);n.remove()}out.push({id,different:hashes[0]!==hashes[1]})}return out}""")
    assert len(pairs)==34 and all(v['different'] for v in pairs),pairs
    print('68 DIAGNOSTICS/34 DISTINCT PAIRS PASS',flush=True)
    p.evaluate("Prefs.set('reduced',false);window.waterMetrics={frames:0,ms:0,invalid:0,changes:[],last:null,prev:0};function waterFrame(t){const q=window.waterMetrics,d=R.districtAt(wa.player.x).id;if(q.last!==null&&q.last!==d)q.changes.push(q.last+d);q.last=d;if(q.prev){q.frames++;q.ms+=t-q.prev}q.prev=t;if(!R.free(wa.player.x,wa.player.y))q.invalid++;requestAnimationFrame(waterFrame)};requestAnimationFrame(waterFrame)")
    for district in 'ASTD':
        assert p.evaluate('(id)=>wa.navigateDistrict(id)',district)
        wait(p,f"R.dist(wa.player,R.districts.find(d=>d.id==='{district}').walk)<13",80)
        print('WALK TO '+district+' PASS',flush=True)
    metrics=p.evaluate("waterMetrics");assert metrics['changes']==['PA','AS','ST','TD'] and metrics['invalid']==0,metrics
    assert not errors,errors
    print(json.dumps({'diagnostics':len(pairs)*2,'changes':metrics['changes'],'invalid':metrics['invalid'],'frames':metrics['frames'],'mean_fps':round(metrics['frames']*1000/metrics['ms'],1),'errors':errors}),flush=True)
    b.close()
