"""Focused contact/controller regression in Chromium, with real frames.
The 20-second start threshold is exercised in browser.py; here the fixture
sets prop.idle just below threshold to test every interruption independently.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time,json
def wait(p,expr,seconds=25):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(60)
 raise AssertionError(expr+' / '+str(p.evaluate("({prop:wa.prop,player:wa.player,bear:wa.bear})")))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 p=b.new_page(viewport={'width':1366,'height':768})
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path(sys.argv[2]).resolve().as_uri());wait(p,'!loading');p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'")
 p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',false)")
 # Four independently rendered P01/P03 combinations in the diagnostics fixture.
 combinations=p.evaluate("""()=>{let canvas=document.createElement('canvas');canvas.width=700;canvas.height=450;let g=canvas.getContext('2d');const hashes=[];for(let bad of [false,true])for(let swapped of [false,true]){g.clearRect(0,0,700,450);g.drawImage(scene,0,0,700,450,0,0,700,450);drawPond(g,{bad,swapped,fix:bad?0:1,less:true,time:2});hashes.push(canvas.toDataURL())}return new Set(hashes).size}""")
 assert combinations==4,combinations
 print('P01/P03 FOUR RENDERED COMBINATIONS PASS',flush=True)
 # Exercise actual animation start and interruption on each phase; all phases
 # use one prop. Safe isolated starting point was established in P0.
 phases=p.evaluate("R.phases.map(x=>x[0])")
 for phase in phases:
  p.evaluate("wa.poseAtStart({x:330,y:470});document.querySelector('#world').focus()")
  wait(p,"wa.prop.state==='ground'")
  p.evaluate("wa.prop.idle=19.95")
  wait(p,"wa.prop.state==='autonomy'")
  wait(p,"wa.prop.phase==="+json.dumps(phase),16)
  assert p.evaluate("wa.stats().propCount===1&&R.free(wa.prop.x,wa.prop.y,30)")
  # Real keyboard input, not a call to cancelAutonomy.
  p.keyboard.down('ArrowDown');wait(p,"wa.prop.state==='carried'",3);p.keyboard.up('ArrowDown')
  assert p.evaluate("wa.stats().propCount===1&&R.free(wa.player.x,wa.player.y)")
  print('INTERRUPT '+phase+' PASS',flush=True)
 # Full autonomous timeline: returns exactly to the saved origin and remains
 # ground; check no second sequence inside cooldown.
 p.evaluate("wa.poseAtStart({x:330,y:470});document.querySelector('#world').focus()")
 wait(p,"wa.prop.state==='ground'");origin=p.evaluate("[wa.prop.x,wa.prop.y]")
 p.evaluate("wa.prop.idle=19.95");wait(p,"wa.prop.state==='autonomy'");wait(p,"wa.prop.state==='ground'",18)
 assert p.evaluate("[wa.prop.x,wa.prop.y]")==origin
 p.evaluate("wa.prop.idle=21");p.wait_for_timeout(2200);assert p.evaluate("wa.prop.state==='ground'")
 print('FULL STOOL / EXACT RETURN / COOLDOWN PASS',flush=True)
 assert not errors,errors;b.close()
