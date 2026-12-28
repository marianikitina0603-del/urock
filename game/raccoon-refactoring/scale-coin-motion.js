/* P06 and S07: deterministic visual-only controllers. The renderer and album
   share the same poses. No writes to assignments, world state or inventory. */
(()=>{
 const TAU=2*Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
 const mod=(a,n)=>((a%n)+n)%n,p=(x,y)=>({x,y}),blend=(a,b,k)=>p(mix(a.x,b.x,k),mix(a.y,b.y,k));
 const WHEEL_PERIOD=6,WHEEL_REPAIR=2.8;
 const CABIN_W=.174,CABIN_H=CABIN_W*218/158,CABIN_R=.36,HANGER=5;
 function wheel(time,fix=0,less=false){
  const t=less?.72:time,f=less?(fix>0?1:0):ease(fix),angle=TAU*mod(t,WHEEL_PERIOD)/WHEEL_PERIOD;
  return {angle,f,less,bad:f<1,cabins:Array.from({length:8},(_,i)=>{
   const a=angle+i*TAU/8,scaleY=1+.3*Math.sin(angle+i*.9)*(1-f);
   return {id:i,x:Math.cos(a)*CABIN_R,y:Math.sin(a)*CABIN_R,scaleX:1,scaleY,w:CABIN_W,h:CABIN_H*scaleY}
  })};
 }
 const COIN_PERIOD=5,COIN_REPAIR=4.2,RELEASE=1.95,DROP_END=2.52;
 const BODY={x:2215,y:493,h:140,px:330,py:477,sx:400,sy:266};
 const JAR={x:2250,y:411,w:39,h:35},MOUTH=p(JAR.x+JAR.w*.5,JAR.y+5);
 const COIN_SIZE=20,GRIP=p(-8,2),L1=18,L2=21;
 const REST=p(2259,434),AT_MOUTH=p(MOUTH.x,MOUTH.y-COIN_SIZE/2),RELAX=p(2241,457);
 const aim=(coin)=>p(coin.x+GRIP.x,coin.y+GRIP.y);
 function shoulder(lean){
  const k=BODY.h/512,x=(BODY.sx-BODY.px)*k,y=(BODY.sy-BODY.py)*k;
  return p(BODY.x+x*Math.cos(lean)-y*Math.sin(lean),BODY.y+x*Math.sin(lean)+y*Math.cos(lean))
 }
 function arm(lean,hand){
  const a=shoulder(lean),dx=hand.x-a.x,dy=hand.y-a.y,d=Math.hypot(dx,dy),ux=dx/Math.max(.001,d),uy=dy/Math.max(.001,d);
  // Same fixed lengths, elbow bends outward/downward. The requested socket
  // is reachable for the entire timeline; the defensive clamp is never used.
  const dist=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,d)),along=(L1*L1-L2*L2+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,L1*L1-along*along));
  return {shoulder:a,elbow:p(a.x+ux*along-uy*h,a.y+uy*along+ux*h),hand:p(a.x+ux*dist,a.y+uy*dist)}
 }
 function pose(lean,hand,coin,held,roundness,stack,stage,less=false){
  const rig=arm(lean,hand);
  return {lean,...rig,coin:coin?{...coin,roundness,held}:null,stack,stage,less,bad:stage!=='fixed'}
 }
 const nodes=[
  {t:0,coin:REST,lean:0,stage:'hold'},
  {t:.44,coin:REST,lean:0,stage:'hold'},
  {t:1.55,coin:AT_MOUTH,lean:.125,stage:'lift'},
  {t:1.80,coin:AT_MOUTH,lean:.125,stage:'try'},
  {t:2.06,coin:p(AT_MOUTH.x,AT_MOUTH.y-1.6),lean:.14,stage:'try'},
  {t:2.34,coin:AT_MOUTH,lean:.125,stage:'try'},
  {t:2.72,coin:p(2259,410),lean:-.025,stage:'reject'},
  {t:3.20,coin:p(2258,420),lean:-.025,stage:'inspect'},
  {t:4.23,coin:REST,lean:0,stage:'lower'},
  {t:5,coin:REST,lean:0,stage:'hold'}
 ];
 function active(time,less=false){
  const t=less?1.8:mod(time,COIN_PERIOD),i=nodes.findIndex(n=>n.t>t),a=nodes[Math.max(0,i-1)],b=nodes[i<0?nodes.length-1:i],k=ease((t-a.t)/(b.t-a.t||1)),q=blend(a.coin,b.coin,k);
  if(b.stage==='lift'||b.stage==='lower')q.x+=1.5*Math.sin(Math.PI*k);
  return pose(mix(a.lean,b.lean,k),aim(q),q,true,0,0,b.stage,less)
 }
 function fixed(less=false){return pose(0,RELAX,null,false,1,1,'fixed',less)}
 function transition(start,elapsed,less=false){
  if(less||elapsed>=COIN_REPAIR)return fixed(less);
  const t=Math.max(0,elapsed),init=active(start);
  if(t<=RELEASE){
   const f=ease(t/1.45),coin=blend(init.coin,AT_MOUTH,f);
   coin.x+=1.5*Math.sin(Math.PI*f)*clamp((init.coin.y-410)/25);
   return pose(mix(init.lean,.125,f),aim(coin),coin,true,f,f,'round');
  }
  const u=ease((t-RELEASE)/1.0),v=ease((t-3.05)/(COIN_REPAIR-3.05)),
   hand=blend(blend(aim(AT_MOUTH),p(2253,419),u),RELAX,v),
   lean=mix(mix(.125,-.025,u),0,v),drop=(t-RELEASE)/(DROP_END-RELEASE),
   coin=t<DROP_END?p(AT_MOUTH.x,AT_MOUTH.y+31*drop*drop):null;
  hand.x+=5*Math.sin(Math.PI*v); // lower around the side of the coat, not through the torso
  return pose(lean,hand,coin,false,1,1,coin?'drop':'relax')
 }
 globalThis.ScaleCoinMotion={WHEEL_PERIOD,WHEEL_REPAIR,CABIN_W,CABIN_H,HANGER,wheel,COIN_PERIOD,COIN_REPAIR,RELEASE,DROP_END,BODY,JAR,MOUTH,COIN_SIZE,GRIP,L1,L2,active,fixed,transition};
})();
