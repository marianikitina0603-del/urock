/* M01 — pure pose timeline. Coordinates of the logical companion remain
 * on the free ground socket; the hip is a separate visual socket. The
 * bench's load and the bear's hip are driven by the very same value. */
(function(g){
 'use strict';
 const GOAL=Object.freeze({x:1490,y:435}), SEAT_Y=353, STAND_HIP=GOAL.y-70*136/398,
  GAP=22, ENTRY=.92, DURATION=3.25, RELEASE=.95, MAX_LOAD=6.5;
 const clamp=x=>Math.max(0,Math.min(1,x)), e=x=>{x=clamp(x);return x*x*(3-2*x)}, mix=(a,b,t)=>a+(b-a)*t;
 function pose(stage,from,to,blend,y,load=0,dx=0,tilt=0){
  return {stage,from,to,blend:clamp(blend),x:GOAL.x+dx,y,load,tilt};
 }
 function stand(){return pose('stand','stand','stand',0,STAND_HIP)}
 function hover(elapsed=0,less=false){
  const y=SEAT_Y-GAP-(less?0:1.75*Math.sin((elapsed-ENTRY)*2*Math.PI/4));
  return pose('hover','sit','sit',0,y,0,0,less?0:.012*Math.sin((elapsed-ENTRY)*2*Math.PI/4));
 }
 function entry(elapsed,less=false){
  const t=Math.max(0,elapsed);
  if(less||t>=ENTRY)return hover(t,less);
  if(t<.24){const k=e(t/.24);return pose('prepare','stand','crouch',e((t-.05)/.12),STAND_HIP+5*k,0,0,.02*k)}
  const k=e((t-.24)/(ENTRY-.24)), u=(t-.24)/(ENTRY-.24), y=mix(STAND_HIP+5,SEAT_Y-GAP,k)-5*Math.sin(Math.PI*k);
  return u<.48?pose('lift','crouch','half',e((u-.08)/.14),y,0,-3*Math.sin(Math.PI*k),.02*(1-k)):
   pose('lift','half','sit',e((u-.54)/.15),y,0,-3*Math.sin(Math.PI*k),.012*(1-k));
 }
 function repair(elapsed,initial=hover(ENTRY),less=false){
  if(less)return stand();
  const t=Math.max(0,elapsed);
  if(t<.68){const k=e(t/.68);return pose('settle','sit','sit',0,mix(initial.y,SEAT_Y,k),0,0,initial.tilt*(1-k))}
  if(t<.94){const load=MAX_LOAD*e((t-.68)/.26);return pose('compress','sit','sit',0,SEAT_Y+load,load,0,.013*Math.sin(Math.PI*e((t-.68)/.26)))}
  if(t<1.72){const load=mix(MAX_LOAD,4.7,e((t-.94)/.30));return pose('rest','sit','sit',0,SEAT_Y+load,load)}
  if(t<2.1){
   const k=e((t-1.72)/.38),load=4.7*(1-k);
   return pose('rise','sit','rise',e((t-1.73)/.15),SEAT_Y+load-5*k,load,6*k,.045*k);
  }
  if(t<2.91){
   const u=(t-2.1)/.81,k=e(u),y=mix(SEAT_Y-5,STAND_HIP,k);
   return u<.55?pose('step-down','rise','crouch',e((u-.16)/.14),y,0,6*(1-k),.045*(1-k)):
    pose('step-down','crouch','stand',e((u-.62)/.16),y,0,6*(1-k),.015*(1-k));
  }
  return stand();
 }
 function release(elapsed,initial=hover(ENTRY),less=false,entryElapsed=ENTRY){
  if(less||elapsed>=RELEASE)return stand();
  const t=Math.max(0,elapsed);
  if(entryElapsed<ENTRY)return {...entry(entryElapsed*(1-e(t/RELEASE))),stage:'leave',load:0};
  // A non-repair departure: explicitly no seat contact / load pulse.
  // First ease any breathing displacement back into the reverse lift.
  if(t<.16){const k=e(t/.16);return {...initial,stage:'leave',y:mix(initial.y,SEAT_Y-GAP,k),tilt:initial.tilt*(1-k),load:0}}
  return {...entry(ENTRY*(1-e((t-.16)/(RELEASE-.16)))),stage:'leave',load:0};
 }
 g.BearSeat={GOAL,SEAT_Y,STAND_HIP,GAP,ENTRY,DURATION,RELEASE,MAX_LOAD,stand,hover,entry,repair,release};
})(globalThis);
