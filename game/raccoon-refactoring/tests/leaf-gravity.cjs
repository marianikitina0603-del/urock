const test=require('node:test'),assert=require('node:assert/strict');
require('../leaf-gravity.js');require('../model.js');
const L=globalThis.LeafGravity,R=globalThis.Refactor,a={x:1190,y:725,dir:1,moving:false},b={x:1104,y:749};
const ground=from=>L.groundPoint(a,from,R.free,[b]);
const close=(p,q,d=1e-6)=>Math.hypot(p.x-q.x,p.y-q.y)<d;
test('A01 exact 4 s period, visible ascent and fixed descent; fade at wrap',()=>{
 for(let t=0;t<4;t+=.011){
  const u=L.cycle(t),n=L.cycle(t+.001),r=L.cycle(t-.001),again=L.cycle(t+4);
  for(let i=0;i<6;i++){
   assert.ok(close(u[i],again[i]));
   if(Math.min(u[i].alpha,n[i].alpha,r[i].alpha)>.02){assert.ok(n[i].y<u[i].y);assert.ok(r[i].y>u[i].y)}
  }
 }
 assert.deepEqual(L.frame(0,true,true),L.frame(1.7,true,true));
 assert.deepEqual(L.frame(0,false,true),L.frame(1.7,false,true));
});
test('A01 every repair start phase: exact source continuity, smooth reversal and one crown contact',()=>{
 for(let initial=0;initial<4;initial+=.027){
  const plan=L.create(initial,a,{allowHead:true,ground});
  const first=L.frame(initial,true,false,plan,0);
  assert.ok(close(first.special,L.cycle(initial)[plan.id]));assert.equal(first.regular[plan.id].alpha,0);
  assert.equal(first.special.alpha,plan.start.alpha);
  let entries=0,prev=false;
  for(let t=.005;t<L.DURATION;t+=.005){
   const f=L.frame(0,false,false,plan,t),p=f.special;
   if(p.contact&&!prev)entries++;
   if(p.contact)assert.ok(close(p,L.head(a)));
   if(p.rest){assert.ok(R.free(p.x,p.y,12));assert.ok(R.dist(p,a)>=55)}
   prev=p.contact;
  }
  assert.equal(entries,1);
  assert.deepEqual(L.frame(0,false,false,plan,L.DURATION).regular,L.cycle(L.rawAt(initial,L.DURATION)));
  assert.equal(L.frame(0,false,false,plan,L.DURATION).special,null);
 }
 const t=2.2,turn=L.TURN;assert.ok(L.rawAt(t,turn*.49)>L.rawAt(t,turn*.25));
 assert.ok(L.rawAt(t,turn*.75)<L.rawAt(t,turn*.51));
});
test('A01 ground-only and interrupted crown flight, no chase or repeated contact',()=>{
 assert.ok(L.eligible(a,true,true,true));
 assert.ok(Math.abs((L.head(a).x+L.head({...a,dir:-1}).x)/2-a.x)<1e-8);
 for(const i of [0,1,2]){const args=[true,true,true];args[i]=false;assert.ok(!L.eligible(a,...args))}
 assert.ok(!L.eligible({...a,moving:true},true,true,true));
 for(const at of [.01,.23,.7,1.4,1.6,2.1]){
  const p=L.create(1.2,a,{allowHead:true,ground}),before=L.pose(p,at);
  const moved={...a,x:a.x-38,dir:-1};
  L.redirect(p,at,f=>L.groundPoint(moved,f,R.free,[b]));
  assert.ok(close(L.pose(p,at),before));
  for(let t=at;t<L.DURATION;t+=.01){const f=L.pose(p,t);assert.equal(f.contact,false);if(f.rest){assert.ok(R.free(f.x,f.y,12));assert.ok(R.dist(f,moved)>=55)}}
 }
 const p=L.create(1.4,a,{allowHead:false,ground});for(let t=0;t<L.DURATION;t+=.01)assert.equal(L.pose(p,t).contact,false);
});
