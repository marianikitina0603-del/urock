// One stride in character coordinates. The grounded foot moves back at walking speed.
const stride=212;
const pawSets=new WeakMap();
function sheetCanvas(w,h){
 const el=document.createElement('canvas');el.width=w;el.height=h;return el
}
// Register each painted scarf pose in the coordinate system of its original.
function scarfPoses(sheet){
 const poses=[];
 for(const [i,sx,sy,ex,ey,left,top,right,bottom,H] of [
  [0,115,18,495,587,87,11,334,381,398],
  [2,712,19,1131,585,65,12,339,380,398],
  [4,95,639,565,1211,49,9,345,369,400],
  [7,713,634,1146,1222,45,11,347,420,456]
 ]){
  const el=poses[i]=sheetCanvas(418,H),g=el.getContext('2d');
  const scale=(bottom-top)/(ey-sy),pad=6;
  g.imageSmoothingQuality='high';
  g.drawImage(sheet,sx-pad,sy-pad,ex-sx+2*pad,ey-sy+2*pad,
   (left+right-(ex-sx+2*pad)*scale)/2,top-pad*scale,(ex-sx+2*pad)*scale,(ey-sy+2*pad)*scale)
 }
 return poses
}
function contact(c,x,y,rx,ry,strength=1){
 c.save();c.translate(x,y);c.scale(rx,ry);
 c.globalAlpha*=strength;
 const grad=c.createRadialGradient(0,0,0,0,0,1);
 grad.addColorStop(0,'rgba(49,27,19,.71)');grad.addColorStop(.52,'rgba(56,29,25,.4)');grad.addColorStop(1,'rgba(64,41,38,0)');
 c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore()
}
function makePaw(base){
 const sheet=document.createElement('canvas');
 sheet.width=106;sheet.height=112;
 const g=sheet.getContext('2d');
 g.drawImage(base,155,300,65,41,0,0,106,77);
 g.save();
 g.clip(new Path2D('M0 74 H91 L88 77 Q104 86 99 108 H0Z'));
 g.drawImage(base,-130,-274);
 g.restore();
 const fade=g.createLinearGradient(0,0,0,68);
 fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
 g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,106,112);
 for(let side of [0,106]){
  let soft=g.createLinearGradient(side,0,side===0?28:78,0);
  soft.addColorStop(0,'transparent');soft.addColorStop(1,'black');
  g.save();g.beginPath();g.rect(0,0,106,50);g.clip();g.fillStyle=soft;g.fillRect(0,0,106,50);g.restore()
 }
 return sheet
}
function drawBear(c,x,y,H,dir,t,dist,state,weight=1,poses=bears,jumpHeight=0){
 if(!poses[0]?.width)return;
 if(typeof state==='number'&&!poses[state]?.width)state=0;
 c.save();c.translate(x,y);c.scale(dir*H/398,H/398);
 contact(c,0,0,151,23,state===4?.42:.7);
 const walk=state==='walk',p=dist/stride%1, swing=weight*Math.cos(p*2*Math.PI),lift=weight*Math.sin(p*2*Math.PI)**2;
 const base=poses[0],breath=Math.sin(t*2.7);
 function cut(path,dx=0,dy=0){
 c.save();c.clip(new Path2D(path));c.drawImage(base,dx,dy);c.restore()
 }
 if(typeof state==='number'&&state>0){
 const img=poses[state],anchor={2:[198,380,1],4:[202,369,1.02],7:[189,420,370/409]}[state];
 if(state!==4){contact(c,-38,0,66,9);contact(c,42,-3,58,8)}
 c.translate(0,-jumpHeight);c.scale(anchor[2],anchor[2]);c.drawImage(img,-anchor[0],-anchor[1]);
 c.restore();return
 }
 c.translate(-209,-381);
 if(walk){
 // The thigh stays under the coat. Only the ankle travels the full arc.
 if(!pawSets.has(base)){
  const pawTexture=makePaw(base),shadowPaw=makePaw(base);
  const g=shadowPaw.getContext('2d');g.globalCompositeOperation='source-atop';
  g.fillStyle='#34180852';g.fillRect(0,0,106,112);pawSets.set(base,[pawTexture,shadowPaw])
 }
 const [pawTexture,shadowPaw]=pawSets.get(base);
 const rise=6*lift,lean=.024*swing;
 function leg(f,far){
  const u=Math.max(0,2*f-1),arc=Math.sin(Math.PI*u)**2;
  const travel=f<.5?1-4*f:2*u-1-Math.sin(2*Math.PI*u)/Math.PI;
  const hip=far?247:183,coat=far?shadowPaw:pawTexture;
  const ankle=hip+weight*((far?224:199)-hip+stride*.25*travel);
  const h=351-arc*weight*22,top=278-rise;
  contact(c,ankle,381,56,8,1-.87*arc*weight);
  const bend=arc*5*weight;
  const mid=(hip+ankle)/2+bend;
  c.save();
  c.beginPath();
  c.moveTo(hip-40,top);
  c.quadraticCurveTo(mid-49,top+35,ankle-44,h+2);
  c.lineTo(ankle-43,h+31);c.lineTo(ankle+49,h+31);
  c.lineTo(ankle+47,h+10);c.lineTo(ankle+36,h);
  c.quadraticCurveTo(mid+46,top+35,hip+42,top);
  c.clip();
  // Fur spans from hip to heel, with a soft edge high inside the torso.
  c.save();
  c.transform(1,0,(ankle-hip)/(h-top),(h-top+6)/82,hip-53,top-5);
  c.drawImage(coat,0,0,106,82,0,0,106,82);
  c.restore();
  c.translate(ankle,h);c.rotate(.14*weight*arc*(1-2*u));
  c.drawImage(coat,0,74,106,38,-53,-4,106,38);

  c.restore()
 }
 function arm(side){
 c.save();c.translate(side===1?173:294,205);c.rotate(side*swing*.39);c.translate(-173,-205);
 cut('M136 213 Q161 153 197 187 Q220 207 201 276 Q187 313 151 291 Q121 275 136 213');c.restore()
 }
 leg((p+.5)%1,true);
 c.save();c.translate(208,290-rise);c.rotate(lean);c.translate(-208,-290);arm(-1);
 cut('M115 0 H355 V154 L303 167 Q327 230 313 291 Q297 347 214 346 Q136 349 115 308 L115 280 L145 261 L150 159 L115 152 Z');
 c.save();c.translate(0,5*swing);cut('M70 154 L155 157 L148 268 L115 284 H70 Z');c.restore();
 c.save();c.translate(0,-4*lift);cut('M125 0 H253 V48 L186 101 H125Z');c.restore();
 // Continue the coat behind the swinging foreleg.
 c.save();
 c.clip(new Path2D('M130 213 Q153 160 204 190 Q219 225 204 280 Q182 320 135 291Z'));
 if(poses===bears)c.drawImage(base,221,176,68,124,128,172,90,132);
 else c.drawImage(base,217,208,32,89,126,171,94,136);
 c.restore();
 c.restore();leg(p,false);c.translate(208,290-rise);c.rotate(lean);c.translate(-208,-290);arm(1)
 }else{
 contact(c,180,381,67,10);contact(c,262,377,56,8);
 c.drawImage(base,0,0);
 c.translate(0,breath*2);cut('M120 0 H352 V147 H120Z');
 if(poses===bears&&t%4.3<.15){cut('M255 73 H271 V95 H255Z',15,0);c.strokeStyle='#352216';c.lineWidth=3;c.beginPath();c.arc(263,81,6,.2,2.9);c.stroke()}
 }
 c.restore()
}

// The cat atlas faces left. Pivots, including the pads, are in its 440 px frame.
const catStride=226;
const catParts={
 tail:new Path2D('M282 248 Q287 167 341 152 L426 146 L416 360 L313 367 L294 313 Z'),
 coat:new Path2D('M22 0 H335 L323 161 L277 214 L288 257 L305 268 L313 329 L310 356 Q305 382 267 394 Q234 410 151 404 Q96 388 95 326 Q93 307 105 273 Q114 227 120 208 L124 192 L20 179 Z'),
 arm:new Path2D('M49 249 L105 197 L121 200 Q122 239 114 275 Q112 318 84 316 L43 310 Z')
};
function drawGuide(c,img,x,y,H,facing,travel,amount=0){
 if(!img.naturalWidth)return;
 const phase=(travel/catStride)%1,angle=phase*2*Math.PI;
 const sway=amount*Math.cos(angle),rise=amount*8*Math.sin(angle)**2;
 c.save();c.translate(x,y);c.scale(-facing*H/440,H/440);c.translate(-195,-431);
 contact(c,192,431,143,23,.68);
 function part(clip,x,y,a){
  c.save();c.translate(x,y);c.rotate(a);c.translate(-x,-y);
  c.clip(clip);c.drawImage(img,0,0);c.restore()
 }
 // The stance half travels backward by exactly half a stride. The returning
 // foot clears the ground, bends at the ankle and lands at zero world speed.
 function step(offset,near){
  const f=(phase+offset)%1,u=Math.max(0,2*f-1),arc=Math.sin(u*Math.PI)**2;
  const stepX=f<.5?4*f-1:1-2*u+Math.sin(2*Math.PI*u)/Math.PI;
  const hip=near?227:156,sole=near?431:429,ankle=hip+amount*(192-hip+catStride*.25*stepX);
  const height=amount*arc*25,foot=sole-height;
  contact(c,ankle,sole,58,9,1-height/34);
  c.save();
  c.beginPath();
  const knee=(hip+ankle)/2-amount*arc*15;
  c.moveTo(hip-40,342-rise);c.quadraticCurveTo(knee-42,377,ankle-39,foot-24);
  c.quadraticCurveTo(ankle-43,foot+2,ankle-21,foot+2);
  c.lineTo(ankle+25,foot+2);c.quadraticCurveTo(ankle+42,foot,ankle+39,foot-20);
  c.quadraticCurveTo(knee+46,381,hip+41,346-rise);c.closePath();c.clip();
  c.save();
  c.transform(1,0,(ankle-hip)/(foot-359+rise),(foot-338+rise)/90,hip-43,337-rise);
  c.drawImage(img,104,323,85,79,0,0,86,79);c.restore();
  c.translate(ankle,foot-22);c.rotate(.19*arc*amount*(2*u-1));
  c.drawImage(img,near?191:115,397,79,sole-395,-40,419-sole,79,sole-395);
  c.restore()
 }
 if(amount>0){step(0,false);step(.5,true)}
 c.save();c.translate(193,360-rise);c.rotate(.022*sway);c.translate(-193,-360);
 if(amount)part(catParts.tail,292,330,amount*(.16*Math.sin(angle-.7)-.055));
 if(!amount)c.drawImage(img,0,0);
 else{
  part(catParts.arm,119,216,.34*sway);
  part(catParts.coat,195,350,0)
 }
 c.restore();c.restore()
}
