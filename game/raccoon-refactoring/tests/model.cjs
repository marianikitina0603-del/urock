const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync(__dirname+'/../bank-donor.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../model.js','utf8'));
const R=globalThis.Refactor,task=(id='a',type='number',answers=['2'],options=[])=>({id,type,prompt:'Задача',answers,options,hints:[],images:[]});
const bank=(tasks)=>({schemaVersion:1,title:'Проверка',tasks,settings:{count:tasks.length,shuffle:false,frequency:'normal'}});
test('all 36 normative slots; every prefix balanced and unique',()=>{assert.equal(new Set(R.ORDER).size,36);for(let n=1;n<=36;n++){let q=R.normative(n);assert.deepEqual(q,R.ORDER.slice(0,n));let counts='PASTD'.split('').map(d=>q.filter(x=>x[0]===d).length);assert(Math.max(...counts)-Math.min(...counts)<=1);assert(counts.every(x=>x<=7))}});
test('split exhaustive B=0..2000, L=1..36',()=>{for(let b=0;b<=2000;b++)for(let l=1;l<=36;l++){let p=R.split(b,l);assert.equal(p.reduce((a,x)=>a+x,0),b);if(b){assert.equal(p.length,Math.ceil(b/l));assert(p[0]<=l&&p.at(-1)>0&&p[0]-p.at(-1)<=1)}}assert.deepEqual(R.split(37,36),[19,18]);assert.deepEqual(R.split(47,36),[24,23]);assert.deepEqual(R.split(100,36),[34,33,33]);assert.throws(()=>R.split(5,0))});
test('donor six automatic answer types; manual and wrong format',()=>{const opt=[{id:'A',text:'a'},{id:'B',text:'b'},{id:'C',text:'c'}];for(const [t,value] of [[task('a'),'02,00'],[task('a','text',['Радиус']),'радиус'],[task('a','unorderedNumbers',['-2','3']),'3;−2'],[task('a','sequence',['a','b']),'a;b'],[task('a','singleChoice',['B'],opt),['B']],[task('a','multipleChoice',['A','C'],opt),['C','A']]]){validateBank(bank([t]));assert.equal(check(t,value),'correct')}assert.equal(check(task(),'garbage'),'format');assert.equal(check(task(),'1'),'wrong');assert.equal(check(task('a','manual',[]),''),'manual')});
test('partial import with invalid ids, manual, html and identical content warning',()=>{const tasks=[task('valid'),task('copy'),task('dup'),task('dup'),task('m','manual',[]),{...task('bad'),prompt:'<script>alert(1)</script>'},task('','number',['1'])];let p=R.preview(bank(tasks));assert.equal(p.bank.tasks.length,2);assert.equal(p.rejected.length,5);assert.equal(p.warnings.length,1);assert.equal(R.preview(bank([])).bank.tasks.length,0);assert.throws(()=>R.preview({...bank([]),schemaVersion:2}));assert.throws(()=>R.preview({...bank([]),settings:{count:2,shuffle:false,frequency:'normal'}}))});
test('attempt idempotence, invalid format not attempted, 20 wrong, fixed once and first attempt immutable',()=>{let a=R.createAssignment(bank([task()]),5),pt=a.parts[0];assert.equal(R.applyAttempt(a,pt.partId,'a','?','bad').status,'format');for(let i=0;i<20;i++){let r=R.applyAttempt(a,pt.partId,'a','1','wrong'+i);assert.equal(r.status,'wrong');a=r.next}assert.equal(a.parts[0].docs[0].fixed,false);let r=R.applyAttempt(a,pt.partId,'a','2','right');a=r.next;assert.equal(a.parts[0].docs[0].attempts.length,21);assert.equal(a.parts[0].docs[0].attempts[0].result,'wrong');assert.equal(R.applyAttempt(a,pt.partId,'a','2','right').status,'duplicate');assert.equal(R.applyAttempt(a,pt.partId,'a','2','another').status,'closed');assert(R.completed(a))});
test('parts independent, all task IDs preserved, no early complete',()=>{let a=R.createAssignment(bank(Array.from({length:12},(_,i)=>task('t'+i))),5);assert.deepEqual(a.parts.map(x=>x.docs.length),[4,4,4]);assert.equal(new Set(a.parts.flatMap(p=>p.docs.map(d=>d.taskId))).size,12);for(let d of a.parts[1].docs)a=R.applyAttempt(a,a.parts[1].partId,d.taskId,'2',d.taskId).next;assert(a.parts[1].docs.every(d=>d.fixed));assert(!a.parts[0].docs.some(d=>d.fixed));assert(!R.completed(a))});
test('safe anchors connected and no tunneling through pond',()=>{const start={x:330,y:470};for(const a of Object.values(R.anchors)){assert(R.free(a.x,a.y));const path=R.route(start,a);assert(path.length);let from=start;for(const p of path){assert(R.segment(from,p),JSON.stringify([from,p]));from=p}}let a=R.move(start,0,-500);assert(R.free(a.x,a.y));assert(a.y>355)});
test('autonomy seven phase interruption + autonomous exact return and cooldown',()=>{for(const t of [0.2,2,4.4,6,7.2,9.3,11.6]){let s=R.newStool(),p={x:330,y:470};for(let i=0;i<Math.round((20+t)*60);i++)R.stoolTick(s,1/60,p,false,false);assert.equal(s.state,'autonomy',t);const original={...s.origin};R.stoolTick(s,.016,p,true,false);assert.equal(s.state,'carried');assert.equal(s.phase,'');assert.equal(s.x,original.x);assert.equal(s.origin,null)}let s=R.newStool(),p={x:330,y:470};for(let i=0;i<33*60;i++)R.stoolTick(s,1/60,p,false,false);assert.equal(s.state,'ground');assert.equal(s.x,384);assert.equal(s.y,476);assert(s.clock-s.lastStart<180);let old=s.clock;R.stoolTick(s,30,p,false,true);assert.equal(s.clock,old)});
test('10 minutes deterministic random movement and stool stability (simulated)',()=>{let s=R.newStool(),p={x:330,y:470},seed=34;for(let i=0;i<36000;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;let m=(seed>>>0)%7!==0;if(m)p=R.move(p,Math.sin(seed)*2,Math.cos(seed)*2);R.stoolTick(s,1/60,p,m,false);assert(R.free(p.x,p.y));assert(['carried','ground','autonomy'].includes(s.state));if(s.state==='ground')assert(R.free(s.x,s.y,28))}});
test('canonical hashing insensitive to object key order, arrays preserved',async()=>{assert.equal(await R.hash({x:1,y:2}),await R.hash({y:2,x:1}));assert.notEqual(await R.hash([1,2]),await R.hash([2,1]))});

test('P01/P03 four independent fixture combinations; P03 patch outside duck travel',()=>{for(const a of [false,true])for(const b of [false,true]){const v=R.pondLayers(a,b);assert.equal(v.duckDelay,a?1:0);assert.equal(v.textureSwapped,b);assert(v.textureMask.y+v.textureMask.ry<v.duckMask.y);assert(v.lawnMask.y-v.lawnMask.ry>v.duckMask.y+v.duckMask.h)}});
test('all seven phases can transfer sole prop directly to repair',()=>{for(const t of [.2,2,4.4,6,7.2,9.3,11.6]){let s=R.newStool(),p={x:330,y:470};for(let i=0;i<Math.round((20+t)*60);i++)R.stoolTick(s,1/60,p,false,false);assert.equal(s.state,'autonomy');R.cancelAutonomy(s,'repair');assert.equal(s.state,'repair');assert.equal(s.origin,null);assert.equal(s.phase,'')}});
test('Spasskaya travel, building collisions and district lookup',()=>{
 const old={x:330,y:470},street=R.districts.find(d=>d.id==='S');
 assert.equal(street.name,'Спасская улица');assert.equal(R.districtAt(street.walk.x).id,'S');assert.equal(R.districtForBug('S07').id,'S');
 assert(!R.free(2190,210));assert(!R.free(2300,475));assert(R.free(street.walk.x,street.walk.y));
 let from=old;for(const p of R.route(old,street.walk)){assert(R.segment(from,p));from=p}assert(R.dist(from,street.walk)<1);
});
test('new six-target fixture keeps legacy mapping compatible',()=>{
 const b=bank(Array.from({length:6},(_,i)=>task('s'+i)));
 const a=R.createAssignment(b,6,false,'p0-fixture-2'),old=R.createAssignment(b,5,false,'p0-fixture-1');
 assert.equal(a.algorithm,'p0-fixture-2');assert.equal(a.parts.length,1);assert.equal(new Set(a.parts[0].docs.map(d=>d.bugId)).size,6);
 assert(a.parts[0].docs.some(d=>d.bugId==='S07'));assert(old.parts.flatMap(p=>p.docs).every(d=>d.bugId!=='S07'));
});
test('park art footprints block trunks, benches and rides without moving the P01/P07 anchors',()=>{
 assert(R.parkObjects.length>=10);
 const rides=R.parkObjects.filter(o=>['carousel','ferris-wheel'].includes(o.id));
 assert.equal(rides.length,2);
 for(const o of rides){
  const center={x:o.foot.x+o.foot.w/2,y:o.foot.y+o.foot.h/2};
  assert(!R.free(center.x,center.y));
  const saved=R.safePosition(center);assert(R.free(saved.x,saved.y));assert(R.dist(saved,center)<100);
  const from={x:center.x,y:o.foot.y+o.foot.h+40};
  assert(R.free(from.x,from.y));assert(R.free(R.move(from,0,-200).x,R.move(from,0,-200).y));
 }
 for(const id of ['P01','P07']){const a=R.anchors[id];assert(R.free(a.x,a.y));assert(R.route({x:330,y:470},a).length)}
 const p={x:330,y:470};assert.deepEqual(R.safePosition(p),p);
});
test('garden bridge lane stays walkable in every animation phase; water and roots stay solid',()=>{
 const b=R.gardenBridge;
 assert(R.segment({x:b.left,y:b.y},{x:b.right,y:b.y},20));
 for(const f of [0,.25,.5,.75,1])for(let t=0;t<6;t+=.01){
  const pose=R.foxPose(t,f);
  assert(R.free(pose.x,pose.y,20));
  assert(pose.x>=b.left&&pose.x<=b.right);
  assert.equal(pose.y,b.y);assert(pose.opacity>=0&&pose.opacity<=1);
 }
 assert(R.foxPose(4,1).dir===-1);assert(R.foxPose(4,0).dir===1);
 assert(!R.free(1185,205));assert(!R.free(1185,385));assert(!R.free(1280,690));
 const old={x:1230,y:475};assert(R.free(R.safePosition(old).x,R.safePosition(old).y));
 for(const id of ['A01','A07','M01'])assert(R.free(R.anchors[id].x,R.anchors[id].y));
});
test('snapshot rejects invalid L, duplicate part/task/operation, unknown kind and damaged recipe; legacy attempt accepted',async()=>{
 const b=bank(Array.from({length:6},(_,i)=>task('v'+i)));let a=R.createAssignment(b,3,true);a.bankHash=await R.hash(b);
 const p=a.parts[0];a=R.applyAttempt(a,p.partId,p.docs[0].taskId,'2','op-1').next;assert(R.verifySnapshot(a));assert.notEqual(a.parts[0].docs[0].attempts[0].attemptId,'op-1');
 const cases=[x=>x.L=0,x=>x.parts[1].partId=x.parts[0].partId,x=>x.parts[1].docs[0].taskId=x.parts[0].docs[0].taskId,x=>x.operations.push('op-1'),x=>x.operations.push('orphan'),x=>x.parts[0].docs[0].recipe.variant='other',x=>x.parts[0].activeSeconds=-1,x=>x.parts[0].docs[0].hints=[999],x=>x.isDemo='true',x=>x.parts[0].docs[0].recipe.bankHash='different',x=>x.partIndex=1.5];
 for(const corrupt of cases){const x=structuredClone(a);corrupt(x);assert(!R.verifySnapshot(x),corrupt.toString())}
 const old=structuredClone(a),u=old.parts[0].docs[0].attempts[0];u.attemptId=u.operationId;delete u.operationId;assert(R.verifySnapshot(old));
 assert.throws(()=>R.preview({...b,kind:'report'}));
 const op={partId:p.partId,taskId:p.docs[0].taskId,bugId:p.docs[0].bugId,value:'2',operationId:'op-1'};
 assert(R.verifyPending(a,op));assert(!R.verifyPending(a,{...op,value:'1'}));assert(!R.verifyPending(a,{...op,assignmentId:'other'}));assert(!R.verifyPending(a,{...op,operationId:'op-2'}));
});
test('bank edges: zero, 100 / 101 tasks, size, CSV and TSV legacy contract',()=>{
 assert.equal(check(task('zero','number',['0']),'0'),'correct');
 const b=bank(Array.from({length:100},(_,i)=>task('t'+i)));assert.equal(R.preview(b).bank.tasks.length,100);
 assert.throws(()=>R.preview(bank([...b.tasks,task('extra')])));
 assert.throws(()=>R.preview({...b,title:'x'.repeat(20*1024*1024)}));
 assert.equal(csvBank('условие;ответ;тип\n"Сколько?";0;number').tasks[0].answers[0],'0');
 assert.equal(bankFromTable('условие\tответ\tтип\nСколько?\t0\tnumber','\t').tasks[0].answers[0],'0');
 assert.throws(()=>csvBank('"незакрытые кавычки'));
});
test('autonomous path rejected near flowerbed; clear path accepted, blocked context distance is not reachability',()=>{
 const p={x:320,y:620},s=R.newStool();for(let i=0;i<32*60;i++)R.stoolTick(s,1/60,p,false,false);
 assert.notEqual(s.state,'autonomy');assert.equal(s.lastStart,-180);
 assert(R.stoolTrajectorySafe({x:384,y:476},{x:330,y:470},1));
 assert(R.dist({x:705,y:404},R.anchors.P07)<87);assert(!R.segment({x:705,y:404},R.anchors.P07));
});
test('P1 catalogue mapping all L and B boundaries: ready 22 versus normative 36',()=>{
 for(const b of [1,5,36,37,47,100])for(let L=1;L<=36;L++){
  const src=bank(Array.from({length:b},(_,i)=>task('p'+i))), a=R.createAssignment(src,L,false,R.NORMATIVE_ALGORITHM);
  assert.deepEqual(a.parts.map(pt=>pt.docs.length),R.split(b,L));assert.deepEqual(a.parts.flatMap(pt=>pt.docs.map(d=>d.taskId)),src.tasks.map(t=>t.id));
  for(const pt of a.parts)assert.deepEqual(pt.docs.map(d=>d.bugId),R.normative(pt.docs.length));
  if(a.parts.every(pt=>pt.docs.length<=22)){const v=R.createAssignment(src,L,false,R.LEGACY_READY_ALGORITHM);for(const pt of v.parts)assert.deepEqual(pt.docs.map(d=>d.bugId),R.READY22.slice(0,pt.docs.length))}
  else assert.throws(()=>R.createAssignment(src,L,false,R.LEGACY_READY_ALGORITHM));
 }
 assert.equal(R.READY22.length,22);assert.equal(new Set(R.READY22).size,22);assert(R.READY22.every(x=>R.anchors[x]));assert.deepEqual(R.split(100,12),[12,11,11,11,11,11,11,11,11]);
});
test('early closure is not completion and prevents attempts',()=>{let a=R.createAssignment(bank([task()]),12,false,R.READY_ALGORITHM),pt=a.parts[0];assert.equal(R.statusOf(pt),'not-started');pt.closedEarly=true;assert.equal(R.statusOf(pt),'closed');assert.equal(R.applyAttempt(a,pt.partId,'a','2','p1').status,'closed');assert(!R.completed(a));assert(R.verifySnapshot(a))});
test('Theatre district 29 ready slots, legacy mapping and both walking radii',()=>{
 assert.equal(R.READY29.length,29);assert.equal(new Set(R.READY29).size,29);
 assert.deepEqual(R.READY29.filter(id=>!id.startsWith('T')),R.READY22);
 assert.equal(R.districtAt(2880).id,'T');assert.equal(R.districts.length,5);
 for(let n=1;n<=29;n++){
  const src=bank(Array.from({length:n},(_,i)=>task('t'+i))),a=R.createAssignment(src,n,false,R.LEGACY_THEATRE_ALGORITHM);
  assert.deepEqual(a.parts[0].docs.map(d=>d.bugId),R.READY29.slice(0,n));assert(R.verifySnapshot(a));
  if(n<=22){const old=R.createAssignment(src,n,false,R.LEGACY_READY_ALGORITHM);assert(R.verifySnapshot(old));assert.deepEqual(old.parts[0].docs.map(d=>d.bugId),R.READY22.slice(0,n))}
 }
 for(const id of R.READY29.filter(id=>id.startsWith('T'))){
  const a=R.anchors[id];assert.equal(R.districtForBug(id).id,'T');
  for(const r of [17,20]){assert(R.free(a.x,a.y,r),id);const path=R.route({x:2700,y:540},a,r);assert(path.length,id);let p={x:2700,y:540};for(const q of path){assert(R.segment(p,q,r),id+JSON.stringify(q));p=q}}
 }
 assert(!R.free(3480,240));assert(R.free(2880,540));assert(R.free(3450,540));
});
test('five districts and historical 36, 29 and 22 layouts remain exact; new layout has 34 slots',()=>{
 assert.notEqual(R.READY_ALGORITHM,R.NORMATIVE_ALGORITHM);assert.equal(R.ACTIVE_LIMIT,34);assert.deepEqual(R.ACTIVE_ORDER,R.ORDER.filter(id=>!['P05','S03'].includes(id)));assert.equal(R.districts.length,5);assert.equal(R.districtAt(4080).id,'D');
 assert.deepEqual(R.normative(36),R.ORDER);assert.equal(new Set(R.ORDER).size,36);
 for(let n=1;n<=36;n++){
  const src=bank(Array.from({length:n},(_,i)=>task('all'+i))), a=R.createAssignment(src,n,false,R.NORMATIVE_ALGORITHM);
  assert.deepEqual(a.parts[0].docs.map(d=>d.bugId),R.ORDER.slice(0,n));assert(R.verifySnapshot(a));
  if(n<=R.ACTIVE_LIMIT){const current=R.createAssignment(src,n,false);assert.deepEqual(current.parts[0].docs.map(d=>d.bugId),R.activeNormative(n));assert(R.verifySnapshot(current));}
  for(const [alg,expected] of [[R.LEGACY_READY_ALGORITHM,R.READY22],[R.LEGACY_THEATRE_ALGORITHM,R.READY29]]){
   if(n<=expected.length){const old=R.createAssignment(src,n,false,alg);assert.deepEqual(old.parts[0].docs.map(d=>d.bugId),expected.slice(0,n));assert(R.verifySnapshot(old))}
  }
 }
 for(const id of R.ORDER.filter(id=>id.startsWith('D'))){
  const a=R.anchors[id];assert.equal(R.districtForBug(id).id,'D');
  for(const r of [17,20]){assert(R.free(a.x,a.y,r),id);const path=R.route({x:3950,y:540},a,r);assert(path.length,id);let p={x:3950,y:540};for(const q of path){assert(R.segment(p,q,r),id+JSON.stringify(q));p=q}}
 }
 assert(R.free(4080,540));assert(R.free(4680,540));assert(!R.free(4700,200));
 for(const b of [37,47,100]){const src=bank(Array.from({length:b},(_,i)=>task('n'+i))),a=R.createAssignment(src,34,false,R.READY_ALGORITHM);assert.deepEqual(a.parts.map(pt=>pt.docs.length),R.split(b,34));assert(R.verifySnapshot(a))}
});

test('A07 visible broken round: complete forward leg, fade only on bank, hidden reset, reappearance',()=>{
 const b=R.gardenBridge,T=R.foxTiming,cycle=R.foxBrokenCycle;
 let prev=R.foxPose(0,0),far=false,hidden=false,reappear=false,maxVisibleStep=0;
 for(let t=.005;t<cycle*3;t+=.005){
  const p=R.foxPose(t,0);assert(R.free(p.x,p.y,20));assert.equal(p.dir,1);
  if(p.phase==='far-bank') {far=true;assert.equal(p.x,b.right);assert.equal(p.opacity,1);assert(!p.moving)}
  if(p.phase==='reset'){hidden=true;assert.equal(p.opacity,0);assert.equal(p.x,b.left)}
  if(p.phase==='reappear'){reappear=true;assert.equal(p.x,b.left);assert(!p.moving)}
  if(p.opacity>.05&&prev.opacity>.05)maxVisibleStep=Math.max(maxVisibleStep,Math.abs(p.x-prev.x));
  if(p.moving)assert(p.opacity===1);
  prev=p;
 }
 assert(far&&hidden&&reappear);assert(maxVisibleStep<1,maxVisibleStep);
 assert(!R.foxPose(4,0,true).moving);assert.equal(R.foxPose(4,0,true).opacity,1);
 assert(cycle>T.brokenLeg+T.farHold);
});
test('A07 correct answer from every sampled phase: reaches far bank then returns with continuous movement and without loss of opacity',()=>{
 const b=R.gardenBridge;
 for(let start=0;start<R.foxBrokenCycle;start+=.05){
  const initial=R.foxPose(start,0),first=R.foxRepairPose(initial,0);
  assert(Math.abs(first.x-initial.x)<1e-8);
  let prev=first,far=first.x===b.right,returned=false;
  for(let t=.01;t<=9;t+=.01){
   const p=R.foxRepairPose(initial,t);
   assert(R.free(p.x,p.y,20));assert(Math.abs(p.x-prev.x)<1.1,[start,t,p.x,prev.x]);
   assert(p.dist+1e-7>=prev.dist);
   if(t>.3)assert.equal(p.opacity,1);
   if(p.x>b.right-1e-6&&p.opacity===1)far=true;
   if(p.dir<0&&p.x<b.right-.01)assert(far,[start,t,p]);
   if(far&&p.x<=b.left+1e-6&&p.dir<0)returned=true;
   prev=p;
  }
  assert(far&&returned,[start,initial]);
 }
 const p=R.foxRepairPose(R.foxPose(4,0),1,true);assert(!p.moving&&p.opacity===1);
});

test('retired targets persist in legacy snapshots and recipes; new assignments preserve every bank task',async()=>{
 const src=bank(Array.from({length:36},(_,i)=>task('retired'+i))),old=R.createAssignment(src,36,false,R.NORMATIVE_ALGORITHM);
 old.bankHash=await R.hash(src);
 let a=old;for(const bug of R.RETIRED_IDS){const pt=a.parts[0],d=pt.docs.find(d=>d.bugId===bug),t=a.bank.tasks.find(t=>t.id===d.taskId);a=R.applyAttempt(a,pt.partId,d.taskId,t.answers[0],'op-'+bug).next;assert(a.parts[0].docs.find(q=>q.bugId===bug).fixed);assert(R.verifySnapshot(a))}
 assert.equal(a.parts[0].docs.length,36);assert.equal(a.bankHash,old.bankHash);
 const next=R.createAssignment(src,34,false);assert.equal(next.parts.length,2);assert.deepEqual(next.parts.flatMap(p=>p.docs.map(d=>d.taskId)),src.tasks.map(t=>t.id));
 assert(next.parts.every(p=>p.docs.every(d=>!R.isRetired(d.bugId))));assert(R.verifySnapshot(next));
 assert.throws(()=>R.createAssignment(src,36,false));
});
test('teacher allocation rotates all scenes, validates task bindings and preserves earlier assignments',()=>{
 const b=bank(Array.from({length:100},(_,i)=>task('q'+i)));
 for(let l=1;l<=34;l++)for(const random of [false,true]){
  const sizes=R.split(100,l),plan=R.scenePlan(sizes,random);
  R.validatePlan(plan,sizes);
  assert.equal(new Set(plan.flat().slice(0,34)).size,34);
  assert.equal(new Set(plan.flat().slice(34,68)).size,34);
  if(!random)assert.equal(plan[0][0],'P01');
 }
 const old=R.createAssignment(b,12);
 assert.equal(old.parts[1].docs[0].bugId,'P01');
 const scenePlan=R.scenePlan(R.split(100,12));
 scenePlan[0].reverse();
 const a=R.createAssignment({...b,scenePlan},12,false,R.SCENARIO);
 assert(R.verifySnapshot(a));assert.deepEqual(a.parts.flatMap(p=>p.docs.map(d=>d.bugId)),scenePlan.flat());
 const d=a.parts[0].docs[0],result=R.applyAttempt(a,a.parts[0].partId,d.taskId,'2','ok');
 assert(R.verifySnapshot(result.next));
 d.bugId='P01';assert(!R.verifySnapshot(a));
 for(const id of ['P05','S03','X01',null,scenePlan[0][1]]){
  scenePlan[0][0]=id;assert.throws(()=>R.createAssignment({...b,scenePlan},12,false,R.SCENARIO));
 }
});
