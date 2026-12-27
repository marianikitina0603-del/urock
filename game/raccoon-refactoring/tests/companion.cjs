/* Deterministic controller regression. Run: node tests/companion.cjs */
const assert=require('node:assert/strict');
require('../model.js');require('../companion.js');
const R=global.Refactor,B=global.BearCompanion;
const point=(x,y)=>({x,y});
const actor=(x,y,dir=1)=>({x,y,dir,moving:false,dist:0});
function simulate({name,player,bear,drive=()=>{},frames=360,dt=1/60}){
 const c=B.state();let flips=0,steps=0,maxStep=0,minGap=Infinity,blocked=0,restFlips=0,lastFlip=null,minFlipInterval=Infinity,plans=0,lastGoal=null;
 for(let i=0;i<frames;i++){
  const h=typeof dt==='function'?dt(i):dt,old={...bear},before={...player};
  drive(player,i,h,bear);
  const oldGap=R.dist(bear,player),wasFree=R.free(bear.x,bear.y,B.RADIUS);
  if(wasFree)B.tick(c,bear,player,h);else throw Error(name+' invalid start');
  const step=R.dist(old,bear);steps+=step;maxStep=Math.max(maxStep,step);minGap=Math.min(minGap,R.dist(bear,player));
  assert.ok(step<=255*h+1e-6,name+' teleport');
  assert.ok(R.segment(old,bear,B.RADIUS),name+' crossed obstacle');
  assert.ok(R.dist(bear,player)>=Math.min(B.SPACE,oldGap)-1e-6,name+' bear moved into player space');
  assert.ok(Math.abs((bear.dist-old.dist)-step)<1e-6,name+' gait not actual travel');
  if(bear.dir!==old.dir){flips++;assert.ok(step>0,name+' turn in place');if(lastFlip!==null)minFlipInterval=Math.min(minFlipInterval,(i-lastFlip)*h);lastFlip=i;if(R.dist(before,player)<.001&&i>120)restFlips++}
  if(c.goal!==lastGoal){if(c.goal)plans++;lastGoal=c.goal}
 }
 return {name,flips,restFlips,steps:+steps.toFixed(2),maxStep:+maxStep.toFixed(2),minGap:+minGap.toFixed(2),endGap:+R.dist(bear,player).toFixed(2),minFlipInterval:Number.isFinite(minFlipInterval)?+minFlipInterval.toFixed(3):null,plans,finalMoving:bear.moving,bear:point(bear.x,bear.y),player:point(player.x,player.y)};
}
const results=[];
function test(opts,check){const r=simulate(opts);check(r);results.push(r);return r}
const stationary=r=>{assert.equal(r.flips,0);assert.equal(r.steps,0);assert.equal(r.finalMoving,false)};
test({name:'reproduced 163 turns, boundary',player:actor(1680,550),bear:actor(1725,554)},stationary);
test({name:'reproduced 162 turns, rotunda',player:actor(1390,250,-1),bear:actor(1345,254,-1)},stationary);
test({name:'bear directly ahead, stationary',player:actor(630,490),bear:actor(680,490)},stationary);
test({name:'direction keys alternate without movement',player:actor(1680,550),bear:actor(1725,554),drive:(p,i)=>p.dir=i%2?1:-1},stationary);
test({name:'player overlaps then stops',player:actor(600,485),bear:actor(610,487)},stationary);
let grid=0;for(let x=1380;x<=1690;x+=10)for(let y=230;y<=550;y+=10)for(const dir of [-1,1]){
 const p=actor(x,y,dir),e=actor(x+dir*45,y+4,dir);
 if(!R.free(p.x,p.y)||!R.free(e.x,e.y,B.RADIUS))continue;
 stationary(simulate({name:'garden grid '+x+','+y+','+dir,player:p,bear:e,frames:180}));grid++;
}
function move(p,dx,dy){Object.assign(p,R.move(p,dx,dy));if(dx)p.dir=Math.sign(dx)}
const settles=r=>{assert.ok(r.endGap<=B.START+1,r.name+' failed to rejoin '+r.endGap);assert.ok(r.restFlips<=2,r.name+' repeated turns while stopped');assert.equal(r.finalMoving,false,r.name);assert.ok(r.flips<9,r.name+' repeated turns')};
test({name:'walk into bear, pass, then stop',player:actor(500,500),bear:actor(555,500),drive:(p,i,h)=>{if(i<125)move(p,145*h,0)}},r=>{settles(r);assert.ok(r.minGap>=37)});
test({name:'ordinary approach from a distance',player:actor(500,500),bear:actor(610,500),drive:(p,i,h)=>{if(i<125)move(p,145*h,0)}},r=>{settles(r);assert.ok(r.minGap>=B.SPACE)});
test({name:'walk toward bear, reverse, then stop',player:actor(500,500),bear:actor(555,500),frames:500,drive:(p,i,h)=>{if(i<33)move(p,145*h,0);else if(i<200)move(p,-145*h,0)}},settles);
test({name:'follower behind, running then stopping',player:actor(1800,580),bear:actor(1700,600),frames:600,drive:(p,i,h)=>{if(i<280)move(p,235*h,0)}},settles);
test({name:'rotunda between bear and stopped player',player:actor(1640,270),bear:actor(1385,270),frames:600},settles);
test({name:'bench between bear and stopped player',player:actor(1490,510),bear:actor(1490,335),frames:600},settles);
test({name:'cross bridge narrow strip',player:actor(1335,305),bear:actor(1035,305),frames:600},settles);
test({name:'variable frame intervals + near flowerbed',player:actor(1615,550),bear:actor(1685,560),frames:260,dt:i=>[.016,.033,.1,.008][i%4],drive:(p,i,h)=>{if(i<65)move(p,125*h,0)}},settles);
test({name:'blocked behind slot at street edge',player:actor(1720,435,-1),bear:actor(1805,445),frames:360},stationary);
const c=B.state(),e=actor(1370,460),goal=point(1490,435);
assert.ok(B.plan(point(1035,305),point(1335,305),null).length===1,'bridge route should be straight');
let reached=false;for(let i=0;i<600;i++){const old={...e};reached=B.approach(c,e,goal,1/60);assert.ok(R.segment(old,e,B.RADIUS));assert.ok(R.dist(old,e)<=148/60+1e-6);if(reached)break}assert.ok(reached,'M01 approach did not reach seat');
console.log(JSON.stringify({scenarios:results,stationaryGardenGrid:grid,m01Approach:reached},null,2));
