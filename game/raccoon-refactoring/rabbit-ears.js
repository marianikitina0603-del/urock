/* P07. All animation times are visible game seconds, not answer or wall time.
 * Roots stay on a continuous painted crown; only material above that line
 * is bent. The repair is one finite gesture, independent of the usual jump. */
(function(g){
 'use strict';
 const CYCLE=5,DURATION=3.65,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),
  ease=v=>{v=clamp(v);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t,
  phase=t=>((t%CYCLE)+CYCLE)%CYCLE;
 const poses=[
  {sole:646,cx:263,edge:[[0,235],[176,235],[220,203],[267,207],[310,213],[359,247],[543,247]]},
  {sole:648,cx:280,edge:[[0,319],[160,319],[216,285],[269,290],[317,294],[374,333],[543,333]]},
  {sole:614,cx:300,edge:[[0,181],[156,181],[209,146],[266,148],[311,158],[367,195],[543,195]]},
  {sole:648,cx:287,edge:[[0,235],[167,235],[219,208],[273,208],[318,220],[373,259],[543,259]]}
 ];
 function body(t){
  const u=clamp((t-1.28)/.77),height=4*29*u*(1-u);
  let pose=0,sx=1,sy=1,tilt=0,stage='stand';
  if(t>=.92&&t<1.10){let k=ease((t-.92)/.18);sx=1+.1*k;sy=1-.12*k;stage='prepare'}
  else if(t>=1.10&&t<1.28){let k=ease((t-1.10)/.18);pose=1;sx=1+.03*k;sy=1-.06*k;stage='crouch'}
  else if(t>=1.28&&t<2.05){pose=u<.53?2:3;sy=u<.23?.84+.16*ease(u/.23):1;tilt=.075*Math.sin(Math.PI*u);stage=u<.53?'takeoff':'flight'}
  else if(t>=2.05&&t<2.30){pose=1;let k=Math.sin(Math.PI*clamp((t-2.05)/.25));sx=1+.08*k;sy=1-.09*k;stage='land'}
  else if(t>=2.30&&t<2.58){let k=ease((t-2.30)/.28);sx=1+.1*(1-k);sy=.88+.12*k;stage='recover'}
  return {pose,sx,sy,tilt,height,stage};
 }
 function cycle(time,bad=false,less=false){
  if(less)return {...body(0),phase:0,flex:bad?.42:0,bad,contact:false,gesture:'static'};
  const t=phase(time),m=body(t);
  const late=body(t-(bad?.60:.13)).height;
  let flex=(late-m.height)/29*(bad?.45:.11);
  // A large delayed backwards swing survives landing; fixed ears settle
  // naturally within the recovery and never repeat the repair slap.
  if(bad&&t>2.42&&t<3.12)flex-=.31*Math.sin(Math.PI*(t-2.42)/.70);
  return {...m,phase:t,flex:clamp(flex,-.50,.50),bad,contact:false,gesture:bad?'lag':'normal'};
 }
 function repair(elapsed,initialPhase,less=false){
  if(less||elapsed>=DURATION)return cycle(0,false,less);
  const t=Math.max(0,elapsed),p=phase(initialPhase);
  const landing=p>=.92&&p<2.58?2.58-p:0;
  if(t<landing)return {...cycle(p+t,true),gesture:'finish-jump'};
  const u=t-landing,start=cycle(p+landing,true).flex,m=body(0);
  let flex=0,gesture='rest',contact=false,press=0,artFrom='rig',artTo='rig',artMix=0;
  if(u<.45){gesture='windup';flex=mix(start,-.29,ease(u/.45));artTo=0;artMix=ease((u-.17)/.28)}
  else if(u<.86){
   gesture='catch-up';flex=mix(-.29,1,ease((u-.45)/.41));
   if(u<.69){artFrom=0;artTo=1;artMix=ease((u-.45)/.24)}
   else {artFrom=1;artTo=2;artMix=ease((u-.69)/.17)}
  }
  else if(u<1.02){gesture='clap';flex=1;contact=true;press=Math.sin(Math.PI*(u-.86)/.16);artFrom=artTo=2}
  else if(u<1.5){
   gesture='rebound';flex=mix(1,-.10,ease((u-1.02)/.48));press=.12*Math.sin(Math.PI*(u-1.02)/.48);
   if(u<1.20){artFrom=2;artTo=1;artMix=ease((u-1.02)/.18)}
   else{artFrom=1;artTo=3;artMix=ease((u-1.20)/.30)}
  }
  else if(u<1.92){gesture='settle';flex=mix(-.10,0,ease((u-1.5)/.42));artFrom=3;artMix=ease((u-1.50)/.42)}
  return {...m,phase:p,flex,gesture,contact,bad:false,artFrom,artTo,artMix,sx:1+.07*press,sy:1-.08*press,tilt:.045*press};
 }
 // Ear material coordinates: x runs along the crown; v is the non-negative
 // distance above it. This invertible shear bends tips, not roots. v=0 stays
 // exactly fixed; positive v never maps below the crown. At contact, the
 // maximum bend stays above the crown. The actual clap uses separate
 // painted folded-ear poses (not a severe texture squash).
 function crown(p,x){const a=poses[p].edge;for(let i=1;i<a.length;i++)if(x<=a[i][0]){
  const [x0,y0]=a[i-1],[x1,y1]=a[i];return mix(y0,y1,clamp((x-x0)/(x1-x0)))
 }return a.at(-1)[1]}
 function parameters(flex){
  flex=clamp(flex,-.5,1);const fold=ease((flex-.38)/.62);
  return {shift:flex<0?-flex*108:-flex*175,scale:1-.18*Math.abs(flex)-.70*fold,hinge:6};
 }
 const shiftAt=(v,p)=>p.shift*ease(v/164);
 function deform(p,x,v,flex){const a=parameters(flex);const X=x+shiftAt(v,a),V=v<=a.hinge?v:a.hinge+(v-a.hinge)*a.scale;return {x:X,y:crown(p,X)-V,v:V}}
 function inverse(p,x,y,flex){
  const v=crown(p,x)-y;if(v<=0)return {x,y};
  const a=parameters(flex),s=v<=a.hinge?v:a.hinge+(v-a.hinge)/a.scale,X=x-shiftAt(s,a);
  return {x:X,y:crown(p,X)-s};
 }
 g.RabbitEars={CYCLE,DURATION,poses,body,cycle,repair,crown,parameters,deform,inverse};
})(globalThis);
