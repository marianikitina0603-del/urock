/* Park's independent visual controllers. No progress, collision, or storage writes. */
(()=>{
 const TAU=2*Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const DUCK_WIDTH=84,DUCK_Y=268,DUCK_AMP=128,DUCK_PERIOD=6,DUCK_REPAIR=2.6;
 const TILE_PERIOD=4,TILE_SCALE=128,TILE_REPEAT=2*TILE_SCALE,TILE_SPEED=TILE_REPEAT/TILE_PERIOD,TILE_REPAIR=2.8;
 const TRACK={x:500,y:474,w:320,h:94,angle:.055};
 const mod=(x,n)=>((x%n)+n)%n;
 function duckAt(time){
  const a=TAU*time/DUCK_PERIOD;
  return {x:490+DUCK_AMP*Math.sin(a),dir:Math.cos(a)>=0?1:-1};
 }
 function duck(time,fix=0,less=false){
  const t=less?.52:time,f=less?(fix>=1?1:0):ease(fix),delay=1-f;
  return {t,delay,body:duckAt(t),reflection:duckAt(t-delay),less};
 }
 // The mirrored painted scan repeats exactly every 2*TILE_SCALE pixels.
 // Offset is spatial, not an alpha/distance multiplier; the loop has no jump.
 function tileActive(t,less=false){return {offset:mod((less?.85:t)*TILE_SPEED,TILE_REPEAT),velocity:less?0:TILE_SPEED,less,bad:true}}
 // Integrate a linearly decreasing velocity from the actual phase, then
 // keep that final texture alignment throughout this session.
 function tileRepair(start,elapsed){
  const t=Math.max(0,Math.min(TILE_REPAIR,elapsed)),u=t/TILE_REPAIR;
  return {offset:mod(start*TILE_SPEED+TILE_SPEED*t*(1-u/2),TILE_REPEAT),velocity:TILE_SPEED*(1-u),less:false,bad:elapsed<TILE_REPAIR};
 }
 function tileFixed(start=null,less=false){return {offset:start===null?0:tileRepair(start,TILE_REPAIR).offset,velocity:0,less,bad:false}}
 globalThis.ParkMotion={DUCK_WIDTH,DUCK_Y,DUCK_AMP,DUCK_PERIOD,DUCK_REPAIR,TILE_PERIOD,TILE_SCALE,TILE_REPEAT,TILE_SPEED,TILE_REPAIR,TRACK,mod,duckAt,duck,tileActive,tileRepair,tileFixed};
})();
