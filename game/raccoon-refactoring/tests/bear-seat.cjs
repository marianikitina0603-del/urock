const test=require('node:test');
const assert=require('node:assert/strict');
require('../bear-seat.js');
const S=globalThis.BearSeat;
test('M01 entry/repair: continuous hip, shared seat contact and load',()=>{
 const entry=Array.from({length:921},(_,i)=>S.entry(i/1000));
 const initial=S.hover(2.24);
 const a=Array.from({length:3251},(_,i)=>S.repair(i/1000,initial));
 assert.equal(entry[0].y,S.STAND_HIP);
 assert.equal(entry.at(-1).y,S.SEAT_Y-S.GAP);
 assert.equal(a[0].y,initial.y);
 assert.equal(a[680].y,S.SEAT_Y);
 assert.equal(a[940].load,S.MAX_LOAD);
 for(const p of a.filter(p=>['compress','rest'].includes(p.stage))) assert.equal(p.y,S.SEAT_Y+p.load);
 assert.equal(a.at(-1).y,S.STAND_HIP);
 assert.equal(a.at(-1).load,0);
 for(const poses of [entry,a]) for(let i=1;i<poses.length;i++) {
  assert.ok(Math.hypot(poses[i].x-poses[i-1].x,poses[i].y-poses[i-1].y)<.4);
  assert.ok(Math.abs(poses[i].load-poses[i-1].load)<.1);
  assert.ok(poses[i].blend>=0&&poses[i].blend<=1);
 }
});
test('M01 interrupted approach and departure unload without snapping',()=>{
 for(const t of [.1,.5,.9,1,3]){
  const initial=S.entry(t),a=Array.from({length:951},(_,i)=>S.release(i/1000,initial,false,t));
  assert.equal(a[0].y,initial.y);
  assert.deepEqual(a.at(-1),S.stand());
  assert.ok(a.every(p=>p.load===0));
  for(let i=1;i<a.length;i++)assert.ok(Math.abs(a[i].y-a[i-1].y)<.6);
 }
 assert.deepEqual(S.repair(.95,S.hover(1),true),S.stand());
 assert.deepEqual(S.release(0,S.hover(1),true),S.stand());
 assert.equal(S.entry(0,true).y,S.entry(5,true).y);
});
