"""Actual Chromium integration test of the connected Spasskaya district."""
import pathlib, sys, threading, time, tempfile
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',8767),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
def wait(page,expression,timeout=60):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  if page.evaluate(expression):return
  page.wait_for_timeout(120)
 raise AssertionError(expression+'; '+str(page.evaluate("({player:worldAPI.player,bear:worldAPI.bear})")))
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
  page=b.new_page(viewport={'width':1366,'height':768})
  errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  page.goto('http://127.0.0.1:8767/')
  wait(page,"!loading");page.evaluate("start(demoBank,5,true,'p0-fixture-2')");wait(page,"worldAPI.mode==='world'")
  assert page.evaluate("worldAPI.active('S07') && R.districts.length===5")
  assert page.evaluate("R.free(2350,540)&&!R.free(2150,250)&&!R.free(2290,477)")
  # Check every district path, and the original five targets.
  assert page.evaluate("""() => R.districts.every(d=>R.route({x:330,y:470},d.walk).length) && Object.values(R.anchors).every(a=>R.free(a.x,a.y))""")
  # Actual map navigation (no test teleport), from the park into the street.
  page.click('#objects')
  page.get_by_role('button',name='Идти: Спасская улица').click()
  wait(page,"R.dist(worldAPI.player,{x:2350,y:540})<10")
  wait(page,"R.districtAt(worldAPI.bear.x).id==='S'&&R.dist(worldAPI.player,worldAPI.bear)<145")
  assert page.locator('#district').inner_text()=='Спасская улица'
  page.wait_for_timeout(800)
  if len(sys.argv)>2:page.screenshot(path=sys.argv[2])
  # Walk from the street's entrance to Bayun's actual S07 anchor.
  page.click('#objects')
  card=page.locator('.object-row').filter(has_text='Ошибка округления')
  card.get_by_role('button',name='Подойти').click()
  wait(page,"R.dist(worldAPI.player,R.anchors.S07)<12")
  page.click('#interact');assert 'Ошибка округления' in page.locator('#modalTitle').inner_text()
  page.fill('#answer','диаметр');page.click('#submit');wait(page,"document.querySelector('#feedback').textContent.includes('не получилось')")
  assert page.evaluate("worldAPI.active('S07')")
  page.fill('#answer','радиус');page.click('#submit');wait(page,"!worldAPI.active('S07')")
  assert '1 из 4' in page.locator('#progressText').inner_text()
  page.wait_for_timeout(3300)
  page.reload();wait(page,"!loading");page.click('#resume');wait(page,"worldAPI.mode==='world'")
  assert page.locator('#district').inner_text()=='Спасская улица'
  assert page.evaluate("!worldAPI.active('S07') && assignment.parts[0].docs.find(x=>x.bugId==='S07').fixed")
  # Existing fixture-1 packages and new six-slot packages remain distinct and valid.
  assert page.evaluate("""async () => {
    const old=R.createAssignment(demoBank,5,true,'p0-fixture-1');old.bankHash=await R.hash(old.bank);
    const fresh=R.createAssignment(demoBank,6,false,'p0-fixture-2');fresh.bankHash=await R.hash(fresh.bank);
    return await verifyProgress(old)&&await verifyProgress(fresh)&&old.parts[0].docs.every(d=>d.bugId!=='S07')&&fresh.parts[0].docs.length===6;
  }""")
  # Route back freely even with S07 fixed.
  page.click('#objects');page.get_by_role('button',name='Идти: Александровский сад').click()
  wait(page,"R.districtAt(worldAPI.player.x).id==='A'")
  # M01 companion must be able to leave the stuck state when the new street's
  # camera moves both him and the bench off-screen, even on a wide viewport.
  page.set_viewport_size({'width':1920,'height':900})
  page.click('#objects')
  page.get_by_role('button',name='Часть 2',exact=False).click()
  wait(page,"worldAPI.active('M01')")
  page.evaluate("worldAPI.snapFor('M01')")
  wait(page,"worldAPI.bear.state==='stuck'")
  page.click('#objects');page.get_by_role('button',name='Идти: Спасская улица').click()
  wait(page,"R.dist(worldAPI.player,{x:2350,y:540})<10")
  wait(page,"worldAPI.bear.state==='follow' && R.districtAt(worldAPI.bear.x).id==='S' && R.dist(worldAPI.player,worldAPI.bear)<145")
  assert not errors,errors
  print('PASS: three connected districts, free street access, bear followed, building/counter collisions, S07 wrong/correct/reload, two mapping versions, return to garden, wide-view M01 exit; no JS errors.')
  b.close()
finally:
 server.shutdown()
