const test=require('node:test'),assert=require('node:assert/strict');
require('../park-motion.js');
const P=globalThis.ParkMotion,near=(a,b,tol=1e-6)=>Math.abs(a-b)<tol,circle=(a,b,n)=>Math.min(Math.abs(a-b),n-Math.abs(a-b));
test('P01: one exact second of position and direction delay; fixed synchronized',()=>{
 for(let t=-1;t<20;t+=.037){
  const a=P.duck(t),b=P.duckAt(t-1),c=P.duck(t,1);
  assert.equal(a.delay,1);assert.deepEqual(a.reflection,b);assert.deepEqual(c.reflection,c.body);
  assert(near(P.duckAt(t).x,P.duckAt(t+P.DUCK_PERIOD).x));
  assert.equal(P.duckAt(t).dir,P.duckAt(t+P.DUCK_PERIOD).dir);
 }
 assert.deepEqual(P.duck(1,0,true),P.duck(10,0,true));
 assert(Math.abs(P.duck(0,0,true).body.x-P.duck(0,0,true).reflection.x)>110);
});
test('P01: continuous monotonic decrease in delay, stable fixed position at repair boundary',()=>{
 for(let start=0;start<6;start+=.079){
  let old=1;for(let t=0;t<P.DUCK_REPAIR;t+=.02){const p=P.duck(start+t,t/P.DUCK_REPAIR);assert(p.delay<=old+1e-9);old=p.delay;assert.deepEqual(p.reflection,P.duckAt(start+t-p.delay))}
  const p=P.duck(start+P.DUCK_REPAIR,1);assert.equal(p.delay,0);assert.deepEqual(p.reflection,p.body)
 }
});
test('P05: exact four-second spatial period, static mode and fixed boundaries',()=>{
 for(let t=0;t<20;t+=.031){const a=P.tileActive(t),b=P.tileActive(t+4);assert(circle(a.offset,b.offset,P.TILE_REPEAT)<1e-6);assert.equal(a.velocity,P.TILE_SPEED)}
 assert.deepEqual(P.tileActive(0,true),P.tileActive(12,true));
 assert.equal(P.tileFixed().velocity,0);assert(P.TRACK.w>=300&&P.TRACK.h>=85);
});
test('P05: continuous braking from arbitrary phase; no reversal, no jump at final frame',()=>{
 for(let start=0;start<4;start+=.017){
  assert(near(P.tileActive(start).offset,P.tileRepair(start,0).offset));
  let prev=P.tileRepair(start,0);
  for(let t=.007;t<P.TILE_REPAIR;t+=.007){const a=P.tileRepair(start,t),delta=P.mod(a.offset-prev.offset,P.TILE_REPEAT);assert(delta>=0&&delta<=P.TILE_SPEED*.007+1e-6);assert(a.velocity<=prev.velocity);prev=a}
  const final=P.tileRepair(start,P.TILE_REPAIR);assert.equal(final.velocity,0);assert.equal(final.offset,P.tileFixed(start).offset);
  assert.equal(P.tileRepair(start,P.TILE_REPAIR+1).offset,final.offset);
 }
});
