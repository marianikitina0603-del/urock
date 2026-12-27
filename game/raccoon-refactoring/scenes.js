/* P1 scene registry: only visual parameters, no writes to world progress.
   Existing painted scenery remains the base; separate moving props/sockets are
   drawn with the same warm palette, y-order and collision footprints. */
const P1Scenes=(()=>{
const tau=Math.PI*2,clamp=R.clamp,mix=(a,b,k)=>a+(b-a)*k,ease=f=>{f=clamp(f,0,1);return f*f*(3-2*f)};
const cfg={
 P02:{family:'DelayAndSync',x:128,y:345,period:5},P03:{family:'SwapAndStyle',x:300,y:280,period:4},P04:{family:'CycleTransform',x:330,y:575,period:4},
 P05:{family:'CycleTransform',x:431,y:525,period:4},P06:{family:'CycleTransform',x:845,y:350,period:6},
 A02:{family:'PoolDuplicate',x:1355,y:125,period:5},A03:{family:'CharacterScript',x:1480,y:710,period:6},A04:{family:'CycleTransform',x:1365,y:555,period:4},
 A05:{family:'SwapAndStyle',x:1515,y:289,period:5},A06:{family:'CycleTransform',x:1570,y:600,period:4},
 S01:{family:'SwapAndStyle',x:2018,y:233,period:4},S02:{family:'PoolDuplicate',x:2090,y:422,period:4},S03:{family:'DelayAndSync',x:2160,y:350,period:4},
 S04:{family:'CycleTransform',x:2495,y:524,period:4},S05:{family:'SwapAndStyle',x:2595,y:407,period:4},S06:{family:'CycleTransform',x:2540,y:379,period:4}
};
function state(id,time,fix=1,less=false){
 if(id.startsWith('T'))return TheatreScenes.state(id,time,fix,less);
 if(id.startsWith('D'))return WorkshopScenes.state(id,time,fix,less);
 const c=cfg[id],f=ease(fix),bad=1-f,t=less?c.period*.32:time,phase=((t%c.period)+c.period)%c.period/c.period,tone=phase*tau;
 return {id,f,bad,t,phase,tone,less,period:c.period,
  baseAngle:tone,figureAngle:tone*f,treeCopies:Math.min(8,Math.ceil((phase<.45?4:8)*bad)),benchShift:Math.sin(tone)*48*bad,
  balloonY:mix(29,-65,f)+Math.sin(tone)*4*(less?0:1),tiles:phase*34*bad,cabinScale:i=>1+(.3*Math.sin(tone+i*.9))*bad,
  waterTarget:mix(0,1,f),shadowX:Math.sin(tone)*55*bad+44*bad,
  breadCopies:Math.min(8,3+Math.floor(6*phase*bad)),cupScale:mix(3.2,1,f),
  doorA:(.5+.5*Math.sin(tone))*0.85,doorB:mix((.5-.5*Math.sin(tone))*.85,(.5+.5*Math.sin(tone+1.9))*.85,f),
  matRoll:(.5+.5*Math.sin(tone))*bad}
}
function sprite(g,name,x,y,w){const im=images[name],h=w*im.height/im.width;g.drawImage(im,x-w/2,y-h,w,h)}
function cropOval(g,img,sx,sy,sw,sh,x,y,w,h){g.save();g.beginPath();g.ellipse(x,y,w/2,h/2,0,0,tau);g.clip();g.drawImage(img,sx*img.width,sy*img.height,sw*img.width,sh*img.height,x-w/2,y-h/2,w,h);g.restore()}
function metal(g,x,y,w,h){rounded(g,x-w/2,y-h,w,h,4,'#a87749','#704b32');line(g,[[x-w/2+3,y-h+3],[x+w/2-3,y-h+3]],'#ebc88e',2)}
function gradient(g,x,y,r,a,b){const grad=g.createRadialGradient(x-r*.25,y-r*.35,0,x,y,r);grad.addColorStop(0,a);grad.addColorStop(1,b);return grad}
function arrow(g,x,y,dx,dy){line(g,[[x,y],[x+dx,y+dy]],'#554c3c',2);const a=Math.atan2(dy,dx);line(g,[[x+dx-8*Math.cos(a-.5),y+dy-8*Math.sin(a-.5)],[x+dx,y+dy],[x+dx-8*Math.cos(a+.5),y+dy-8*Math.sin(a+.5)]],'#554c3c',2)}
function carousel(g,s,o){
 const x=o.x,y=o.y,w=o.w,im=images[o.asset],h=w*im.height/im.width;
 shadow(g,x,y,w*.43,9,.2);ellipse(g,x,y-18,w*.45,18,'#8e4d35');ellipse(g,x,y-25,w*.45,18,'#c59753');
 // Turntable markings move independently from the horses; all use one shared projected ellipse.
 for(let i=0;i<8;i++){const a=s.baseAngle+i*tau/8;ellipse(g,x+Math.cos(a)*w*.36,y-25+Math.sin(a)*11,4.7,2.4,'#f1d58a')}
 line(g,[[x,y-24],[x,y-h*.62]],'#8f633f',12);
 const horses=Array.from({length:5},(_,i)=>{const a=s.figureAngle+i*tau/5;return {x:x+Math.cos(a)*w*.33,y:y-30+Math.sin(a)*13,z:Math.sin(a),flip:Math.cos(a)<0}}).sort((a,b)=>a.y-b.y);
 for(const q of horses){line(g,[[q.x,q.y-57],[q.x,q.y]],'#b58142',3);
  g.save();g.translate(q.x,q.y-8);g.scale(q.flip?-1:1,1);
  // Crop painted horse from the original asset, limited to its actual silhouette.
  cropOval(g,im,.12,.49,.30,.34,0,-18,47,51);g.restore()
 }
 // Preserve the ornamental canopy and top finial from the approved carousel.
 g.drawImage(im,0,0,im.width,im.height*.48,x-w/2,y-h,w,h*.48);
 if(s.less&&s.bad>.2)arrow(g,x-42,y-10,32,0);
}
function wheel(g,s,o){
 const x=o.x,y=o.y,w=o.w,im=images[o.asset],h=w*im.height/im.width,cx=x,cy=y-h*.59,r=w*.36;
 shadow(g,x,y,w*.40,9,.2);line(g,[[x-w*.25,y-3],[cx,cy],[x+w*.25,y-3]],'#6c8271',13);line(g,[[x-w*.25,y-3],[cx,cy],[x+w*.25,y-3]],'#d9b786',3);
 ellipse(g,x-w*.25,y-3,14,5,'#b58651');ellipse(g,x+w*.25,y-3,14,5,'#b58651');
 for(let i=0;i<8;i++){const a=s.tone+i*tau/8,bx=cx+Math.cos(a)*r,by=cy+Math.sin(a)*r;line(g,[[cx,cy],[bx,by]],'#bb925e',3)}
 g.strokeStyle='#b9814c';g.lineWidth=7;g.beginPath();g.arc(cx,cy,r,0,tau);g.stroke();g.strokeStyle='#eed2a0';g.lineWidth=2;g.stroke();
 for(let i=0;i<8;i++){let a=s.tone+i*tau/8,bx=cx+Math.cos(a)*r,by=cy+Math.sin(a)*r,sc=s.cabinScale(i),cw=w*.20,ch=w*.23*sc;
  // Crop a cabin from the painted wheel; scale separately about the hanger.
  const source=i%2?[.39,.015,.22,.21]:[.015,.38,.22,.22];line(g,[[bx,by],[bx,by+9]],'#65452e',2);cropOval(g,im,...source,bx,by+ch*.36,cw,ch)
 }
 ellipse(g,cx,cy,12,12,'#b86a44');ellipse(g,cx,cy,8,8,'#eac48a');if(s.less&&s.bad>.2){g.strokeStyle='#554c3c';g.setLineDash([4,3]);g.strokeRect(cx+r-18,cy-17,36,39);g.setLineDash([])}
}
function treeRecursive(g,s,o){
 parkSprite(g,o);
 for(let i=0;i<8;i++){let dx=[-42,31,-16,48,-55,18,-28,46][i],dy=[-61,-55,-93,-86,-104,-115,-133,-122][i],a=clamp(s.bad*1.6-i*.07,0,1);if(i>=s.treeCopies)a=0;
  if(a>.01){g.save();g.globalAlpha=a;const w=(i<4?37:21)*(0.65+0.35*a);sprite(g,o.asset,o.x+dx,o.y+dy,w);g.restore()}
  if(s.f>.01){g.save();g.globalAlpha=s.f;ellipse(g,o.x+dx,o.y+dy-5,5,5,'#b97143');line(g,[[o.x+dx,o.y+dy-9],[o.x+dx+2,o.y+dy-13]],'#74623d',1.8);g.restore()}
 }
}
function benchFollow(g,s,o){
 const passerX=1480+Math.sin(s.tone)*48,passerY=746;
 // Distinct decorative pedestrian in a blue coat; a small articulated
 // silhouette, not the Fox or Bear. Its side lane is not the main route.
 parkSprite(g,{...o,x:o.x+s.benchShift});
 const dir=Math.cos(s.tone)>0?1:-1,step=s.less?0:Math.sin(s.t*9)*7;
 g.save();g.translate(passerX,passerY);g.scale(dir,1);shadow(g,0,1,13,3,.18);
 line(g,[[-5,-15],[-5+step,-2]],'#524f4a',6);line(g,[[5,-15],[5-step,-2]],'#6c6156',6);
 ellipse(g,-5+step,-2,5,3,'#55483c');ellipse(g,5-step,-2,5,3,'#594a3e');
 rounded(g,-9,-35,19,23,7,'#6e8991','#4d6265');line(g,[[-7,-31],[-11-step*.6,-20]],'#536e83',5);
 ellipse(g,2,-42,10,10,'#b99b7d');ellipse(g,6,-41,6,6,'#dfc5a6');
 rounded(g,-11,-53,23,7,3,'#74675b','#514d43');ellipse(g,1,-53,9,6,'#80705e');
 line(g,[[-7,-35],[9,-34]],'#d6ad70',4);g.restore();
 if(s.less&&s.bad>.2){g.setLineDash([4,4]);line(g,[[o.x+s.benchShift,o.y],[passerX,passerY-10]],'#67533b',2);g.setLineDash([])}
}
function rotunda(g,s,o){shadow(g,o.x+s.shadowX,o.y+5+(s.bad*6),o.w*.42,12,.24);sprite(g,o.asset,o.x,o.y,o.w);if(s.less&&s.bad>.2){g.setLineDash([3,3]);g.strokeStyle='#554c3c';g.beginPath();g.ellipse(o.x,o.y,o.w*.44,11,0,0,tau);g.stroke();g.setLineDash([])}}
function balloon(g,s){const {x,y}=cfg.P04;shadow(g,x,y,21,6,.2);metal(g,x,y,28,12);line(g,[[x,y-10],[x,y-48]],'#825b3a',5);const yy=y-41+s.balloonY,xx=x+12+Math.sin(s.tone)*4;g.beginPath();g.moveTo(x,y-48);g.quadraticCurveTo(x-7,(yy+y-48)/2,xx,yy+13*(s.f>.5?1:-1));g.strokeStyle='#745e48';g.lineWidth=1.6;g.stroke();ellipse(g,xx,yy,17,21,gradient(g,xx,yy,23,'#f5c29d','#a94e41'));ellipse(g,xx-5,yy-7,4,8,'#ffe7c0a0');if(s.less&&s.bad>.2)arrow(g,xx+25,yy-14,0,29)}
function tiles(g,s){const {x,y}=cfg.P05;g.save();g.beginPath();g.roundRect(x-48,y-32,96,64,7);g.clip();rounded(g,x-48,y-32,96,64,7,'#c8af88','#8e795a');for(let row=-2;row<5;row++){for(let col=-2;col<4;col++){const xx=x-48+col*32+(row%2)*16,yy=y-32+row*17+s.tiles;rounded(g,xx,yy,30,15,2,['#d9c39d','#bea37c','#e4d0ac'][(row+col+9)%3],'#b4946c')}}g.restore();if(s.less&&s.bad>.2)arrow(g,x-5,y-20,0,36)}
function texture(g,s){
 if(s.bad<=.001)return;
 const m=R.pondLayers(false,true).textureMask,grass=images['park-terrain'],pond=images['park-pond'];
 g.save();g.globalAlpha=s.bad;g.beginPath();g.ellipse(m.x,m.y,m.rx,m.ry,0,0,tau);g.clip();g.drawImage(grass,0,0,grass.width/2,grass.height,m.x-m.rx,m.y-m.ry,m.rx*2,m.ry*2);g.restore();
 // Separate piece of ground, outside the duck/reflection mask.
 const x=285,y=371;g.save();g.globalAlpha=s.bad;g.beginPath();g.ellipse(x,y,39,13,0,0,tau);g.clip();g.drawImage(pond,pond.width*.28,pond.height*.33,pond.width*.42,pond.height*.3,x-39,y-13,78,26);g.restore()
}
function can(g,s){const x=1334,y=558;shadow(g,x,y,23,5,.14);rounded(g,x-16,y-30,31,29,8,'#7c9380','#536c5a');g.strokeStyle='#536c5a';g.lineWidth=4;g.beginPath();g.arc(x-15,y-20,11,Math.PI*.52,Math.PI*1.48);g.stroke();line(g,[[x+12,y-12],[x+32,y-34]],'#718a79',8);ellipse(g,x+33,y-34,8,4,'#9baf9c');
 const tx=mix(x,1371,s.waterTarget),ty=mix(y-27,555-23,s.waterTarget);
 for(let i=0;i<8;i++){const k=(i/8+s.phase)%1;let xx=mix(x+34,tx,k),yy=mix(y-34,ty,k)-Math.sin(k*Math.PI)*(s.bad*25+9);ellipse(g,xx,yy,2.1,3.8,'#87aeb2')}
 if(s.f>.1){for(let i=0;i<4;i++){let xx=1351+i*13,yy=542-Math.sin(i)*6;line(g,[[xx,yy+11],[xx,yy]],'#6b855c',2);g.save();g.translate(xx,yy);g.scale(s.f,s.f);for(let j=0;j<5;j++)ellipse(g,Math.cos(j*tau/5)*4,Math.sin(j*tau/5)*4,3.5,3.5,'#d7a170');ellipse(g,0,0,2.4,2.4,'#e8c879');g.restore()}}
 if(s.less&&s.bad>.2)arrow(g,x+32,y-40,-23,10)
}
function butterfly(g,s){let x=1570+Math.cos(s.tone)*mix(13,57,s.f),y=566+Math.sin(s.tone)*mix(9,24,s.f);if(s.f>0&&s.f<1&&!s.less){x+=Math.sin(Math.PI*s.f)*110;y-=Math.sin(Math.PI*s.f)*36;}g.save();g.translate(x,y);g.rotate(Math.sin(s.tone)*.3);const flap=s.less?1:.50+.50*Math.abs(Math.sin(s.t*12));g.scale(flap,1);ellipse(g,-7,-4,8,6,'#cb8f69');ellipse(g,7,-4,8,6,'#e4be84');ellipse(g,-5,4,6,6,'#a66f53');ellipse(g,5,4,6,6,'#dca66e');line(g,[[0,-7],[0,9]],'#624f3d',2);g.restore();if(s.less&&s.bad>.2){g.setLineDash([4,3]);g.strokeStyle='#67533b';g.beginPath();g.ellipse(1570,566,24,16,0,0,tau);g.stroke();g.setLineDash([])}}
function plaque(g,x,label,kind){const w=kind==='book'?101:109;rounded(g,x-w/2,220,w,26,4,'#e8d8ae','#805e46');g.fillStyle='#503e30';g.font='600 13px Georgia';g.textAlign='center';g.fillText(label,x+7,237);if(kind==='book'){rounded(g,x-w/2+6,226,11,12,2,'#8b6a51','#5c4635');line(g,[[x-w/2+12,227],[x-w/2+12,236]],'#e5d7b2',1)}else{ellipse(g,x-w/2+12,233,6,4,'#b78649');line(g,[[x-w/2+9,231],[x-w/2+12,235]],'#e6c691',1)}}
function signs(g,s){const k=s.f,xa=mix(2165,1870,k),xb=mix(1870,2165,k);plaque(g,xa,'Лавка','book');plaque(g,xb,'Пекарня','bread');rounded(g,2418,220,85,26,4,'#e8d8ae','#805e46');g.fillStyle='#503e30';g.font='600 15px Georgia';g.textAlign='center';g.fillText('Кафе',2460,238)}
function loaf(g,x,y,scale=1){g.save();g.translate(x,y);g.scale(scale,scale);ellipse(g,0,0,13,8,gradient(g,0,0,15,'#edc789','#ad7140'));for(let i=-1;i<=1;i++)line(g,[[i*5-2,-5],[i*5+2,-1]],'#f6d69d',1.8);g.restore()}
function bakery(g,s){const x=2090,y=421;shadow(g,x,y,45,7,.2);for(let dx of [-35,35])line(g,[[x+dx,y-32],[x+dx,y]],'#77583e',5);rounded(g,x-44,y-34,88,10,3,'#b28b60','#765538');rounded(g,x-40,y-50,80,17,3,'#c2a073','#8c633e');for(let i=0;i<8;i++){const extra=i>=3;if(extra&&i>=s.breadCopies&&s.f===0)continue;const k=extra?(s.f>0?s.bad:1):1;if(k<=.01)continue;g.save();g.globalAlpha=k;loaf(g,x-29+(i%4)*19,y-46-Math.floor(i/4)*13,extra?.72*k:1);g.restore()}}
function doors(g,s){for(const [x,k] of [[1973,s.doorA],[2262,s.doorB]]){rounded(g,x-20,305,40,47,3,'#4c4438','#825b40');g.save();g.translate(x-19,307);const w=Math.max(5,38*(1-k));rounded(g,0,0,w,44,2,'#a4754d','#6d5038');rounded(g,3,4,Math.max(1,w-6),23,2,'#cba77b','#78583b');ellipse(g,w-4,33,2,2,'#edcf92');g.restore();if(s.less&&s.bad>.2)arrow(g,x-12,360,24*(x===1973?1:-1),0)}}
function cup(g,s){const {x,y}=cfg.S04;shadow(g,x,y,29,8,.18);for(let dx of [-18,18])line(g,[[x+dx,y-30],[x+dx,y]],'#765237',5);ellipse(g,x,y-31,29,10,'#b98b60');ellipse(g,x,y-31,25,7,'#d9b78c');const k=s.cupScale,w=19*k,h=21*k,yy=y-32;
 rounded(g,x-w/2,yy-h,w,h,Math.min(11,5*k),'#ece0bd','#95765c');g.strokeStyle='#a5815e';g.lineWidth=Math.max(2,2.6*k);g.beginPath();g.ellipse(x+w*.58,yy-h*.50,w*.25,h*.25,0,0,tau);g.stroke();ellipse(g,x,yy-h,w*.48,h*.19,'#b89977');ellipse(g,x,yy-h,w*.37,h*.13,'#6d4b37');if(s.less&&s.bad>.2){g.setLineDash([3,3]);g.strokeStyle='#554c3c';g.strokeRect(x-10,yy-21,20,21);g.setLineDash([])}}
function lamp(g,s){const {x,y}=cfg.S05,rad=61+(s.less?0:Math.sin(s.tone)*5);const dark=g.createRadialGradient(x,y,3,x,y,rad);dark.addColorStop(0,'rgba(49,43,35,'+(.40*s.bad)+')');dark.addColorStop(1,'rgba(49,43,35,0)');const light=g.createRadialGradient(x,y-10,3,x,y-10,rad);light.addColorStop(0,'rgba(255,232,159,'+(.55*s.f)+')');light.addColorStop(1,'rgba(255,232,159,0)');ellipse(g,x,y,rad,rad*.53,dark);ellipse(g,x,y-10,rad,rad*.58,light);if(s.less&&s.bad>.2)arrow(g,x+16,y-14,-14,8)}
function mat(g,s){const {x,y}=cfg.S06,k=s.matRoll,w=72;g.save();g.translate(x,y);const flat=w*(1-.82*k);rounded(g,-w/2,-8,flat,16,3,'#936d52','#6f4f3b');for(let i=0;i<flat-5;i+=8)line(g,[[-w/2+i+3,-6],[-w/2+i+3,6]],i%16?'#c2a07c':'#bb926b',2);if(k>.02){rounded(g,-w/2+flat-3,-10,12,22,6,'#b48b65','#79583f');ellipse(g,-w/2+flat+7,1,3,7,'#795d42')}g.restore();if(s.less&&s.bad>.2)arrow(g,x+30,y-16,-25,0)}
const objects={P02:'carousel',P06:'ferris-wheel',A02:'garden-tree-1',A03:'garden-bench-south',A05:'garden-rotunda'};
const byObject=Object.fromEntries(Object.entries(objects).map(([id,o])=>[o,id]));
const individual={P03:texture,P04:balloon,P05:tiles,A04:can,A06:butterfly,S01:signs,S02:bakery,S03:doors,S04:cup,S05:lamp,S06:mat};
function drawOne(g,id,s,o){if(id==='P02')carousel(g,s,o);else if(id==='P06')wheel(g,s,o);else if(id==='A02')treeRecursive(g,s,o);else if(id==='A03')benchFollow(g,s,o);else if(id==='A05')rotunda(g,s,o);else individual[id]?.(g,s)}
function worldState(id){return state(id,clock,fraction(id,2.8),reduced)}
function prop(g,o){const id=byObject[o.id];if(id){drawOne(g,id,worldState(id),o);return true}return false}
function ground(g,visible){for(const id of ['P03','P05','S01','S03','S05','S06']){const c=cfg[id];if(visible(c.x,c.y,id==='S01'||id==='S03'?350:120))drawOne(g,id,worldState(id))}}
function add(g,list,visible){for(const id of ['P04','A04','A06','S02','S04']){const c=cfg[id];if(visible(c.x,c.y,125))list.push({y:c.y,id:id+'-target',draw:()=>drawOne(g,id,worldState(id))})}}
function preview(id,node,replay=false,fixed=false){
 if(id.startsWith('T'))return TheatreScenes.preview(id,node,replay,fixed);
 if(id.startsWith('D'))return WorkshopScenes.preview(id,node,replay,fixed);
 const c=cfg[id];if(!c)return false;const view=document.createElement('canvas');view.width=600;view.height=250;view.className='scene-preview';view.setAttribute('role','img');view.setAttribute('aria-label',fixed||replay&&reduced?Nav.finished[id]:R.descriptions[id]);node.append(view);const g=view.getContext('2d'),elapsedPreview=previewClock(),o=objects[id]&&[...R.parkObjects,...R.gardenObjects].find(o=>o.id===objects[id]),wide=id==='S01'||id==='S03',framing={P02:[1.04,245],P03:[1.15,286],P04:[1.35,520],P06:[1,255],A02:[.95,70],A03:[1.22,675],A05:[.9,184],S04:[1.35,474],S05:[1.3,350]},frame=framing[id],zoom=frame?frame[0]:wide?.9:1.55,centerY=frame?frame[1]:o?c.y-70:c.y-25,centerX=R.clamp(c.x,300/zoom,W-300/zoom);
 function paint(now){if(!view.isConnected)return;const t=elapsedPreview(now),less=reduced||!replay,f=fixed||replay&&less?1:replay?clamp((t-.6)/2.8,0,1):0;g.setTransform(1,0,0,1,0,0);g.fillStyle='#c9c6a9';g.fillRect(0,0,600,250);g.translate(300,125);g.scale(zoom,zoom);g.translate(-centerX,-centerY);g.drawImage(scene,0,0);drawOne(g,id,state(id,t,f,less),o);if(replay&&!less&&t<3.8)requestAnimationFrame(paint)}
 requestAnimationFrame(paint);return true
}
return {cfg,state,prop,ground,add,preview};
})();
