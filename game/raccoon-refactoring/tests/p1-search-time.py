"""Real 45-second visible search clock, no accelerated or injected time."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,time,json
def wait(p,e,timeout=60):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  if p.evaluate(e):return
  p.wait_for_timeout(100)
 raise AssertionError(e)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 p=b.new_page(viewport={'width':1024,'height':660});p.goto(Path(sys.argv[2]).resolve().as_uri());wait(p,'!loading',20);p.click('#catalog');p.click('#test36');wait(p,"worldAPI.mode==='world'")
 # Reduced motion disables idle autonomous scene, so 45 visible seconds are
 # consecutive exploration seconds. Position away from any target.
 p.evaluate("Prefs.set('reduced',true);Prefs.set('music',false);Prefs.set('effects',false);worldAPI.poseAtStart({x:300,y:735});resetSearch()")
 start=time.monotonic();wait(p,'searchClock.seconds>=12');assert p.evaluate('worldAPI.hint===null')
 p.click('#settings');paused=p.evaluate('searchClock.seconds');p.wait_for_timeout(2500);assert abs(p.evaluate('searchClock.seconds')-paused)<.3
 p.click('#close');wait(p,'searchClock.seconds>=44');assert p.evaluate('worldAPI.hint===null||searchClock.seconds>=45')
 wait(p,"worldAPI.hint!==null&&!document.querySelector('#searchHint').hidden",10)
 elapsed=time.monotonic()-start;measured=p.evaluate('searchClock.seconds')
 assert measured>=45 and elapsed>=47
 p.evaluate("worldAPI.snapFor('P01')");wait(p,"searchClock.seconds===0&&worldAPI.hint===null",5)
 print(json.dumps({'visible_search_seconds':round(measured,2),'wall_seconds_with_menu_pause':round(elapsed,2),'pause_seconds':2.5,'reset_on_find':True}),flush=True)
 b.close()
