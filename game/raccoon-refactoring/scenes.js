/* P1 scene registry: only visual parameters, no writes to world progress.
   Existing painted scenery remains the base; separate moving props/sockets are
   drawn with the same warm palette, y-order and collision footprints. */
const P1Scenes=(()=>{
const tau=Math.PI*2,clamp=R.clamp,mix=(a,b,k)=>a+(b-a)*k,ease=f=>{f=clamp(f,0,1);return f*f*(3-2*f)};
const cfg={
 P02:{family:'DelayAndSync',x:128,y:345,period:5},P03:{family:'SwapAndStyle',x:426,y:274,period:4},P04:{family:'CycleTransform',x:330,y:575,period:4},
 P05:{family:'CycleTransform',x:500,y:474,period:4},P06:{family:'CycleTransform',x:845,y:350,period:6},
 A02:{family:'PoolDuplicate',x:1305,y:125,period:5},A03:{family:'CharacterScript',x:1480,y:710,period:6},A04:{family:'CycleTransform',x:1490,y:511,period:4},
 A05:{family:'SwapAndStyle',x:1515,y:289,period:5},A06:{family:'CycleTransform',x:1570,y:600,period:4},
 S01:{family:'SwapAndStyle',x:2018,y:233,period:4},S02:{family:'PoolDuplicate',x:2090,y:422,period:4},S03:{family:'DelayAndSync',x:2160,y:350,period:4},
 S04:{family:'CycleTransform',x:2495,y:524,period:4},S05:{family:'SwapAndStyle',x:2595,y:407,period:4},S06:{family:'CycleTransform',x:2540,y:379,period:4}
};
function state(id,time,fix=1,less=false){
 if(id.startsWith('T'))return TheatreScenes.state(id,time,fix,less);
 if(id.startsWith('D'))return WorkshopScenes.state(id,time,fix,less);
 const c=cfg[id],f=ease(fix),bad=1-f,t=less?c.period*.32:time,phase=((t%c.period)+c.period)%c.period/c.period,tone=phase*tau;
 const tree=id==='A02'?(fix>=1||less&&fix>0?RecursiveTree.fixed():fix<=0?RecursiveTree.cycle(t,less):RecursiveTree.repair(t,clamp(fix,0,1)*RecursiveTree.DURATION)):null;
 return {id,f,bad,t,phase,tone,less,period:c.period,tree,
  baseAngle:tone,figureAngle:tone*f,treeCopies:tree?tree.trees.filter(p=>p.alpha>.005&&p.w>.1).length:0,benchShift:Math.sin(tone)*48*bad,
  balloonY:mix(29,-65,f)+Math.sin(tone)*4*(less?0:1),tiles:(id==='P05'?(fix>=1?ParkMotion.tileFixed():less?ParkMotion.tileActive(0,true):fix<=0?ParkMotion.tileActive(t):ParkMotion.tileRepair(t-fix*ParkMotion.TILE_REPAIR,fix*ParkMotion.TILE_REPAIR)).offset:0),cabinScale:i=>1+(.3*Math.sin(tone+i*.9))*bad,
  waterTarget:mix(0,1,f),shadowX:Math.sin(tone)*55*bad+44*bad,
  breadCopies:Math.min(8,3+Math.floor(6*phase*bad)),cupScale:mix(3.2,1,f),
  doorA:(.5+.5*Math.sin(tone))*0.85,doorB:mix((.5-.5*Math.sin(tone))*.85,(.5+.5*Math.sin(tone+1.9))*.85,f),
  matRoll:(.5+.5*Math.sin(tone))*bad}
}
function sprite(g,name,x,y,w){const im=images[name],h=w*im.height/im.width;g.drawImage(im,x-w/2,y-h,w,h)}
function arrow(g,x,y,dx,dy){line(g,[[x,y],[x+dx,y+dy]],'#554c3c',2);const a=Math.atan2(dy,dx);line(g,[[x+dx-8*Math.cos(a-.5),y+dy-8*Math.sin(a-.5)],[x+dx,y+dy],[x+dx-8*Math.cos(a+.5),y+dy-8*Math.sin(a+.5)]],'#554c3c',2)}
function carousel(g,s,o){
 const x=o.x,y=o.y,w=o.w,im=images[o.asset],h=w*im.height/im.width;
 shadow(g,x,y,w*.43,9,.2);PaintedArt.box(g,'carousel-base',x-w*.46,y-36,w*.92,38);
 // Painted brass inlays revolve with the platform, independent of horses.
 for(let i=0;i<8;i++){const a=s.baseAngle+i*tau/8;PaintedArt.box(g,'coin-round',x+Math.cos(a)*w*.36-4,y-25+Math.sin(a)*11-2.8,8,5.6)}
 PaintedArt.box(g,'sign-post',x-6,y-h*.62,12,h*.62-24);
 const horses=Array.from({length:5},(_,i)=>{const a=s.figureAngle+i*tau/5;return {x:x+Math.cos(a)*w*.33,y:y-30+Math.sin(a)*13,z:Math.sin(a),flip:Math.cos(a)<0}}).sort((a,b)=>a.y-b.y);
 for(const q of horses){g.save();g.translate(q.x,q.y+2);g.scale(q.flip?-1:1,1);PaintedArt.bottom(g,'carousel-horse',0,0,49,71);g.restore()}
 g.drawImage(im,0,0,im.width,im.height*.48,x-w/2,y-h,w,h*.48);
 if(s.less&&s.bad>.2)arrow(g,x-42,y-10,32,0);
}
function wheel(g,s,o){
 const x=o.x,y=o.y,w=o.w,im=images[o.asset],h=w*im.height/im.width,cx=x,cy=y-h*.59,r=w*.36;
 const p=s.wheelPose||ScaleCoinMotion.wheel(s.t,s.f,s.less),m=ScaleCoinMotion;
 shadow(g,x,y,w*.40,9,.2);PaintedArt.box(g,'wheel-support',x-w*.30,cy,w*.60,y-cy);
 g.save();g.translate(cx,cy);g.rotate(p.angle);PaintedArt.center(g,'wheel-rim',0,0,r*2+9,r*2+9);g.restore();
 for(const q of p.cabins){
  const bx=cx+q.x*w,by=cy+q.y*w-m.HANGER,cw=q.w*w,ch=q.h*w;
  // Do not call fit (it rescales both dimensions). Suspension socket and
  // width are invariant; stretch only down from the hanger.
  PaintedArt.box(g,'wheel-cabin',bx-cw/2,by,cw,ch)
 }
 if(p.less&&p.bad){
  const chosen=[p.cabins.reduce((a,b)=>a.scaleY>b.scaleY?a:b),p.cabins.reduce((a,b)=>a.scaleY<b.scaleY?a:b)];
  for(const q of chosen){const bx=cx+q.x*w,by=cy+q.y*w-m.HANGER,cw=q.w*w,ch=m.CABIN_H*w;
   g.save();g.strokeStyle='#fff5db';g.lineWidth=4;g.beginPath();g.roundRect(bx-cw/2,by,cw,ch,4);g.stroke();
   g.strokeStyle='#514431';g.lineWidth=1.7;g.setLineDash([4,3]);g.stroke();g.restore()
  }
 }
}
function wheelWorldPose(){return ScaleCoinMotion.wheel(clock,fraction('P06',ScaleCoinMotion.WHEEL_REPAIR),reduced)}
function treeTwig(g,root,end,k,level){
 if(k<=.001)return;
 // Thin physical twig, shaded like the birch bark. It lengthens with its
 // attached copy and retracts as the copy becomes fruit.
 g.save();g.globalAlpha*=Math.min(1,k*2);
 const dx=end.x-root.x,dy=end.y-root.y;
 g.beginPath();g.moveTo(root.x,root.y);g.bezierCurveTo(root.x+dx*.33,root.y+dy*.16-3,end.x-dx*.27,end.y+dy*.12+4,end.x,end.y);
 g.lineCap='round';g.lineJoin='round';g.strokeStyle='#725538';g.lineWidth=(level===1?3.5:2.3)*Math.max(.4,k);g.stroke();
 g.strokeStyle='#b79869';g.lineWidth=(level===1?1.25:.85)*Math.max(.4,k);g.stroke();g.restore();
}
function treeRecursive(g,s,o){
 const pose=s.tree||(!s.bad?RecursiveTree.fixed():s.f?RecursiveTree.repair(s.t,s.f*RecursiveTree.DURATION,s.less):RecursiveTree.cycle(s.t,s.less));
 parkSprite(g,o);
 g.save();g.translate(o.x,o.y);
 // Main generation sits on the main tree. The next generation sits on
 // the four visibly independent branches of these copies.
 for(const p of pose.trees){
  if(p.alpha<=.005||p.w<=.1)continue;
  treeTwig(g,p.root,p,p.twig,p.level);
  g.save();g.globalAlpha*=p.alpha;sprite(g,o.asset,p.x,p.y,p.w);g.restore();
 }
 for(const f of pose.fruit){
  if(f.alpha<=.005)continue;
  g.save();g.globalAlpha*=f.alpha;PaintedArt.center(g,'apple',f.x,f.y,16*f.scale,18*f.scale);g.restore();
 }
 g.restore();
}
function treeWorldPose(){
 if(reduced)return active('A02')?RecursiveTree.cycle(0,true):RecursiveTree.fixed();
 if(repair?.id==='A02')return RecursiveTree.repair(repair.start,clock-repair.start);
 return active('A02')?RecursiveTree.cycle(clock):RecursiveTree.fixed();
}
function benchFollow(g,s,o){
 const passerX=1480+Math.sin(s.tone)*48,passerY=746;parkSprite(g,{...o,x:o.x+s.benchShift});
 const dir=Math.cos(s.tone)>0?1:-1,step=s.less?0:Math.floor(s.t*5)%2;shadow(g,passerX,passerY+1,13,3,.18);
 g.save();g.translate(passerX,passerY);g.scale(dir,1);PaintedArt.bottom(g,step?'passer-two':'passer-one',0,0,38,61);g.restore();
 if(s.less&&s.bad>.2){g.setLineDash([4,4]);line(g,[[o.x+s.benchShift,o.y],[passerX,passerY-10]],'#67533b',2);g.setLineDash([])}
}
function rotunda(g,s,o){shadow(g,o.x+s.shadowX,o.y+5+(s.bad*6),o.w*.42,12,.24);sprite(g,o.asset,o.x,o.y,o.w);if(s.less&&s.bad>.2){g.setLineDash([3,3]);g.strokeStyle='#554c3c';g.beginPath();g.ellipse(o.x,o.y,o.w*.44,11,0,0,tau);g.stroke();g.setLineDash([])}}
function balloon(g,s){const {x,y}=cfg.P04;shadow(g,x,y,21,6,.2);PaintedArt.bottom(g,'balloon-stand',x,y,30,49);const yy=y-41+s.balloonY,xx=x+12+Math.sin(s.tone)*4;
 // A flexible thread is the physical connector, not a decorative placeholder.
 g.beginPath();g.moveTo(x,y-48);g.quadraticCurveTo(x-7,(yy+y-48)/2,xx,yy+18*Math.cos(Math.PI*(1-s.f)));g.strokeStyle='#745e48';g.lineWidth=1.4;g.stroke();g.save();g.translate(xx,yy);g.rotate(Math.PI*(1-s.f));PaintedArt.center(g,'balloon-red',0,0,37,44);g.restore();if(s.less&&s.bad>.2)arrow(g,xx+25,yy-14,0,29)}
let tileStopStart=null,flightEpoch=null;
function resetPhases(){tileStopStart=null;flightEpoch=null}
function begin(id,time){if(id==='P05')tileStopStart=time;if(id==='A06')flightEpoch=time+GardenMotion.FLIGHT_REPAIR}
function duration(id){return id==='P06'?ScaleCoinMotion.WHEEL_REPAIR:id==='S07'?ScaleCoinMotion.COIN_REPAIR:id==='A04'?GardenMotion.WATER_REPAIR:id==='A06'?GardenMotion.FLIGHT_REPAIR:0}
function waterWorldPose(){return GardenMotion.water(clock,fraction('A04',GardenMotion.WATER_REPAIR),reduced)}
function butterflyWorldPose(){if(active('A06'))return GardenMotion.flightActive(clock,reduced);if(repair?.id==='A06'&&!reduced)return GardenMotion.flightTransition(repair.start,clock-repair.start);return GardenMotion.flightFixed(clock-(flightEpoch??0),reduced)}
function tileWorldPose(){
 if(active('P05'))return ParkMotion.tileActive(clock,reduced);
 if(repair?.id==='P05'&&!reduced)return ParkMotion.tileRepair(repair.start,clock-repair.start);
 return ParkMotion.tileFixed(tileStopStart,reduced);
}
function tiles(g,s){
 const p=s.tilePose??{offset:s.tiles,less:s.less,bad:s.bad>.001},a=ParkMotion.TRACK;
 g.save();g.translate(a.x,a.y);g.rotate(a.angle);
 // The long paved stretch follows the main gravel walkway. Its rounded
 // boundary and edging stay still; only the underlying stone scan moves.
 g.beginPath();g.roundRect(-a.w/2,-a.h/2,a.w,a.h,18);
 g.strokeStyle='rgba(132,104,69,.31)';g.lineWidth=5;g.stroke();
 g.strokeStyle='rgba(239,221,177,.8)';g.lineWidth=2;g.stroke();
 g.clip();g.translate(p.offset,0);g.fillStyle=PaintedArt.material(g,'terrain-stone',ParkMotion.TILE_SCALE);
 g.fillRect(-a.w/2-ParkMotion.TILE_REPEAT,-a.h/2,a.w+ParkMotion.TILE_REPEAT,a.h);g.restore();
 if(p.less&&p.bad){g.save();g.translate(a.x,a.y);g.rotate(a.angle);for(const x of [-111,-17,77]){line(g,[[x,-16],[x+42,-16]],'#f9efd6',5);arrow(g,x,-16,42,0)}g.restore()}
}
function texture(g,s){drawTextureSwap(g,s.bad,s.less)}
function can(g,s){
 const p=s.waterPose||GardenMotion.water(s.t,s.f,s.less),a=GardenMotion.CAN;
 shadow(g,a.x,a.y,33,7,.17);
 g.save();g.translate(a.x,a.y);g.scale(-1,1);PaintedArt.box(g,'watering-can',-a.w/2,-a.h,a.w,a.h);g.restore();
 // Continuous stream, with painted droplets following the same cubic curve.
 const [q,b,c,d]=p.points;
 g.save();g.lineCap='round';g.beginPath();g.moveTo(q.x,q.y);g.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);
 g.strokeStyle='rgba(57,112,120,.72)';g.lineWidth=5;g.stroke();
 g.strokeStyle='rgba(210,240,235,.92)';g.lineWidth=2.6;g.stroke();
 for(const v of p.drops){g.save();g.translate(v.x,v.y);g.rotate(Math.atan2(v.vy,v.vx)-Math.PI/2);PaintedArt.center(g,'water-drop',0,0,8,12);g.restore()}
 if(p.less&&p.bad){const v=GardenMotion.curve(p.points,.76),h=GardenMotion.curve(p.points,.91);g.strokeStyle='#fff7e2';g.lineWidth=6;g.beginPath();g.moveTo(v.x,v.y);g.lineTo(h.x,h.y);g.stroke();arrow(g,v.x,v.y,h.x-v.x,h.y-v.y)}
 g.restore();
}
function flowerBloom(g,s,o){
 const p=s.waterPose||GardenMotion.water(s.t,s.f,s.less),im=images[o.asset];parkSprite(g,o);
 // The original painted bed remains visible; three individual buds open
 // above its edge, using isolated raster petals from the same artwork.
 for(const [i,x,y,root] of [[0,1378,515,1370],[1,1398,509,1390],[2,1410,520,1401]]){
  const k=p.bloom[i],size=4+12*k;
  g.save();g.lineCap='round';g.beginPath();g.moveTo(root,545);g.quadraticCurveTo(root+3,y+14,x,y);g.strokeStyle='#577044';g.lineWidth=1.8;g.stroke();
  g.translate(x,y);g.scale(.68+.32*k,1);
  // Crop the central daisy's petals without scaling the flowerbed itself.
  g.beginPath();g.arc(0,0,size/2,0,tau);g.clip();g.drawImage(im,236,169,42,42,-size/2,-size/2,size,size);g.restore();
 }
}
function butterfly(g,s){
 const p=s.butterflyPose||(s.f>=1?GardenMotion.flightFixed(s.t,s.less):s.f<=0?GardenMotion.flightActive(s.t,s.less):GardenMotion.flightTransition(s.t-s.f*GardenMotion.FLIGHT_REPAIR,s.f*GardenMotion.FLIGHT_REPAIR,s.less));
 const w=44,h=w*150/231;
 if(p.less&&p.bad){g.save();g.strokeStyle='#655640';g.lineWidth=2;g.setLineDash([4,3]);g.beginPath();g.ellipse(1570,552,20,13,0,0,tau);g.stroke();g.restore()}
 g.save();g.translate(p.x,p.y);g.rotate(p.angle);
 // Each wing is separately hinged at the stationary body.
 for(const side of [-1,1]){g.save();g.scale(side<0?p.wingL:p.wingR,1);g.beginPath();g.rect(side<0?-w/2:0,-h/2,w/2,h);g.clip();PaintedArt.box(g,'butterfly',-w/2,-h/2,w,h);g.restore()}
 g.beginPath();g.rect(-2,-h/2,4,h);g.clip();PaintedArt.box(g,'butterfly',-w/2,-h/2,w,h);g.restore();
}
function plaque(g,x,label,kind){const w=kind==='book'?101:109;PaintedArt.box(g,'sign-board',x-w/2,219,w,29);g.fillStyle='#503e30';g.font='600 13px Georgia';g.textAlign='center';g.fillText(label,x+7,237);PaintedArt.center(g,kind==='book'?'book':'loaf',x-w/2+13,232,15,14)}
function signs(g,s){const k=s.f,xa=mix(2165,1870,k),xb=mix(1870,2165,k);plaque(g,xa,'Лавка','book');plaque(g,xb,'Пекарня','bread');PaintedArt.box(g,'sign-board',2418,219,85,29);g.fillStyle='#503e30';g.font='600 15px Georgia';g.textAlign='center';g.fillText('Кафе',2460,238)}
function loaf(g,x,y,scale=1){PaintedArt.center(g,'loaf',x,y,26*scale,16*scale)}
function bakery(g,s){const x=2090,y=421;shadow(g,x,y,45,7,.2);PaintedArt.box(g,'bread-table',x-44,y-54,88,54);for(let i=0;i<8;i++){const extra=i>=3;if(extra&&i>=s.breadCopies&&s.f===0)continue;const k=extra?(s.f>0?s.bad:1):1;if(k<=.01)continue;g.save();g.globalAlpha=k;loaf(g,x-29+(i%4)*19,y-46-Math.floor(i/4)*13,extra?.72*k:1);g.restore()}}
function doors(g,s){for(const [x,k] of [[1973,s.doorA],[2262,s.doorB]]){PaintedArt.box(g,'door-frame',x-21,302,42,50);const w=Math.max(5,38*(1-k));PaintedArt.box(g,'door',x-19,307,w,44);if(s.less&&s.bad>.2)arrow(g,x-12,360,24*(x===1973?1:-1),0)}}
function cup(g,s){const {x,y}=cfg.S04;shadow(g,x,y,29,8,.18);PaintedArt.box(g,'cafe-table',x-29,y-41,58,41);const k=s.cupScale,w=25*k,h=21*k,yy=y-36;PaintedArt.bottom(g,'cup',x,yy,w,h);if(s.less&&s.bad>.2){g.setLineDash([3,3]);g.strokeStyle='#554c3c';g.strokeRect(x-11,yy-21,22,21);g.setLineDash([])}}
function lamp(g,s){const {x,y}=cfg.S05,rad=61+(s.less?0:Math.sin(s.tone)*5);const dark=g.createRadialGradient(x,y,3,x,y,rad);dark.addColorStop(0,'rgba(49,43,35,'+(.40*s.bad)+')');dark.addColorStop(1,'rgba(49,43,35,0)');const light=g.createRadialGradient(x,y-10,3,x,y-10,rad);light.addColorStop(0,'rgba(255,232,159,'+(.55*s.f)+')');light.addColorStop(1,'rgba(255,232,159,0)');ellipse(g,x,y,rad,rad*.53,dark);ellipse(g,x,y-10,rad,rad*.58,light);if(s.less&&s.bad>.2)arrow(g,x+16,y-14,-14,8)}
function mat(g,s){const {x,y}=cfg.S06,k=s.matRoll,w=72;g.save();g.translate(x,y);const flat=w*(1-.82*k);g.save();g.beginPath();g.rect(-w/2,-8,flat,16);g.clip();PaintedArt.box(g,'mat-flat',-w/2,-8,w,16);g.restore();if(k>.02)PaintedArt.box(g,'mat-roll',-w/2+flat-3,-11,25,22);g.restore();if(s.less&&s.bad>.2)arrow(g,x+30,y-16,-25,0)}
const objects={P02:'carousel',P06:'ferris-wheel',A02:'garden-tree-1',A03:'garden-bench-south',A05:'garden-rotunda'};
const byObject=Object.fromEntries(Object.entries(objects).map(([id,o])=>[o,id]));
const individual={P03:texture,P04:balloon,P05:tiles,A04:can,A06:butterfly,S01:signs,S02:bakery,S03:doors,S04:cup,S05:lamp,S06:mat};
function drawOne(g,id,s,o){if(id==='P02')carousel(g,s,o);else if(id==='P06')wheel(g,s,o);else if(id==='A02')treeRecursive(g,s,o);else if(id==='A03')benchFollow(g,s,o);else if(id==='A05')rotunda(g,s,o);else individual[id]?.(g,s)}
function worldState(id){const s=state(id,clock,fraction(id,2.8),reduced);if(id==='P05'){s.tilePose=tileWorldPose();s.tiles=s.tilePose.offset}if(id==='P06')s.wheelPose=wheelWorldPose();if(id==='A04')s.waterPose=waterWorldPose();if(id==='A06')s.butterflyPose=butterflyWorldPose();if(id==='A02'){s.tree=treeWorldPose();s.treeCopies=s.tree.trees.filter(p=>p.alpha>.005&&p.w>.1).length}return s}
function prop(g,o){if(o.id==='garden-flower-1'){flowerBloom(g,worldState('A04'),o);return true}const id=byObject[o.id];if(id){drawOne(g,id,worldState(id),o);return true}return false}
function ground(g,visible){for(const id of ['P03','P05','S01','S03','S05','S06']){const c=cfg[id];if(visible(c.x,c.y,id==='S01'||id==='S03'?350:id==='P05'||id==='P03'?200:120))drawOne(g,id,worldState(id))}}
function add(g,list,visible){for(const id of ['P04','A04','S02','S04']){const c=cfg[id];if(visible(c.x,c.y,id==='A04'?180:125))list.push({y:c.y,id:id+'-target',draw:()=>drawOne(g,id,worldState(id))})}const p=butterflyWorldPose();if(visible(p.x,p.y,GardenMotion.FLIGHT_RADIUS))list.push({y:H+1,id:'A06-target',draw:()=>butterfly(g,{butterflyPose:p})})}
function treePreview(node,replay,fixed){
 const view=document.createElement('canvas');view.width=600;view.height=250;view.className='scene-preview';
 view.setAttribute('role','img');view.setAttribute('aria-label',fixed||replay&&reduced?Nav.finished.A02:R.descriptions.A02);node.append(view);
 const g=view.getContext('2d'),elapsedPreview=previewClock(),o=R.gardenObjects.find(o=>o.id===objects.A02);
 const LEAD=3.45;
 function paint(now){
  if(!view.isConnected)return;
  const t=elapsedPreview(now),less=reduced||!replay;
  const pose=fixed||replay&&less?RecursiveTree.fixed():less?RecursiveTree.cycle(0,true):t<LEAD?RecursiveTree.cycle(t):RecursiveTree.repair(LEAD,t-LEAD);
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#c9c6a9';g.fillRect(0,0,600,250);
  g.translate(300,0);g.scale(1.17,1.17);g.translate(-o.x,0);g.drawImage(scene,0,0);treeRecursive(g,{tree:pose},o);
  if(replay&&!less&&t<LEAD+RecursiveTree.DURATION+.5)requestAnimationFrame(paint);
 }
 requestAnimationFrame(paint);return true;
}
function tilePreview(node,replay,fixed){
 const view=document.createElement('canvas');view.width=600;view.height=250;view.className='scene-preview';
 view.setAttribute('role','img');view.setAttribute('aria-label',fixed||replay&&reduced?Nav.finished.P05:R.descriptions.P05);node.append(view);
 const g=view.getContext('2d'),elapsedPreview=previewClock(),lead=ParkMotion.TILE_PERIOD,a=ParkMotion.TRACK;
 function paint(now){
  if(!view.isConnected)return;
  const t=elapsedPreview(now),less=reduced||!replay;
  const pose=fixed||replay&&less?ParkMotion.tileFixed(null,true):less?ParkMotion.tileActive(0,true):t<lead?ParkMotion.tileActive(t):ParkMotion.tileRepair(lead,t-lead);
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#c9c6a9';g.fillRect(0,0,600,250);g.translate(300,125);g.scale(1.48,1.48);g.translate(-a.x,-a.y);g.drawImage(scene,0,0);tiles(g,{tilePose:pose});
  if(replay&&!less&&t<lead+ParkMotion.TILE_REPAIR+.5)requestAnimationFrame(paint);
 }
 requestAnimationFrame(paint);return true;
}
function gardenPreview(id,node,replay,fixed){
 const view=document.createElement('canvas');view.width=600;view.height=250;view.className='scene-preview';
 view.setAttribute('role','img');view.setAttribute('aria-label',fixed||replay&&reduced?Nav.finished[id]:R.descriptions[id]);node.append(view);
 const g=view.getContext('2d'),elapsedPreview=previewClock(),isWater=id==='A04',o=R.gardenObjects.find(o=>o.id===('garden-flower-'+(isWater?'1':'2'))),lead=4,d=duration(id);
 function paint(now){
  if(!view.isConnected)return;
  const t=elapsedPreview(now),less=reduced||!replay,done=fixed||replay&&less,k=done?1:replay?clamp((t-lead)/d,0,1):0;
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#c9c6a9';g.fillRect(0,0,600,250);
  g.translate(300,125);g.scale(isWater?1.50:1.55,isWater?1.50:1.55);g.translate(isWater?-1430:-1570,isWater?-486:-546);g.drawImage(scene,0,0);
  if(isWater){const s={waterPose:GardenMotion.water(t,k,less)};can(g,s);flowerBloom(g,s,o)}
  else{parkSprite(g,o);const p=done?GardenMotion.flightFixed(0,true):t<lead||!replay?GardenMotion.flightActive(t,less):GardenMotion.flightTransition(lead,t-lead,less);butterfly(g,{butterflyPose:p})}
  if(replay&&!less&&t<lead+d+1.2)requestAnimationFrame(paint);
 }
 requestAnimationFrame(paint);return true;
}
function scaleCoinPreview(id,node,replay,fixed){
 const view=document.createElement('canvas');view.width=600;view.height=250;view.className='scene-preview';
 view.setAttribute('role','img');view.setAttribute('aria-label',fixed||replay&&reduced?Nav.finished[id]:R.descriptions[id]);node.append(view);
 const g=view.getContext('2d'),elapsedPreview=previewClock(),isWheel=id==='P06',m=ScaleCoinMotion,lead=isWheel?m.WHEEL_PERIOD:m.COIN_PERIOD,d=duration(id),o=isWheel?R.parkObjects.find(o=>o.id===objects.P06):null;
 function paint(now){
  if(!view.isConnected)return;
  const t=elapsedPreview(now),less=reduced||!replay,done=fixed||replay&&less,k=done?1:replay?clamp((t-lead)/d,0,1):0;
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#c9c6a9';g.fillRect(0,0,600,250);
  const zoom=isWheel?1.15:1.55;g.translate(300,125);g.scale(zoom,zoom);g.translate(isWheel?-845:-2250,isWheel?-252:-423);g.drawImage(scene,0,0);
  if(isWheel)wheel(g,{wheelPose:m.wheel(t,k,less)},o);
  else{const pose=done?m.fixed(true):less||t<lead?m.active(t,less):m.transition(lead,t-lead,less);bayun(g,{pose})}
  if(replay&&!less&&t<lead+d+1.1)requestAnimationFrame(paint);
 }
 requestAnimationFrame(paint);return true
}
function preview(id,node,replay=false,fixed=false){
 if(id.startsWith('T'))return TheatreScenes.preview(id,node,replay,fixed);
 if(id.startsWith('D'))return WorkshopScenes.preview(id,node,replay,fixed);
 if(id==='P06'||id==='S07')return scaleCoinPreview(id,node,replay,fixed);if(id==='A04'||id==='A06')return gardenPreview(id,node,replay,fixed);if(id==='A02')return treePreview(node,replay,fixed);if(id==='P05')return tilePreview(node,replay,fixed);
 const c=cfg[id];if(!c)return false;const view=document.createElement('canvas');view.width=600;view.height=250;view.className='scene-preview';view.setAttribute('role','img');view.setAttribute('aria-label',fixed||replay&&reduced?Nav.finished[id]:R.descriptions[id]);node.append(view);const g=view.getContext('2d'),elapsedPreview=previewClock(),o=objects[id]&&[...R.parkObjects,...R.gardenObjects].find(o=>o.id===objects[id]),wide=id==='S01'||id==='S03',framing={P02:[1.04,245],P03:[.96,274],P04:[1.35,520],P06:[1,255],A03:[1.22,675],A05:[.9,184],S04:[1.35,474],S05:[1.3,350]},frame=framing[id],zoom=frame?frame[0]:wide?.9:1.55,centerY=frame?frame[1]:o?c.y-70:c.y-25,centerX=R.clamp(c.x,300/zoom,W-300/zoom);
 function paint(now){if(!view.isConnected)return;const t=elapsedPreview(now),less=reduced||!replay,f=fixed||replay&&less?1:replay?clamp((t-.6)/2.8,0,1):0;g.setTransform(1,0,0,1,0,0);g.fillStyle='#c9c6a9';g.fillRect(0,0,600,250);g.translate(300,125);g.scale(zoom,zoom);g.translate(-centerX,-centerY);g.drawImage(scene,0,0);drawOne(g,id,state(id,t,f,less),o);if(replay&&!less&&t<3.8)requestAnimationFrame(paint)}
 requestAnimationFrame(paint);return true
}
return {cfg,state,prop,ground,add,preview,treeWorldPose,tileWorldPose,waterWorldPose,butterflyWorldPose,wheelWorldPose,duration,resetPhases,begin};
})();
