const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync(__dirname+'/../bank-donor.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../model.js','utf8'));
require('../recursive-tree.js');
const R=globalThis.Refactor,T=globalThis.RecursiveTree,o=R.gardenObjects.find(o=>o.id==='garden-tree-1');
const visible=p=>p.trees.filter(q=>q.alpha>.005&&q.w>.1);
const same=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-8;
test('A02 5-second cycle, 4 distinct parents and 4 attached grandchildren',()=>{
 assert.equal(T.PERIOD,5);
 assert.equal(visible(T.cycle(1.5)).length,4);
 assert.equal(visible(T.cycle(3.2)).length,8);
 assert.deepEqual(T.cycle(0,true),T.cycle(19,true));
 assert.equal(visible(T.cycle(0,true)).length,8);
 for(let t=0;t<5;t+=.013){
  const a=T.cycle(t),b=T.cycle(t+5),v=visible(a);
  assert.ok(v.length<=8);assert.equal(v.length,visible(b).length);
  for(const p of a.trees){
   assert.ok(same(p,b.trees[p.id]));
   if(p.parent!=null&&p.alpha>.005){
    const parent=a.trees[p.parent],s=T.slots[p.id];assert.equal(parent.level,1);
    assert.ok(parent.growth>=p.growth-1e-8);
    assert.ok(same(p.root,{x:parent.x+s.twig.x*parent.growth,y:parent.y+s.twig.y*parent.growth}));
   }
  }
 }
});
test('A02 all nine tree silhouettes stay inside world, no overlapped full-size mini silhouettes',()=>{
 assert.ok(o.y-o.w*T.ASPECT>8);
 const full=visible(T.cycle(3.2));
 const bounds=p=>({left:o.x+p.x-p.w/2,right:o.x+p.x+p.w/2,top:o.y+p.y-p.w*T.ASPECT,bottom:o.y+p.y});
 for(let t=0;t<5;t+=.019)for(const p of visible(T.cycle(t))){
  const b=bounds(p);assert.ok(b.top>=8&&b.left>R.districts[1].start&&b.right<R.districts[2].start&&b.bottom<R.world.h);
 }
 for(let i=0;i<full.length;i++)for(let j=i+1;j<full.length;j++){
  const a=bounds(full[i]),b=bounds(full[j]);
  const overlap=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
  const minArea=Math.min((a.right-a.left)*(a.bottom-a.top),(b.right-b.left)*(b.bottom-b.top));
  assert.ok(overlap/minArea<.12,JSON.stringify({i,j,overlap,minArea}));
 }
 assert.ok(R.free(R.anchors.A02.x,R.anchors.A02.y,20));
 for(const r of [17,20]){const path=R.route({x:1150,y:480},R.anchors.A02,r);assert.ok(path.length);let q={x:1150,y:480};for(const p of path){assert.ok(R.segment(q,p,r));q=p}}
});
test('A02 repair preserves exact starting pose; no new copies; fruit stable for all phases',()=>{
 for(let t=0;t<5;t+=.025){
  const start=T.cycle(t),first=T.repair(t,0);
  assert.deepEqual(first.trees,start.trees);
  let prev=start.trees;
  for(let u=.012;u<T.DURATION;u+=.012){
   const f=T.repair(t,u);
   assert.ok(visible(f).length<=visible(start).length);
   for(const p of f.trees){assert.ok(p.w<=prev[p.id].w+1e-8);assert.ok(p.alpha<=start.trees[p.id].alpha+1e-8);assert.ok(p.w>=0);assert.ok(p.y-p.w*T.ASPECT+o.y>=8)}
   prev=f.trees;
  }
  assert.deepEqual(T.repair(t,T.DURATION),T.fixed());
  assert.deepEqual(T.repair(t,.1,true),T.fixed());
 }
 assert.equal(T.fixed().fruit.length,8);assert.equal(T.fixed().trees.length,0);
 for(const f of T.fixed().fruit)assert.ok(Math.abs(f.x)<o.w/2&&f.y>=-o.w*T.ASPECT&&f.y<0);
});
test('A02 old exact v1 repair parameters remain valid; other coordinates rejected',()=>{
 const tasks=Array.from({length:36},(_,i)=>({id:'tree'+i,type:'number',prompt:'1+1',answers:['2'],options:[],hints:[],images:[]}));
 const a=R.createAssignment({schemaVersion:1,title:'Проверка',tasks,settings:{count:36,shuffle:false,frequency:'normal'}},36,false,R.NORMATIVE_ALGORITHM);
 const pt=a.parts[0],d=pt.docs.find(x=>x.bugId==='A02');assert.ok(d);
 let n=R.applyAttempt(a,pt.partId,d.taskId,'2','a02-correct').next,doc=n.parts[0].docs.find(x=>x.bugId==='A02');
 assert.ok(R.verifySnapshot(n));
 assert.deepEqual(doc.recipe.params,R.repairParams('A02'));
 doc.recipe.params={districtId:'A',anchorId:'A02-anchor',target:{x:1355,y:120},approach:{x:1350,y:175}};
 assert.ok(R.verifySnapshot(n));
 doc.recipe.params.target.x=1354;assert.ok(!R.verifySnapshot(n));
});
