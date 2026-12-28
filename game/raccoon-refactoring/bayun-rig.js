/* Canonical idle Bayun: far arm is behind the torso, with a single painted
   sleeve and a separate, side-view paw. A continuous sleeve mesh follows
   the elbow without rotating overlapping gold cuffs or exposing palm pads. */
globalThis.BayunRig=(()=>{
 const A={x:296,y:245},C={x:228,y:315},P={x:213,y:343};
 const sleeveOutline=[[194,282],[205,269],[226,253],[251,239],[278,234],[299,239],[309,248],[304,268],[295,286],[284,315],[260,350],[244,334],[218,310]];
 const pawOutline=[[193,307],[205,311],[218,323],[233,337],[246,348],[240,356],[226,366],[211,369],[197,360],[188,348],[187,332]];
 let cloth,paw;
 const mix=(a,b,t)=>a+(b-a)*t,lerp=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
 function cut(im,outline){
  const c=canvas(im.width,im.height),g=c.getContext('2d');g.beginPath();outline.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();g.drawImage(im,0,0);return c
 }
 function prepare(){const im=images['bayun-idle'];cloth=cut(im,sleeveOutline);paw=cut(im,pawOutline)}
 function body(g,pose){
  const b=ScaleCoinMotion.BODY,k=b.h/512;
  g.save();g.translate(b.x,b.y);g.rotate(pose.lean);g.scale(k,k);g.drawImage(images['bayun-idle'],-b.px,-b.py);g.restore()
 }
 // Draw one affine triangle from the masked original texture. Destination
 // triangles share their edges so the embroidery is never doubled at a joint.
 function triangle(g,img,s0,s1,s2,d0,d1,d2){
  const x1=s1.x-s0.x,y1=s1.y-s0.y,x2=s2.x-s0.x,y2=s2.y-s0.y,den=x1*y2-x2*y1;
  const u1=d1.x-d0.x,v1=d1.y-d0.y,u2=d2.x-d0.x,v2=d2.y-d0.y;
  const a=(u1*y2-u2*y1)/den,c=(u2*x1-u1*x2)/den,b=(v1*y2-v2*y1)/den,d=(v2*x1-v1*x2)/den;
  g.save();g.beginPath();g.moveTo(d0.x,d0.y);g.lineTo(d1.x,d1.y);g.lineTo(d2.x,d2.y);g.closePath();g.clip();
  g.transform(a,b,c,d,d0.x-a*s0.x-c*s0.y,d0.y-b*s0.x-d*s0.y);g.drawImage(img,0,0);g.restore()
 }
 const sx=C.x-A.x,sy=C.y-A.y,len=Math.hypot(sx,sy),nx=-sy/len,ny=sx/len;
 function source(t,u){return {x:A.x+sx*t+nx*u,y:A.y+sy*t+ny*u}}
 function geometry(pose){
  const a=pose.shoulder,h=pose.hand,e=pose.elbow,dx=h.x-e.x,dy=h.y-e.y,n=Math.hypot(dx,dy);
  // Cuff meets the base of the paw, not its fingertips. The sleeve follows
  // a gentle curve rather than folding in half when the elbow bends.
  const cuff={x:h.x-dx/n*4.4,y:h.y-dy/n*4.4};
  const control=lerp(lerp(a,cuff,.5),e,.16);
  return {a,control,cuff,angle:Math.atan2(dy,dx)}
 }
 function mesh(pose){
  const {a,control,cuff}=geometry(pose),k=ScaleCoinMotion.BODY.h/512*.76;
  function dest(t,u){
   const q=lerp(lerp(a,control,t),lerp(control,cuff,t),t),v=lerp({x:control.x-a.x,y:control.y-a.y},{x:cuff.x-control.x,y:cuff.y-control.y},t),r=Math.hypot(v.x,v.y)||1;
   // Mirrored transverse axis because this is the far arm.
   return {x:q.x+v.y/r*u*k,y:q.y-v.x/r*u*k}
  }
  const strips=[],steps=7,lo=-.22,hi=1.12,w=64;
  for(let i=0;i<steps;i++){
   const t=lo+(hi-lo)*i/steps,z=lo+(hi-lo)*(i+1)/steps;
   const s=[source(t,-w),source(t,w),source(z,-w),source(z,w)],d=[dest(t,-w),dest(t,w),dest(z,-w),dest(z,w)];
   strips.push({s,d})
  }
  return strips
 }
 function sleeve(g,pose){
  if(!cloth)prepare();
  for(const {s,d} of mesh(pose)){triangle(g,cloth,s[0],s[1],s[2],d[0],d[1],d[2]);triangle(g,cloth,s[1],s[3],s[2],d[1],d[3],d[2])}
 }
 function pawAngle(pose){
  const reach=Math.max(0,Math.min(1,(pose.hand.y-434)/23));
  return -.22+reach*.95+pose.lean*.25-Math.atan2(38,23)
 }
 function arm(g,pose){
  if(!paw)prepare();
  const k=ScaleCoinMotion.BODY.h/512*.85;
  // A small rotation follows the reaching motion; the dark outer paw stays
  // facing out, rather than a raised cheering palm turning across the face.
  const turn=pawAngle(pose);
  g.save();g.translate(pose.hand.x,pose.hand.y);g.rotate(turn);g.scale(-k,k);g.drawImage(paw,-P.x,-P.y);g.restore()
 }
 return {prepare,body,sleeve,arm,geometry,mesh,pawAngle}
})();
