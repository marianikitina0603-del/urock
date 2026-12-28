/* D01 and D07: immutable painted pattern groups. Positions are given in
   world units, including the apron sockets derived from the canonical raster. */
(()=>{
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
 const mod=(a,n)=>((a%n)+n)%n,p=(x,y)=>({x,y});
 const D01_PERIOD=4,D01_REPAIR=2.8,D07_PERIOD=5,D07_REPAIR=3.2;
 const D01={shelf:{x:4250,y:434},lady:{x:4206,y:345,h:100},horse:{x:4294,y:345,h:96},
  origins:[p(4206,320),p(4297,301.5)],samples:[p(4206,395),p(4294,395)]};
 const D07={table:{x:5068,y:687,w:166},lady:{x:5030,y:609,h:96},horse:{x:5105,y:609,h:93},tiger:{x:4920,y:692+34*170/512,groundY:692,h:170}};
 const T=D07.tiger,apron=(x,y)=>p(T.x+(x-256)*T.h/512,T.y-T.h+y*T.h/512);
 // Collar, brushes, face and scarf are outside this polygon. The lower
 // front of the apron remains the original texture beneath the borrowed marks.
 D07.apronMask=[[294,335],[345,335],[357,308],[407,307],[416,331],[430,397],[425,406],[385,414],[315,414],[280,401],[286,370]].map(([x,y])=>apron(x,y));
 D07.origins=[p(5030,589),p(5095,567),p(5118,578.5)];
 D07.destinations=[apron(386,346),apron(319,365),apron(363,394)];
 const kinds=['ring','triangle','zigzag'];
 const toyW=[27,21,32],apronW=[21,16.5,29],ratios=[1,93/80,74/241];
 function progress(id,time,fix=0,less=false,elapsed=null){
  const period=id==='D01'?D01_PERIOD:D07_PERIOD,t=less?period*(id==='D01'?.32:.55):time;
  const start=elapsed===null||less?t:t-elapsed,f=less?(fix>0?1:0):ease(fix),phase=mod(start,period)/period;
  const envelope=ease(phase/(id==='D01'?.19:.22))*ease((1-phase)/(id==='D01'?.14:.17));
  return {t,phase,f,v:envelope*(1-f),less,bad:f<1}
 }
 function route(a,b,v,arc){return p(mix(a.x,b.x,v),mix(a.y,b.y,v)+Math.sin(Math.PI*v)*arc)}
 function frame(id,time,fix=0,less=false,elapsed=null){
  const q=progress(id,time,fix,less,elapsed),v=q.v;
  if(id==='D01'){
   const decals=['rings','band'].map((kind,i)=>({kind,role:'decal',slot:i,...route(D01.origins[i],D01.origins[1-i],v,i===0?-25:25),w:i===0?43:44,h:i===0?26:44*93/235}));
   const samples=decals.map((d,i)=>({...d,...D01.samples[i],role:'sample',w:d.w*.71,h:d.h*.71}));
   return {...q,decals,samples}
  }
  const decals=kinds.map((kind,i)=>{const w=mix(toyW[i],apronW[i],v);return {kind,role:'decal',slot:i,...route(D07.origins[i],D07.destinations[i],v,[-22,-44,28][i]),w,h:w*ratios[i],onApron:v>=.999999}});
  const empty=less&&q.bad?kinds.map((kind,i)=>({kind,...D07.origins[i],w:toyW[i],h:toyW[i]*ratios[i]})):[];
  return {...q,decals,empty}
 }
 globalThis.OrnamentMotion={D01_PERIOD,D01_REPAIR,D07_PERIOD,D07_REPAIR,D01,D07,apron,frame};
})();
