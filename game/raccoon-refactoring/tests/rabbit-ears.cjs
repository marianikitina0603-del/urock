const test=require('node:test');
const assert=require('node:assert/strict');
require('../rabbit-ears.js');
const R=globalThis.RabbitEars;
test('P07 active jump and post-landing lag, ordinary follow-through, reduced-motion',()=>{
 const bad=R.cycle(2.8,true),normal=R.cycle(2.8,false);
 assert.equal(bad.height,0);assert.equal(bad.pose,0);assert.ok(Math.abs(bad.flex)>.25);
 assert.equal(normal.flex,0);
 for(let t=0;t<5;t+=.005) {
  const b=R.cycle(t,true),f=R.cycle(t,false);
  assert.ok(Math.abs(f.flex)<=.12&&Math.abs(b.flex)<=.5);
  assert.equal(b.contact,false);assert.equal(f.contact,false);
  if(b.height>.001)assert.ok([2,3].includes(b.pose)&&t>=1.28&&t<=2.05);
 }
 assert.deepEqual(R.cycle(2,true,true),R.cycle(0,true,true));
 assert.deepEqual(R.cycle(3,false,true),R.cycle(0,false,true));
});
test('P07 repair exactly one contact, on ground, independent of start phase',()=>{
 for(let p=0;p<5;p+=.025){
  let contacts=0,prev=false;
  const initial=R.cycle(p,true),first=R.repair(0,p);
  assert.equal(first.pose,initial.pose);assert.equal(first.height,initial.height);
  assert.ok(Math.abs(first.flex-initial.flex)<1e-8);
  let last=first;
  for(let t=.005;t<=R.DURATION;t+=.005){
   const f=R.repair(t,p);
   if(f.contact&&!prev)contacts++;
   if(f.contact){assert.equal(f.pose,0);assert.equal(f.height,0);assert.equal(f.flex,1);assert.equal(f.artFrom,2);assert.equal(f.artTo,2)}
   assert.ok(Math.abs(f.flex-last.flex)<.07, JSON.stringify({p,t,from:last,to:f}));
   prev=f.contact;last=f;
  }
  assert.equal(contacts,1);
  assert.deepEqual(R.repair(R.DURATION,p),R.cycle(0,false));
  assert.deepEqual(R.repair(0,p,true),R.cycle(0,false,true));
 }
});
test('P07 crown socket invariant and warp invertible; no ear material below head',()=>{
 for(let p=0;p<4;p++)for(let f=-.5;f<=1;f+=.0625)for(let x=160;x<440;x+=16)for(let v=0;v<=220;v+=10){
  const q=R.deform(p,x,v,f),r=R.inverse(p,q.x,q.y,f);
  assert.ok(q.v>=0&&q.y<=R.crown(p,q.x)+1e-8);
  assert.ok(Math.abs(r.x-x)<1e-7&&Math.abs(r.y-(R.crown(p,x)-v))<1e-7);
  if(v===0){assert.equal(q.x,x);assert.equal(q.y,R.crown(p,x))}
 }
});
