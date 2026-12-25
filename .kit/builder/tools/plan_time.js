// Time estimates are editable assumptions, not measured student performance.
if(typeof module!=='undefined'){var {calibratedMinutes,workloadAudit}=require('./routes');}
const STAGES={review:'review',1:'primary',2:'basic',3:'deep',4:'test'};
const LEVELS={basic:1.35,medium:1,strong:0.8,mixed:1.15};
function estimateTask(t,level='medium'){return calibratedMinutes(t,level);}
function planProject(source,{duration=source.duration,level=source.planning?.level||'medium',counts=Object.keys(source.routes||{}).map(Number),reservePercent=source.planning?.reservePercent??15}={}){
 if(![30,45,60,75,90,120].includes(duration)||!Object.hasOwn(LEVELS,level)||!Number.isFinite(reservePercent)||reservePercent<0||reservePercent>40)throw Error('Некорректные параметры планирования');
 if(!counts.length||!source.routes||counts.some(n=>!source.routes[n]))throw Error('Нужны заранее подготовленные маршруты');
 const d=JSON.parse(JSON.stringify(source)),tasks=new Map(d.units.flatMap(u=>u.tasks.map(t=>[t.id,t]))),report=[];
 d.duration=duration;d.planning={level,reservePercent};d.routes=Object.fromEntries(counts.map(n=>[n,d.routes[n]]));if(!counts.includes(d.count))d.count=counts[0];
 const active=d.enabled.map(String);
 for(const [n,lessons] of Object.entries(d.routes))lessons.forEach((l,i)=>{
  const buffer=Math.ceil(duration*reservePercent/100),theory=active.includes('notes')?Math.min(12,Math.max(4,Math.round(duration*.15))):0;
  const budgets={},omitted={},selected={},issues=[];let total=buffer+theory;
  const keys=['review','1','2','3','4'].filter(k=>active.includes(k));
  const pools=Object.fromEntries(keys.map(k=>[k,l.stages[k].map(r=>({r,m:estimateTask(tasks.get(r.task),level)}))]));
  for(const k of keys){selected[k]=[];budgets[k]=0;if(!pools[k].length){issues.push('Пустой этап '+k);continue;}const mandatory=pools[k].filter(x=>x.r.locked);if(!mandatory.length)mandatory.push(pools[k][0]);pools[k]=pools[k].filter(x=>!mandatory.includes(x));for(const item of mandatory){selected[k].push(item.r);budgets[k]+=item.m;total+=item.m;}}
  // Preserve order and stage coverage; round robin avoids consuming all time in one stage.
  let changed=true;while(changed){changed=false;for(const k of keys){const item=pools[k][0];if(item&&total+item.m<=duration){pools[k].shift();selected[k].push(item.r);budgets[k]+=item.m;total+=item.m;changed=true;}}}
  for(const k of keys){omitted[k]=pools[k].map(x=>x.r.task);l.stages[k]=l.stages[k].filter(r=>selected[k].includes(r));}
  if(total>duration)issues.push('Даже минимальный набор превышает длительность на '+(total-duration)+' мин');
  const audit=workloadAudit(d,l,level,reservePercent);l.timePlan={...audit,omitted,issues:[...new Set([...issues,...audit.issues])]};
  report.push({route:+n,lesson:i+1,title:l.title,...l.timePlan,homework:l.stages.homework.length});
 });
 return {project:d,report};
}
if(typeof module!=='undefined')module.exports={estimateTask,planProject};
