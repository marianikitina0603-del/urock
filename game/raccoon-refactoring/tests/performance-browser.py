"""Comparable headless Chromium profiling; run sequentially on same machine.
python tests/performance-browser.py CHROME HTML OUT.json [--mobile]
Uses real elapsed frame intervals, draw/update JS CPU duration, not simulated FPS.
No real learner data. Test fixture is all 34 active scenes.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time,json,math,statistics,platform
url=Path(sys.argv[2]).resolve().as_uri() if not sys.argv[2].startswith('http') else sys.argv[2]
out=Path(sys.argv[3]);mobile='--mobile' in sys.argv[4:]
viewport={'width':390,'height':844} if mobile else {'width':1366,'height':768}
dpr=2 if mobile else 1
def wait(p,expr,seconds=35):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(80)
 raise AssertionError(expr+' / '+str(p.evaluate("({mode:wa.mode,modalType,player:wa.player})")))
def pct(xs,p):
 return round(sorted(xs)[max(0,math.ceil(len(xs)*p)-1)],3) if xs else None
def sample(p,secs):
 p.evaluate("window.perfProbe.on=true;perfProbe.last=0;perfProbe.frames=[];perfProbe.draw=[];perfProbe.update=[];perfProbe.long=[]")
 p.wait_for_timeout(int(secs*1000))
 q=p.evaluate("()=>{perfProbe.on=false;return {frames:perfProbe.frames,draw:perfProbe.draw,update:perfProbe.update,long:perfProbe.long}}")
 x=q['frames'];d=q['draw'];u=q['update']
 return {'seconds':secs,'frames':len(x),'draw_calls':len(d),'p95_ms':pct(x,.95),'p99_ms':pct(x,.99),'over33_3_pct':round(100*sum(v>33.3 for v in x)/len(x),3) if x else None,'mean_fps':round(1000/statistics.mean(x),2) if x else None,'draw_p50_ms':pct(d,.5),'draw_p95_ms':pct(d,.95),'update_p95_ms':pct(u,.95),'draw_cpu_ms':round(sum(d),3),'update_cpu_ms':round(sum(u),3),'long_tasks':len(q['long']),'max_long_ms':max(q['long'],default=0)}
def metrics(c):
 return {v['name']:v['value'] for v in c.send('Performance.getMetrics')['metrics'] if v['name'] in ['JSHeapUsedSize','JSHeapTotalSize','Nodes','Documents','JSEventListeners','LayoutCount','TaskDuration']}
result={'build':str(sys.argv[2]),'viewport':viewport,'dpr':dpr,'cpu_throttle':2 if mobile else 1,'environment':platform.platform(),'scenes':{},'errors':[]}
def save():out.write_text(json.dumps(result,ensure_ascii=False,indent=2))
print('Launching',url,viewport,flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 result['browser']=b.version;print('Chromium launched',flush=True)
 ctx=b.new_context(viewport=viewport,device_scale_factor=dpr,reduced_motion='no-preference')
 p=ctx.new_page();p.on('pageerror',lambda e:result['errors'].append(str(e)))
 cdp=ctx.new_cdp_session(p);cdp.send('Performance.enable')
 if mobile:cdp.send('Emulation.setCPUThrottlingRate',{'rate':2})
 p.goto(url,wait_until='domcontentloaded');print('DOM ready',flush=True);wait(p,'!loading');print('Game initialized',flush=True)
 p.evaluate("""()=>{Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',false);
 window.perfProbe={on:false,last:0,frames:[],draw:[],update:[],long:[]};
 const q=perfProbe,oldDraw=draw,oldUpdate=update;
 draw=function(...a){if(!q.on)return oldDraw(...a);let t=performance.now();try{return oldDraw(...a)}finally{q.draw.push(performance.now()-t)}};
 update=function(...a){if(!q.on)return oldUpdate(...a);let t=performance.now();try{return oldUpdate(...a)}finally{q.update.push(performance.now()-t)}};
 new PerformanceObserver(l=>{if(q.on)for(const e of l.getEntries())q.long.push(e.duration)}).observe({type:'longtask'});
 function f(t){if(q.on){if(q.last)q.frames.push(t-q.last);q.last=t}else q.last=0;requestAnimationFrame(f)}requestAnimationFrame(f)}""")
 p.wait_for_timeout(700)
 result['title']=sample(p,2);print('TITLE',result['title'],flush=True)
 p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&part()?.docs.length===34")
 for district,id in [('P','P01'),('A','M01'),('S','S07'),('T','T02'),('D','D07')]:
  assert p.evaluate('(id)=>wa.snapFor(id)',id)
  p.wait_for_timeout(750)
  result['scenes'][district]=sample(p,3);print(district,result['scenes'][district],flush=True);save()
 # Actual modal, not a synthetic mode flag. It should leave background stationary.
 p.click('#settings');wait(p,"wa.mode==='menu'")
 p.wait_for_timeout(700)
 clock=p.evaluate('wa.clock');result['menu']=sample(p,2);assert p.evaluate('wa.clock')==clock
 print('MENU',result['menu'],flush=True);p.click('#close');wait(p,"wa.mode==='world'")
 # Navigation microbenchmark: identical geometry, same ordered destinations.
 result['routes']=p.evaluate("""()=>{const points=R.districts.map(d=>d.walk),paths=[],dur=[];for(let i=0;i<points.length;i++)for(let j=0;j<points.length;j++)if(i!==j){const t=performance.now(),p=R.route(points[i],points[j]);dur.push(performance.now()-t);paths.push({i,j,path:p.map(q=>[q.x,q.y])})}return {dur,paths}}""")
 assert all(p['path'] for p in result['routes']['paths'])
 result['route_p95_ms']=pct(result['routes']['dur'],.95)
 result['route_total_ms']=round(sum(result['routes']['dur']),3)
 # Same deterministic circle of free()/segment() probes, plus real movement.
 result['collision_micro']=p.evaluate("""()=>{let seed=12345678,ok=0;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;const t=performance.now();for(let i=0;i<200000;i++){const x=rand()*R.world.w,y=rand()*R.world.h,r=[17,20,28,40][i%4];if(R.free(x,y,r))ok++}return {ok,ms:performance.now()-t}}""")
 # Repeated district switches with real route following (short sample plus longer separate soak).
 result['walking']=[];p.evaluate("wa.snapFor('P01')");p.wait_for_timeout(500)
 assert p.evaluate("wa.navigateDistrict('A')")
 result['moving']=sample(p,4);assert p.evaluate("R.free(wa.player.x,wa.player.y)")
 p.click('#settings');p.wait_for_timeout(600);cdp.send('HeapProfiler.collectGarbage')
 result['memory_after_warm']=metrics(cdp)
 result['backing']=p.evaluate("({w:C.width,h:C.height,cssW:C.clientWidth,cssH:C.clientHeight,dpr:renderDpr,scale})")
 if not mobile:
  # No giant world animation: measure the actual backing size while paused.
  p.set_viewport_size({'width':3840,'height':2160});p.wait_for_timeout(350)
  result['large_backing']=p.evaluate("({w:C.width,h:C.height,cssW:C.clientWidth,cssH:C.clientHeight,dpr:renderDpr,scale,bytes:C.width*C.height*4})")
  p.set_viewport_size(viewport);p.wait_for_timeout(350)
 result['runtime']=p.evaluate('wa.stats()');result['runtime'].pop('intervals',None);assert not result['errors'],result['errors']
 save();print('DONE',json.dumps({'route_total_ms':result['route_total_ms'],'collisions':result['collision_micro'],'backing':result['backing'],'large':result.get('large_backing'),'heap':result['memory_after_warm']},ensure_ascii=False),flush=True)
 b.close()
