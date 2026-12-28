/* A01: analytic 4-second gravity loop and a transient, isolated repair.
   Only the selected leaf is diverted; its lane fades back in afterwards. */
(()=> {
 const CYCLE=4,TURN=.66,DURATION=3.8,CONTACT=1.55,RELEASE=2.12;
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mod=x=>((x%1)+1)%1;
 const mix=(a,b,k)=>a+(b-a)*k;
 function cycle(raw,less=false,bad=true){
  return Array.from({length:6},(_,i)=>{
   const u=less?(!bad?.06+i*.022:.18+i*.105):mod(raw/CYCLE+i/6);
   return {id:i,x:1205+i*29+15*Math.sin(u*Math.PI*2+i*.85),
    y:719-168*u,angle:-.45+u*5.5+i*.55,
    alpha:less?1:smooth(u/.075)*smooth((1-u)/.075)};
  });
 }
 // Integrate a linearly reversing velocity: +1, zero, -1. All ordinary
 // leaves are continuous both at the answer and at the fixed-cycle handoff.
 function rawAt(initial,t){return initial+(t<TURN?t-t*t/TURN:TURN-t)}
 // Crown socket measured on the 400x415 approved idle raster (x=205,y=57).
 // Coordinates refer to the displayed leaf centre; lower edge touches fur.
 function head(actor){return {x:actor.x+actor.dir*113*(-.63+.964*205/400),y:actor.y+113*(-.98+57/415)-4}}
 function eligible(actor,near,free,clear){return !!(actor&&near&&free&&clear&&!actor.moving&&Math.abs(actor.dir)===1)}
 function groundPoint(actor,from,free,others=[],preferred=null){
  const grid=[];
  for(const y of [728,752,775,798])for(const x of [1090,1120,1150,1230,1255,1290,1325,1355,1390,1430])grid.push({x,y});
  const all=preferred?[preferred,...grid]:grid;
  const safe=all.filter(p=>free(p.x,p.y,12)&&[actor,...others].every(a=>!a||Math.hypot(p.x-a.x,p.y-a.y)>=55));
  const score=p=>Math.abs(p.x-from.x)+Math.abs(p.y-from.y)*.45+(p===preferred?-20:0);
  return safe.sort((a,b)=>score(a)-score(b))[0]||null;
 }
 function create(initial,actor,{allowHead,ground}){
  const h=head(actor),leaves=cycle(initial);
  const score=l=>Math.abs(l.x-h.x)*.5+Math.abs(l.y-(h.y-55))+180*(1-l.alpha)+(l.y>h.y-15?120:0);
  const start=[...leaves].sort((a,b)=>score(a)-score(b))[0];
  const landing=ground(start);
  return {initial,actor:{x:actor.x,y:actor.y,dir:actor.dir},id:start.id,start,
   head:h,ground:landing,branch:allowHead?'head':'ground',redirect:null};
 }
 function flight(from,to,u,{ground=false}={}){
  u=clamp(u);const k=smooth(u);
  // Arc leaves the silhouette sideways before descending. Horizontal
  // flutter vanishes at both ends; there is no position discontinuity.
  const horizontal=ground?smooth(u/.62):k;
  const wave=Math.sin(Math.PI*u)*Math.sin(u*Math.PI*4)*6;
  return {x:mix(from.x,to.x,horizontal)+wave,
   y:mix(from.y,to.y,ground?smooth((u-.12)/.88):k)-Math.sin(Math.PI*u)*(ground?16:21),
   angle:mix(from.angle??0,ground?.22:-.13,k)+Math.sin(Math.PI*u)*Math.sin(u*9)*.35,
   alpha:mix(from.alpha??1,1,smooth(u/.3))};
 }
 function pose(plan,t){
  if(!plan||t<0||t>=DURATION)return null;
  let p,contact=false,rest=false;
  if(plan.redirect){
   const {at,from,to,duration}=plan.redirect;
   if(t>=at){
    if(!to)return {...from,alpha:from.alpha*(1-smooth((t-at)/.4)),contact:false,rest:false};
    p=flight(from,to,(t-at)/duration,{ground:true});rest=t>=at+duration;
   }
  }
  if(!p){
   if(plan.branch==='head'){
    if(t<CONTACT)p=flight(plan.start,plan.head,t/CONTACT);
    else if(t<RELEASE){p={...plan.head,angle:-.13,alpha:1};contact=true}
    else if(plan.ground){p=flight({...plan.head,angle:-.13,alpha:1},plan.ground,(t-RELEASE)/1.13,{ground:true});rest=t>=RELEASE+1.13}
    else p={...plan.head,angle:-.13,alpha:1-smooth((t-RELEASE)/.4)};
   }else if(plan.ground){p=flight(plan.start,plan.ground,t/2.1,{ground:true});rest=t>=2.1}
   else p={...plan.start,alpha:plan.start.alpha*(1-smooth(t/.4))};
  }
  return {...p,id:plan.id,contact,rest,alpha:p.alpha*(1-smooth((t-3.42)/.38))};
 }
 function redirect(plan,t,ground){
  if(plan.branch!=='head'||plan.redirect||t>=RELEASE)return;
  const from=pose(plan,t);if(!from)return;
  plan.redirect={at:t,from,to:ground(from),duration:Math.min(1.35,Math.max(.45,3.38-t))};
 }
 function frame(raw,bad,less,plan=null,t=0){
  if(less)return {regular:cycle(0,true,bad),special:null,branch:'static',bad};
  if(!plan)return {regular:cycle(raw),special:null,branch:bad?'up':'down',bad};
  const special=pose(plan,t),regular=cycle(rawAt(plan.initial,t));
  if(special)regular[plan.id].alpha*=smooth((t-3.35)/.45);
  return {regular,special,branch:plan.redirect?'ground':plan.branch,bad:false};
 }
 globalThis.LeafGravity={CYCLE,TURN,DURATION,CONTACT,RELEASE,cycle,rawAt,head,eligible,groundPoint,create,pose,redirect,frame};
})();
