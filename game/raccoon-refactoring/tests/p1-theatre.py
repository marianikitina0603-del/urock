"""Block 7 Chromium integration. python tests/p1-theatre.py /path/to/chrome [standalone.html]"""
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import threading,sys,time,json,statistics
root=Path(__file__).resolve().parents[1]
s=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
if len(sys.argv)>2:url=Path(sys.argv[2]).resolve().as_uri()
errors=[];results={}
def wait(p, expr,timeout=22):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(100)
 raise AssertionError('Timeout '+expr)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 c=b.new_context(viewport={'width':1366,'height':768},accept_downloads=True)
 p=c.new_page();p.on('pageerror',lambda e: errors.append(str(e)));p.on('dialog',lambda d:d.accept());p.goto(url);wait(p,'!loading')
 p.evaluate("start(testBank22,22,true,R.LEGACY_READY_ALGORITHM,'Old 22')")
 wait(p,"assignment?.algorithm==='p1-ready-22'")
 p.evaluate("worldAPI.snapFor('P01')");p.click('#interact');p.fill('#answer','2');p.click('#submit');wait(p,"dFor('P01').fixed")
 old=p.evaluate('assignment.assignmentId');oldmap=p.evaluate('part().docs.map(d=>[d.taskId,d.bugId,d.fixed])')
 p.reload();wait(p,"!loading&&assignment?.algorithm==='p1-ready-22'");assert p.evaluate('part().docs.map(d=>[d.taskId,d.bugId,d.fixed])')==oldmap
 p.evaluate("start(testBank29,29,true,R.LEGACY_THEATRE_ALGORITHM,'Проверка 29 сцен')");wait(p,"assignment?.parts[0]?.docs.length===29&&document.querySelector('#titleScreen').hidden")
 assert p.evaluate("R.READY29.every(b=>worldAPI.active(b))")
 assert p.evaluate("TheatreScenes.cfg.T03.d===6.25&&TheatreScenes.state('T01',1,0).direction===-1&&TheatreScenes.state('T01',1,1).direction===1&&TheatreScenes.state('T01',1,.5,false,1.4).direction===0")
 assert p.evaluate("TheatreScenes.state('T02',1,0).beats.some((b,i,a)=>b!==a[0])&&TheatreScenes.state('T02',1,1).beats.every((b,i,a)=>b===a[0])")
 assert p.evaluate("TheatreScenes.state('T03',1,1,false,2).mime&&TheatreScenes.state('T03',1,1).open===1&&!TheatreScenes.state('T03',1,1).mime")
 assert p.evaluate("TheatreScenes.state('T05',0,0).balloonOrder.join()!==TheatreScenes.state('T05',1,0).balloonOrder.join()&&TheatreScenes.state('T05',1,1).balloonOrder.join()==='0,1,2'")
 assert p.evaluate("TheatreScenes.state('T06',1,0).birdOffset.every(x=>x===0)&&TheatreScenes.state('T06',1,1).birdOffset.some(x=>x!==0)")
 assert p.evaluate("TheatreScenes.state('T07',1,0).frame==='legs'&&TheatreScenes.state('T07',1,.1,false,.5).frame==='giraffe'&&TheatreScenes.state('T07',3,.8,false,3).frame==='raccoon'")
 assert p.evaluate("Object.keys(TheatreScenes.cfg).every(id=>TheatreScenes.state(id,1,0,true).t===TheatreScenes.state(id,9,0,true).t)")
 # Real walking through the district seam, both characters from the street.
 p.evaluate("Object.assign(worldAPI.player,{x:2700,y:540});Object.assign(worldAPI.bear,{x:2628,y:564,state:'follow'});")
 p.click('#objects');p.get_by_role('button',name='Идти: Театральная площадь',exact=True).click()
 wait(p,"R.dist(worldAPI.player,R.districts[3].walk)<12",25)
 wait(p,"worldAPI.bear.x>3200&&R.free(worldAPI.bear.x,worldAPI.bear.y,17)",15)
 p.wait_for_timeout(1800);p.screenshot(path='/tmp/theatre-square.png')
 p.evaluate('frameTimes=[]');p.wait_for_timeout(7000);raw=p.evaluate('worldAPI.stats().intervals');results['walking_scene_frame_sample']={'count':len(raw),'p95_ms':round(sorted(raw)[int(len(raw)*.95)-1],1),'p99_ms':round(sorted(raw)[int(len(raw)*.99)-1],1),'gt33_3_pct':round(100*sum(x>33.3 for x in raw)/len(raw),2)}
 print('WALK FOURTH DISTRICT PASS',flush=True)
 # 7 new actual UI answer → secured progress → transition. Old 22 regression separate.
 ids=p.evaluate("part().docs.filter(d=>d.bugId.startsWith('T')).map(d=>d.bugId)")
 for id in ids:
  p.evaluate('(id)=>worldAPI.snapFor(id)',id);p.wait_for_timeout(180);p.click('#interact');wait(p,"currentTask!==null")
  assert p.evaluate('currentTask.doc.bugId')==id
  p.fill('#answer','0');p.click('#submit');wait(p,"document.querySelector('#feedback').textContent.includes('не получилось')")
  assert p.evaluate('(id)=>!dFor(id).fixed&&worldAPI.active(id)',id)
  ans=p.evaluate("(id)=>String(part().docs.findIndex(d=>d.bugId===id)+2)",id)
  p.fill('#answer',ans);p.click('#submit');wait(p,f"dFor('{id}').fixed")
  assert p.evaluate('(id)=>!worldAPI.active(id)&&dFor(id).attempts.length===2',id)
  if id=='T02':
   wait(p,"TheatreScenes.cue?.readyState>=2")
   results['audio']={'duration':p.evaluate('TheatreScenes.cue.duration'),'muted':p.evaluate('TheatreScenes.cue.muted'),'paused':p.evaluate('TheatreScenes.cue.paused')}
   p.click('#skip');assert p.evaluate('TheatreScenes.cue.paused')
  elif id=='T03':
   wait(p,"worldAPI.repair===null",15)
  else:p.click('#skip')
  print('REPAIR',id,'PASS',flush=True)
 p.reload();wait(p,"!loading&&part()?.docs.filter(d=>d.bugId.startsWith('T')&&d.fixed).length===7");p.click('#resume')
 p.click('#album');assert p.locator('#panelBody .card').count()==7
 for id in ids:
  card=p.locator('#panelBody .card').filter(has_text=id)
  card.get_by_role('button',name='Повторить ремонт',exact=True).click();wait(p,"!!document.querySelector('canvas.scene-preview')")
  p.get_by_role('button',name='Назад',exact=True).click()
 assert p.evaluate("part().docs.filter(d=>d.bugId.startsWith('T')).every(d=>d.attempts.length===2&&d.fixed)")
 p.click('#close');p.click('#settings');p.get_by_text('Звуки окружения и оркестра',exact=True).click();assert p.evaluate('!TheatreScenes.soundEnabled&&!TheatreScenes.playCue()')
 p.get_by_text('Уменьшить движение',exact=True).click();assert p.evaluate('worldAPI.reduced')
 p.click('#close');p.evaluate("worldAPI.snapFor('T07')");p.wait_for_timeout(700);p.screenshot(path='/tmp/theatre-giraffe.png')
 data=p.evaluate('worldAPI.stats().intervals');results['frame_sample']={'count':len(data),'p95_ms':round(sorted(data)[int(len(data)*.95)-1],1),'p99_ms':round(sorted(data)[int(len(data)*.99)-1],1),'gt33_3_pct':round(100*sum(x>33.3 for x in data)/len(data),2)}
 p.set_viewport_size({'width':360,'height':640});p.wait_for_timeout(400);assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');p.click('#objects');assert p.get_by_role('button',name='Идти: Театральная площадь').is_visible();p.click('#close')
 assert not errors,errors;results.update({'theatre_ids':ids,'old22_reload':True,'walk_bear':True,'replays':7,'reload':True,'mobile_360':True,'no_pageerrors':True})
 print(json.dumps(results,ensure_ascii=False),flush=True);b.close()
