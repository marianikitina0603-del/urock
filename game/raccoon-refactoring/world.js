/* Canvas2D world, one frame loop. Painted UROCK assets with cached gait frames. */
const R=Refactor, C=document.querySelector('#world'), ctx=C.getContext('2d',{alpha:false});
const W=R.world.w,H=R.world.h, images={}, gait={}, scene=document.createElement('canvas');
scene.width=W;scene.height=H;
const G=scene.getContext('2d');let seed=4721;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
function ellipse(g,x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
function line(g,points,color,width=2){g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
function rounded(g,x,y,w,h,r,fill,stroke){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.stroke()}}
function shadow(g,x,y,w=30,h=8,a=.24){ellipse(g,x,y,w,h,'rgba(49,43,39,'+a+')')}
function tree(g,x,y,s=1,autumn=false){
 g.save();g.translate(x,y);g.scale(s,s);shadow(g,16,-2,67,13,.13);
 const trunk=g.createLinearGradient(-14,0,18,0);trunk.addColorStop(0,'#654936');trunk.addColorStop(.5,'#b19167');trunk.addColorStop(1,'#75533c');rounded(g,-13,-96,25,98,8,trunk);
 line(g,[[0,-42],[-24,-93]],'#886649',6);line(g,[[0,-47],[29,-111]],'#886649',7);
 const colors=autumn?['#8d905e','#b7a365','#d1b571','#a2a46a']:['#68866b','#7b9978','#91a983','#a7b98c'];
 for(let i=0;i<32;i++){const ang=rand()*6.28,rad=Math.sqrt(rand())*55;ellipse(g,Math.cos(ang)*rad, -107+Math.sin(ang)*rad*.69,19+rand()*18,17+rand()*17,colors[i%4])}
 for(let i=0;i<52;i++){const a=rand()*6.28,r=rand()*56;ellipse(g,Math.cos(a)*r,-112+Math.sin(a)*r*.72,3+rand()*4,2+rand()*3,'rgba(239,227,175,.22)')}
 g.restore()
}
function bench(g,x,y){g.save();g.translate(x,y);shadow(g,0,3,72,10,.23);for(let dx of [-50,48]){line(g,[[dx,-22],[dx-7,0]],'#503d33',8);line(g,[[dx,-54],[dx,0]],'#503d33',7)}
 for(let i=0;i<3;i++)rounded(g,-65,-63+i*13,130,11,3,i%2?'#a4835d':'#bb976d','#7c634b');
 rounded(g,-68,-26,136,18,5,'#b99568','#72533b');line(g,[[-68,-24],[66,-24]],'#e3bd89',2);g.restore()}
function path(g,points,width){line(g,points,'#a4a17c',width+7);line(g,points,'#d7c6a4',width);line(g,points,'#e3d3b3',width-18)}
function garden(){
 const g=G,grad=g.createLinearGradient(0,0,1700,H);
 grad.addColorStop(0,'#abc3a2');grad.addColorStop(.55,'#95ad86');grad.addColorStop(1,'#b4b990');
 g.fillStyle=grad;g.fillRect(0,0,1700,H);
 path(g,[[55,500],[280,458],[520,450],[785,502],[982,470],[1210,440],[1650,490],[1715,490]],115);
}
// Watercolor ground and pond art share the original geometry. Paths are
// painted with the gravel material, not flattened into a perspective photo.
function parkBackdrop(){
 const pw=970, layer=canvas(pw,H),g=layer.getContext('2d'),im=images['park-terrain'],hw=im.width/2;
 g.drawImage(im,0,0,hw,im.height,0,0,pw,H);
 g.fillStyle='rgba(216,218,180,.13)';g.fillRect(0,0,pw,H);
 const gravel=canvas(420,420),pg=gravel.getContext('2d');
 pg.drawImage(im,hw,0,hw,im.height,0,0,420,420);
 const material=g.createPattern(gravel,'repeat');
 // Paint the union of paths in successive passes so their borders vanish
 // at junctions instead of tracing old outlines through the intersections.
 const trails=[
  [[[55,500],[280,458],[520,450],[785,502],[982,470]],115],
  [[[340,807],[345,630],[370,465],[270,397],[115,276]],69],
  [[[129,350],[147,403],[212,470]],64],
  [[[845,350],[837,410],[785,502]],62],
  [[[300,625],[197,640],[162,661]],57],
  [[[575,468],[599,579],[682,650]],57]
 ];
 for(const [pts,w] of trails)line(g,pts,'rgba(91,106,65,.19)',w+9);
 for(const [pts,w] of trails)line(g,pts,'#c9b68a',w+2);
 for(const [pts,w] of trails)line(g,pts,material,w);
 // The pond outline is aligned to the stable model, with the rim outside
 // the water clipping ellipse so the duck can never drift onto the shore.
 g.drawImage(images['park-pond'],210,89,560,293);
 // Walking orientations are labelled on the same accessible HUD and map.
 const signX=132,signY=589;
 line(g,[[signX,signY],[signX,signY-43]],'#806146',6);
 rounded(g,signX-84,signY-61,168,26,6,'#eee0bc','#886745');
 g.font='600 13px Georgia';g.fillStyle='#4b3b2d';g.textAlign='center';g.fillText('Парк имени Кирова',signX,signY-43);
 // Fade the last few metres into the existing Alexandrovsky garden.
 const blend=g.createLinearGradient(885,0,pw,0);
 blend.addColorStop(0,'rgba(0,0,0,1)');blend.addColorStop(1,'rgba(0,0,0,0)');
 g.globalCompositeOperation='destination-in';g.fillStyle=blend;g.fillRect(0,0,pw,H);
 G.drawImage(layer,0,0);
}
// Painted Alexandrovsky garden: ground and water are cached once; all
// tall objects, fox and the bridge's front edge share a contact-depth list.
function gardenBackdrop(){
 const left=885,right=1700,pw=right-left,layer=canvas(pw,H),g=layer.getContext('2d'),
  im=images['park-terrain'],hw=im.width/2;
 g.drawImage(im,0,0,hw,im.height,0,0,pw,H);
 g.fillStyle='rgba(233,214,166,.14)';g.fillRect(0,0,pw,H);
 const gravel=canvas(420,420);gravel.getContext('2d').drawImage(im,hw,0,hw,im.height,0,0,420,420);
 const material=g.createPattern(gravel,'repeat');
 g.save();g.translate(-left,0);
 const trails=[
  [[[880,484],[982,470],[1210,440],[1650,490],[1720,490]],115],
  [[[1040,480],[1037,370],[1045,305]],72],
  [[[1340,305],[1340,380],[1415,450]],64],
  [[[1165,450],[1160,590],[1150,705],[1115,810]],84],
  [[[1160,660],[1225,700],[1380,720]],65],
  [[[1630,480],[1630,350],[1580,315]],75],
  [[[1400,540],[1450,650],[1500,710],[1620,770]],66]
 ];
 for(const [pts,w] of trails)line(g,pts,'rgba(91,106,65,.19)',w+9);
 for(const [pts,w] of trails)line(g,pts,'#c9b68a',w+2);
 for(const [pts,w] of trails)line(g,pts,material,w);
 const {stream,rect}=R.gardenBridge;
 g.drawImage(images['garden-stream'],stream.x,stream.y,stream.w,stream.h);
 shadow(g,rect.x+rect.w/2,rect.y+rect.h-3,rect.w*.46,9,.16);
 g.drawImage(images['garden-bridge'],rect.x,rect.y,rect.w,rect.h);
 function sign(x,y,t){
  line(g,[[x,y],[x,y-48]],'#795b43',6);rounded(g,x-87,y-66,174,26,6,'#eee0bc','#886745');
  g.font='600 13px Georgia';g.fillStyle='#4b3b2d';g.textAlign='center';g.fillText(t,x,y-48);
 }
 sign(1062,585,'Александровский сад');sign(1585,585,'Спасская улица →');
 g.restore();
 const blend=g.createLinearGradient(0,0,86,0);blend.addColorStop(0,'rgba(0,0,0,0)');blend.addColorStop(1,'rgba(0,0,0,1)');
 g.globalCompositeOperation='destination-in';g.fillStyle=blend;g.fillRect(0,0,pw,H);G.drawImage(layer,left,0);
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
 const g=G,left=1700,right=2880;
 const base=g.createLinearGradient(left,0,right,H);base.addColorStop(0,'#a8b597');base.addColorStop(.43,'#dccbb1');base.addColorStop(1,'#c7b9a2');
 g.fillStyle=base;g.fillRect(left,0,right-left,H);
 g.fillStyle='#cec0a3';g.fillRect(left,338,right-left,H-338);
 // Hand-set paving, an uninterrupted wide pedestrian lane, not a road for cars.
 const tiles=['#d8cbb1','#d0bea5','#c6b59e','#e0d1b6','#cdbfa9','#d4c7af'];
 for(let row=0;row<24;row++){let y=346+row*23;for(let x=left-22+(row%2)*24;x<right;x+=48){
  g.save();g.beginPath();g.rect(left,338,right-left,H-338);g.clip();
  rounded(g,x+1,y+1,46,21,3,tiles[Math.floor(rand()*tiles.length)],'#b9ab94');g.restore();
 }}
 // Lighter stone apron under the storefronts; entrance from the garden.
 g.fillStyle='#e2d2b7';g.fillRect(left,348,right-left,46);line(g,[[left,394],[right,394]],'#a9957b',3);
 for(let x=left+12;x<right;x+=40)line(g,[[x,354],[x,390]],'#c5b49b',1.2);
 const edge=g.createLinearGradient(1650,0,1740,0);edge.addColorStop(0,'rgba(226,211,179,0)');edge.addColorStop(1,'rgba(226,211,179,1)');
 g.fillStyle=edge;g.fillRect(1650,446,90,90);
 // The three façades are a single optimized transparent artwork.
 shadow(g,2165,360,439,20,.14);
 g.drawImage(images['street-houses'],1730,68,870,290);
 // Quiet planted turn at the far end of the lane, with a matching collision footprint.
 rounded(g,2630,125,170,243,28,'#a4b18b','#8e9b77');rounded(g,2640,137,150,221,24,'#96ac83');
 tree(g,2690,280,1.05);tree(g,2760,320,.82,true);
 const shopSign=(x,y,label,w)=>{rounded(g,x-w/2,y-13,w,26,4,'#e8d8ae','#805e46');g.fillStyle='#503e30';g.font='600 15px Georgia';g.textAlign='center';g.fillText(label,x,y+5)};
 // S01 plaques are drawn as separate moving props by the P1 registry.
 function lantern(x,y){
  shadow(g,x,y,16,5,.18);line(g,[[x,y],[x,y-87]],'#5a4739',5);line(g,[[x,y-87],[x+15,y-97]],'#5a4739',3);
  rounded(g,x+5,y-120,22,32,4,'#e8c77d','#78583c');line(g,[[x+3,y-121],[x+16,y-131],[x+29,y-121]],'#6c503d',4);
  line(g,[[x+16,y-116],[x+16,y-92]],'#a37d4f',1.5);
 }
 lantern(1748,407);lantern(2595,407);
 // Edge planters are solid objects in the same model used by both characters.
 // Here the foreground planters are drawn by depth-sort, rather than into the background.
 for(let i=0;i<7000;i++){let x=left+rand()*(right-left),y=400+rand()*(H-400);ellipse(g,x,y,.6+rand(),.5+rand()*.65,i%2?'rgba(75,61,44,.04)':'rgba(255,244,204,.09)')}
}
function streetPlanter(g,x,y,w){
 shadow(g,x,y+2,w/2+6,10,.18);rounded(g,x-w/2,y-30,w,32,5,'#aa7f59','#856144');rounded(g,x-w/2-3,y-36,w+6,11,4,'#775f44','#6c533c');
 for(let i=0;i<14;i++){const dx=x-w/2+7+(i*31%Math.floor(w-13)),dy=y-36-(i*7%12);ellipse(g,dx,dy,8,7,['#81956f','#a6aa79','#668460'][i%3]);if(i%3===0)ellipse(g,dx,dy-5,4,4,i%2?'#e4d7b1':'#c37a6b')}
}
function bayunCoin(g,x,y,r,roundness){
 const rad=.9+r*R.clamp(roundness,0,1);shadow(g,x+1,y+5,r,3,.18);
 rounded(g,x-r,y-r,2*r,2*r,rad,'#dbad54','#936337');
 rounded(g,x-r+3,y-r+3,2*r-6,2*r-6,Math.max(1,rad-2),'#f4d184','#b7873b');
 line(g,[[x,y-r+5],[x,y+r-5]],'#b5853a',1.5);
}
function bayun(g,o={}){
 const fix=o.fix??fraction('S07',2.6),isRepair=o.repair??(repair?.id==='S07'),bad=o.bad??active('S07'),less=o.less??reduced,time=o.time??clock,t=less?2:time%5;
 const x=2208,y=493,h=122,joy=isRepair&&fix>.68&&fix<1;
 shadow(g,x,y,35,7,.20);g.save();g.translate(x,y);
 const breathe=less||joy?0:Math.sin(time*2.2)*.7;
 g.drawImage(images[joy?'bayun-happy':'bayun-idle'],-h*.5,-h+breathe,h,h-breathe);g.restore();
 // Walnut counter, where the coin moves along the top; the bank has a round mouth.
 shadow(g,2302,495,59,9,.19);
 for(let dx of [-46,46])line(g,[[2302+dx,451],[2302+dx,494]],'#765237',6);
 rounded(g,2245,445,114,15,4,'#b98d5c','#77573b');line(g,[[2251,447],[2353,447]],'#ecc998',2);
 rounded(g,2310,402,39,41,12,'#b76a50','#82503c');
 ellipse(g,2329,405,18,8,'#dca37a');ellipse(g,2329,405,10,5,'#654838');
 ellipse(g,2329,405,7,3.8,'#3f3028');line(g,[[2316,441],[2343,441]],'#874d38',2);
 // Fixed state keeps a small stack of round coins. No animation depends on answers except the repair.
 if(!bad&&!isRepair){bayunCoin(g,2268,433,8,1);bayunCoin(g,2286,434,8,1);return}
 let coinX,coinY,roundness=0,coinR=10,alpha=1;
 if(isRepair){
  const k=R.clamp(fix/.57,0,1),e=k*k*(3-2*k);
  roundness=e;coinX=2270+(2329-2270)*e;coinY=433+(405-433)*e;
  if(fix>.57){let drop=R.clamp((fix-.57)/.18,0,1);coinY=405+23*drop;coinR=10*(1-.48*drop);alpha=1-drop}
  if(less){coinX=2288;coinY=433;roundness=1;alpha=1;coinR=9}
 }else{
  const k=less?.83:t<1.6?t/1.6:t<3.25?1:Math.max(0,1-(t-3.25)/1.4);
  coinX=2269+(2321-2269)*k;coinY=433+(410-433)*k;
  if(!less&&t>1.6&&t<3.25)coinX+=Math.sin(t*21)*1.5;
 }
 if(alpha>.01){g.save();g.globalAlpha=alpha;bayunCoin(g,coinX,coinY,coinR,roundness);g.restore()}
 if(isRepair&&fix>.75)bayunCoin(g,2268,433,8,1);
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
 const rig={stride:156,hip:386,sole:500,center:319,
 body:'M0 0 H512 V436 Q420 433 402 441 Q370 446 337 434 Q306 439 275 435 L266 379 Q249 392 212 407 L212 512 H0 Z',
 far:{x:366,sole:496,path:'M326 388 Q372 378 409 396 L407 438 Q416 451 413 482 Q402 501 363 497 L329 491 Q321 479 328 459 L320 435 Z'},
 near:{x:285,sole:501,path:'M243 385 Q299 373 337 394 L329 432 Q314 449 315 461 Q327 480 315 495 Q288 507 254 499 Q232 490 237 468 L230 438 Z'}};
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
async function loadArt(){await Promise.all(['bear','fox','rabbit','rabbit-jump','push','props','raccoon','raccoon-idle','bayun-idle','bayun-happy','street-houses','park-terrain','park-pond','park-carousel','park-wheel','park-tree','park-bench','park-flowers','park-duck','garden-bridge','garden-stream','garden-rotunda','garden-maple','garden-bench','garden-lantern','theatre-facade','theatre-stage','theatre-clock','theatre-poster','theatre-hedgehog','theatre-mouse','theatre-squirrel','giraffe-idle','giraffe-happy','giraffe-photo','workshop-awning','workshop-lady','workshop-horse','workshop-turkey','workshop-matryoshka','workshop-table','workshop-shelf','workshop-easel','workshop-palette','workshop-jars','tigress-idle','tigress-happy'].map(loadImage));prepareGaits();garden();parkBackdrop();gardenBackdrop();streetBackdrop();TheatreScenes.backdrop(G);WorkshopScenes.backdrop(G)}
const player={x:330,y:470,dir:1,dist:0,moving:false},bear={x:253,y:495,dir:1,dist:0,moving:false,state:'follow'};
const bearFollow=BearCompanion.state();
let p03Fixture=false;let prop=R.newStool(),cam={x:0,y:0},clock=0,mode='idle',pathTarget=[],repair=null,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,activeDocs=[],paused=true,ready=false,taskOpen=false,selectedId=null,selectionRoster='',searchMark=null,sceneStatus='',lastFrame=0,frameTimes=[],frames=0;
const keys=new Set();let touch={x:0,y:0,run:false},mouseTarget=null;
function setDocs(docs){activeDocs=docs}
function docFor(id){return activeDocs.find(d=>d.bugId===id)}
function active(id){const d=docFor(id);return !!d&&!d.fixed}
function transition(id){repair={id,start:clock};TheatreScenes.begin(id,clock);if(id==='T02')TheatreScenes.playCue()}
function fraction(id,duration=2.6){if(reduced)return active(id)?0:1;return repair?.id===id?R.clamp((clock-repair.start)/duration,0,1):active(id)?0:1}
function setMode(m){if(mode==='world'&&m!=='world')BearCompanion.reset(bearFollow);mode=m;taskOpen=m==='task';if(m!=='world'){TheatreScenes.stopCue();keys.clear();touch={x:0,y:0,run:false};pathTarget=[];if(prop.state==='autonomy')R.cancelAutonomy(prop)}}
function nearest(){
 const list=Object.keys(R.anchors).map(id=>Nav.targetEntry(id,R.anchors[id],player,R,active(id)?0:2,'bug',{active:active(id),fixed:!!docFor(id)?.fixed})).filter(o=>o.d<87&&(o.active||o.fixed)&&R.segment(player,o.a));
 const district=R.districtAt(player.x).id,guide=Nav.guides[district],a=R.anchors[guide.anchor];
 if(R.dist(player,a)<87&&R.segment(player,a))list.push(Nav.targetEntry(guide.id,a,player,R,1,'guide',{name:guide.name,district}));
 if(bear.state==='follow'&&R.dist(player,bear)<110&&R.segment(player,bear))list.push(Nav.targetEntry('bear-dialog',bear,player,R,3,'bear',{name:'Медведь'}));
 return list.sort(Nav.compareTargets)
}
function target(){
 const list=nearest(),roster=list.map(o=>o.id).sort().join('|');if(roster!==selectionRoster){const previous=new Set(selectionRoster.split('|')),chosen=list.find(o=>o.id===selectedId);if(!chosen||list.some(o=>!previous.has(o.id)&&o.priority<chosen.priority))selectedId=null;selectionRoster=roster}
 return list.find(o=>o.id===selectedId)||list[0]
}
function cycleTarget(wrap=true){const current=target(),list=nearest();if(list.length<2)return false;const i=list.findIndex(o=>o.id===current?.id);if(!wrap&&i===list.length-1){selectedId=null;return false}selectedId=list[(i+1)%list.length].id;return true}
function resetSelection(){selectedId=null;selectionRoster=''}
function snapFor(id){let a=R.anchors[id];if(!a||!R.free(a.x,a.y))return false;player.x=a.x;player.y=a.y;pathTarget=[];BearCompanion.reset(bearFollow);resetSelection();if(id==='M01'&&active(id)){bear.state='stuck';bear.x=1490;bear.y=402;bear.moving=false}R.cancelAutonomy(prop);return true}
function navigatePoint(a){if(!a||!R.free(a.x,a.y))return false;pathTarget=R.route(player,a);if(!pathTarget.length&&R.dist(player,a)>6)return false;R.cancelAutonomy(prop);return true}
function navigate(id){return navigatePoint(R.anchors[id])}
function navigateDistrict(id){return navigatePoint(R.districts.find(d=>d.id===id)?.walk)}
function poseAtStart(p,savedStool){TheatreScenes.stopCue();TheatreScenes.resetPhases();repair=null;propVisual=null;const restored=R.safePosition(p);player.x=restored.x;player.y=restored.y;{const spot=[[-86,24],[86,24],[0,86],[0,-86],[-64,-64],[64,-64],[-64,64],[64,64]].map(([x,y])=>({x:player.x+x,y:player.y+y})).find(p=>R.free(p.x,p.y,20)&&R.segment(player,p,17))||[[-86,24],[86,24],[0,86],[0,-86]].map(([x,y])=>({x:player.x+x,y:player.y+y})).find(p=>R.free(p.x,p.y,20))||R.safePosition(player);bear.x=spot.x;bear.y=spot.y}bear.state='follow';BearCompanion.reset(bearFollow);bear.moving=false;prop=R.newStool();if(savedStool?.state==='ground'&&R.free(savedStool.x,savedStool.y,28)&&R.dist(player,savedStool)<90){Object.assign(prop,{state:'ground',x:savedStool.x,y:savedStool.y,idle:2,side:savedStool.x>=player.x?1:-1})}pathTarget=[];resetSelection();searchMark=null;cam={x:player.x,y:player.y}}
function enterRepair(id){const a=R.anchors[id];if(!a||R.dist(player,a)>=87||!R.segment(player,a))return false;if(id==='M01'&&active(id)&&bear.state!=='stuck'){bear.state='stuck';bear.x=1490;bear.y=402;bear.moving=false}if(!a||!R.free(a.x,a.y))return false;R.cancelAutonomy(prop,'repair');player.x=a.x;player.y=a.y;player.dir=a.tx>=a.x?1:-1;prop.x=player.x;prop.y=player.y+1;prop.state='repair';prop.elapsed=0;setMode('task');return true}
function exitRepair(){R.cancelAutonomy(prop);setMode('world')}
function moveEntity(e,dx,dy){const old={x:e.x,y:e.y};Object.assign(e,R.move(e,dx,dy));const d=R.dist(e,old);e.moving=d>.16;e.dist+=d;if(Math.abs(dx)>.35)e.dir=dx>0?1:-1}
function update(dt){
 if(mode!=='world'||document.hidden)return;
 clock+=dt;let x=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0)+touch.x,y=(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0)+touch.y;
 if(x||y)pathTarget=[];else if(pathTarget.length){const a=pathTarget[0];x=a.x-player.x;y=a.y-player.y;if(Math.hypot(x,y)<7){pathTarget.shift();x=y=0}}
 let len=Math.hypot(x,y),speed=keys.has('Shift')||touch.run||Math.hypot(touch.x,touch.y)>.9?235:145;const moving=len>.02;
 if(moving){R.cancelAutonomy(prop);moveEntity(player,x/len*speed*dt,y/len*speed*dt)}else player.moving=false;
 R.stoolTick(prop,dt,player,moving,false,reduced);
 if(active('M01')&&R.districtAt(player.x).id==='A'&&player.x>1330&&R.dist(player,R.anchors.M01)<245&&bear.state!=='stuck'){
  bear.state='approachM01';const goal={x:1490,y:435};
  if(BearCompanion.approach(bearFollow,bear,goal,dt)){bear.state='stuck';bear.x=1490;bear.y=402;bear.moving=false;bear.seatAt=clock;BearCompanion.reset(bearFollow)}
 }
 else if(bear.state==='stuck'&&active('M01')&&(R.districtAt(player.x).id==='A'||bear.x>=cam.x-100&&bear.x<=cam.x+vw/scale+100)){bear.moving=false}
 else {
  if(bear.state==='stuck'&&!active('M01')&&repair?.id==='M01'&&clock-repair.start<2.8){bear.moving=false;return}
  if(bear.state==='stuck'){bear.x=1490;bear.y=435}
  if(bear.state!=='follow'){BearCompanion.reset(bearFollow);bear.state='follow'}
  BearCompanion.tick(bearFollow,bear,player,dt)
 }
 if(repair&&clock-repair.start>(WorkshopScenes.duration(repair.id)||TheatreScenes.duration(repair.id)||3))repair=null;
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
 const im=images['park-duck'],w=58,h=w*im.height/im.width;
 g.save();g.translate(x,y);g.scale(dir,mirror?-.55:.96);
 if(mirror)g.globalAlpha=.36;
 g.drawImage(im,-w/2,-h+3,w,h);g.restore();
}
function duckPosition(t){return 490+Math.sin(t*.75)*137}
function drawPond(g,o={}){
 const p=R.world.pond;g.save();g.beginPath();g.ellipse(p.x,p.y,p.rx-1,p.ry-1,0,0,Math.PI*2);g.clip();
 const layers=R.pondLayers(o.bad??active('P01'),o.swapped??p03Fixture);if(layers.textureSwapped){const m=layers.textureMask,grass=images['park-terrain'];g.save();g.beginPath();g.ellipse(m.x,m.y,m.rx,m.ry,0,0,Math.PI*2);g.clip();g.drawImage(grass,0,0,grass.width/2,grass.height,m.x-m.rx,m.y-m.ry,m.rx*2,m.ry*2);g.restore()}let f=o.fix??fraction('P01'),less=o.less??reduced,delay=(1-f),t=less?1.5:(o.time??clock),d=duckPosition(t),r=duckPosition(t-delay),dir=Math.cos(t*.75)>=0?1:-1;
 if(less&&(o.bad??active('P01'))){d=550;r=470;g.setLineDash([5,4]);line(g,[[d,271],[r,281]],'#394b47',2);g.setLineDash([])}
 for(let i=0;i<3;i++){g.strokeStyle='rgba(239,248,225,.48)';g.lineWidth=1.5;g.beginPath();g.ellipse(d-dir*(13+10*i),276,28+i*8,5+i,0,Math.PI*.2,Math.PI*1.8);g.stroke()}
 duck(g,r,274,dir,true);duck(g,d,267,dir);g.restore();
}
// Four painted poses of one rabbit. Feet share a ground socket; only during
// the ballistic flight phase do they leave it. Ears are independently layered
// to demonstrate P07, then rejoin the body after the repair.
const rabbitPoses=[
 {sole:646,cx:263,earX:275,earY:210,edge:'M0 235 L176 235 Q220 192 267 207 Q310 208 359 247 L543 247'},
 {sole:648,cx:280,earX:280,earY:290,edge:'M0 319 L160 319 Q216 276 269 290 Q317 289 374 333 L543 333'},
 {sole:614,cx:300,earX:280,earY:151,edge:'M0 181 L156 181 Q209 137 266 148 Q311 154 367 195 L543 195'},
 {sole:648,cx:287,earX:280,earY:212,edge:'M0 235 L167 235 Q219 197 273 208 Q318 214 373 259 L543 259'}
];
function rabbitMotion(t){
 const ease=v=>{v=R.clamp(v,0,1);return v*v*(3-2*v)};
 const u=R.clamp((t-1.28)/.77,0,1),height=4*29*u*(1-u);
 let pose=0,sx=1,sy=1,tilt=0,stage='stand';
 if(t>=.92&&t<1.10){let k=ease((t-.92)/.18);sx=1+.1*k;sy=1-.12*k;stage='prepare'}
 else if(t>=1.10&&t<1.28){let k=ease((t-1.10)/.18);pose=1;sx=1+.03*k;sy=1-.06*k;stage='crouch'}
 else if(t>=1.28&&t<2.05){pose=u<.53?2:3;sy=u<.23?.84+.16*ease(u/.23):1;tilt=.075*Math.sin(Math.PI*u);stage=u<.53?'takeoff':'flight'}
 else if(t>=2.05&&t<2.30){pose=1;let k=Math.sin(Math.PI*R.clamp((t-2.05)/.25,0,1));sx=1+.08*k;sy=1-.09*k;stage='land'}
 else if(t>=2.30&&t<2.58){let k=ease((t-2.30)/.28);sx=1+.1*(1-k);sy=.88+.12*k;stage='recover'}
 return {pose,sx,sy,tilt,height,stage};
}
function rabbit(g,o={}){
 const less=o.less??reduced,x=800,y=459,k=.196,t=less?0:(o.time??clock)%5;
 const m=rabbitMotion(t),q=rabbitPoses[m.pose],fix=o.fix??fraction('P07'),late=rabbitMotion(t-.33).height;
 // A deliberately wrong vertical delay; normal ears flex only slightly
 // around their roots, never float away from the head.
 const delay=(m.height-late)*(1-fix),angle=(1-fix)*.08*Math.sin(t*7)+fix*.035*Math.sin(t*7)*Math.sin(Math.PI*R.clamp((t-.9)/1.7,0,1));
 const im=images['rabbit-jump'],sw=im.width/4;
 const drawPose=()=>g.drawImage(im,m.pose*sw,0,sw,im.height,0,0,543,724);
 shadow(g,x,y,25-m.height*.28,7,.2);
 g.save();g.translate(x,y-m.height);g.rotate(m.tilt);g.scale(k*m.sx,k*m.sy);g.translate(-q.cx,-q.sole);
 // The ears overlap the forehead slightly at the seam.
 g.save();g.translate(q.earX,q.earY+(less&&(o.bad??active('P07'))?-68:delay/k));g.rotate(less?0:angle);g.translate(-q.earX,-q.earY);
 g.clip(new Path2D(q.edge+' L543 0 L0 0 Z'));drawPose();g.restore();
 g.save();g.clip(new Path2D(q.edge+' L543 724 L0 724 Z'));drawPose();g.restore();
 g.restore();
 if(less&&(o.bad??active('P07'))){g.setLineDash([4,3]);line(g,[[x-20,y-106],[x-20,y-85]],'#514439',2);g.setLineDash([])}
}
function drawLeaves(g,o={}){
 const f=o.fix??fraction('A01'),less=o.less??reduced,t=less?.7:(o.time??clock);
 for(let i=0;i<6;i++){let k=(t*.28+i/6)%1,dy=(1-f)*(1-k)+f*k,x=1230+i*19+Math.sin(k*6.28+i)*12,y=590+dy*106;g.save();g.translate(x,y);g.rotate(k*5);ellipse(g,0,0,7,3,i%2?'#ca864b':'#daa256');g.restore()}
 if(less&&(o.bad??active('A01')))line(g,[[1343,687],[1343,643],[1336,653],[1343,643],[1351,653]],'#5a4739',2);
}
function fox(g,pose,o={}){
 g.save();g.globalAlpha=pose.opacity;drawMascot(g,'fox',pose,82);g.restore();
 if((o.less??reduced)&&(o.bad??active('A07'))){g.setLineDash([5,3]);line(g,[[1080,249],[1298,249],[1080,244]],'#6b5144',2);g.setLineDash([])}
}
function benchBearY(y,fix,time,less){return y-28*(1-fix)-(less?0:Math.sin(time*3)*2*(1-fix))}
let homeOffset=0;
function previewClock(){let t=0,last=null;return now=>{if(last!==null&&!document.hidden)t+=Math.min(.1,(now-last)/1000);last=now;return t}}
function drawHomePad(g,offset=homeOffset){
 const a=R.homeAnchor,x=a.x,y=a.y,shift=offset*a.unitsPerMeter;
 g.save();rounded(g,x-43,y-15,86,30,10,'#c7ae8390','#92754e');g.setLineDash([3,3]);g.strokeStyle='#735538';g.beginPath();g.ellipse(x,y,24,9,0,0,6.28);g.stroke();g.setLineDash([]);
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
 if(reduced){propVisual={...dst,state:prop.state,at:0,from:dst};return {...dst,carried}}
 const now=performance.now();
 if(!propVisual||R.dist(propVisual,dst)>450)propVisual={...dst,state:prop.state,at:now,from:dst};
 if(propVisual.state!==prop.state){propVisual={...propVisual,state:prop.state,at:now,from:{x:propVisual.x,y:propVisual.y,scale:propVisual.scale,rot:propVisual.rot}}}
 const u=R.clamp((now-propVisual.at)/240,0,1),k=u*u*(3-2*u);
 for(const key of ['x','y','scale','rot'])propVisual[key]=propVisual.from[key]+(dst[key]-propVisual.from[key])*k;
 return {...propVisual,carried}
}
function paintProp(g,v){if(!v.carried)shadow(g,v.x,v.y,27*v.scale,7*v.scale,.24);g.save();g.translate(v.x,v.y);g.rotate(v.rot);crop(g,images.props,[37,89,320,268],0,0,64*v.scale,54*v.scale);g.restore()}
function resize(){const rect=C.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);renderDpr=dpr;C.width=Math.round(rect.width*dpr);C.height=Math.round(rect.height*dpr);vw=rect.width;vh=rect.height;scale=Math.max(.56,vw/1250,Math.min(1.12,vw/1000,vh/570));ctx.setTransform(dpr,0,0,dpr,0,0)}
function draw(){
 if(!ready)return;const g=ctx,dpr=renderDpr;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#b0b996';g.fillRect(0,0,vw,vh);
 const tw=vw/scale,th=vh/scale,tx=R.clamp(player.x-tw*.5,0,Math.max(0,W-tw)),streetLook=R.clamp((player.x-1610)/240,0,1),parkLook=1-streetLook,ty=R.clamp(player.y-th*(.54+.26*streetLook+.13*parkLook+.12*R.clamp((player.x-2770)/240,0,1)-.10*R.clamp((player.x-3990)/240,0,1)),0,Math.max(0,H-th));cam.x+=(tx-cam.x)*(reduced?1:.13);cam.y+=(ty-cam.y)*(reduced?1:.13);cam.x=R.clamp(cam.x,0,Math.max(0,W-tw));cam.y=R.clamp(cam.y,0,Math.max(0,H-th));
 g.save();g.scale(scale,scale);g.translate(-cam.x,-cam.y);const sw=Math.min(tw,W-cam.x),sh=Math.min(th,H-cam.y);g.drawImage(scene,cam.x,cam.y,sw,sh,cam.x,cam.y,sw,sh);
 const visible=(x,y,r=150)=>x+r>=cam.x&&x-r<=cam.x+tw&&y+r>=cam.y&&y-r<=cam.y+th;
 if(visible(490,235,290))drawPond(g);if(typeof P1Scenes!=='undefined')P1Scenes.ground(g,visible);
 if(visible(R.homeAnchor.x,R.homeAnchor.y,60))drawHomePad(g);
 const p=autoPose(),list=[],pv=visuallyPlaceProp(p);if(typeof P1Scenes!=='undefined')P1Scenes.add(g,list,visible);TheatreScenes.add(g,list,visible);WorkshopScenes.add(g,list,visible);
 // Separate props are sorted by ground contact, not by painted top edge.
 for(const o of [...R.parkObjects,...R.gardenObjects])if(visible(o.x,o.y,o.w*1.6))list.push({y:o.y,id:o.id,draw:()=>{if(typeof P1Scenes==='undefined'||!P1Scenes.prop(g,o))parkSprite(g,o)}});
 if(visible(800,459))list.push({y:459,id:'rabbit',draw:()=>rabbit(g)});
 if(visible(1280,705,240))list.push({y:706,id:'garden-leaves',draw:()=>drawLeaves(g)});
 if(visible(1185,305,220)){const pose=R.foxPose(clock,fraction('A07'),reduced);list.push({y:pose.y,id:'fox',draw:()=>fox(g,pose)},{y:R.gardenBridge.frontY,id:'garden-bridge-front',draw:()=>bridgeFront(g)})}
 if(visible(2260,493,150))list.push({y:495,id:'bayun',draw:()=>bayun(g)});
 if(visible(1875,754,70))list.push({y:754,id:'planter-west',draw:()=>streetPlanter(g,1875,754,85)});
 if(visible(2519,754,70))list.push({y:754,id:'planter-east',draw:()=>streetPlanter(g,2519,754,92)});
 if(!pv.carried)list.push({y:pv.y-1,id:'stool',draw:()=>paintProp(g,pv)});
 const b={...bear};if(bear.state==='stuck'){shadow(g,b.x,b.y,42,10,.16);b.y=benchBearY(b.y,fraction('M01'),clock,reduced);if(!reduced&&bear.seatAt&&clock-bear.seatAt<.4)b.y+=60*(1-(clock-bear.seatAt)/.4)}
 if(visible(bear.x,bear.y))list.push({y:bear.y,id:'bear',draw:()=>drawMascot(g,'bear',b,136)});
 // actual single prop: carried uses the back socket of the walking rig.
 list.push({y:p.y,id:'raccoon',draw:()=>{drawMascot(g,'raccoon',p,113,{push:p.push,stool:pv,travel:Math.abs(pv.x-(prop.origin?.x??pv.x)),sit:prop.state==='repair'});if(pv.carried){paintProp(g,pv);line(g,[[p.x-p.dir*10,p.y-66],[p.x-p.dir*22,p.y-49]],'#876544',3)}if(prop.state==='autonomy'&&prop.phase==='Линейка'){rounded(g,p.x+p.dir*16,p.y-52,39,7,2,'#d8b077','#8b704b');for(let i=0;i<6;i++)line(g,[[p.x+p.dir*16+i*6,p.y-52],[p.x+p.dir*16+i*6,p.y-49]],'#6b4c32',1)}}});
 list.sort((a,b)=>a.y-b.y||a.id.localeCompare(b.id)).forEach(o=>o.draw());
 if(searchMark&&active(searchMark)&&mode==='world'&&!repair){
  const a=R.anchors[searchMark];if(a&&visible(a.tx,a.ty,100)){
   const r=reduced?30:30+5*Math.sin(clock*2.7);g.save();g.lineWidth=5;g.strokeStyle='#fff9e9';g.beginPath();g.ellipse(a.tx,a.ty,r,20,0,0,Math.PI*2);g.stroke();g.lineWidth=2.4;g.strokeStyle='#463321';g.setLineDash([6,4]);g.stroke();g.setLineDash([]);g.fillStyle='#fff9e9';g.strokeStyle='#463321';g.lineWidth=2;g.beginPath();g.arc(a.tx,a.ty-37,12,0,Math.PI*2);g.fill();g.stroke();g.font='bold 17px Georgia';g.textAlign='center';g.fillStyle='#463321';g.fillText('?',a.tx,a.ty-31);g.restore()
  }
 }
 if(repair){const a=R.anchors[repair.id],f=fraction(repair.id);g.strokeStyle='rgba(255,241,185,'+(1-f)*.8+')';g.lineWidth=2;g.beginPath();g.ellipse(a.tx,a.ty,20+35*f,10+12*f,0,0,6.28);g.stroke()}
 g.restore();
}
function tick(now){let raw=lastFrame?now-lastFrame:16;lastFrame=now;if(!document.hidden){if(mode==='world'){frameTimes.push(raw);if(frameTimes.length>2400)frameTimes.shift()}update(Math.min(raw/1000,.1));draw();frames++}requestAnimationFrame(tick)}
function screenPoint(e){const a=C.getBoundingClientRect();return {x:(e.clientX-a.left)/scale+cam.x,y:(e.clientY-a.top)/scale+cam.y}}
C.addEventListener('pointerdown',e=>{if(mode!=='world')return;C.focus({preventScroll:true});const p=screenPoint(e);if(!R.free(p.x,p.y))return;pathTarget=R.route(player,p);R.cancelAutonomy(prop)});
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{lastFrame=0;keys.clear();touch={x:0,y:0,run:false};if(document.hidden)TheatreScenes.stopCue();if(document.hidden&&prop.state==='autonomy')R.cancelAutonomy(prop)});
const worldAPI={load:async()=>{await loadArt();resize();ready=true;requestAnimationFrame(tick)},player,bear,get prop(){return prop},setP03Fixture:v=>p03Fixture=!!v,get clock(){return clock},get mode(){return mode},get reduced(){return reduced},set reduced(v){reduced=v;if(v&&prop.state==='autonomy')R.cancelAutonomy(prop)},setDocs,active,target,nearest,navigate,navigateDistrict,navigateHome:()=>navigatePoint(R.homeAnchor),setHomeOffset:v=>{homeOffset=v===.02?.02:0},get homeOffset(){return homeOffset},get walking(){return player.moving||pathTarget.length>0||keys.size>0||!!(touch.x||touch.y)},snapFor,enterRepair,exitRepair,setMode,poseAtStart,transition,keys,setTouch:(x,y,run=false)=>touch={x,y,run},get touch(){return {...touch}},cycle:cycleTarget,resetSelection,setHint:id=>searchMark=id,get hint(){return searchMark},navigateGuide:d=>navigate(Nav.guides[d]?.anchor),stats:()=>({frames,intervals:frameTimes.slice(),entities:5,propCount:1}),get repair(){return repair},clearRepair:()=>{repair=null;TheatreScenes.stopCue()}};
