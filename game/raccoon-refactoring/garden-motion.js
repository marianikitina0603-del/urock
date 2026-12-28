/* A04/A06: independent, deterministic paths. Neither controller changes progress. */
(()=>{
 const TAU=2*Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
 const mod=(a,n)=>((a%n)+n)%n,p=(x,y)=>({x,y}),blend=(a,b,k)=>p(mix(a.x,b.x,k),mix(a.y,b.y,k));
 const WATER_PERIOD=4,WATER_REPAIR=3.2,CAN={x:1490,y:511,w:92,h:73};
 const nozzle=p(CAN.x-(216-118.5)/237*CAN.w,CAN.y-CAN.h+32/188*CAN.h);
 const mouth=p(CAN.x-(109-118.5)/237*CAN.w,CAN.y-CAN.h+67/188*CAN.h);
 const landing=p(1386,518);
 const broken=[nozzle,p(1407,403),p(1521,386),mouth],fixed=[nozzle,p(1431,446),p(1403,482),landing];
 function curve(points,u){
  const [a,b,c,d]=points,v=1-u;
  return {x:v*v*v*a.x+3*v*v*u*b.x+3*v*u*u*c.x+u*u*u*d.x,y:v*v*v*a.y+3*v*v*u*b.y+3*v*u*u*c.y+u*u*u*d.y,
   vx:3*v*v*(b.x-a.x)+6*v*u*(c.x-b.x)+3*u*u*(d.x-c.x),vy:3*v*v*(b.y-a.y)+6*v*u*(c.y-b.y)+3*u*u*(d.y-c.y)};
 }
 function water(time,fix=0,less=false){
  const f=less?(fix>=1?1:0):ease(fix),phase=mod(less?.62:time,WATER_PERIOD)/WATER_PERIOD,points=broken.map((q,i)=>blend(q,fixed[i],f));
  const drops=Array.from({length:14},(_,i)=>curve(points,mod(i/14+phase,1)));
  const bloom=[0,.12,.24].map(offset=>ease((f-.28-offset)/(.72-offset)));
  return {points,drops,bloom,phase,f,less,bad:f<1};
 }
 const FLIGHT_PERIOD=4,NORMAL_PERIOD=6,FLIGHT_REPAIR=6.6,EXIT=2.9,RETURN=3.65,FLIGHT_RADIUS=25;
 function orbit(t,normal=false){
  const w=TAU/(normal?NORMAL_PERIOD:FLIGHT_PERIOD),a=t*w+(normal?-Math.PI/2:0),rx=normal?66:20,ry=normal?34:13;
  return {x:1570+rx*Math.cos(a),y:(normal?555:552)+ry*Math.sin(a)+(normal?6*Math.sin(2*a):0),vx:-rx*w*Math.sin(a),vy:ry*w*Math.cos(a)+(normal?12*w*Math.cos(2*a):0)};
 }
 function hermite(a,b,d,t){
  const q=curve([a,p(a.x+a.vx*d/3,a.y+a.vy*d/3),p(b.x-b.vx*d/3,b.y-b.vy*d/3),b],clamp(t/d));
  return {...q,vx:q.vx/d,vy:q.vy/d};
 }
 const exitPoint={x:1580,y:-55,vx:100,vy:-55},returnPoint={x:1640,y:-55,vx:60,vy:70};
 function flightRepair(start,elapsed){
  if(elapsed<=EXIT)return hermite(orbit(start),exitPoint,EXIT,elapsed);
  if(elapsed<=RETURN)return hermite(exitPoint,returnPoint,RETURN-EXIT,elapsed-EXIT);
  if(elapsed<FLIGHT_REPAIR)return hermite(returnPoint,orbit(0,true),FLIGHT_REPAIR-RETURN,elapsed-RETURN);
  return orbit(elapsed-FLIGHT_REPAIR,true);
 }
 function decorate(q,t,less,bad){
  return {...q,angle:Math.atan2(q.vy,q.vx)+Math.PI/2,wingL:less?1:.27+.73*(.5+.5*Math.cos(t*TAU*7)),wingR:less?1:.27+.73*(.5+.5*Math.cos(t*TAU*7+.18)),less,bad};
 }
 function flightActive(t,less=false){return decorate(orbit(less?.62:t),t,less,true)}
 function flightFixed(t,less=false){return decorate(orbit(less?.33:t,true),t,less,false)}
 function flightTransition(start,elapsed,less=false){return less?flightFixed(0,true):decorate(flightRepair(start,elapsed),start+elapsed,false,elapsed<FLIGHT_REPAIR)}
 globalThis.GardenMotion={WATER_PERIOD,WATER_REPAIR,CAN,nozzle,mouth,landing,curve,water,FLIGHT_PERIOD,NORMAL_PERIOD,FLIGHT_REPAIR,EXIT,RETURN,FLIGHT_RADIUS,flightActive,flightFixed,flightTransition};
})();
