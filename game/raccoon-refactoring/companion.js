/* One owner of the bear's follow route, motion and facing.
 * Positions are ground sockets, in world units. The player remains free to
 * steer; the bear yields where possible and never chases a blocked slot. */
(function(g){
'use strict';
const R=g.Refactor, RADIUS=20, SPACE=48, STOP=105, START=132, GRID=20;
const dist=R.dist, point=p=>({x:p.x,y:p.y});
const free=p=>R.free(p.x,p.y,RADIUS);
function clearance(a,b,p){
 if(!p)return true;
 const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
 const dot=(a.x-p.x)*dx+(a.y-p.y)*dy;
 const k=len?R.clamp(-dot/len,0,1):0;
 const near=dist(a,p);
 // If the player walks into the bear's space, only allow separation.
 if(near<SPACE-1e-6)return dot>=-1e-6&&dist(b,p)>=near-1e-6;
 return Math.hypot(a.x+k*dx-p.x,a.y+k*dy-p.y)>=SPACE-1e-6;
}
function staticClear(a,b){
 if(!free(a)||!free(b))return false;
 // Exact segment vs. expanded rectangle; a 7px sampling grid can miss
 // a corner on the route but hit it during the next short movement step.
 const dx=b.x-a.x,dy=b.y-a.y,eps=1e-6;
 const xmin=Math.min(a.x,b.x),xmax=Math.max(a.x,b.x),ymin=Math.min(a.y,b.y),ymax=Math.max(a.y,b.y);
 for(const o of R.world.obstacles){
  if(xmax<o.x-RADIUS||xmin>o.x+o.w+RADIUS||ymax<o.y-RADIUS||ymin>o.y+o.h+RADIUS)continue;
  let lo=0,hi=1;
  for(const [v,d,min,max] of [[a.x,dx,o.x-RADIUS+eps,o.x+o.w+RADIUS-eps],[a.y,dy,o.y-RADIUS+eps,o.y+o.h+RADIUS-eps]]){
   if(Math.abs(d)<eps){if(v<min||v>max){hi=-1;break}}
   else {const t1=(min-v)/d,t2=(max-v)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)break}
  }
  if(lo<=hi)return false;
 }
 return true;
}
const clear=(a,b,p)=>staticClear(a,b)&&clearance(a,b,p);
function plan(a,b,p){
 if(!free(b)||p&&dist(b,p)<SPACE)return [];
 if(clear(a,b,p))return [point(b)];
 // Grid search with a continuous start/finish and tested edges. Unlike
 // rounding a socket to a cell, it handles narrow walkable strips.
 const k=(x,y)=>x+','+y,open=[],seen=new Map(),heur=q=>dist(q,b);
 function push(q){
  let i=open.length;open.push(q);
  while(i){let j=(i-1)>>1;if(open[j].f<=q.f)break;open[i]=open[j];i=j}open[i]=q;
 }
 function pop(){
  const q=open[0],last=open.pop();if(open.length){let i=0;while(i*2+1<open.length){let j=i*2+1;if(j+1<open.length&&open[j+1].f<open[j].f)j++;if(open[j].f>=last.f)break;open[i]=open[j];i=j}open[i]=last}return q;
 }
 const start={...point(a),cost:0,f:heur(a),prev:null};push(start);
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 let visits=0;
 while(open.length&&visits++<buildLimit(a,b)){
  const q=pop();if(q.id&&seen.get(q.id)!==q)continue;
  if(clear(q,b,p)){
   let out=[point(b)];for(let n=q;n.prev;n=n.prev)out.unshift(point(n));
   // Collapse unneeded turns without cutting corners or the player's space.
   let from=a,short=[];while(out.length){let i=out.length-1;while(i>0&&!clear(from,out[i],p))i--;if(!clear(from,out[i],p))return [];from=out[i];short.push(from);out.splice(0,i+1)}return short;
  }
  const gx=Math.round(q.x/GRID),gy=Math.round(q.y/GRID);
  for(const [dx,dy] of q.prev?dirs:[[0,0],...dirs]){
   const x=(gx+dx)*GRID,y=(gy+dy)*GRID,id=k(x,y),n={x,y};
   if(!free(n)||!clear(q,n,p)||p&&dist(n,p)<SPACE)continue;
   const cost=q.cost+dist(q,n),old=seen.get(id);if(old&&old.cost<=cost)continue;
   Object.assign(n,{id,cost,f:cost+heur(n),prev:q});seen.set(id,n);push(n);
  }
 }
 return [];
}
function buildLimit(a,b){return Math.min(6500,Math.max(900,Math.ceil(dist(a,b)*12)))}
function state(){return {phase:'hold',path:[],goal:null,plannedAt:null,heading:1,retry:0,speed:0,turn:0,turnAge:1,yieldSide:0,prev:null,walking:false}}
function reset(c){Object.assign(c,state())}
function hold(c,e){c.phase='hold';c.path=[];c.goal=null;c.speed=0;c.walking=false;c.turn=0;e.moving=false}
function stop(c,e){c.speed=0;c.walking=false;c.turn=0;e.moving=false}
function advance(c,e,dt,speed,avoid){
 // A path is followed until it becomes invalid, not rebuilt each frame.
 while(c.path.length&&dist(e,c.path[0])<1e-5)c.path.shift();
 if(!c.path.length){stop(c,e);return false}
 const q=c.path[0],d=dist(e,q);
 if(!staticClear(e,q)){c.path=[];stop(c,e);return false}
 const remaining=c.path.length===1?d:Math.max(d,34);
 c.speed=Math.min(speed,c.speed+560*dt,Math.sqrt(2*700*remaining));
 const step=Math.min(d,c.speed*dt),dx=(q.x-e.x)*step/d,dy=(q.y-e.y)*step/d;
 const next={x:e.x+dx,y:e.y+dy};
 if(!clear(e,next,avoid)){c.path=[];stop(c,e);return false}
 const travelled=dist(e,next);Object.assign(e,next);e.dist+=travelled;
 e.moving=travelled>.015;c.walking=e.moving;
 // Face from actual horizontal travel, with a small dead zone and a
 // commitment distance/time. A blocked request cannot turn the sprite.
 c.turnAge+=dt;
 if(Math.abs(dx)>.04&&Math.sign(dx)!==e.dir){c.turn+=dx;if(Math.abs(c.turn)>=7&&c.turnAge>=.24){e.dir=Math.sign(dx);c.turn=0;c.turnAge=0}}
 else if(Math.abs(dx)>.04)c.turn=0;
 else c.turn*=Math.max(0,1-dt*5);
 return true;
}
function setPlan(c,e,targets,p){
 c.path=[];c.goal=null;
 // Prefer an unobstructed companion slot instead of walking through the
 // player for a slightly better slot. Use the same clearance for planning
 // and movement, including near corners.
 for(const q of targets){if(clear(e,q,p)){c.path=[q];c.goal=q;return true}}
 for(const q of targets.slice(0,3)){const path=plan(e,q,p);if(path.length){c.path=path;c.goal=q;return true}}
 return false;
}
function slots(e,p,heading){
 // Behind, diagonal behind, lateral; never the player's own socket.
 const v=[[-86,24],[-72,-52],[-38,82],[-38,-82],[38,82],[38,-82],[86,24],[86,-24]];
 return v.map(([x,y],i)=>({x:p.x+x*heading,y:p.y+y,i})).filter(q=>free(q)&&dist(q,p)>=SPACE)
  .sort((a,b)=>(dist(e,a)+a.i*11)-(dist(e,b)+b.i*11)).map(point);
}
function tick(c,e,p,dt){
 c.retry=Math.max(0,c.retry-dt);
 if(!c.prev)c.heading=p.dir||1;
 const before=c.prev||p,dx=p.x-before.x,dy=p.y-before.y,
  travel=Math.hypot(dx,dy),moving=travel>.02,gap=dist(e,p);
 c.prev=point(p);
 if(Math.abs(dx)>.25)c.heading=Math.sign(dx);
 // Stay at a comfortable distance, even when in front of a stopped player.
 // Direction changes alone never force a new slot.
 const closing=moving&&gap<118&&dist(e,before)>gap+.02;
 if(c.phase==='yield'&&(!moving||gap>=116&&dist(e,before)<=gap+.02)){hold(c,e);c.yieldSide=0}
 if(closing&&c.phase!=='yield'){
  c.phase='yield';c.yieldSide=0;c.path=[];c.goal=null;c.retry=0;c.speed=Math.max(c.speed,gap<70?125:65);
 }
 if(c.phase==='yield'){
  if(!c.path.length&&c.retry<=0){
   const ux=dx/travel,uy=dy/travel,side=c.yieldSide||((e.x-p.x)*(-uy)+(e.y-p.y)*ux>=0?1:-1);
   const candidates=[side,-side].flatMap(s=>[26,0,-26].map(offset=>({x:e.x-uy*s*86+ux*offset,y:e.y+ux*s*86+uy*offset,side:s}))).filter(free);
   if(setPlan(c,e,candidates,p))c.yieldSide=c.goal.side;
   c.retry=.3;
  }
  if(!advance(c,e,dt,170,p)&&moving&&gap<SPACE+12){
   // A changing player trajectory can invalidate a previously safe goal.
   // Try one short outward step with the committed side; otherwise wait.
   const ax=e.x-p.x,ay=e.y-p.y,n=Math.hypot(ax,ay)||1;
   const side=c.yieldSide||1,ux=dx/travel,uy=dy/travel;
   const options=[{x:e.x+ax/n*24-uy*side*20,y:e.y+ay/n*24+ux*side*20},{x:e.x+ax/n*24,y:e.y+ay/n*24}];
   for(const q of options)if(clear(e,q,p)){c.path=[q];c.goal=q;c.speed=130;advance(c,e,dt,170,p);break}
  }
  return;
 }
 if(gap<=(c.phase==='follow'?STOP:START)){
  hold(c,e);return;
 }
 if(c.phase!=='follow'){c.phase='follow';c.retry=0;c.path=[];c.goal=null}
 const outdated=c.plannedAt&&dist(p,c.plannedAt)>34;
 if(c.retry<=0&&(!c.path.length||outdated)){
  c.plannedAt=point(p);c.retry=setPlan(c,e,slots(e,p,c.heading),p)?.35:1;
 }
 if(!advance(c,e,dt,gap>200?255:gap>150?190:145,p)&&gap<START)hold(c,e);
}
function approach(c,e,goal,dt){
 if(c.phase!=='approach'){reset(c);c.phase='approach'}
 c.retry=Math.max(0,c.retry-dt);
 if(dist(e,goal)<.7){stop(c,e);return true}
 if(!c.path.length&&c.retry<=0){setPlan(c,e,[goal],null);c.retry=.35}
 advance(c,e,dt,148,null);
 return dist(e,goal)<.7;
}
g.BearCompanion={state,reset,hold,tick,approach,plan,clear,RADIUS,SPACE,STOP,START};
})(globalThis);
