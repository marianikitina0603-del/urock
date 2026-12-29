/* Canvas2D world, one frame loop. Painted UROCK assets with cached gait frames. */
const R=Refactor, C=document.querySelector('#world'), ctx=C.getContext('2d',{alpha:false});
const W=R.world.w,H=R.world.h, images={}, gait={};
let scene=document.createElement('canvas');
const worldObjects=[...R.parkObjects,...R.gardenObjects];
scene.width=W;scene.height=H;
const G=scene.getContext('2d');let seed=4721;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
function ellipse(g,x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
function line(g,points,color,width=2){g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
function rounded(g,x,y,w,h,r,fill,stroke){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.stroke()}}
let shadowArt;function shadow(g,x,y,w=30,h=8,a=.24){if(!shadowArt){shadowArt=canvas(96,48);const q=shadowArt.getContext('2d');q.save();q.translate(48,24);q.scale(1,.5);const v=q.createRadialGradient(0,0,3,0,0,48);v.addColorStop(0,'rgba(52,42,30,1)');v.addColorStop(.65,'rgba(52,42,30,.68)');v.addColorStop(1,'rgba(52,42,30,0)');q.fillStyle=v;q.fillRect(-48,-48,96,96);q.restore()}g.save();g.globalAlpha*=a*1.35;g.drawImage(shadowArt,x-w*1.1,y-h*1.1,w*2.2,h*2.2);g.restore()}
// One shared, cached watercolor ground plane. Zone edges are logical only;
// all texture phases are world-space and the material bands overlap softly.
function texturedLayer(g,name,left,right,xStops,yStops,scale=360){
 const w=right-left,layer=canvas(w,H),q=layer.getContext('2d');
 q.save();q.translate(-left,0);q.fillStyle=PaintedArt.material(q,name,scale);q.fillRect(left,0,w,H);q.restore();
 for(const [axis,stops] of [['x',xStops],['y',yStops]])if(stops){const grad=axis==='x'?q.createLinearGradient(0,0,w,0):q.createLinearGradient(0,0,0,H);for(const [at,a] of stops)grad.addColorStop(at,`rgba(0,0,0,${a})`);q.globalCompositeOperation='destination-in';q.fillStyle=grad;q.fillRect(0,0,w,H)}
 g.drawImage(layer,left,0);layer.width=layer.height=1;
}
function path(g,points,width,material){line(g,points,'rgba(125,124,82,.12)',width+12);line(g,points,'rgba(219,192,139,.55)',width+5);line(g,points,material,width)}
function terrainBackdrop(){
 const g=G;g.fillStyle=PaintedArt.material(g,'terrain-grass',585);g.fillRect(0,0,W,H);
 // Warm gravel takes over from the park without a cut at x=1700.
 texturedLayer(g,'terrain-gravel',1470,W,[[0,0],[.025,0],[.095,1],[1,1]],null,530);
 const trails=[
  [[[55,500],[280,458],[520,450],[785,502],[982,470],[1210,440],[1650,490],[1790,490],[1880,496]],115],
  [[[340,807],[345,630],[370,465],[270,397],[115,276]],69],
  [[[129,350],[147,403],[212,470]],64],[[[845,350],[837,410],[785,502]],62],
  [[[300,625],[197,640],[162,661]],57],[[[575,468],[599,579],[682,650]],57],
  [[[1040,480],[1037,370],[1045,305]],72],[[[1340,305],[1340,380],[1415,450]],64],
  [[[1165,450],[1160,590],[1150,705],[1115,810]],84],[[[1160,660],[1225,700],[1380,720]],65],
  [[[1630,480],[1630,350],[1580,315]],75],[[[1400,540],[1450,650],[1500,710],[1620,770]],66]
 ];
 const gravel=PaintedArt.material(g,'terrain-gravel',530);
 for(const [pts,w] of trails)line(g,pts,'rgba(89,101,63,.10)',w+11);
 for(const [pts,w] of trails)line(g,pts,'rgba(214,191,142,.40)',w+5);
 for(const [pts,w] of trails)line(g,pts,gravel,w);
 // A single continuous, globally aligned stone surface covers Spasskaya and
 // Theatre Square. A shared same-phase lane continues into the courtyard.
 texturedLayer(g,'terrain-stone',1530,4340,[[0,0],[.04,0],[.12,1],[.85,1],[1,0]],[[0,0],[.385,0],[.451,1],[1,1]],380);
 texturedLayer(g,'terrain-stone',3900,W,[[0,0],[.07,0],[.31,1],[1,1]],[[0,0],[.51,0],[.57,1],[.70,1],[.765,0],[1,0]],380);
 // The stone apron is also continuous, feathered rather than outlined.
 texturedLayer(g,'terrain-apron',1555,4300,[[0,0],[.09,1],[.85,1],[1,0]],[[0,0],[.38,0],[.414,1],[.45,1],[.48,0],[1,0]],410);
 // A subtle far-field warm wash softens the space behind all façades.
 const wash=g.createLinearGradient(0,0,0,390);wash.addColorStop(0,'rgba(225,219,190,.18)');wash.addColorStop(1,'rgba(225,219,190,0)');g.fillStyle=wash;g.fillRect(0,0,W,390);
}
function worldSign(g,x,y,t,w=174){
 PaintedArt.bottom(g,'sign-post',x,y,14,55);PaintedArt.box(g,'sign-board',x-w/2,y-64,w,29);
 g.font='600 13px Georgia';g.fillStyle='#4b3b2d';g.textAlign='center';g.fillText(t,x,y-46);
}
function parkBackdrop(){
 G.drawImage(images['park-pond'],210,89,560,293);worldSign(G,132,589,'Парк имени Кирова',168);
}
function gardenBackdrop(){
 const {stream,rect}=R.gardenBridge;G.drawImage(images['garden-stream'],stream.x,stream.y,stream.w,stream.h);
 shadow(G,rect.x+rect.w/2,rect.y+rect.h-3,rect.w*.46,9,.16);G.drawImage(images['garden-bridge'],rect.x,rect.y,rect.w,rect.h);
 // Small painted lantern on either end of the far railing: visual shore
 // landmarks, not obstacles. The original walking strip stays clear.
 const im=images['garden-lantern'],w=22,h=w*im.height/im.width;
 for(const x of [R.gardenBridge.left-10,R.gardenBridge.right+10])G.drawImage(im,x-w/2,rect.y+19-h,w,h);
 worldSign(G,1062,585,'Александровский сад');worldSign(G,1585,585,'Спасская улица →');
}
function bridgeFront(g){
 // Overlay just the near railing/fascia, not the walking deck.
 const r=R.gardenBridge.rect,im=images['garden-bridge'],v=.695;
 g.drawImage(im,0,im.height*v,im.width,im.height*(1-v),r.x,r.y+r.h*v,r.w,r.h*(1-v));
}
function parkSprite(g,o){
 const im=images[o.asset]; if(!im)return;
 const h=o.w*im.height/im.width;
 // Shadow stays under the ground socket; tall canopies depth-sort by trunk.
 const isTree=o.asset==='park-tree'||o.asset==='garden-maple',isFlowers=o.asset==='park-flowers';
 shadow(g,o.x,o.y,isTree?o.w*.24:isFlowers?o.w*.40:o.w*.40,isTree?8:7,isFlowers?.12:.17);
 g.drawImage(im,o.x-o.w/2,o.y-h,o.w,h);
}
// A contiguous third district. Its painted building row is pre-rendered once;
// the pedestrian street shares the same world coordinates and collision grid.
function streetBackdrop(){
 const g=G;shadow(g,2165,360,439,20,.14);g.drawImage(images['street-houses'],1730,68,870,290);
 // Feather a small planted patch into the shared ground; tree sockets and
 // the original obstacle rectangle remain unchanged.
 const bed=canvas(208,270),q=bed.getContext('2d'),grad=q.createRadialGradient(104,135,20,104,135,126);
 q.fillStyle=PaintedArt.material(q,'terrain-grass',585);q.fillRect(0,0,208,270);grad.addColorStop(0,'rgba(0,0,0,1)');grad.addColorStop(.63,'rgba(0,0,0,.96)');grad.addColorStop(1,'rgba(0,0,0,0)');q.globalCompositeOperation='destination-in';q.fillStyle=grad;q.fillRect(0,0,208,270);g.drawImage(bed,2610,106);bed.width=bed.height=1;
 parkSprite(g,{asset:'park-tree',x:2690,y:280,w:116});parkSprite(g,{asset:'garden-maple',x:2760,y:320,w:105});
 parkSprite(g,{asset:'park-flowers',x:2704,y:357,w:106});
 for(const x of [1748,2595])parkSprite(g,{asset:'garden-lantern',x,y:407,w:40});
}
function streetPlanter(g,x,y,w){shadow(g,x,y+2,w/2+6,10,.18);PaintedArt.bottom(g,'planter',x,y,w,51)}
function bayunCoin(g,x,y,r,roundness){
 const f=R.clamp(roundness,0,1);g.save();
 // Trim the square corners geometrically as well as changing the painted
 // face. Both textures share the same centre and outer diameter.
 g.beginPath();g.roundRect(x-r,y-r,r*2,r*2,r*f);g.clip();
 if(f<1)PaintedArt.box(g,'coin-square',x-r,y-r,r*2,r*2);
 if(f>0){g.globalAlpha*=f;PaintedArt.box(g,'coin-round',x-r,y-r,r*2,r*2)}
 g.restore()
}
function bayunWorldPose(){
 if(active('S07'))return ScaleCoinMotion.active(clock,reduced);
 if(repair?.id==='S07')return ScaleCoinMotion.transition(repair.start,clock-repair.start,reduced);
 return ScaleCoinMotion.fixed(reduced)
}
function bayun(g,o={}){
 const m=ScaleCoinMotion,p=o.pose??bayunWorldPose(),j=m.JAR,b=m.BODY,r=m.COIN_SIZE/2;
 shadow(g,b.x,b.y,35,7,.2);
 shadow(g,2302,495,59,9,.19);PaintedArt.box(g,'counter',2245,443,114,52);
 shadow(g,j.x+j.w/2,445,17,2.1,.22);PaintedArt.box(g,'jar',j.x,j.y,j.w,j.h);
 // Spare coins are already on the counter; only their shape changes.
 for(const [x,y] of [[2306,436],[2325,436]]){shadow(g,x,y+7,7,2,.14);bayunCoin(g,x,y,8,p.stack)}
 // The far shoulder is occluded by the torso; the continuous sleeve stays in front of the jar.
 BayunRig.sleeve(g,p);BayunRig.body(g,p);
 if(p.coin){const q=p.coin;
  if(q.held)bayunCoin(g,q.x,q.y,r,q.roundness);
  else{
   // In the drop, the visible portion is clipped against the opening,
   // so the coin is physically occluded by the jar's front rim.
   g.save();g.beginPath();g.rect(m.MOUTH.x-20,m.MOUTH.y-70,40,70);g.ellipse(m.MOUTH.x,m.MOUTH.y,12,3,0,0,2*Math.PI);g.clip();bayunCoin(g,q.x,q.y,r,q.roundness);g.restore()
  }
 }
 // The paw overlaps the left edge of the held coin at its grip socket.
 BayunRig.arm(g,p);
 if(p.less&&p.coin?.held){
  g.save();g.lineWidth=1.6;g.setLineDash([3,3]);g.strokeStyle='#59442b';g.beginPath();g.ellipse(m.MOUTH.x,m.MOUTH.y+1,13,4,0,0,2*Math.PI);g.stroke();g.restore()
 }
}
function crop(g,img,rect,x,y,w,h,flip=false){
 if(!img)return;g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(img,...rect,-w/2,-h,w,h);g.restore();
}
const pushRects=[[10,28,494,443],[515,28,494,443],[1023,28,494,443],[62,505,417,490],[566,505,417,490],[1071,505,417,490]];
// Push contact sockets, measured in the original sprite sheet coordinates.
// The pose's palm stays against the cushion; the sole stays on the ground.
const pushSockets=[{palmX:27,palmY:244,soleY:434},{palmX:25,palmY:244,soleY:436},{palmX:27,palmY:244,soleY:436}];
const BEAR_STRIDE=104, BEAR_ART_STRIDE=BEAR_STRIDE*398/136;
function pushFrame(v,dir,travel){
 const stride=42,phase=((travel/stride)%1+1)%1;
 const f=[0,1,2,1][Math.floor(phase*4)%4],q=pushSockets[f];
 // The side of the red cushion, not the top of the wooden rim.
 const x=v.x-dir*26*v.scale,y=v.y-42*v.scale,ground=v.y-1.5*v.scale;
 const k=(ground-y)/(q.soleY-q.palmY);
 return {f,q,x,y,ground,k,flip:dir>0?-1:1};
}
function paintPush(g,v,dir,travel){
 const {f,q,x,ground,k,flip}=pushFrame(v,dir,travel);
 const r=pushRects[f];
 shadow(g,x+flip*45*v.scale,ground,27,6,.20);
 g.save();g.translate(x,ground);g.scale(flip*k,k);
 g.drawImage(images.push,...r,-q.palmX,-q.soleY,r[2],r[3]);g.restore();
}
function stool(g,x,y,scale=1){shadow(g,x,y,29*scale,8*scale,.24);crop(g,images.props,[37,89,320,268],x,y,64*scale,54*scale)}
function loadImage(name){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{images[name]=i;ok(i)};i.onerror=()=>no(Error('Не загружен '+name));i.src='assets/'+name+'.webp'})}
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function prepareGaits(){
 // Raccoon's tail and pelvis must be one uninterrupted painted piece.
 // In particular, keep the full rounded root below y=407; the old hard
 // vertical x=212 clip left an exposed slit between tail and moving thigh.
 const rig={stride:156,hip:386,sole:500,center:319,legBottom:512,
 body:'M0 0 H512 V421 Q421 421 403 431 Q380 444 347 442 Q326 447 310 444 Q281 449 259 445 Q239 446 232 451 Q226 462 219 466 L219 512 H0 Z',
 far:{x:366,sole:496,path:'M317 379 Q365 374 410 399 L406 437 Q402 452 397 460 Q418 470 414 489 Q402 499 363 497 L322 494 Q311 485 315 466 L312 445 L310 410 Z'},
 near:{x:285,sole:501,path:'M212 379 Q264 369 309 380 Q335 394 337 421 Q325 443 314 455 L313 469 Q327 484 320 499 Q285 509 238 502 Q222 499 221 483 L224 459 Q214 442 211 422 L207 402 Z'}};
 KareliaWalk.companionRigs.raccoon=rig;
 const foxRig={stride:148,hip:379,sole:478,center:315,
 body:'M0 0 H512 V414 Q428 422 401 416 Q360 425 327 418 Q278 426 222 414 L215 512 H0 Z',
 far:{x:358,sole:476,path:'M305 378 Q365 369 406 389 L405 427 Q417 446 418 463 L410 475 Q365 482 323 473 L324 452 L305 429 Z'},
 near:{x:268,sole:478,path:'M218 376 Q272 370 320 390 L315 422 Q302 439 313 460 Q319 478 278 482 Q241 481 224 473 Q215 454 218 428 Z'}};
 KareliaWalk.companionRigs.fox=foxRig;
 for(const n of ['bear','raccoon','fox']){
  gait[n]=[];for(let i=0;i<16;i++){
   const c=canvas(n==='bear'?418:512,n==='bear'?398:512),g=c.getContext('2d');if(n==='bear')KareliaWalk.sample(g,images.bear,i/16,1,1,BEAR_ART_STRIDE);else KareliaWalk.drawCompanion(g,images[n==='raccoon'?'raccoon-idle':n],n,i/16,1,1);gait[n].push(c)
  }
 }
}
let bitmapGround=false;
async function freezeGround(){if(typeof createImageBitmap!=='function')return;const source=scene;try{const bitmap=await createImageBitmap(source);scene=bitmap;bitmapGround=true;source.width=source.height=1}catch{/* original canvas remains a valid source */}}
async function loadArt(){await Promise.all(['bear','bear-seat','fox','rabbit','rabbit-jump','rabbit-clap','push','props','raccoon','raccoon-idle','bayun-idle','bayun-happy','street-houses','park-terrain','park-pond','park-carousel','park-wheel','park-tree','park-bench','park-flowers','park-duck','garden-bridge','garden-stream','garden-rotunda','garden-maple','garden-bench','garden-lantern','theatre-facade','theatre-stage','theatre-clock','theatre-poster','theatre-hedgehog','theatre-mouse','theatre-squirrel','giraffe-idle','giraffe-happy','giraffe-photo','workshop-awning','workshop-lady','workshop-horse','workshop-turkey','workshop-matryoshka','workshop-table','workshop-shelf','workshop-easel','workshop-palette','workshop-jars','tigress-idle','tigress-happy','painted-parkstreet','painted-streettheatre','painted-theatrecraft','painted-extra','painted-ground'].map(loadImage));prepareGaits();prepareSeatArt();prepareRabbitArt();OrchestraRig.prepare();BayunRig.prepare();OrnamentArt.prepare();terrainBackdrop();parkBackdrop();gardenBackdrop();streetBackdrop();TheatreScenes.backdrop(G);WorkshopScenes.backdrop(G);await freezeGround()}
const player={x:330,y:470,dir:1,dist:0,moving:false},bear={x:253,y:495,dir:1,dist:0,moving:false,state:'follow'};
const bearFollow=BearCompanion.state();
let plannedSelection=null,p03Fixture=false;let prop=R.newStool(),cam={x:0,y:0},clock=0,mode='idle',pathTarget=[],repair=null,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,activeDocs=[],activeById=new Map(),paused=true,ready=false,taskOpen=false,selectedId=null,selectionRoster='',searchMark=null,sceneStatus='',lastFrame=0,frameTimes=[],frameCursor=0,frames=0,frameRequest=null,worldDirty=true;
const keys=new Set();let touch={x:0,y:0,run:false},mouseTarget=null;
let foxEpoch=0,foxJourney=null;
let m01At=0,m01Initial=null,m01Leaving=null;
let rabbitEpoch=0,rabbitInitial=0;
let leafPlan=null,leafFixedOrigin=0;
function leafGround(from){
 const sockets=prop.state==='ground'?[prop]:[1,-1].map(dir=>({x:player.x+dir*54,y:player.y+6}))
  .filter(q=>R.free(q.x,q.y,30)&&R.segment(player,q,12));
 return LeafGravity.groundPoint(player,from,(x,y,r)=>R.free(x,y,r)&&sockets.every(q=>R.dist(q,{x,y})>32),[bear])
}
function leafHeadAllowed(){
 const a=R.anchors.A01;
 return LeafGravity.eligible(player,R.dist(player,{x:a.tx,y:a.ty})<=120,R.free(player.x,player.y,24),
  !pathTarget.length&&!keys.size&&!touch.x&&!touch.y&&prop.state!=='autonomy'&&prop.state!=='push'&&prop.state!=='repair'&&R.dist(player,bear)>54)
}
function leafWorldPose(){
 const bad=active('A01'),plan=repair?.id==='A01'?leafPlan:null;
 return LeafGravity.frame(bad?clock:leafFixedOrigin-clock,bad,reduced,plan,plan?clock-repair.start:0)
}
function setDocs(docs){
 const was=active('A07'),initial=was?R.foxPose(clock-foxEpoch,0,reduced):null;
 const next=docs.filter(d=>!R.isRetired(d.bugId)),changed=next.length!==activeDocs.length||next.some(d=>{const before=activeById.get(d.bugId);return !before||before.fixed!==d.fixed});
 activeDocs=next;activeById=new Map(next.map(d=>[d.bugId,d]));if(changed)invalidateWorld();
 if(was!==active('A07')){
  // The committed answer arrives while the task is open. Capture exactly
  // the pose that was visible, then finish a real crossing after the panel.
  foxJourney=was&&docFor('A07')?.fixed&&mode==='task'&&!reduced?{initial,start:clock}:null;
  foxEpoch=clock;
 }
}
function foxWorldPose(){
 return foxJourney&&!active('A07')?R.foxRepairPose(foxJourney.initial,clock-foxJourney.start,reduced):
  R.foxPose(clock-foxEpoch,active('A07')?0:1,reduced);
}
function docFor(id){return activeById.get(id)}
function active(id){const d=docFor(id);return !!d&&!d.fixed}
function transition(id){
 if(R.isRetired(id))return;
 if(repair?.id==='A01')leafPlan=null;
 if(id==='A01'){
  leafFixedOrigin=2*clock+LeafGravity.TURN;
  leafPlan=reduced?null:LeafGravity.create(clock,player,{allowHead:leafHeadAllowed(),ground:leafGround});
 }
 if(repair?.id==='P07'&&id!=='P07')rabbitEpoch=clock;
 if(id==='P07'){rabbitInitial=RabbitEars.cycle(clock-rabbitEpoch,true).phase;rabbitEpoch=clock+(reduced?0:RabbitEars.DURATION)}
 if(id==='M01'&&bear.state==='stuck')m01Initial=BearSeat.entry(clock-m01At,reduced);
 repair={id,start:clock};TheatreScenes.begin(id,clock);P1Scenes.begin(id,clock);
 // A committed repair is already in its final state in reduced-motion
 // mode. Settle synchronously, including when the page is not painting.
 settleReducedRepair();invalidateWorld();
}
function fraction(id,duration=2.6){if(reduced)return active(id)?0:1;return repair?.id===id?R.clamp((clock-repair.start)/duration,0,1):active(id)?0:1}
function setMode(m){const changed=mode!==m;if(mode==='world'&&m!=='world')BearCompanion.reset(bearFollow);mode=m;taskOpen=m==='task';if(m!=='world'){plannedSelection=null;TheatreScenes.stopCue();keys.clear();touch={x:0,y:0,run:false};pathTarget=[];if(prop.state==='autonomy')R.cancelAutonomy(prop)}if(changed){lastFrame=0;invalidateWorld()}}
function nearest(){
 const list=[];for(const [id,a] of Object.entries(R.anchors)){const d=docFor(id);if(!d||R.dist(player,a)>=87||!R.segment(player,a))continue;list.push(Nav.targetEntry(id,a,player,R,d.fixed?2:0,'bug',{active:!d.fixed,fixed:!!d.fixed}))}
 const district=R.districtAt(player.x).id,guide=Nav.guides[district],a=R.anchors[guide.anchor];
 if(R.dist(player,a)<87&&R.segment(player,a))list.push(Nav.targetEntry(guide.id,a,player,R,1,'guide',{name:guide.name,district}));
 if(bear.state==='follow'&&R.dist(player,bear)<110&&R.segment(player,bear))list.push(Nav.targetEntry('bear-dialog',bear,player,R,3,'bear',{name:'Медведь'}));
 return list.sort(Nav.compareTargets)
}
function target(){
 const list=nearest(),roster=list.map(o=>o.id).sort().join('|');if(roster!==selectionRoster){const previous=new Set(selectionRoster.split('|')),chosen=list.find(o=>o.id===selectedId);if(!chosen||list.some(o=>!previous.has(o.id)&&o.priority<chosen.priority))selectedId=null;selectionRoster=roster}
 if(plannedSelection&&list.some(o=>o.id===plannedSelection)){selectedId=plannedSelection;plannedSelection=null}
 return list.find(o=>o.id===selectedId)||list[0]
}
function cycleTarget(wrap=true){plannedSelection=null;const current=target(),list=nearest();if(list.length<2)return false;const i=list.findIndex(o=>o.id===current?.id);if(!wrap&&i===list.length-1){selectedId=null;return false}selectedId=list[(i+1)%list.length].id;return true}
function resetSelection(){selectedId=null;selectionRoster='';plannedSelection=null}
function snapFor(id){if(R.isRetired(id))return false;let a=R.anchors[id];if(!a||!R.free(a.x,a.y))return false;player.x=a.x;player.y=a.y;pathTarget=[];BearCompanion.reset(bearFollow);resetSelection();if(id==='M01'&&active(id)){Object.assign(bear,BearSeat.GOAL,{state:'stuck',moving:false});m01At=clock-BearSeat.ENTRY;m01Initial=null;m01Leaving=null}R.cancelAutonomy(prop);invalidateWorld();return true}
function navigatePoint(a){if(!a||!R.free(a.x,a.y))return false;plannedSelection=null;pathTarget=R.route(player,a);if(!pathTarget.length&&R.dist(player,a)>6)return false;R.cancelAutonomy(prop);return true}
function navigate(id){if(R.isRetired(id))return false;const ok=navigatePoint(R.anchors[id]);if(ok&&id==='A07'){resetSelection();plannedSelection=id}return ok}
function navigateGuide(d){const ok=navigatePoint(R.anchors[Nav.guides[d]?.anchor]);if(ok&&d==='A'){resetSelection();plannedSelection=Nav.guides[d].id}return ok}
function navigateDistrict(id){plannedSelection=null;return navigatePoint(R.districts.find(d=>d.id===id)?.walk)}
function poseAtStart(p,savedStool){leafPlan=null;leafFixedOrigin=clock;foxEpoch=clock;foxJourney=null;rabbitEpoch=clock;rabbitInitial=0;TheatreScenes.stopCue();TheatreScenes.resetPhases();P1Scenes.resetPhases();repair=null;propVisual=null;const restored=R.safePosition(p);player.x=restored.x;player.y=restored.y;{const spot=[[-86,24],[86,24],[0,86],[0,-86],[-64,-64],[64,-64],[-64,64],[64,64]].map(([x,y])=>({x:player.x+x,y:player.y+y})).find(p=>R.free(p.x,p.y,20)&&R.segment(player,p,17))||[[-86,24],[86,24],[0,86],[0,-86]].map(([x,y])=>({x:player.x+x,y:player.y+y})).find(p=>R.free(p.x,p.y,20))||R.safePosition(player);bear.x=spot.x;bear.y=spot.y}bear.state='follow';m01At=0;m01Initial=null;m01Leaving=null;BearCompanion.reset(bearFollow);bear.moving=false;prop=R.newStool();if(savedStool?.state==='ground'&&R.free(savedStool.x,savedStool.y,28)&&R.dist(player,savedStool)<90){Object.assign(prop,{state:'ground',x:savedStool.x,y:savedStool.y,idle:2,side:savedStool.x>=player.x?1:-1})}pathTarget=[];resetSelection();searchMark=null;cam={x:player.x,y:player.y};invalidateWorld()}
function enterRepair(id){if(R.isRetired(id))return false;const a=R.anchors[id];if(!a||R.dist(player,a)>=87||!R.segment(player,a))return false;if(id==='M01'&&active(id)&&!m01Ready())return false;if(!a||!R.free(a.x,a.y))return false;R.cancelAutonomy(prop,'repair');player.x=a.x;player.y=a.y;player.dir=a.tx>=a.x?1:-1;prop.x=player.x;prop.y=player.y+1;prop.state='repair';prop.elapsed=0;setMode('task');return true}
function exitRepair(){R.cancelAutonomy(prop);setMode('world')}
function moveEntity(e,dx,dy){const old={x:e.x,y:e.y};Object.assign(e,R.move(e,dx,dy));const d=R.dist(e,old);e.moving=d>.16;e.dist+=d;if(Math.abs(dx)>.35)e.dir=dx>0?1:-1}
function update(dt){
 if(mode!=='world'||document.hidden)return;
 settleReducedRepair();
 clock+=dt;let x=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0)+touch.x,y=(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0)+touch.y;
 if(x||y){pathTarget=[];plannedSelection=null}else if(pathTarget.length){const a=pathTarget[0];x=a.x-player.x;y=a.y-player.y;if(Math.hypot(x,y)<7){pathTarget.shift();x=y=0}}
 let len=Math.hypot(x,y),speed=keys.has('Shift')||touch.run||Math.hypot(touch.x,touch.y)>.9?235:145;const moving=len>.02;
 if(moving){R.cancelAutonomy(prop);moveEntity(player,x/len*speed*dt,y/len*speed*dt)}else player.moving=false;
 R.stoolTick(prop,dt,player,moving,false,reduced);
 const approaching=active('M01')&&R.districtAt(player.x).id==='A'&&player.x>1330&&R.dist(player,R.anchors.M01)<245;
 if(bear.state==='stuck'){
  if(repair?.id==='M01'&&!active('M01')){
   if(clock-repair.start>=BearSeat.DURATION){finishSeat();repair=null}
   else bear.moving=false;
  }else if(active('M01')&&(R.districtAt(player.x).id==='A'||bear.x>=cam.x-100&&bear.x<=cam.x+vw/scale+100)){
   bear.moving=false;
  }else if(reduced){finishSeat()}
  else{m01Leaving={start:clock,entryElapsed:clock-m01At,initial:BearSeat.entry(clock-m01At)};bear.state='releaseM01';bear.moving=false}
 }else if(bear.state==='releaseM01'){
  if(reduced||clock-m01Leaving.start>=BearSeat.RELEASE)finishSeat();
 }else if(approaching){
  bear.state='approachM01';
  if(BearCompanion.approach(bearFollow,bear,BearSeat.GOAL,dt)){
   // approach() finishes at the free ground socket. No change of the
   // collision coordinates is made when the seated visual rig takes over.
   bear.state='stuck';bear.moving=false;m01At=clock;m01Initial=null;m01Leaving=null;BearCompanion.reset(bearFollow)
  }
 }else{
  if(bear.state!=='follow')finishSeat();
  BearCompanion.tick(bearFollow,bear,player,dt)
 }
 if(repair?.id==='A01'&&leafPlan){
  const a=leafPlan.actor,t=clock-repair.start;
  if(!leafHeadAllowed()||R.dist(a,player)>1.5||a.dir!==player.dir)LeafGravity.redirect(leafPlan,t,leafGround);
 }
 if(repair?.id==='T02'&&!reduced)TheatreScenes.updateCue(clock);
 if(repair&&P1Scenes.duration(repair.id)&&clock-repair.start>=P1Scenes.duration(repair.id))repair=null;
 if(repair?.id==='A02'&&clock-repair.start>=RecursiveTree.DURATION)repair=null;
 if(repair?.id==='A01'&&clock-repair.start>=LeafGravity.DURATION){leafPlan=null;repair=null}
 if(repair&&clock-repair.start>(repair.id==='M01'?BearSeat.DURATION:repair.id==='P07'?RabbitEars.DURATION:repair.id==='A01'?LeafGravity.DURATION:WorkshopScenes.duration(repair.id)||TheatreScenes.duration(repair.id)||P1Scenes.duration(repair.id)||3))repair=null;
}
function drawMascot(g,n,e,h=111,opts={}){
 const x=e.x,y=e.y,flip=e.dir<0,mov=e.moving&&!reduced,phase=Math.floor((e.dist/(n==='bear'?BEAR_STRIDE:44)%1)*16+16)%16;
 if(n==='bear'){const im=mov?gait.bear[phase]:images.bear;g.save();g.translate(x,y);g.scale(flip?-1:1,1);g.drawImage(im,-h*209/398,-h*381/398,h*418/398,h);g.restore();return}
 if(n==='raccoon'){
  if(opts.push){paintPush(g,opts.stool,e.dir,opts.travel);return}
  if(opts.sit){crop(g,images.raccoon,[0,0,420,389],x,y-35,h*1.04,h*.88,e.dir<0);return}
  if(mov){g.save();g.translate(x,y);g.scale(flip?-1:1,1);g.drawImage(gait.raccoon[phase],-h*.63,-h*.98,h,h);g.restore()}
  else {shadow(g,x,y,27,6);g.save();g.translate(x,y);g.scale(flip?-1:1,1);g.drawImage(images['raccoon-idle'],-h*.63,-h*.98,h*.964,h);g.restore()}return
 }
 const im=mov?gait.fox[phase]:images.fox;g.save();g.translate(x,y);g.scale(flip?-1:1,1);g.drawImage(im,-h*.61,-h*.94,h,h);g.restore()
}
function duck(g,x,y,dir,mirror=false){
 const im=images['park-duck'],w=ParkMotion.DUCK_WIDTH,h=w*im.height/im.width;
 g.save();g.translate(x,y);g.scale(dir,mirror?-.78:1);
 if(mirror)g.globalAlpha=.81;
 g.drawImage(im,-w/2,-h,w,h);g.restore();
}
function duckPosition(t){return ParkMotion.duckAt(t).x}
function drawTextureSwap(g,alpha=1,less=false){
 if(alpha<=.001)return;
 const {textureMask:m,lawnMask:l}=R.pondLayers(false,true),pond=images['park-pond'];
 // These two projected surfaces are outside the entire duck/reflection
 // corridor. Both are painted, and only the texture layer is cross-faded.
 const mask=(q)=>{g.beginPath();g.ellipse(q.x,q.y,q.rx,q.ry,0,0,Math.PI*2);g.clip()};
 g.save();g.globalAlpha*=alpha;mask(m);
 g.fillStyle=PaintedArt.material(g,'terrain-grass',585);g.fillRect(m.x-m.rx,m.y-m.ry,m.rx*2,m.ry*2);
 // A few blades echo the grass texture, with a clear silhouette in grey.
 if(less)for(let i=0;i<5;i++){const x=m.x-55+i*27,y=m.y+5+(i%2)*6;line(g,[[x-5,y-7],[x,y],[x+1,y-12],[x,y],[x+6,y-8]],'#465332',2.4)}
 g.restore();
 g.save();g.globalAlpha*=alpha;mask(l);
 g.drawImage(pond,pond.width*.34,pond.height*.33,pond.width*.38,pond.height*.32,l.x-l.rx,l.y-l.ry,l.rx*2,l.ry*2);
 // Two rows of curved painted-water glints, stronger in the static mode.
 for(let i=0;i<5;i++){const x=l.x-67+i*33,y=l.y+(i%2?6:-4);g.beginPath();g.moveTo(x-12,y);g.quadraticCurveTo(x,y-5,x+12,y);g.strokeStyle=less?'#f7f1cf':'rgba(237,246,217,.82)';g.lineWidth=less?2.8:1.9;g.stroke()}
 g.restore();
}
function drawPond(g,o={}){
 const p=R.world.pond,less=o.less??reduced,bad=o.bad??active('P01'),
  fix=o.fix??(o.bad===undefined?fraction('P01',ParkMotion.DUCK_REPAIR):bad?0:1),
  pose=ParkMotion.duck(o.time??clock,fix,less),d=pose.body,r=pose.reflection,y=ParkMotion.DUCK_Y;
 // The fixture uses exactly the same independently-rendered swap as P03.
 if(o.swapped??p03Fixture)drawTextureSwap(g,1,less);
 g.save();g.beginPath();g.ellipse(p.x,p.y,p.rx-1,p.ry-1,0,0,Math.PI*2);g.clip();
 const m=R.pondLayers(bad,false).duckMask;g.beginPath();g.rect(m.x,m.y,m.w,m.h);g.clip();
 // Only the real duck creates a wake. The darker, foreshortened inverted
 // sprite is a reflection, not a second swimming bird.
 for(let i=0;i<3;i++){g.strokeStyle='rgba(239,248,225,.72)';g.lineWidth=1.7;g.beginPath();g.ellipse(d.x-d.dir*(16+10*i),y+3,35+i*8,5+i,0,Math.PI*.2,Math.PI*1.8);g.stroke()}
 if(less&&pose.delay>.01){g.save();g.setLineDash([6,4]);line(g,[[d.x,y+1],[r.x,y+15]],'#f7f1d0',4);line(g,[[d.x,y+1],[r.x,y+15]],'#344f49',2);g.restore()}
 duck(g,r.x,y+1,r.dir,true);
 // Surface ripples crossing the reflected silhouette make its inversion
 // legible even without colour. They never enter P03's patch.
 for(let i=0;i<2;i++){const yy=y+13+i*12;g.beginPath();g.moveTo(r.x-27,yy);g.quadraticCurveTo(r.x,yy-2,r.x+27,yy);g.strokeStyle='rgba(224,241,222,.53)';g.lineWidth=1.5;g.stroke()}
 duck(g,d.x,y,d.dir);g.restore();
}
// Calibrated source sprites, full crown and root continuity. Cache just
// the upper sprite instead of re-warping pixels in the animation loop.
const rabbitMotion=RabbitEars.body, rabbitArt=[];
let rabbitBlendCanvas;
function prepareRabbitArt(){
 const im=images['rabbit-jump'],sw=im.width/4,w=272,h=362,S=.5;
 rabbitBlendCanvas=canvas(400,380);
 for(let p=0;p<4;p++){
  const base=canvas(w,h),b=base.getContext('2d');b.drawImage(im,p*sw,0,sw,im.height,0,0,w,h);
  const data=b.getImageData(0,0,w,h).data,top=Math.ceil(Math.max(...RabbitEars.poses[p].edge.map(a=>a[1]))*S)+2,frames=new Map();
  const max=12;
  for(let n=-12;n<=max;n++){
   if(n===0)continue;
   const c=canvas(w,top),g=c.getContext('2d'),out=g.createImageData(w,top),dst=out.data,flex=n/24;
   for(let y=0;y<top;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,src=RabbitEars.inverse(p,x/S,y/S,flex);
    if(src.x===x/S&&src.y===y/S){dst.set(data.subarray(i,i+4),i);continue}
    const X=src.x*S,Y=src.y*S,ix=Math.floor(X),iy=Math.floor(Y),u=X-ix,v=Y-iy;
    let a=0,r=0,gg=0,bb=0;
    for(let j=0;j<2;j++)for(let k=0;k<2;k++){
     const xx=ix+k,yy=iy+j;if(xx<0||xx>=w||yy<0||yy>=h)continue;
     const at=(yy*w+xx)*4,f=(k?u:1-u)*(j?v:1-v)*data[at+3];
     a+=f;r+=data[at]*f;gg+=data[at+1]*f;bb+=data[at+2]*f;
    }
    if(a>0){dst[i]=r/a;dst[i+1]=gg/a;dst[i+2]=bb/a;dst[i+3]=a}
   }
   g.putImageData(out,0,0);frames.set(n,c);
  }
  rabbitArt.push({base,top,frames});
 }
}
function rabbitWorldPose(){
 if(repair?.id==='P07')return RabbitEars.repair(clock-repair.start,rabbitInitial,reduced);
 return RabbitEars.cycle(clock-rabbitEpoch,active('P07'),reduced)
}
const rabbitClapFrames=[
 {sx:0,sy:0,ax:242,ay:416}, {sx:480,sy:0,ax:223,ay:416},
 {sx:0,sy:456,ax:243,ay:419}, {sx:480,sy:456,ax:200,ay:419}
];
function drawRabbitPose(g,m,x=800,y=459,k=.196){
 const q=RabbitEars.poses[m.pose],art=rabbitArt[m.pose],n=Math.round(R.clamp(m.flex,-.5,.5)*24),warped=art.frames.get(n);
 function drawFrame(ctx,which){
  if(which!=='rig'){
   const f=rabbitClapFrames[which],scale=1.38;
   ctx.drawImage(images['rabbit-clap'],f.sx,f.sy,480,456,-f.ax*scale,-f.ay*scale,480*scale,456*scale);
  }else if(warped){
   // The entire lower body and warped upper texture share the same pixel
   // boundary. No rotating cutout or detached ear layer.
   const H=art.top*2;ctx.drawImage(warped,-q.cx,-q.sole,543,H);ctx.drawImage(art.base,0,art.top,272,362-art.top,-q.cx,H-q.sole,543,724-H)
  }else ctx.drawImage(art.base,-q.cx,-q.sole,543,724);
 }
 shadow(g,x,y,25-m.height*.28,7,.2);
 g.save();g.translate(x,y-m.height);g.rotate(m.tilt);g.scale(k*m.sx,k*m.sy);
 const from=m.artFrom??'rig',to=m.artTo??'rig',f=m.artMix??0;
 if(from!==to&&f>0&&f<1){
  const c=rabbitBlendCanvas,b=c.getContext('2d');b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,c.width,c.height);b.translate(200,340);b.scale(.5,.5);
  b.globalCompositeOperation='source-over';b.globalAlpha=1-f;drawFrame(b,from);
  b.globalCompositeOperation='lighter';b.globalAlpha=f;drawFrame(b,to);
  b.globalAlpha=1;b.globalCompositeOperation='source-over';g.drawImage(c,-400,-680,800,760)
 }else drawFrame(g,f>=1?to:from);
 g.restore()
}
function rabbit(g,o={}){
 const less=o.less??reduced,bad=o.bad??active('P07'),m=o.pose??(o.time!==undefined||o.bad!==undefined?RabbitEars.cycle(o.time??clock,bad,less):rabbitWorldPose());
 drawRabbitPose(g,m);
 if(less&&bad){
  // Non-colour cue for the stationary delayed-ears silhouette.
  g.save();g.setLineDash([4,3]);line(g,[[819,354],[839,365],[833,352]],'#514439',2);g.restore()
 }
}
function drawLeafPose(g,l,special=false){
 if(!l||l.alpha<=.001)return;
 g.save();g.globalAlpha*=l.alpha;g.translate(l.x,l.y);g.rotate(l.angle);
 PaintedArt.center(g,'leaf',0,0,21,12);g.restore()
}
function drawLeaves(g,o={}){
 const less=o.less??reduced,bad=o.bad??active('A01'),m=o.pose??leafWorldPose();
 for(const l of m.regular)drawLeafPose(g,l);
 if(less&&bad)line(g,[[1380,687],[1380,643],[1373,653],[1380,643],[1388,653]],'#5a4739',2);
}
function fox(g,pose,o={}){
 g.save();g.globalAlpha=pose.opacity;drawMascot(g,'fox',pose,82);g.restore();
 if((o.less??reduced)&&(o.bad??active('A07'))){
  // Static accessibility equivalent: explicit forward arrow and broken,
  // dashed return path. No animation is forced in reduced-motion mode.
  const b=R.gardenBridge,l=b.left+8,r=b.right-8;
  g.save();g.strokeStyle='#fffae9';g.lineJoin=g.lineCap='round';g.lineWidth=5;
  g.beginPath();g.moveTo(l,235);g.lineTo(r,235);g.lineTo(r-9,229);g.moveTo(r,235);g.lineTo(r-9,241);g.stroke();
  g.strokeStyle='#614838';g.lineWidth=2;g.stroke();g.setLineDash([5,4]);
  g.beginPath();g.moveTo(r,251);g.quadraticCurveTo(r,220,r-20,219);g.lineTo(l+20,219);g.quadraticCurveTo(l,219,l,251);g.stroke();g.setLineDash([]);
  line(g,[[l-6,243],[l,251],[l+6,243]],'#614838',2);g.restore();
 }
}
// The logical bear stays on its collision-safe ground point throughout M01.
// All pose frames use the rump/hip pivot, not the top-left image corner.
function m01Ready(){return bear.state==='stuck'&&(reduced||clock-m01At>=BearSeat.ENTRY)}
function finishSeat(){bear.state='follow';bear.moving=false;m01Initial=null;m01Leaving=null;BearCompanion.reset(bearFollow)}
function clearRepair(){if(repair?.id==='A01')leafPlan=null;if(repair?.id==='P07')rabbitEpoch=clock;if(repair?.id==='M01'&&bear.state==='stuck')finishSeat();repair=null;TheatreScenes.stopCue();invalidateWorld()}
// The only reduced-motion completion path. Never mark an active task
// fixed here: the document must already have been committed by storage.
function settleReducedRepair(){
 if(!reduced||!repair||active(repair.id))return;
 if(repair.id==='A07'){foxJourney=null;foxEpoch=clock}
 clearRepair();
}
function setReduced(v){
 const next=!!v;if(next!==reduced){reduced=next;invalidateWorld()}if(!reduced)return;
 if(prop.state==='autonomy')R.cancelAutonomy(prop);
 // A fox one-shot may outlive the generic repair marker. Do not resume
 // it later if the user switches back to regular motion.
 if(foxJourney&&!active('A07')){foxJourney=null;foxEpoch=clock}
 if(bear.state==='releaseM01')finishSeat();
 settleReducedRepair();TheatreScenes.stopCue();
}
function m01Visual(){
 if(bear.state==='releaseM01'&&m01Leaving)return BearSeat.release(clock-m01Leaving.start,m01Leaving.initial,reduced,m01Leaving.entryElapsed);
 if(bear.state!=='stuck')return null;
 if(!active('M01')&&repair?.id==='M01')return BearSeat.repair(clock-repair.start,m01Initial||BearSeat.hover(BearSeat.ENTRY),reduced);
 return BearSeat.entry(clock-m01At,reduced)
}
const m01Bench=R.gardenObjects.find(o=>o.id==='garden-m01-bench');
const seatFrames={stand:{src:'bear',rect:[0,0,418,398],ax:209,ay:311},crouch:{rect:[0,0,400,400],ax:168,ay:326},half:{rect:[400,0,400,400],ax:133,ay:334},sit:{rect:[0,400,400,400],ax:174,ay:343},rise:{rect:[400,400,400,400],ax:126,ay:304}};
let seatBenchFrames=[],seatBlendCanvas;
function prepareSeatArt(){
 // Piecewise vertical mesh, cached once. Only the wooden slats shift;
 // cast-iron sides, back and legs keep the original position. Fit the
 // deformation to the same MAX_LOAD in world units used by the hip.
 const im=images['garden-bench'],w=im.width,h=im.height;
 seatBenchFrames=[im];
 for(let level=1;level<=16;level++){
  const c=canvas(w,h),g=c.getContext('2d'),peak=BearSeat.MAX_LOAD*level/16*w/m01Bench.w;
  for(let x=0;x<w;x+=8){
   const sw=Math.min(8,w-x),u=R.clamp((x+sw/2-110)/(550-110),0,1),dy=Math.round(peak*Math.pow(Math.sin(Math.PI*u),1.25));
   if(!dy){g.drawImage(im,x,0,sw,h,x,0,sw,h);continue}
   for(const [a,b,aa,bb] of [[0,180,0,180],[180,205,180,205+dy],[205,281,205+dy,281+dy],[281,327,281+dy,327],[327,h,327,h]])g.drawImage(im,x,a,sw,b-a,x,aa,sw,bb-aa);
  }
  seatBenchFrames.push(c)
 }
 seatBlendCanvas=canvas(240,240);
}
function drawM01Bench(g,p=null){
 const o=m01Bench,load=p?.load||0,idx=Math.round(R.clamp(load/BearSeat.MAX_LOAD,0,1)*16),im=seatBenchFrames[idx]||images[o.asset],h=o.w*im.height/im.width;
 shadow(g,o.x,o.y,o.w*.4,7,.17);g.drawImage(im,o.x-o.w/2,o.y-h,o.w,h)
}
function drawM01Bear(g,p,dir=1,less=false,bad=p.stage==='hover'){
 const k=136/398,drawFrame=(q,name)=>{
  const f=seatFrames[name],im=images[f.src||'bear-seat'],[sx,sy,sw,sh]=f.rect;
  q.drawImage(im,sx,sy,sw,sh,-f.ax*k,-f.ay*k,sw*k,sh*k)
 };
 const x=m01Bench.x+(p.x-m01Bench.x)*dir;
 // Only a soft seat shadow: the visible gap is physically empty.
 if(p.stage==='hover'||p.stage==='settle'||p.load>0)shadow(g,x,BearSeat.SEAT_Y+p.load+1,22,3.8,p.load>0?.30:.12);
 g.save();g.translate(x,p.y);g.scale(dir,1);g.rotate(p.tilt);
 if(p.blend>0&&p.blend<1&&p.from!==p.to){
  const q=seatBlendCanvas.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,240,240);q.translate(120,170);
  q.globalCompositeOperation='source-over';q.globalAlpha=1-p.blend;drawFrame(q,p.from);
  q.globalCompositeOperation='lighter';q.globalAlpha=p.blend;drawFrame(q,p.to);
  q.globalAlpha=1;q.globalCompositeOperation='source-over';g.drawImage(seatBlendCanvas,-120,-170)
 }else drawFrame(g,p.blend>=1?p.to:p.from);
 g.restore();
 if(less&&bad){
  const ax=m01Bench.x+54,top=p.y,bottom=BearSeat.SEAT_Y;g.save();g.strokeStyle='#fff9e9';g.lineWidth=4;g.beginPath();g.moveTo(ax,top);g.lineTo(ax,bottom);g.stroke();
  g.setLineDash([3,3]);line(g,[[ax,top],[ax,bottom]],'#514439',1.8);g.setLineDash([]);line(g,[[ax-5,top],[ax+5,top]],'#514439',1.6);line(g,[[ax-5,bottom],[ax+5,bottom]],'#514439',1.6);g.restore()
 }
}
let homeOffset=0;
function previewClock(){let t=0,last=null;return now=>{if(last!==null&&!document.hidden)t+=Math.min(.1,(now-last)/1000);last=now;return t}}
function drawHomePad(g,offset=homeOffset){
 const a=R.homeAnchor,x=a.x,y=a.y,shift=offset*a.unitsPerMeter;
 g.save();PaintedArt.box(g,'home-mat',x-43,y-15,86,30);g.setLineDash([3,3]);g.strokeStyle='#735538';g.beginPath();g.ellipse(x,y,24,9,0,0,6.28);g.stroke();g.setLineDash([]);
 line(g,[[x+shift,y-10],[x+shift,y+10]],'#76542e',2.4);
 if(offset){g.fillStyle='#594329';g.font='600 11px system-ui';g.textAlign='center';g.fillText('+2 см',x+shift,y+26)}
 g.restore()
}
function autoPose(){
 if(prop.state!=='autonomy')return {...player};
 return R.stoolPose(prop.origin,prop.safe,prop.side,prop.elapsed);
}
let vw=1000,vh=600,scale=1,renderDpr=1,propVisual=null;
function visuallyPlaceProp(p){
 const carried=prop.state==='carried',dst=carried?{x:p.x-p.dir*32,y:p.y-29+(p.moving?Math.sin(p.dist/8)*1.5:0),scale:.68,rot:p.dir*.13}:{x:prop.x,y:prop.y,scale:1,rot:0};
 if(reduced||mode!=='world'){propVisual={...dst,state:prop.state,at:0,from:dst};return {...dst,carried}}
 const now=performance.now();
 if(!propVisual||R.dist(propVisual,dst)>450)propVisual={...dst,state:prop.state,at:now,from:dst};
 if(propVisual.state!==prop.state){propVisual={...propVisual,state:prop.state,at:now,from:{x:propVisual.x,y:propVisual.y,scale:propVisual.scale,rot:propVisual.rot}}}
 const u=R.clamp((now-propVisual.at)/240,0,1),k=u*u*(3-2*u);
 for(const key of ['x','y','scale','rot'])propVisual[key]=propVisual.from[key]+(dst[key]-propVisual.from[key])*k;
 return {...propVisual,carried}
}
function paintProp(g,v){if(!v.carried)shadow(g,v.x,v.y,27*v.scale,7*v.scale,.24);g.save();g.translate(v.x,v.y);g.rotate(v.rot);crop(g,images.props,[37,89,320,268],0,0,64*v.scale,54*v.scale);g.restore()}
const MAX_RENDER_PIXELS=5000000,MAX_RENDER_EDGE=4096;
function resize(){
 const rect=C.getBoundingClientRect();vw=rect.width;vh=rect.height;if(vw<=0||vh<=0)return;
 const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(MAX_RENDER_PIXELS/(vw*vh)),MAX_RENDER_EDGE/vw,MAX_RENDER_EDGE/vh);
 renderDpr=dpr;const w=Math.max(1,Math.floor(vw*dpr)),h=Math.max(1,Math.floor(vh*dpr));if(C.width!==w||C.height!==h){C.width=w;C.height=h}
 scale=Math.max(.56,vw/1250,Math.min(1.12,vw/1000,vh/570));ctx.setTransform(dpr,0,0,dpr,0,0);invalidateWorld()
}
function draw(){
 if(!ready)return;const g=ctx,dpr=renderDpr;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#b0b996';g.fillRect(0,0,vw,vh);
 const tw=vw/scale,th=vh/scale,tx=R.clamp(player.x-tw*.5,0,Math.max(0,W-tw)),streetLook=R.clamp((player.x-1610)/240,0,1),parkLook=1-streetLook,ty=R.clamp(player.y-th*(.54+.26*streetLook+.13*parkLook+.12*R.clamp((player.x-2770)/240,0,1)-.10*R.clamp((player.x-3990)/240,0,1)),0,Math.max(0,H-th));cam.x+=(tx-cam.x)*(reduced?1:.13);cam.y+=(ty-cam.y)*(reduced?1:.13);cam.x=R.clamp(cam.x,0,Math.max(0,W-tw));cam.y=R.clamp(cam.y,0,Math.max(0,H-th));
 g.save();g.scale(scale,scale);g.translate(-cam.x,-cam.y);const sw=Math.min(tw,W-cam.x),sh=Math.min(th,H-cam.y);g.drawImage(scene,cam.x,cam.y,sw,sh,cam.x,cam.y,sw,sh);
 const visible=(x,y,r=150)=>x+r>=cam.x&&x-r<=cam.x+tw&&y+r>=cam.y&&y-r<=cam.y+th;
 if(visible(490,235,290))drawPond(g);if(typeof P1Scenes!=='undefined')P1Scenes.ground(g,visible);
 if(visible(R.homeAnchor.x,R.homeAnchor.y,60))drawHomePad(g);
 const p=autoPose(),list=[],pv=visuallyPlaceProp(p),seatPose=m01Visual();if(typeof P1Scenes!=='undefined')P1Scenes.add(g,list,visible);TheatreScenes.add(g,list,visible);WorkshopScenes.add(g,list,visible);
 // Separate props are sorted by ground contact, not by painted top edge.
 for(const o of worldObjects)if(visible(o.x,o.y,o.w*1.6))list.push({y:o.y,id:o.id,draw:()=>{if(o.id==='garden-m01-bench')drawM01Bench(g,seatPose);else if(typeof P1Scenes==='undefined'||!P1Scenes.prop(g,o))parkSprite(g,o)}});
 if(visible(800,459))list.push({y:459,id:'rabbit',draw:()=>rabbit(g)});
 const leaf=visible(1280,705,300)?leafWorldPose():null;
 if(leaf){
  list.push({y:706,id:'garden-leaves',draw:()=>drawLeaves(g,{pose:leaf})});
  if(leaf.special&&!leaf.special.contact){
   const f=leaf.special;let depth=Math.max(707,f.y+4);
   // A moving mascot can occlude a falling leaf, never the reverse.
   for(const a of [p,bear])if(Math.abs(a.x-f.x)<78&&f.y>=a.y-139&&f.y<=a.y+4)depth=Math.min(depth,a.y-1);
   list.push({y:depth,id:'leaf-flight',draw:()=>drawLeafPose(g,f,true)});
  }
 }
 if(visible(1185,305,220)){const pose=foxWorldPose();list.push({y:pose.y,id:'fox',draw:()=>fox(g,pose)},{y:R.gardenBridge.frontY,id:'garden-bridge-front',draw:()=>bridgeFront(g)})}
 if(visible(2260,493,150))list.push({y:495,id:'bayun',draw:()=>bayun(g)});
 if(visible(1875,754,70))list.push({y:754,id:'planter-west',draw:()=>streetPlanter(g,1875,754,85)});
 if(visible(2519,754,70))list.push({y:754,id:'planter-east',draw:()=>streetPlanter(g,2519,754,92)});
 if(!pv.carried)list.push({y:pv.y-1,id:'stool',draw:()=>paintProp(g,pv)});
 if(visible(bear.x,bear.y))list.push({y:bear.y,id:'bear',draw:()=>seatPose?drawM01Bear(g,seatPose,bear.dir,reduced,active('M01')):drawMascot(g,'bear',bear,136)});
 // actual single prop: carried uses the back socket of the walking rig.
 list.push({y:p.y,id:'raccoon',draw:()=>{drawMascot(g,'raccoon',p,113,{push:p.push,stool:pv,travel:Math.abs(pv.x-(prop.origin?.x??pv.x)),sit:prop.state==='repair'});if(pv.carried)paintProp(g,pv);if(prop.state==='autonomy'&&prop.phase==='Линейка'){PaintedArt.box(g,'ruler',p.x+p.dir*16,p.y-52,39,8)}if(leaf?.special?.contact)drawLeafPose(g,leaf.special,true)}});
 list.sort((a,b)=>a.y-b.y||a.id.localeCompare(b.id)).forEach(o=>o.draw());
 if(searchMark&&active(searchMark)&&mode==='world'&&!repair){
  const a=R.anchors[searchMark];if(a&&visible(a.tx,a.ty,100)){
   const r=reduced?30:30+5*Math.sin(clock*2.7);g.save();g.lineWidth=5;g.strokeStyle='#fff9e9';g.beginPath();g.ellipse(a.tx,a.ty,r,20,0,0,Math.PI*2);g.stroke();g.lineWidth=2.4;g.strokeStyle='#463321';g.setLineDash([6,4]);g.stroke();g.setLineDash([]);g.fillStyle='#fff9e9';g.strokeStyle='#463321';g.lineWidth=2;g.beginPath();g.arc(a.tx,a.ty-37,12,0,Math.PI*2);g.fill();g.stroke();g.font='bold 17px Georgia';g.textAlign='center';g.fillStyle='#463321';g.fillText('?',a.tx,a.ty-31);g.restore()
  }
 }
 if(repair&&!reduced){const a=R.anchors[repair.id],f=fraction(repair.id);g.strokeStyle='rgba(255,241,185,'+(1-f)*.8+')';g.lineWidth=2;g.beginPath();g.ellipse(a.tx,a.ty,20+35*f,10+12*f,0,0,6.28);g.stroke()}
 g.restore();
}
// One outstanding world callback. Dialogs/title keep one explicitly
// invalidated background frame; their isolated previews own their finite
// animation. Hidden tabs have no scheduled world paint or simulation.
function requestWorldFrame(){if(ready&&!document.hidden&&frameRequest===null)frameRequest=requestAnimationFrame(tick)}
function invalidateWorld(){worldDirty=true;requestWorldFrame()}
function pushFrame(raw){if(frameTimes.length<2400){frameTimes.push(raw);frameCursor=0}else{frameTimes[frameCursor]=raw;frameCursor=(frameCursor+1)%2400}}
function frameIntervals(){return frameTimes.length<2400||!frameCursor?frameTimes.slice():frameTimes.slice(frameCursor).concat(frameTimes.slice(0,frameCursor))}
function tick(now){
 frameRequest=null;if(document.hidden||!ready){lastFrame=0;return}
 if(mode==='world'){
  const raw=lastFrame?now-lastFrame:16;if(lastFrame)pushFrame(raw);lastFrame=now;
  update(Math.min(raw/1000,.1));worldDirty=false;draw();frames++;requestWorldFrame()
 }else{
  lastFrame=0;if(worldDirty){worldDirty=false;draw();frames++}
 }
}
function screenPoint(e){const a=C.getBoundingClientRect();return {x:(e.clientX-a.left)/scale+cam.x,y:(e.clientY-a.top)/scale+cam.y}}
C.addEventListener('pointerdown',e=>{if(mode!=='world')return;C.focus({preventScroll:true});const p=screenPoint(e);if(!R.free(p.x,p.y))return;plannedSelection=null;pathTarget=R.route(player,p);R.cancelAutonomy(prop)});
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{lastFrame=0;keys.clear();touch={x:0,y:0,run:false};if(document.hidden){if(frameRequest!==null)cancelAnimationFrame(frameRequest);frameRequest=null;TheatreScenes.stopCue();if(prop.state==='autonomy')R.cancelAutonomy(prop);worldDirty=true}else invalidateWorld()});
const worldAPI={load:async()=>{await loadArt();resize();ready=true;invalidateWorld()},player,bear,get prop(){return prop},setP03Fixture:v=>{if(p03Fixture!==!!v){p03Fixture=!!v;invalidateWorld()}},get clock(){return clock},get mode(){return mode},get reduced(){return reduced},set reduced(v){setReduced(v)},setDocs,active,target,nearest,navigate,navigateDistrict,navigateHome:()=>navigatePoint(R.homeAnchor),setHomeOffset:v=>{const next=v===.02?.02:0;if(homeOffset!==next){homeOffset=next;invalidateWorld()}},get homeOffset(){return homeOffset},get walking(){return player.moving||pathTarget.length>0||keys.size>0||!!(touch.x||touch.y)},snapFor,enterRepair,exitRepair,setMode,poseAtStart,transition,keys,setTouch:(x,y,run=false)=>touch={x,y,run},get touch(){return {...touch}},cycle:cycleTarget,resetSelection,setHint:id=>{if(searchMark!==id){searchMark=id;invalidateWorld()}},get hint(){return searchMark},navigateGuide,stats:()=>({frames,intervals:frameIntervals(),entities:5,propCount:1,scheduled:frameRequest!==null,bitmapGround,backingPixels:C.width*C.height,gaitFrames:Object.values(gait).reduce((n,a)=>n+a.length,0),rabbitFrames:rabbitArt.reduce((n,a)=>n+a.frames.size+1,0),seatFrames:seatBenchFrames.length,orchestraFrames:OrchestraRig.rigs.reduce((n,r)=>n+r.frames.length,0)}),get repair(){return repair},m01Ready,m01Visual,rabbitWorldPose,leafWorldPose,clearRepair};
