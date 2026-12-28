/* T02: continuous oscillator phases, independent until repair, then a
   common beat. One full pose cycle contains two musical accents. */
(()=>{
 const PERIOD=6,ALIGN=1.8,CUE=4.4,DURATION=ALIGN+CUE+.2,COMMON=1,
  RATES=[2/6,3/6,4/6],OFFSETS=[.03,.22,.46],TAU=Math.PI*2;
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const mod=x=>((x%1)+1)%1;
 function active(t,less=false){return less?[.17,.54,.81]:RATES.map((r,i)=>mod(t*r+OFFSETS[i]))}
 function fixed(t,less=false){return Array(3).fill(less?.17:mod(t*COMMON))}
 // Integrated linearly changing tempo, plus the nearest whole-cycle
 // phase correction with zero derivative at both ends. No angle wrap
 // interpolation, no jumps when beginning or completing the repair.
 function unwrapped(start,t,i){
  const p=active(start)[i],r=RATES[i];
  const aim=p+(r+COMMON)*ALIGN/2,delta=Math.round(aim)-aim;
  if(t>=ALIGN)return Math.round(aim)+(t-ALIGN)*COMMON;
  const u=clamp(t/ALIGN);
  return p+t*(r+(COMMON-r)*u/2)+delta*smooth(u);
 }
 function repair(start,t,less=false){return less?fixed(0,true):t>=ALIGN?fixed(t-ALIGN):[0,1,2].map(i=>mod(unwrapped(start,Math.max(0,t),i)))}
 function state(time,bad,less=false,start=null){
  const phases=less?(bad?active(0,true):fixed(0,true)):
   start!==null?repair(start,time-start):bad?active(time):fixed(time);
  return {phases,beats:phases.map(p=>Math.sin(TAU*p)),marks:bad&&start===null?[2,3,4]:[6,6,6],
   mode:less?'static':start===null?(bad?'active':'fixed'):time-start<ALIGN?'align':'fixed'};
 }
 // A lifted drumstick accelerates toward the head and rebounds; alternating
 // sides contact on exactly the two shared beat accents per cycle.
 function lift(phase){const p=mod(phase);return p<.48?smooth(p/.48):1-smooth((p-.48)/.52)}
 function gesture(i,phase){
  const p=mod(phase),a=TAU*p;
  return i===0?{stroke:Math.cos(a),lean:Math.sin(a),accent:Math.cos(a*2)}:
   i===1?{sway:Math.sin(a),upper:Math.max(0,Math.sin(a)),lower:Math.max(0,-Math.sin(a)),accent:Math.cos(a*2)}:
   {left:lift(p),right:lift(p+.5),lean:Math.sin(a),accent:Math.cos(a*2)};
 }
 globalThis.OrchestraMotion={PERIOD,ALIGN,CUE,DURATION,COMMON,RATES,OFFSETS,active,fixed,unwrapped,repair,state,gesture,mod};
})();
