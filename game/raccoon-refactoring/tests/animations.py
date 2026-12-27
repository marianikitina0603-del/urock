"""Chromium checks for v0.1.1 animation regressions; run with a Chromium path."""
import threading, pathlib, sys, time
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',8766),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
errors=[]
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
  page=b.new_page(viewport={'width':1366,'height':768})
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.goto('http://127.0.0.1:8766/')
  for _ in range(300):
   if page.evaluate("typeof loading!=='undefined'&&!loading"):break
   time.sleep(.1)
  assert page.evaluate('!loading')
  page.evaluate("start(demoBank,5,true,'p0-fixture-2')")
  assert page.evaluate("wa.mode==='world'")
  page.wait_for_timeout(600)
  assert page.evaluate('ready && images["rabbit-jump"].complete')
  # The animation is distance-driven. Art stride equals world stride in displayed pixels.
  assert page.evaluate('BEAR_STRIDE===104 && Math.abs(BEAR_ART_STRIDE*136/398-BEAR_STRIDE)<1e-8 && 2*145/BEAR_STRIDE<3')
  page.keyboard.down('d')
  page.wait_for_timeout(750)
  page.keyboard.up('d')
  assert page.evaluate('worldAPI.bear.dist>0')
  # Soles and palms stay attached through every push frame, on both sides.
  assert page.evaluate("""() => {
   for(const dir of [-1,1]) for(const scale of [.8,1,1.2]) for(let travel=0;travel<71;travel+=.5){
    const v={x:390,y:470,scale},r=pushFrame(v,dir,travel);
    if(Math.abs(r.ground+(r.q.palmY-r.q.soleY)*r.k-r.y)>1e-8)return false;
    if(Math.abs(r.x-v.x+dir*26*scale)>1e-8 || Math.abs(r.y-v.y+42*scale)>1e-8)return false;
   }return true
  }""")
  # All flight frames use standing takeoff/landing poses, never a seated sprite.
  assert page.evaluate("""() => {
   if(rabbitMotion(.2).pose!==0 || rabbitMotion(1.2).pose!==1 || rabbitMotion(2.15).pose!==1)return false;
   for(let t=0;t<5;t+=.005){const m=rabbitMotion(t);if(m.height>.001 && (![2,3].includes(m.pose)||t<1.28||t>2.05))return false}
   return rabbitMotion(1.66).height>28 && rabbitMotion(2.1).height===0
  }""")
  page.evaluate("worldAPI.snapFor('P07')")
  page.wait_for_timeout(500)
  assert page.evaluate("worldAPI.active('P07')")
  page.click('#interact');page.fill('#answer','1');page.click('#submit')
  page.wait_for_timeout(700)
  assert page.evaluate("!worldAPI.active('P07') && worldAPI.repair?.id==='P07'")
  page.wait_for_timeout(3200)
  assert not errors,errors
  print('PASS: bear cadence and travel; all 852 push sockets; rabbit ground/flight and P07 repair; no page errors.')
  b.close()
finally:
 server.shutdown()
