const test=require('node:test'),assert=require('node:assert/strict');
require('../scale-coin-motion.js');const M=ScaleCoinMotion;
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
const same=(a,b,tol)=>{near(a.x,b.x,tol);near(a.y,b.y,tol)};
function arm(q){
 near(Math.hypot(q.elbow.x-q.shoulder.x,q.elbow.y-q.shoulder.y),M.L1);
 near(Math.hypot(q.hand.x-q.elbow.x,q.hand.y-q.elbow.y),M.L2);
 if(q.coin?.held)same(q.hand,{x:q.coin.x+M.GRIP.x,y:q.coin.y+M.GRIP.y})
}
test('P06: all eight cabin widths invariant, exact six-second period, 0.7–1.3 height range',()=>{
 let lo=2,hi=0;
 for(let t=0;t<6;t+=.003){
  const a=M.wheel(t),b=M.wheel(t+6);
  a.cabins.forEach((c,i)=>{near(c.w,M.CABIN_W);near(c.scaleX,1);near(c.h,M.CABIN_H*c.scaleY);same(c,b.cabins[i]);near(c.scaleY,b.cabins[i].scaleY);lo=Math.min(lo,c.scaleY);hi=Math.max(hi,c.scaleY)})
 }
 near(lo,.7,.00001);near(hi,1.3,.00001)
});
test('P06: smooth decay of vertical amplitude without changing suspension geometry',()=>{
 for(let start=0;start<6;start+=.073){
  let last=1;
  for(let t=0;t<=100;t++){
   const a=M.wheel(start+t/100*M.WHEEL_REPAIR,t/100),b=M.wheel(start+t/100*M.WHEEL_REPAIR);
   a.cabins.forEach((c,i)=>{same(c,b.cabins[i]);near(c.w,b.cabins[i].w);near(c.scaleY,1+(b.cabins[i].scaleY-1)*(1-a.f))});
   assert.ok(1-a.f<=last+1e-8);last=1-a.f
  }
  assert.equal(last,0)
 }
});
test('S07: exact five-second cycle, physically reachable rigid joint lengths and attached square coin',()=>{
 for(let t=0;t<5;t+=.007){const a=M.active(t),b=M.active(t+5);arm(a);same(a.hand,b.hand);same(a.coin,b.coin);near(a.lean,b.lean);assert.equal(a.coin.roundness,0)}
 const against=M.active(1.8);near(against.coin.y+M.COIN_SIZE/2,M.MOUTH.y);near(against.coin.x,M.MOUTH.x);assert.ok(M.active(2.72).lean<0)
});
test('S07: repair starts at the real pose, coin stays held until release, arm never detaches',()=>{
 for(let s=0;s<5;s+=.053){
  const a=M.active(s),b=M.transition(s,0);same(a.coin,b.coin);same(a.hand,b.hand);same(a.shoulder,b.shoulder);same(a.elbow,b.elbow);near(a.lean,b.lean);
  let prev=0;
  for(let t=0;t<=M.COIN_REPAIR;t+=.013){
   const q=M.transition(s,t);arm(q);if(t<=M.RELEASE){assert.ok(q.coin.held);assert.ok(q.coin.roundness>=prev);prev=q.coin.roundness}
   else if(q.coin){assert.equal(q.coin.held,false);assert.equal(q.coin.roundness,1);near(q.coin.x,M.MOUTH.x)}
   else assert.ok(t>=M.DROP_END)
  }
  const q=M.transition(s,M.COIN_REPAIR);assert.deepEqual(q,M.fixed());assert.equal(q.stack,1)
 }
});
test('S07: release and settle are position continuous, coin really descends into mouth',()=>{
 for(let s=0;s<5;s+=.11)for(const t of [M.RELEASE,M.COIN_REPAIR]){
  const a=M.transition(s,t-1e-6),b=M.transition(s,t+1e-6);same(a.hand,b.hand,.001);same(a.elbow,b.elbow,.001);near(a.lean,b.lean,.001)
 }
 let y=-Infinity;for(let t=M.RELEASE+.001;t<M.DROP_END;t+=.01){const q=M.transition(1.8,t);assert.ok(q.coin.y>y);y=q.coin.y}assert.ok(y>M.MOUTH.y+M.COIN_SIZE/2)
});
test('Reduced motion: static comparison and correct final states',()=>{
 for(let f of [0,1])assert.deepEqual(M.wheel(0,f,true),M.wheel(99,f,true));
 assert.deepEqual(M.active(0,true),M.active(99,true));assert.deepEqual(M.transition(2,0,true),M.fixed(true));
 assert.ok(M.wheel(0,1,true).cabins.every(c=>c.scaleY===1&&c.scaleX===1))
});
require('../bayun-rig.js');const rig=BayunRig;
test('S07: sleeve is a continuous non-inverting mesh and the shoulder stays out of the tight fold',()=>{
 const area=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 function check(q){
  arm(q);
  const reach=Math.hypot(q.hand.x-q.shoulder.x,q.hand.y-q.shoulder.y);
  assert.ok(reach>16 && reach<M.L1+M.L2-1,reach);
  const strips=rig.mesh(q);
  assert.equal(strips.length,7);
  for(let i=0;i<strips.length;i++){
   const {d}=strips[i];
   assert.ok(area(d[0],d[1],d[2])>1 && area(d[1],d[3],d[2])>1,'sleeve mesh inverted');
   if(i){same(d[0],strips[i-1].d[2]);same(d[1],strips[i-1].d[3])}
  }
 }
 for(let t=0;t<M.COIN_PERIOD;t+=1/60)check(M.active(t));
 for(let s=0;s<M.COIN_PERIOD;s+=.053)for(let t=0;t<M.COIN_REPAIR;t+=1/60)check(M.transition(s,t));
 check(M.fixed())
});
test('S07: no sudden arm/paw rotation at 60 Hz, including release and resting pose',()=>{
 const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),delta=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
 function check(a,b){
  assert.ok(delta(angle(a.shoulder,a.elbow),angle(b.shoulder,b.elbow))<.075);
  assert.ok(delta(angle(a.elbow,a.hand),angle(b.elbow,b.hand))<.075);
  assert.ok(delta(rig.pawAngle(a),rig.pawAngle(b))<.035);
  assert.ok(Math.hypot(b.hand.x-a.hand.x,b.hand.y-a.hand.y)<1.5)
 }
 for(let t=0;t<M.COIN_PERIOD;t+=1/60)check(M.active(t),M.active(t+1/60));
 for(let s=0;s<M.COIN_PERIOD;s+=.053)for(let t=0;t<M.COIN_REPAIR;t+=1/60)check(M.transition(s,t),M.transition(s,t+1/60))
});
