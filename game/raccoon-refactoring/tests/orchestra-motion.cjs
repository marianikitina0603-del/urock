const test=require('node:test'),assert=require('node:assert/strict');
require('../orchestra-motion.js');
const O=globalThis.OrchestraMotion,near=(a,b,tol=1e-6)=>Math.abs(a-b)<tol,
 circle=(a,b)=>Math.min(Math.abs(a-b),1-Math.abs(a-b));
test('T02: independent 6 s cycle and distinct static signatures',()=>{
 for(let t=0;t<6;t+=.037)O.active(t).forEach((p,i)=>assert(circle(p,O.active(t+6)[i])<1e-6));
 assert.deepEqual(O.RATES.map(r=>r*6),[2,3,4]);
 assert.deepEqual(O.state(0,true,true),O.state(15,true,true));
 assert.deepEqual(O.state(0,true,true).marks,[2,3,4]);
 assert.deepEqual(O.state(0,false,true).marks,[6,6,6]);
});
test('T02: alignment stays continuous and strictly advances for any initial phase',()=>{
 for(let start=0;start<6;start+=.011){
  for(let i=0;i<3;i++){
   assert(near(O.unwrapped(start,0,i),O.active(start)[i]));
   let prev=O.unwrapped(start,0,i);
   for(let t=.006;t<=O.ALIGN+.02;t+=.006){let v=O.unwrapped(start,t,i);assert(v>prev);assert((v-prev)/.006<2);prev=v}
   assert(near((O.unwrapped(start,.00001,i)-O.unwrapped(start,0,i))/.00001,O.RATES[i],.0001));
   assert(near((O.unwrapped(start,O.ALIGN,i)-O.unwrapped(start,O.ALIGN-.00001,i))/.00001,O.COMMON,.0001));
  }
  assert.deepEqual(O.repair(start,O.ALIGN),[0,0,0]);
  for(let t=O.ALIGN;t<O.DURATION+.5;t+=.1)assert.deepEqual(O.repair(start,t),O.fixed(t-O.ALIGN));
 }
});
test('T02: bow travels, fingers alternate and drumsticks make alternating contacts',()=>{
 const g=(i,p)=>O.gesture(i,p);
 assert.equal(g(0,0).stroke,1);assert.equal(g(0,.5).stroke,-1);
 assert.equal(g(1,.25).upper,1);assert.equal(g(1,.25).lower,0);
 assert.equal(g(1,.75).lower,1);assert.equal(g(1,.75).upper,0);
 assert.equal(g(2,0).left,0);assert(g(2,0).right>.98);
 assert.equal(g(2,.5).right,0);assert(g(2,.5).left>.98);
 for(let i=0;i<3;i++)assert.deepEqual(g(i,0),g(i,1));
});
