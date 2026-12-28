const test=require('node:test'),assert=require('node:assert/strict');
require('../garden-motion.js');const G=global.GardenMotion;
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
const same=(a,b,tol)=>{near(a.x,b.x,tol);near(a.y,b.y,tol)};
test('A04 stream returns to mouth, repeats every 4 s with bounded drops',()=>{
 for(let t=0;t<4;t+=.037){const a=G.water(t),b=G.water(t+4);assert.equal(a.drops.length,14);same(a.points[0],G.nozzle);same(a.points[3],G.mouth);a.drops.forEach((v,i)=>same(v,b.drops[i]));assert.deepEqual(a.bloom,[0,0,0])}
});
test('A04 turns continuously, all individual buds open monotonically',()=>{
 let last=G.water(0);for(let t=0;t<=100;t++){const a=G.water(.42,t/100);same(a.points[0],G.nozzle);assert.ok(a.bloom.every((x,i)=>x>=last.bloom[i]&&x<=1));last=a}same(last.points[3],G.landing);assert.deepEqual(last.bloom,[1,1,1])
});
test('A06 four second active loop, wing articulation, wider normal flight',()=>{
 for(let t=0;t<4;t+=.071)same(G.flightActive(t),G.flightActive(t+4));
 assert.notEqual(G.flightActive(0).wingL,G.flightActive(.05).wingL);
 assert.ok(G.flightFixed(1.5).x-G.flightFixed(4.5).x>120)
});
test('A06 continuous position and tangent across every seam, true offscreen departure for all initial phases',()=>{
 for(let start=0;start<4;start+=.079){
  const first=G.flightTransition(start,0),active=G.flightActive(start);same(first,active);near(first.vx,active.vx);near(first.vy,active.vy);
  for(const seam of [G.EXIT,G.RETURN,G.FLIGHT_REPAIR]){const a=G.flightTransition(start,seam-1e-6),b=G.flightTransition(start,seam+1e-6);same(a,b,.001);assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.001);near(a.vx,b.vx,.003);near(a.vy,b.vy,.003)}
  for(let t=G.EXIT;t<=G.RETURN;t+=.01)assert.ok(G.flightTransition(start,t).y+G.FLIGHT_RADIUS<0);
  same(G.flightTransition(start,G.FLIGHT_REPAIR),G.flightFixed(0))
 }
});
test('reduced motion is static for both states',()=>{
 for(let fix of [0,1])assert.deepEqual(G.water(0,fix,true),G.water(99,fix,true));
 assert.deepEqual(G.flightActive(0,true),G.flightActive(100,true));assert.deepEqual(G.flightFixed(0,true),G.flightFixed(100,true));assert.deepEqual(G.flightTransition(1,1,true),G.flightFixed(0,true))
});
