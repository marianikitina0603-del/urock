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
// Load a bounded number of images at startup; recover from transient network
// and cache failures without changing any saved assignment or visual asset.
const ART_LOAD_CONCURRENCY=6,ART_LOAD_TIMEOUT=20000,ART_LOAD_ATTEMPTS=3;
// Byte-identical backup: this particular asset blocked launch on the live site.
const MATRYOSHKA_FALLBACK='data:image/webp;base64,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';
function imageAttempt(src){
 return new Promise((ok,no)=>{
  const i=new Image();let done=false,timer;
  const finish=(error)=>{if(done)return;done=true;clearTimeout(timer);i.onload=i.onerror=null;if(error){i.removeAttribute('src');no(error)}else ok(i)};
  i.onload=()=>finish(i.naturalWidth&&i.naturalHeight?null:Error('Пустое изображение'));
  i.onerror=()=>finish(Error('Ошибка загрузки изображения'));
  timer=setTimeout(()=>finish(Error('Истекло время загрузки изображения')),ART_LOAD_TIMEOUT);
  i.src=src
 })
}
async function loadImage(name){
 if(images[name]?.naturalWidth&&images[name]?.naturalHeight)return images[name];
 const embedded=typeof ASSET_DATA!=='undefined',base=embedded?ASSET_DATA[name]:'assets/'+name+'.webp';
 if(!base)throw Error('Не загружен '+name+' (нет в автономной сборке).');
 const attempts=embedded?1:ART_LOAD_ATTEMPTS;
 for(let attempt=0;attempt<attempts;attempt++){
  if(attempt)await new Promise(ok=>setTimeout(ok,350*attempt));
  const src=attempt?base+'?retry='+Date.now()+'-'+attempt:base;
  try{const img=await imageAttempt(src);images[name]=img;return img}catch(e){/* retry below, then use an exact fallback if available */}
 }
 if(!embedded&&name==='workshop-matryoshka'){
  try{const img=await imageAttempt(MATRYOSHKA_FALLBACK);images[name]=img;return img}catch{/* keep the explicit startup error */}
 }
 throw Error('Не загружен '+name+(embedded?' (автономная сборка).':' (после '+attempts+' попыток).'))
}
async function loadImages(names){
 let cursor=0,failure=null;
 async function worker(){while(!failure&&cursor<names.length){const name=names[cursor++];try{await loadImage(name)}catch(e){if(!failure)failure=e}}}
 await Promise.all(Array.from({length:Math.min(ART_LOAD_CONCURRENCY,names.length)},worker));
 if(failure)throw failure
}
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
async function loadArt(){await loadImages(['bear','bear-seat','fox','rabbit','rabbit-jump','rabbit-clap','push','props','raccoon','raccoon-idle','bayun-idle','bayun-happy','street-houses','park-terrain','park-pond','park-carousel','park-wheel','park-tree','park-bench','park-flowers','park-duck','garden-bridge','garden-stream','garden-rotunda','garden-maple','garden-bench','garden-lantern','theatre-facade','theatre-stage','theatre-clock','theatre-poster','theatre-hedgehog','theatre-mouse','theatre-squirrel','giraffe-idle','giraffe-happy','giraffe-photo','workshop-awning','workshop-lady','workshop-horse','workshop-turkey','workshop-matryoshka','workshop-table','workshop-shelf','workshop-easel','workshop-palette','workshop-jars','tigress-idle','tigress-happy','painted-parkstreet','painted-streettheatre','painted-theatrecraft','painted-extra','painted-ground']);prepareGaits();prepareSeatArt();prepareRabbitArt();OrchestraRig.prepare();BayunRig.prepare();OrnamentArt.prepare();terrainBackdrop();parkBackdrop();gardenBackdrop();streetBackdrop();TheatreScenes.backdrop(G);WorkshopScenes.backdrop(G);await freezeGround()}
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
