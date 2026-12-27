/* Gait reused from UROCK bear-logarithms/animation.js (same franchise).
   The texture, geometric paths, coat/hip overlap, and ground-contact calculation are retained. */
(function(root){
'use strict';
let bears=[];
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
function drawBear(c,x,y,H,dir,t,dist,state,weight=1,poses=bears,jumpHeight=0,walkStride=stride){
 if(!poses[0]?.width)return;
 if(typeof state==='number'&&!poses[state]?.width)state=0;
 c.save();c.translate(x,y);c.scale(dir*H/398,H/398);
 contact(c,0,0,151,23,state===4?.42:.7);
 const walk=state==='walk',p=dist/walkStride%1, swing=weight*Math.cos(p*2*Math.PI),lift=weight*Math.sin(p*2*Math.PI)**2;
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
  const ankle=hip+weight*((far?224:199)-hip+walkStride*.25*travel);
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


function sample(ctx,base,phase,weight=1,dir=1,walkStride=stride){
 bears=[base];ctx.clearRect(0,0,418,398);
 drawBear(ctx,209,381,398,dir,0,phase*walkStride,'walk',weight,bears,0,walkStride);
}
// Individual rigs for the original UROCK 512×512 nursery sprites.
// The tail, costume and head remain one painted piece; the two padded legs
// are softly deformed from planted hips. The ankle follows the gait, not a
// separate bouncing shoe. The standing half of the cycle cancels world travel.
const companionRigs={
 'snow-leopard':{
  stride:152,hip:376,sole:478,center:310,
  body:'M0 0 H512 V409 Q414 407 399 416 Q360 427 323 415 Q282 426 223 416 Q220 428 221 459 L222 512 H0 Z',
  far:{x:350,sole:474,path:'M308 374 Q355 369 401 388 L403 425 Q399 436 410 443 L411 470 Q380 480 338 476 L316 470 Q322 460 313 444 L299 432 Q305 419 323 405 Z'},
  near:{x:270,sole:479,path:'M220 373 Q268 367 321 382 L322 405 Q308 418 299 432 Q310 441 315 452 Q323 465 310 475 Q273 484 240 476 Q224 468 224 450 L219 424 Z'}
 },
 'arctic-fox':{
  stride:144,hip:381,sole:479,center:310,
  body:'M0 0 H512 V413 Q417 413 400 420 Q368 431 319 416 Q273 427 220 419 Q217 433 220 455 L220 512 H0 Z',
  far:{x:348,sole:476,path:'M309 379 Q360 371 407 391 L402 425 Q400 438 410 444 L411 470 Q386 480 348 476 L311 469 Q318 456 309 446 L303 437 Q309 420 317 409 Z'},
  near:{x:268,sole:479,path:'M219 378 Q268 367 317 382 L317 409 Q308 426 303 437 L309 446 Q317 457 311 470 Q298 484 265 480 Q234 477 225 465 Q219 448 218 423 Z'}
 },
 'tigress':{
  stride:148,hip:391,sole:480,center:315,
  body:'M0 0 H512 V414 Q424 418 400 416 Q354 420 315 416 Q274 424 221 414 L216 450 L216 512 H0 Z',
  far:{x:351,sole:477,path:'M312 389 Q357 382 413 393 L407 430 Q401 443 409 449 L411 474 Q381 481 350 478 Q319 474 311 460 Q307 445 303 432 L307 418 Z'},
  near:{x:255,sole:480,path:'M218 386 Q266 379 318 391 L305 416 Q301 431 292 438 L289 463 Q287 474 268 481 Q230 479 218 467 Q213 453 214 430 Z'}
 },
 'panda':{
  stride:148,hip:379,sole:480,center:315,
  body:'M0 0 H512 V411 Q421 420 397 422 Q351 431 320 417 Q270 427 224 418 Q222 430 226 459 L226 512 H0 Z',
  far:{x:358,sole:479,path:'M314 376 Q366 370 415 393 L409 428 Q405 440 420 447 L423 474 Q394 481 357 479 L315 470 Q325 463 318 452 L309 444 Q313 425 330 410 Z'},
  near:{x:273,sole:480,path:'M220 376 Q268 371 321 383 L330 410 Q317 425 309 444 Q324 453 322 465 Q321 478 297 481 Q246 484 229 465 Q225 447 222 419 Z'}
 }
};
const companionTextures=new WeakMap();
function rigTextures(image,rig){
 if(companionTextures.has(image))return companionTextures.get(image);
 const extract=(path)=>{
  const c=sheetCanvas(512,512),g=c.getContext('2d');
  g.clip(new Path2D(path));g.drawImage(image,0,0,512,512);return c;
 };
 const textures={near:extract(rig.near.path),far:extract(rig.far.path),body:extract(rig.body)};
 companionTextures.set(image,textures);return textures;
}
function drawCompanion(ctx,image,name,phase,weight=1,dir=1){
 const rig=companionRigs[name];if(!rig||!image.width)return;
 const t=rigTextures(image,rig),p=((phase%1)+1)%1;
 ctx.clearRect(0,0,512,512);ctx.save();
 if(dir<0){ctx.translate(512,0);ctx.scale(-1,1)}
 // The stride is modelled in the character's own coordinates. Opposing
 // foot phases stay 180° apart, with the planted foot moving at world speed.
 const liftBody=4*weight*Math.sin(p*2*Math.PI)**2;
 const roll=.013*weight*Math.cos(p*2*Math.PI);
 const leg=(f,which)=>{
  const foot=rig[which],u=Math.max(0,2*f-1);
  const arc=Math.sin(Math.PI*u)**2;
  const travel=f<.5?1-4*f:2*u-1-Math.sin(2*Math.PI*u)/Math.PI;
  const dx=rig.stride*.25*travel*weight,up=weight*arc*25;
  const sole=foot.sole,hip=rig.hip,span=sole-hip;
  const smooth=z=>{z=Math.max(0,Math.min(1,z));return z*z*(3-2*z)};
  const blend=y=>smooth((y-hip)/(span*.82));
  const destY=y=>y-liftBody*(1-blend(y))-up*blend(y);
  contact(ctx,foot.x+dx,rig.sole,47,7,.6*(1-.83*arc*weight));
  // Continuous strip warp: upper legs remain embedded in the torso; ankle
  // and pad move as one. The final rows translate without stretching toes.
  const source=t[which];
  for(let y=hip-8;y<(rig.legBottom||490);y+=2){
   const z=blend(y+1),ny=destY(y),end=destY(y+2);
   ctx.drawImage(source,0,y,512,2,dx*z,ny,512,Math.max(.7,end-ny+.22));
  }
 };
 contact(ctx,rig.center,rig.sole+1,125,13,.44);
 leg((p+.5)%1,'far');leg(p,'near');
 // Conceal upper leg seams with the original painted coat/apron.
 ctx.save();ctx.translate(rig.center,rig.hip-liftBody);ctx.rotate(roll);
 ctx.translate(-rig.center,-rig.hip);ctx.drawImage(t.body,0,0);ctx.restore();
 ctx.restore();
}

// Runtime uses the compact, pre-rendered 12-phase atlas. The expensive
// fur-deformation rig above is retained only for reproducible artwork tests.
function drawCompanionAtlas(ctx,atlas,phase,weight=1,dir=1){
 const n=weight<.12?0:1+Math.floor((((phase%1)+1)%1)*12);
 const cell=384,col=n%4,row=Math.floor(n/4);
 ctx.clearRect(0,0,512,512);ctx.save();
 if(dir<0){ctx.translate(512,0);ctx.scale(-1,1)}
 ctx.drawImage(atlas,col*cell,row*cell,cell,cell,0,0,512,512);
 ctx.restore();
}
const walkImages=new Map();
function loadWalkImage(src){
 if(!src)return Promise.resolve(null);
 if(!walkImages.has(src)){
  walkImages.set(src,new Promise(resolve=>{
   const im=new Image();
   im.onload=()=>resolve(im);im.onerror=()=>{walkImages.delete(src);resolve(null)};
   im.src=src;
  }));
 }
 return walkImages.get(src);
}
let current=null;
function stop(){if(current){current();current=null}}
// Preload tiny original sprites and compact atlases before the first exit.
function preload(srcs){return Promise.all(srcs.map(loadWalkImage))}
function start({hero,canvas,actors,src,sources={},direction=1,distance=95,duration=1500,active=()=>true,onFrame=()=>{}}){
 stop();
 if(!hero||typeof Image==='undefined'||typeof requestAnimationFrame!=='function')return;
 let cancelled=false,frame=0,last=null,elapsed=0;
 const clean=()=>{
  cancelled=true;cancelAnimationFrame(frame);
  for(const a of actors){a.classList.remove('stepping');a.style.removeProperty('--travel-x');a.style.removeProperty('--travel-y');a.classList.remove('traveling')}
 };
 current=clean;
 // Place at the entrance immediately, before decoding; no stationary flash.
 for(const a of actors){a.classList.add('traveling');a.style.setProperty('--travel-x',(-distance*direction)+'px');a.style.setProperty('--travel-y','0px')}
 Promise.all(actors.map(async(a,i)=>{
  const name=a.dataset.character||'bear',c=name==='bear'?(canvas||a.querySelector('canvas')):a.querySelector('canvas'),image=await loadWalkImage(name==='bear'?src:sources[name]);
  return {a,i,name,c,image,ctx:c?.getContext('2d')||null};
 })).then(items=>{
  if(cancelled||!hero.isConnected){clean();return}
  for(const item of items){
   const {a,c,ctx,image,name}=item;
   if(!ctx||!image)continue;
   c.width=name==='bear'?418:512;c.height=name==='bear'?398:512;
   item.lastDraw=-Infinity;
   // Paint the fully grounded first frame before exposing the canvas.
   if(name==='bear')sample(ctx,image,0,0,direction);
   else drawCompanionAtlas(ctx,image,0,0,direction);
   a.classList.add('stepping');
  }
  const animate=now=>{
   if(cancelled||!hero.isConnected){clean();return}
   // Map, phone, and background tabs freeze the walking clock rather than
   // cancelling the entrance or jumping straight to the destination.
   if(!active()){last=null;frame=requestAnimationFrame(animate);return}
   if(last!==null)elapsed+=Math.min(50,Math.max(0,now-last));last=now;
   const t=Math.min(1,elapsed/duration),travel=t*distance;
   const gait=Math.min(1,t*12,(1-t)*12);
   for(const item of items){
    const {a,c,ctx,image,name,i}=item;
    a.style.setProperty('--travel-x',((travel-distance)*direction)+'px');
    // Keep the planted sole on the same ground; only the moving paw and
    // torso articulate, not a floating whole-sprite hop.
    a.style.setProperty('--travel-y','0px');
    if(!ctx||!image)continue;
    const h=Math.max(1,c.clientHeight||230);
    if(name==='bear'){sample(ctx,image,travel*398/h/stride,gait,direction);continue}
    const rig=companionRigs[name];
    if(!rig)continue;
    const phase=travel*512/h/rig.stride+i*.19;
    if(now-item.lastDraw>=32||t===0||t===1){
     drawCompanionAtlas(ctx,image,phase,gait,direction);item.lastDraw=now;
    }
   }
   onFrame();if(t<1)frame=requestAnimationFrame(animate);else {clean();onFrame();current=null}
  };
  frame=requestAnimationFrame(animate)
 });
}
root.KareliaWalk={sample,start,stop,preload,stride,drawCompanion,drawCompanionAtlas,companionRigs};
})(typeof window==='undefined'?globalThis:window);
