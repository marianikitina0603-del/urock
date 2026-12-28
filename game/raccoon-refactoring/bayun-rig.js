/* A two-joint sleeve/paw rig, cut from the canonical happy Bayun raster.
   The original idle body, face, glasses, costume and tail remain unchanged. */
const BayunRig=(()=>{
 const A={x:359,y:242},B={x:397,y:205},P={x:429,y:146};
 let upper,lower;
 const outline=[[351,219],[366,201],[381,180],[389,155],[402,128],[419,118],[439,118],[452,131],[459,150],[452,172],[439,189],[426,206],[430,229],[425,251],[410,269],[390,279],[371,288],[351,278],[348,253]];
 function prepare(){
  const im=images['bayun-happy'],art=canvas(im.width,im.height),g=art.getContext('2d');
  g.beginPath();outline.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();g.drawImage(im,0,0);
  const dx=P.x-A.x,dy=P.y-A.y,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
  function part(isUpper){
   const c=canvas(im.width,im.height),q=c.getContext('2d');q.drawImage(art,0,0);
   const grad=q.createLinearGradient(B.x-ux*10,B.y-uy*10,B.x+ux*10,B.y+uy*10);
   grad.addColorStop(0,isUpper?'#fff':'transparent');grad.addColorStop(1,isUpper?'transparent':'#fff');
   q.globalCompositeOperation='destination-in';q.fillStyle=grad;q.fillRect(0,0,c.width,c.height);return c
  }
  upper=part(true);lower=part(false)
 }
 function segment(g,im,a,b,c,d,k){
  const sx=b.x-a.x,sy=b.y-a.y,dx=d.x-c.x,dy=d.y-c.y;
  g.save();g.translate(c.x,c.y);g.rotate(Math.atan2(dy,dx));g.scale(Math.hypot(dx,dy)/Math.hypot(sx,sy),k);g.rotate(-Math.atan2(sy,sx));g.translate(-a.x,-a.y);g.drawImage(im,0,0);g.restore()
 }
 function body(g,pose){
  const b=ScaleCoinMotion.BODY,k=b.h/512;
  g.save();g.translate(b.x,b.y);g.rotate(pose.lean);g.scale(k,k);g.drawImage(images['bayun-idle'],-b.px,-b.py);g.restore()
 }
 function arm(g,pose){
  if(!upper)prepare();
  const k=ScaleCoinMotion.BODY.h/512;
  segment(g,upper,A,B,pose.shoulder,pose.elbow,k);
  segment(g,lower,B,P,pose.elbow,pose.hand,k);
 }
 return {prepare,body,arm}
})();
