"""Real-duration headless Chromium route; default 1800 measured seconds.
Run: python tests/p1-profile.py /path/to/chrome game.html result.json [seconds] [--warm-all|--warm-snaps]
Test machine not a substitute for the agreed real minimum hardware/browser.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import time,sys,random,json,platform,statistics,math,psutil

def wait(p,expr,seconds=25):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  if p.evaluate(expr):return True
  p.wait_for_timeout(100)
 return False

seconds=int(sys.argv[4]) if len(sys.argv)>4 else 1800
out=Path(sys.argv[3])
warm_all='--warm-all' in sys.argv[5:]
warm_snaps='--warm-snaps' in sys.argv[5:]
result={'target_seconds':seconds,'environment':{'platform':platform.platform(),'cpu':platform.processor(),'logical_cpus':psutil.cpu_count(),'viewport':[1366,768],'headless':True,'device_pixel_ratio':1},'samples':[],'district_changes':[],'error_events':[],'route_failures':[],'random_input_seconds':0,'random_input_events':0,'collisions':[]}
def save():
 out.write_text(json.dumps(result,ensure_ascii=False,indent=2))
def snapshot_metrics(cdp):
 return {d['name']:d['value'] for d in cdp.send('Performance.getMetrics')['metrics'] if d['name'] in ['JSHeapUsedSize','JSHeapTotalSize','JSEventListeners','Nodes','Documents','Frames','TaskDuration','ScriptDuration','LayoutCount']}
def percentile(hist,p):
 n=sum(hist);rank=math.ceil(n*p);acc=0
 for i,v in enumerate(hist):
  acc+=v
  if acc>=rank:return i/10
 return None
def sample(p,cdp,elapsed,base=False):
 data=p.evaluate("""()=>{const q=window.profile;return {hist:q.hist,frames:q.frames,intervalSum:q.intervalSum,over33:q.over33,longCount:q.longCount,longMax:q.longMax,longTotal:q.longTotal,hidden:q.hidden,prop:wa.prop.state,player:{x:wa.player.x,y:wa.player.y},bear:{x:wa.bear.x,y:wa.bear.y,state:wa.bear.state},district:R.districtAt(wa.player.x).id,invalid:q.invalid,worldStats:wa.stats().propCount,steps:q.steps}}""")
 hist=data.pop('hist');n=sum(hist);total=data['intervalSum']
 data.update({'elapsed_seconds':round(elapsed,2),'p95_ms':percentile(hist,.95) if n else None,'p99_ms':percentile(hist,.99) if n else None,'over33_3_pct':round(100*data['over33']/n,3) if n else None,'mean_fps':round(1000*n/total,3) if total else None,**snapshot_metrics(cdp)})
 data['pools']=p.evaluate("(()=>{const {intervals,frames,...rest}=wa.stats();return rest})()");result['samples'].append(data);save()
 print(json.dumps({k:data[k] for k in ['elapsed_seconds','district','frames','mean_fps','p95_ms','p99_ms','over33_3_pct','longCount','JSHeapUsedSize','JSEventListeners','invalid']},ensure_ascii=False),flush=True)

rng=random.Random(137)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 result['environment']['browser']=b.version
 ctx=b.new_context(viewport={'width':1366,'height':768},device_scale_factor=1)
 p=ctx.new_page()
 p.on('pageerror',lambda e:result['error_events'].append(str(e)))
 p.on('dialog',lambda a:(result['error_events'].append('Unexpected dialog: '+a.message),a.dismiss()))
 p.goto(Path(sys.argv[2]).resolve().as_uri())
 assert wait(p,"typeof loading!=='undefined'&&!loading"),'startup'
 p.click('#catalog');p.click('#test36');assert wait(p,"wa.mode==='world'&&part()?.docs.length===34"),'test fixture'
 p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);document.querySelector('#world').focus()")
 cdp=ctx.new_cdp_session(p);cdp.send('Performance.enable')
 # Warm the visible renderer, let the first periodic save settle, and force
 # a GC once before the baseline, not during the measured frame stream.
 warm_start=time.monotonic()
 p.wait_for_timeout(15000);cdp.send('HeapProfiler.collectGarbage')
 result['baseline']=snapshot_metrics(cdp);result['warmup_seconds']=15
 if warm_snaps:
  result['initial_park_gc']=result['baseline']
  for id in ['P01','M01','S07','T02','D07','P01']:
   assert p.evaluate('(id)=>wa.snapFor(id)',id);p.wait_for_timeout(900)
  result['warmup_method']='safe anchor snapshots in all five districts'
 if warm_all:
  result['initial_park_gc']=result['baseline']
  # Traverse every district to populate renderer and navigation caches.
  for target in 'ASTDP':
   assert p.evaluate('(id)=>wa.navigateDistrict(id)',target),target
   assert wait(p,f"R.dist(wa.player,R.districts.find(d=>d.id==='{target}').walk)<13",85),target
  p.wait_for_timeout(5000)
 p.evaluate("""()=>{const q=window.profile={hist:Array(10001).fill(0),frames:0,intervalSum:0,over33:0,longCount:0,longMax:0,longTotal:0,hidden:0,invalid:0,steps:0};let last=0;const obs=new PerformanceObserver(list=>{for(const t of list.getEntries()){q.longCount++;q.longMax=Math.max(q.longMax,t.duration);q.longTotal+=t.duration}});obs.observe({type:'longtask'});function tick(t){if(document.hidden){q.hidden++;last=0}else if(wa.mode==='world'){if(last){const dt=t-last;q.hist[Math.min(10000,Math.round(dt*10))]++;q.frames++;q.intervalSum+=dt;if(dt>33.3)q.over33++}last=t;q.steps++;if(!R.free(wa.player.x,wa.player.y)||!['carried','ground','autonomy','repair'].includes(wa.prop.state))q.invalid++}else last=0;requestAnimationFrame(tick)}requestAnimationFrame(tick);document.addEventListener('visibilitychange',()=>last=0)}""")
 if warm_all or warm_snaps:
  # Include the measurement structures in the GC baseline on both sides.
  p.wait_for_timeout(1500);cdp.send('HeapProfiler.collectGarbage')
  result['baseline']=snapshot_metrics(cdp);result['warmup_seconds']=round(time.monotonic()-warm_start,2)
  p.evaluate("()=>{const q=window.profile;q.hist.fill(0);for(const k of ['frames','intervalSum','over33','longCount','longMax','longTotal','hidden','invalid','steps'])q[k]=0}")
 start=time.monotonic();last_sample=0;district='P';plan=list('ASTDT SAPASTD'.replace(' ',''));route_index=0;target=None;target_started=0;random_start=None;random_end=None;next_random=0;held=None
 sample(p,cdp,0)
 while True:
  elapsed=time.monotonic()-start
  if elapsed>=seconds:break
  # Twelve natural district crossings, then sustained seeded keyboard input.
  current=p.evaluate("R.districtAt(wa.player.x).id")
  if current!=district:
   result['district_changes'].append({'at':round(elapsed,2),'from':district,'to':current});district=current
  if route_index<len(plan):
   if target is None:
    target=plan[route_index]
    if not p.evaluate("(id)=>wa.navigateDistrict(id)",target):
     result['route_failures'].append({'target':target,'at':round(elapsed,2),'reason':'navigate returned false'})
     target=None;route_index+=1
    else:target_started=elapsed
   elif p.evaluate("(id)=>R.dist(wa.player,R.districts.find(d=>d.id===id).walk)<13",target):
    route_index+=1;target=None
   elif elapsed-target_started>85:
    result['route_failures'].append({'target':target,'at':round(elapsed,2),'reason':'85s timeout'});route_index+=1;target=None
  else:
   if random_start is None:
    random_start=elapsed;random_end=min(seconds,random_start+600);print('RANDOM_INPUT_START',round(random_start,2),flush=True)
   if elapsed<random_end and elapsed>=next_random:
    if held:p.keyboard.up(held)
    held=rng.choice(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',None])
    if held:p.keyboard.down(held)
    result['random_input_events']+=1;next_random=elapsed+rng.uniform(.25,.95)
   elif elapsed>=random_end and held:
    p.keyboard.up(held);held=None;print('RANDOM_INPUT_END',round(elapsed,2),flush=True)
   result['random_input_seconds']=round(max(0,min(elapsed,random_end)-random_start),2)
   # Continue periodically walking between districts after random segment.
   if elapsed>=random_end and int(elapsed)%45==0 and not p.evaluate('wa.walking'):
    p.evaluate('(id)=>wa.navigateDistrict(id)',rng.choice(list('PASTD')))
  if elapsed-last_sample>=60:
   sample(p,cdp,elapsed);last_sample=elapsed
  p.wait_for_timeout(220)
 if held:p.keyboard.up(held)
 # Stop frame sampling before final forced GC. Keep full distribution in the
 # previous sample; GC excluded from the measured runtime.
 elapsed=time.monotonic()-start;sample(p,cdp,elapsed);cdp.send('HeapProfiler.collectGarbage')
 result['final_gc']=snapshot_metrics(cdp)
 result['actual_seconds']=round(elapsed,2)
 result['heap_growth_gc_pct']=round(100*(result['final_gc']['JSHeapUsedSize']/result['baseline']['JSHeapUsedSize']-1),2)
 result['status']='complete' if elapsed>=seconds else 'partial';save();b.close()
 print('PROFILE_DONE',json.dumps({'elapsed_seconds':result['actual_seconds'],'district_changes':len(result['district_changes']),'random_input_seconds':result['random_input_seconds'],'route_failures':result['route_failures'],'heap_growth_gc_pct':result['heap_growth_gc_pct'],'errors':result['error_events']},ensure_ascii=False),flush=True)
