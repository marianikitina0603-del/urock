"""Rendered A07 regression, run with python tests/fox-browser.py CHROME STANDALONE."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,time,json
def wait(p, expr, seconds=30):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        if p.evaluate(expr): return
        p.wait_for_timeout(70)
    raise AssertionError('Timeout: '+expr)
def enter(p,value):
    # The test environment's headless Chromium 131 does not insert text
    # through CDP (also in the previous release). Use the same input event.
    p.evaluate("""v=>{const el=document.querySelector('#answer');el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}""",str(value))
    p.click('#submit')
def hook(p):
    p.evaluate("""()=>{window.foxDraws=[];const original=fox;fox=function(g,pose,o={}){window.foxDraws.push({...pose,world:g===ctx,clock:wa.clock,bad:o.bad??wa.active('A07')});if(foxDraws.length>4000)foxDraws.shift();return original(g,pose,o)}}""")
def card(p):
    return p.locator('#panelBody .object-row').filter(has=p.get_by_text('Мост Мёбиуса',exact=True))
def check_route(rows,b):
    assert rows and all(b['left']-.01<=v['x']<=b['right']+.01 and abs(v['y']-b['y'])<.01 for v in rows)
    # No visible teleport in the repaired route. Simulation clamps dt to .1s.
    assert all(abs(a['x']-c['x'])<=9.0 for a,c in zip(rows,rows[1:])), 'visible jump'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    c=b.new_context(viewport={'width':1366,'height':768},reduced_motion='no-preference')
    p=c.new_page();errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(Path(sys.argv[2]).resolve().as_uri());wait(p,"typeof loading!=='undefined'&&!loading");p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&part()?.docs.length===34")
    p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',false)")
    hook(p);bridge=p.evaluate('R.gardenBridge')
    p.click('#objects');card(p).get_by_role('button',name='Подойти',exact=True).click()
    wait(p,"R.dist(wa.player,R.anchors.A07)<13&&wa.target()?.id==='A07'",60)
    # The real map action must distinguish the guide from the repair.
    p.click('#objects');p.get_by_role('button',name='К провожатому: Лис').click();wait(p,"wa.target()?.id==='guide-A'")
    p.click('#objects');card(p).get_by_role('button',name='Подойти',exact=True).click();wait(p,"wa.target()?.id==='A07'")
    wait(p,"document.querySelector('#interact').textContent==='Осмотреть: Мост Мёбиуса'")
    print('REAL ROUTE AND GUIDE/BUG SELECTION PASS',flush=True)
    p.evaluate("foxDraws.length=0")
    wait(p,"['far-bank','reset','reappear'].every(s=>foxDraws.some(v=>v.world&&v.phase===s))",14)
    rows=p.evaluate("foxDraws.filter(v=>v.world)")
    assert any(v['x']==bridge['right'] and v['opacity']==1 for v in rows)
    assert any(v['x']==bridge['left'] and v['opacity']==0 for v in rows)
    assert all(v['dir']==1 for v in rows)
    assert all(abs(a['x']-z['x'])<8 for a,z in zip(rows,rows[1:]) if min(a['opacity'],z['opacity'])>.05)
    print('ACTIVE FOX: REACH BANK, STOP, HIDDEN RESET, REAPPEAR PASS',flush=True)
    p.evaluate("Prefs.set('reduced',true)");wait(p,"!foxWorldPose().moving&&foxWorldPose().opacity===1")
    if len(sys.argv)>3:p.locator('#world').screenshot(path=str(Path(sys.argv[3])/'fox-reduced.png'))
    p.evaluate("Prefs.set('reduced',false)")
    # Open at a mid-crossing phase that used to reverse early after answer.
    wait(p,"foxWorldPose().moving&&foxWorldPose().x>1175&&foxWorldPose().x<1200",14)
    p.click('#interact');wait(p,"currentTask?.doc.bugId==='A07'")
    before=p.evaluate("foxWorldPose()")
    enter(p,0);wait(p,"dFor('A07').attempts.length===1&&!busy&&!pending")
    assert p.evaluate("wa.active('A07')&&!dFor('A07').fixed")
    print('WRONG ANSWER DOES NOT REPAIR PASS',flush=True)
    answer=p.evaluate("assignment.bank.tasks.find(t=>t.id===dFor('A07').taskId).answers[0]")
    p.evaluate("foxDraws.length=0")
    enter(p,answer);wait(p,"dFor('A07').fixed&&!wa.active('A07')&&!pending&&wa.mode==='world'")
    assert abs(p.evaluate('foxJourney.initial.x')-before['x'])<.001
    wait(p,"foxDraws.some(v=>v.world&&v.phase==='far-bank'&&v.opacity===1)&&foxDraws.some(v=>v.world&&v.phase==='near-bank'&&v.dir===-1)",12)
    rows=p.evaluate("foxDraws.filter(v=>v.world&&!v.bad)");check_route(rows,bridge)
    assert all(v['opacity']==1 for v in rows),rows[:5]
    assert [v['phase'] for v in rows if v['phase']=='far-bank']
    print('CORRECT ANSWER: NO EARLY TURN OR VANISH, FULL RETURN PASS',flush=True)
    if len(sys.argv)>3:p.locator('#world').screenshot(path=str(Path(sys.argv[3])/'fox-fixed.png'))
    p.click('#album');record=p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · A07',exact=True))
    record.get_by_role('button',name='Повторить ремонт',exact=True).click();p.evaluate("foxDraws.length=0")
    wait(p,"foxDraws.some(v=>!v.world&&v.bad&&v.phase==='reset')&&foxDraws.some(v=>!v.world&&!v.bad&&v.phase==='near-bank')",15)
    assert p.evaluate("dFor('A07').attempts.length===2&&dFor('A07').fixed")
    print('ALBUM REPLAY BROKEN RESET AND COMPLETE REPAIRED WALK PASS',flush=True)
    p.reload();wait(p,"!loading&&!!assignment");assert p.evaluate("dFor('A07').fixed&&dFor('A07').attempts.length===2&&!pending")
    p.click('#resume');wait(p,"wa.mode==='world'");assert not p.evaluate("wa.active('A07')")
    assert p.evaluate("!foxJourney&&foxWorldPose().opacity===1")
    print('RELOAD FIXED STATE WITHOUT REPLAY PASS',flush=True)
    assert not errors,errors
    print(json.dumps({'pageerrors':errors,'repaired_frames':len(rows),'max_repaired_step':max(abs(a['x']-z['x']) for a,z in zip(rows,rows[1:]))}),flush=True)
    b.close()
