/* Painted two-bone rig for the three original theatre musicians. All
   textures come from the approved sprites and instrument atlas. The
   48 poses per musician are cached once, with a fixed feet socket. */
const OrchestraRig=(()=>{
 const FRAMES=48,S=.44,CW=210,CH=210,OX=88,OY=197,H=420*S;
 const rigs=[],PI=Math.PI;
 const pt=(x,y)=>({x,y}),lerp=(a,b,k)=>a+(b-a)*k;
 const specs=[
  {name:'hedgehog',cx:143,h:101,arms:[
   {a:[69,200],b:[49,252],c:[55,294],poly:[[75,187],[57,192],[42,209],[33,236],[34,265],[38,288],[46,305],[55,310],[65,303],[70,287],[72,262],[82,229],[84,208]]},
   {a:[215,199],b:[234,250],c:[239,290],poly:[[208,186],[226,191],[242,207],[249,229],[251,257],[253,283],[247,302],[237,307],[229,300],[221,280],[221,256],[209,223],[205,207]]}]},
  {name:'mouse',cx:132,h:105,arms:[
   {a:[73,184],b:[54,235],c:[52,285],poly:[[79,170],[61,176],[51,192],[41,216],[35,242],[37,268],[40,286],[48,298],[57,298],[66,289],[70,266],[72,238],[83,208],[88,187]]},
   {a:[198,185],b:[219,233],c:[225,282],poly:[[192,170],[207,176],[220,192],[229,217],[236,243],[238,269],[233,287],[226,295],[218,295],[211,286],[206,265],[203,241],[192,209],[187,187]]}]},
  {name:'squirrel',cx:94,h:103,arms:[
   {a:[37,205],b:[17,252],c:[20,294],poly:[[43,190],[28,190],[15,203],[5,227],[1,251],[3,280],[9,302],[18,311],[27,307],[35,291],[38,269],[41,245],[49,217],[50,201]]},
   {a:[151,204],b:[173,250],c:[180,293],poly:[[145,188],[163,193],[177,208],[189,234],[195,259],[198,280],[190,303],[182,309],[173,303],[166,285],[164,263],[158,239],[147,219],[140,202]]}]}
 ];
 function path(g,points){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()}
 function masked(im,poly){
  const c=canvas(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);
  g.globalCompositeOperation='destination-in';path(g,poly);g.fill();g.globalCompositeOperation='source-over';return c;
 }
 function limbPart(art,split,upper){
  const c=canvas(art.width,art.height),g=c.getContext('2d');g.drawImage(art,0,0);
  const fade=g.createLinearGradient(0,split-12,0,split+12);
  fade.addColorStop(0,upper?'#fff':'transparent');fade.addColorStop(1,upper?'transparent':'#fff');
  g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,c.width,c.height);return c;
 }
 function prepareBody(im,spec){
  const body=canvas(im.width,im.height),g=body.getContext('2d');g.drawImage(im,0,0);
  const old=g.getImageData(0,0,im.width,im.height),out=g.createImageData(im.width,im.height);out.data.set(old.data);
  const W=im.width,H=im.height;
  const parts=spec.arms.map(arm=>({...arm,a:pt(...arm.a),b:pt(...arm.b),c:pt(...arm.c),art:masked(im,arm.poly)}));
  // Restore the section of fur/waistcoat behind the extracted limbs with
  // nearby original texture. Only the exact arm masks are touched; head,
  // ears, tail, legs, colours and outline stay in the original raster.
  for(let n=0;n<parts.length;n++){
   const ac=parts[n].art.getContext('2d').getImageData(0,0,W,H).data,side=n===0?1:-1;
   for(let y=0;y<H;y++){
    let lo=W,hi=-1;for(let x=0;x<W;x++)if(ac[(y*W+x)*4+3]>8){lo=Math.min(lo,x);hi=x}
    if(hi<lo)continue;
    const edge=side>0?hi:lo;
    for(let x=lo;x<=hi;x++){
     const i=(y*W+x)*4,a=ac[i+3]/255;if(a<.01)continue;
     // stretch a narrow adjacent patch of the body continuously into
     // the hidden silhouette, feathered at the source-arm mask boundary.
     const d=Math.abs(edge-x),sx=Math.round(edge+side*(2+d*.36));
     const j=(y*W+Math.max(0,Math.min(W-1,sx)))*4;
     if(!old.data[j+3])continue;
     for(let k=0;k<3;k++)out.data[i+k]=Math.round(lerp(old.data[i+k],old.data[j+k],a));
     out.data[i+3]=old.data[i+3];
    }
   }
  }
  g.putImageData(out,0,0);for(const a of parts){a.upper=limbPart(a.art,a.b.y,true);a.lower=limbPart(a.art,a.b.y,false)}return {body,parts};
 }
 function len(a,b){return Math.hypot(b.x-a.x,b.y-a.y)}
 function elbow(arm,w,side){
  const a=arm.a,dx=w.x-a.x,dy=w.y-a.y,d=Math.max(.001,Math.hypot(dx,dy)),u=pt(dx/d,dy/d);
  let l1=len(a,arm.b),l2=len(arm.b,arm.c);
  if(d>l1+l2-.8){const k=(d+.8)/(l1+l2);l1*=k;l2*=k}
  if(d<Math.abs(l1-l2)+.8){l1=l2=(l1+l2)/2}
  const along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along)),m=pt(a.x+u.x*along,a.y+u.y*along);
  const e1=pt(m.x-u.y*h,m.y+u.x*h),e2=pt(m.x+u.y*h,m.y-u.x*h),guess=pt(a.x+side*42,a.y+27);
  return len(e1,guess)<len(e2,guess)?e1:e2;
 }
 function segment(g,art,sa,sb,da,db){
  const sdx=sb.x-sa.x,sdy=sb.y-sa.y,dx=db.x-da.x,dy=db.y-da.y,sl=Math.max(.01,Math.hypot(sdx,sdy)),dl=Math.max(.01,Math.hypot(dx,dy));
  g.save();g.translate(da.x,da.y);g.rotate(Math.atan2(dy,dx));g.scale(dl/sl,1);g.rotate(-Math.atan2(sdy,sdx));g.translate(-sa.x,-sa.y);
  g.drawImage(art,0,0);g.restore();
 }
 function limb(g,arm,w,side){
  const b=elbow(arm,w,side);
  // Overlapping painted upper/lower limbs share the exact same elbow
  // anchor; no detached paw or rotated whole-character sprite.
  segment(g,arm.upper,arm.a,arm.b,arm.a,b);
  segment(g,arm.lower,arm.b,arm.c,b,w);
 }
 function crop(name){
  const [sheet,x,y,w,h]=PaintedArt.entry(name),c=canvas(w,h);c.getContext('2d').drawImage(images[sheet],x,y,w,h,0,0,w,h);return c;
 }
 let violin,bow,clarinet,drum;
 function prepareProps(){
  const v=crop('violin'),bowPoly=[[101,242],[126,242],[199,44],[181,40]];
  bow=masked(v,bowPoly);violin=canvas(v.width,v.height);const vg=violin.getContext('2d');vg.drawImage(v,0,0);vg.globalCompositeOperation='destination-out';path(vg,bowPoly);vg.fill();vg.globalCompositeOperation='source-over';
  clarinet=crop('clarinet');
  const raw=crop('drum');drum=canvas(raw.width,raw.height);const g=drum.getContext('2d');
  // Keep the painted shell and rim; remove the baked, idle sticks. The
  // skin is restored from a clear patch of that same painted drum.
  g.save();g.beginPath();g.ellipse(99,64,96,44,0,0,PI*2);g.rect(4,64,192,118);g.clip();g.drawImage(raw,0,0);g.restore();
  g.save();g.beginPath();g.ellipse(98,63,80,33,0,0,PI*2);g.clip();
  g.drawImage(raw,20,48,32,28,14,30,168,67);
  const shade=g.createLinearGradient(0,30,0,98);shade.addColorStop(0,'rgba(137,87,46,.10)');shade.addColorStop(.55,'rgba(255,235,195,.13)');shade.addColorStop(1,'rgba(120,72,37,.10)');g.fillStyle=shade;g.fillRect(10,25,180,80);g.restore();
 }
 function imageAt(g,im,pivot,target,a,k){
  g.save();g.translate(target.x,target.y);g.rotate(a);g.scale(k,k);g.drawImage(im,-pivot.x,-pivot.y);g.restore();
 }
 function imagePoint(p,pivot,target,a,k){
  const x=(p.x-pivot.x)*k,y=(p.y-pivot.y)*k;return pt(target.x+x*Math.cos(a)-y*Math.sin(a),target.y+x*Math.sin(a)+y*Math.cos(a));
 }
 function stick(g,w,tip){
  g.save();g.lineCap='round';g.strokeStyle='#8c5c32';g.lineWidth=7;g.beginPath();g.moveTo(w.x,w.y);g.lineTo(tip.x,tip.y);g.stroke();
  g.strokeStyle='#c89c61';g.lineWidth=3.5;g.beginPath();g.moveTo(w.x,w.y-1);g.lineTo(tip.x,tip.y-1);g.stroke();
  g.fillStyle='#956337';g.beginPath();g.ellipse(tip.x,tip.y,5.5,4.7,0,0,PI*2);g.fill();g.restore();
 }
 function violinPose(g,rig,gst){
  const pivot=pt(70,170),target=pt(132,216),a=.55+.035*gst.lean,k=.68;
  imageAt(g,violin,pivot,target,a,k);
  const handR=imagePoint(pt(145,48),pivot,target,a,k);
  const angle=2.1,scale=.65,bp=pt(151,140),cross=pt(143,205),axis=pt(.5,.866);
  const bTarget=pt(cross.x+axis.x*gst.stroke*26,cross.y+axis.y*gst.stroke*26);
  imageAt(g,bow,bp,bTarget,angle,scale);
  const handL=imagePoint(pt(116,225),bp,bTarget,angle,scale);
  limb(g,rig.parts[0],handL,-1);limb(g,rig.parts[1],handR,1);
 }
 function clarinetPose(g,rig,gst){
  const pivot=pt(172,9),target=pt(135,154),a=-.70+.08*gst.sway,k=.57;
  imageAt(g,clarinet,pivot,target,a,k);
  const L=imagePoint(pt(123,79),pivot,target,a,k),P=imagePoint(pt(82,148),pivot,target,a,k);
  limb(g,rig.parts[0],pt(L.x-8*gst.upper,L.y-12*gst.upper),-1);
  limb(g,rig.parts[1],pt(P.x+8*gst.lower,P.y-13*gst.lower),1);
 }
 function drumPose(g,rig,gst){
  const x=94,y=232,w=167,h=w*drum.height/drum.width;g.drawImage(drum,x-w/2,y,w,h);
  const d=[gst.left,gst.right];
  for(let i=0;i<2;i++){
   const side=i===0?-1:1,l=d[i],hand=pt(x+side*(52+6*l),225-40*l),angle=lerp(.80,-.89,l);
   const tip=pt(hand.x-side*Math.cos(angle)*62,hand.y+Math.sin(angle)*62);
   stick(g,hand,tip);limb(g,rig.parts[i],hand,side);
  }
 }
 function frame(rig,i,phase){
  const c=canvas(CW,CH),g=c.getContext('2d'),gst=OrchestraMotion.gesture(i,phase);
  g.translate(OX,OY);g.scale(S,S);
  // All torso rotations are about the sole socket, not the top-left
  // image. Paws and instruments share that local coordinate space.
  g.rotate((i===0?gst.lean*.034:i===1?gst.sway*.062:gst.lean*.025));
  g.translate(-rig.cx,-420);g.drawImage(rig.body,0,0);
  if(i===0)violinPose(g,rig,gst);else if(i===1)clarinetPose(g,rig,gst);else drumPose(g,rig,gst);
  return c;
 }
 function prepare(){
  if(rigs.length)return;
  prepareProps();
  for(let i=0;i<specs.length;i++){
   const s=specs[i],rig={...s,...prepareBody(images['theatre-'+s.name],s),frames:[]};
   for(let n=0;n<FRAMES;n++)rig.frames.push(frame(rig,i,n/FRAMES));rigs.push(rig);
  }
 }
 function draw(g,i,x,y,phase){
  if(!rigs.length)prepare();
  const rig=rigs[i],k=rig.h/H,index=Math.floor(OrchestraMotion.mod(phase)*FRAMES+.5)%FRAMES;
  g.drawImage(rig.frames[index],x-OX*k,y-OY*k,CW*k,CH*k);
 }
 return {prepare,draw,rigs,FRAMES,frame,OX,OY,H};
})();
