const test=require('node:test'),assert=require('node:assert/strict');
require('../ornament-motion.js');const M=OrnamentMotion;
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
const same=(a,b,tol)=>{near(a.x,b.x,tol);near(a.y,b.y,tol)};
function sameDecal(a,b){
 assert.equal(a.kind,b.kind);same(a,b);near(a.w,b.w);near(a.h,b.h)
}
test('D01: complete four-second swap, two distinct full motif groups, stable sample tiles',()=>{
 const orig=M.frame('D01',0,0),swapped=M.frame('D01',1.5,0);
 assert.equal(orig.v,0);assert.equal(swapped.v,1);
 same(swapped.decals[0],M.D01.origins[1]);same(swapped.decals[1],M.D01.origins[0]);
 assert.deepEqual(swapped.decals.map(d=>d.kind),['rings','band']);
 for(let t=0;t<4;t+=.011){
  const a=M.frame('D01',t,0),b=M.frame('D01',t+4,0);
  assert.equal(a.decals.length,2);a.decals.forEach((d,i)=>{sameDecal(d,b.decals[i]);assert.ok(d.w>=43);sameDecal(a.samples[i],orig.samples[i])})
 }
});
test('D01: pattern groups do not overlap midway through swap',()=>{
 const q=M.frame('D01',.38,0);near(q.v,.5);
 const [a,b]=q.decals;assert.ok(Math.abs(a.y-b.y)>(a.h+b.h)/2)
});
test('D07: five-second period, three separate motifs exactly at apron sockets; no duplicates',()=>{
 const fixed=M.frame('D07',0,1),leaked=M.frame('D07',2.75,0);
 assert.equal(leaked.v,1);assert.deepEqual(leaked.decals.map(d=>d.kind),['ring','triangle','zigzag']);
 leaked.decals.forEach((d,i)=>{same(d,M.D07.destinations[i]);assert.equal(d.onApron,true);assert.ok(d.w>=16.5);same(fixed.decals[i],M.D07.origins[i]);assert.equal(fixed.decals[i].onApron,false)});
 for(let t=0;t<5;t+=.011){const a=M.frame('D07',t,0),b=M.frame('D07',t+5,0);assert.equal(a.decals.length,3);a.decals.forEach((d,i)=>sameDecal(d,b.decals[i]))}
});
test('D07: apron destinations and all enclosing boxes stay inside apron mask',()=>{
 const poly=M.D07.apronMask;
 function inside(x,y){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)c=!c}return c}
 for(const d of M.frame('D07',2.75,0).decals){
  // Ring uses a circle, triangle a triangle, and zigzag a band. The
  // conservative inset corners also verify the safe painted panel.
  const points=d.kind==='ring'?Array.from({length:24},(_,i)=>[d.x+Math.cos(i*Math.PI/12)*d.w/2,d.y+Math.sin(i*Math.PI/12)*d.h/2]):d.kind==='triangle'?[[d.x,d.y-d.h*.48],[d.x-d.w*.48,d.y+d.h*.43],[d.x+d.w*.48,d.y+d.h*.43]]:[[d.x-d.w/2,d.y-d.h/2],[d.x+d.w/2,d.y-d.h/2],[d.x-d.w/2,d.y+d.h/2],[d.x+d.w/2,d.y+d.h/2]];
  assert.ok(points.every(([x,y])=>inside(x,y)),d.kind)
 }
 near(M.D07.tiger.y-M.D07.tiger.h+(478/512)*M.D07.tiger.h,M.D07.tiger.groundY)
});
test('both repairs start at real phase and return monotonically, with no change to samples',()=>{
 for(const [id,period,repair] of [['D01',M.D01_PERIOD,M.D01_REPAIR],['D07',M.D07_PERIOD,M.D07_REPAIR]])for(let s=0;s<period;s+=.053){
  const a=M.frame(id,s,0),b=M.frame(id,s,0,false,0);a.decals.forEach((d,i)=>sameDecal(d,b.decals[i]));
  let last=a.v;for(let j=0;j<=100;j++){const e=j/100*repair,q=M.frame(id,s+e,j/100,false,e);assert.ok(q.v<=last+1e-10);last=q.v}
  near(last,0);const fixed=M.frame(id,0,1),end=M.frame(id,s+repair,1,false,repair);fixed.decals.forEach((d,i)=>sameDecal(d,end.decals[i]))
 }
});
test('reduced mode static, full swap/leak, empty silhouettes only for active D07',()=>{
 for(const id of ['D01','D07'])for(const f of [0,1])assert.deepEqual(M.frame(id,0,f,true),M.frame(id,999,f,true));
 assert.equal(M.frame('D01',0,0,true).v,1);assert.equal(M.frame('D07',0,0,true).v,1);
 assert.deepEqual(M.frame('D07',0,0,true).empty.map(d=>d.kind),['ring','triangle','zigzag']);
 assert.deepEqual(M.frame('D07',0,1,true).empty,[]);
});
