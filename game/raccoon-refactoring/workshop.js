/* Dymkovo craft courtyard: seven independent visual-only controllers.
   All coordinates are world-space; dynamic decorations never change collisions
   or task state. Original tiger art is never edited. */
const WorkshopScenes=(()=>{
const tau=2*Math.PI,mix=(a,b,k)=>a+(b-a)*k,ease=f=>{f=R.clamp(f,0,1);return f*f*(3-2*f)};
const cfg={
 D01:{x:4250,y:434,cy:350,period:4,d:2.8,family:'SwapAndStyle'},
 D02:{x:4520,y:440,cy:344,period:4,d:2.8,family:'CycleTransform'},
 D03:{x:4815,y:434,cy:350,period:5,d:3.2,family:'PoolDuplicate'},
 D04:{x:5100,y:444,cy:350,period:4,d:2.6,family:'CycleTransform'},
 D05:{x:4300,y:690,cy:588,period:5,d:2.6,family:'CycleTransform'},
 D06:{x:4585,y:680,cy:582,period:4,d:2.8,family:'SwapAndStyle'},
 D07:{x:5000,y:692,cy:620,period:5,d:3.2,family:'SwapAndStyle'}
};
const duration=id=>cfg[id]?.d||0;
function cycle(time,period){return ((time%period)+period)%period/period}
function state(id,time,fix=1,less=false,elapsed=null){
 const c=cfg[id],f=ease(fix),bad=1-f,t=less?c.period*(id==='D03'?.87:id==='D07'?.55:.32):time;
 const p=cycle(t,c.period),e=less?null:elapsed,start=e===null?t:t-e,ap=cycle(start,c.period);
 const swap=ease(ap/.19)*ease((1-ap)/.14)*bad;
 const roll=Array.from({length:5},(_,i)=>{const a=(ap+i*.115)%1;return ease(R.clamp((a-.08)/.72,0,1))*bad});
 const copies=bad===0?0:Math.min(8,Math.floor(ap*9)),angle=Math.sin(tau*ap)*Math.PI*.8*bad;
 const scale=1+.4*(.5-.5*Math.cos(tau*ap))*bad;
 const ink=Math.floor(start/4)%3,wrong=(ink+1)%3;
 const leak=ease(ap/.22)*ease((1-ap)/.17)*bad;
 return {id,f,bad,t,phase:p,period:c.period,less,elapsed:e,swap,roll,copies,angle,scale,ink,wrong,paint:f===1?ink:wrong,leak,arc:e===null?0:Math.sin(Math.PI*f),brushP:e===null?p:mix(ap,.8,f),happy:id==='D07'&&e!==null&&e>c.d*.8&&!less};
}
const color=['#b94b3a','#507d60','#c78e28','#3d6c9c'];
const ink='#704d34',paper='#f4e5cf';
function sprite(g,name,x,y,h){const im=images[name],w=h*im.width/im.height;g.drawImage(im,x-w/2,y-h,w,h);return w}
function fit(g,name,x,y,w){const im=images[name],h=w*im.height/im.width;g.drawImage(im,x-w/2,y-h,w,h);return h}
function board(g,x,y,w,h){PaintedArt.box(g,'sample-tile',x-w/2,y-h,w,h)}
function text(g,x,y,label,size=13){g.fillStyle='#59422e';g.font='600 '+size+'px Georgia, serif';g.textAlign='center';g.fillText(label,x,y)}
function arrow(g,x,y,xx,yy){line(g,[[x,y],[xx,yy]],'#755c40',1.8);const a=Math.atan2(yy-y,xx-x);line(g,[[xx-7*Math.cos(a-.5),yy-7*Math.sin(a-.5)],[xx,yy],[xx-7*Math.cos(a+.5),yy-7*Math.sin(a+.5)]],'#755c40',1.8)}
const motifs=['motif-ring','motif-triangle','motif-zigzag','motif-flower'];
function ring(g,x,y,r,c=color[0]){PaintedArt.tinted(g,'motif-ring',x,y,r*2,r*2,c)}
function marks(g,x,y,r,k,c=color[k%4]){PaintedArt.tinted(g,motifs[k%4],x,y,r*2,r*2,c)}
function samples(g,x,y,w,k){board(g,x,y,w,24);marks(g,x,y-12,7,k)}
function backdrop(g){
 // The courtyard lane is painted on the same material plane as the square.
 shadow(g,4680,365,540,15,.15);g.drawImage(images['workshop-awning'],4115,15,1130,376);
 board(g,4680,208,226,32);text(g,4680,198,'Дымковская мастерская',15);
}
function shelf(g,x,y){shadow(g,x,y,102,9,.17);fit(g,'workshop-shelf',x,y,200)}
function table(g,x,y,w=200){shadow(g,x,y,w*.52,9,.17);fit(g,'workshop-table',x,y,w)}
function swapToys(g,s){
 const x=4250,y=434,base=345;
 shelf(g,x,y);sprite(g,'workshop-lady',x-41,base,77);sprite(g,'workshop-horse',x+41,base,73);
 // Specimens remain stable so the problem is legible even in grayscale.
 samples(g,x-41,409,40,0);samples(g,x+41,409,40,1);
 const pos=[[x-41,base-15],[x+45,base-30]];
 for(let k=0;k<2;k++){const a=pos[k],b=pos[1-k],v=s.swap,px=mix(a[0],b[0],v),py=mix(a[1],b[1],v)-(s.less?0:Math.sin(v*Math.PI)*(k?14:7));marks(g,px,py,9,k)}
 if(s.less&&s.bad){arrow(g,x-21,base-9,x+19,base-23);arrow(g,x+21,base-3,x-19,base-3)}
}
function rolling(g,s){
 const x=4520,y=440,base=348;
 table(g,x,y,205);sprite(g,'workshop-horse',x-34,base,93);
 const origins=[[-44,-38],[-27,-44],[-11,-35],[-38,-23],[-20,-25]];
 for(let i=0;i<5;i++){const [dx,dy]=origins[i],sx=x+dx,sy=base+dy,ex=x+22+i*12,ey=base-3+(i%2)*3,v=s.roll[i];
  const px=mix(sx,ex,v),py=mix(sy,ey,v)-s.arc*24;
  if(s.less&&s.bad){g.save();g.setLineDash([3,4]);line(g,[[sx,sy],[sx+17,ey],[ex,ey]],'#946e47',1.2);g.restore();PaintedArt.center(g,'sample-tile',sx,sy,10,10)}
  ring(g,px,py,5.4,[color[0],color[2],color[3],color[1],color[0]][i]);
 }
}
function nesting(g,s){
 const x=4815,y=434;shelf(g,x,y);const base=410,h=65;
 // One original, fixed on the lower shelf. Each extra sprite has a stable ID.
 sprite(g,'workshop-matryoshka',x,base,h);
 const slots=[[-73,-65],[-35,-65],[35,-65],[73,-65],[-73,0],[-35,0],[35,0],[73,0]];
 for(let i=0;i<s.copies;i++){const k=s.less?1:s.elapsed!==null?1: ease(R.clamp(s.phase*9-i,0,1)),v=s.bad,dx=slots[i][0]*v,dy=slots[i][1]*v,hh=(i<4?47:44)*v*k;
  if(hh>1){g.save();g.globalAlpha=Math.max(.08,v*k);sprite(g,'workshop-matryoshka',x+dx,base+dy-s.arc*14,hh);g.restore()}
 }
 board(g,x,434,182,28);text(g,x,416,'Матрёшка — гостья',11);text(g,x,429,'из другого промысла',11);
}
function halfPattern(g,x,y,mirror,angle){
 // Same geometry on both halves; rotation is only applied to the right half.
 g.save();g.translate(x,y);g.rotate(angle);g.scale(mirror,1);
 marks(g,0,-21,10,0);marks(g,0,1,11,1);marks(g,0,23,10,2);
 for(const d of [-1,1]){PaintedArt.tinted(g,'motif-flower',d*13,-12,4.8,4.8,color[3]);PaintedArt.tinted(g,'motif-flower',d*13,12,4.8,4.8,color[3])}
 g.restore()
}
function symmetry(g,s){
 const x=5100,y=444,cy=333;shadow(g,x,y,71,8,.17);sprite(g,'workshop-easel',x,y,190);
 g.save();g.beginPath();g.rect(x-48,cy-43,96,86);g.clip();
 line(g,[[x,cy-43],[x,cy+43]],'#a88a64',1.4);g.save();g.beginPath();g.rect(x-48,cy-43,48,86);g.clip();halfPattern(g,x-23,cy,1,0);g.restore();
 g.save();g.beginPath();g.rect(x,cy-43,48,86);g.clip();halfPattern(g,x+23,cy,-1,s.angle);g.restore();
 if(s.less&&s.bad){g.save();g.setLineDash([3,3]);line(g,[[x,cy-42],[x,cy+42]],'#614b35',2.2);g.restore();arrow(g,x+12,cy-31,x+32,cy-22)}g.restore()
}
function growing(g,s){
 const x=4300,y=690,base=599,h=98;
 table(g,x,y,190);sprite(g,'workshop-turkey',x,base,h*s.scale);if(s.less&&s.bad){g.save();g.setLineDash([4,3]);g.strokeStyle='#6b5947';g.lineWidth=1.6;g.beginPath();g.ellipse(x,base-h*.5,h*.47,h*.50,0,0,tau);g.stroke();g.restore()}
 if(s.less&&s.bad){line(g,[[x-77,base],[x-77,base-h]],'#6b5947',1.6);line(g,[[x-83,base],[x-70,base]],'#6b5947',1.6);line(g,[[x-83,base-h],[x-70,base-h]],'#6b5947',1.6)}
}
function palette(g,s){
 const x=4585,y=680,top=591;
 table(g,x,y,200);sprite(g,'workshop-jars',x-52,top,82);sprite(g,'workshop-palette',x+11,top+2,49);
 // Ceramic sample panel; visual shapes explicitly distinguish the jars.
 const jarXs=[x-78,x-53,x-29],jarColors=[color[0],color[2],color[3]];
 for(let i=0;i<3;i++){marks(g,jarXs[i],top-13,5.4,i,jarColors[i])}
 PaintedArt.box(g,'sample-tile',x+46,top-47,48,43);
 const paintX=x+70,paintY=top-26;
 if(s.elapsed!==null&&s.bad>0){g.save();g.globalAlpha=s.bad;marks(g,paintX,paintY,13,s.wrong,jarColors[s.wrong]);g.restore();g.save();g.globalAlpha=s.f;marks(g,paintX,paintY,13,s.ink,jarColors[s.ink]);g.restore()}
 else marks(g,paintX,paintY,13,s.paint,jarColors[s.paint]);
 const p=s.less?.72:s.brushP,travel=ease(R.clamp((p-.14)/.55,0,1));const bx=mix(jarXs[s.ink],paintX,travel),by=mix(top-27,paintY,travel)-Math.sin(travel*Math.PI)*29;
 g.save();g.translate(bx,by);g.rotate(-.53+.9*travel);PaintedArt.bottom(g,'brush',0,3,11,45);PaintedArt.tinted(g,'water-drop',0,0,4,5,jarColors[s.ink]);g.restore();
 if(s.less&&s.bad){g.save();g.setLineDash([3,3]);line(g,[[jarXs[s.ink],top-31],[jarXs[s.ink],top-57],[paintX,top-57],[paintX,paintY-15]],'#715b45',1.4);g.restore()}
}
function tigress(g,s){
 const x=4920,y=692,tx=5068,base=609;
 table(g,tx,687,166);sprite(g,'workshop-lady',tx-38,base,88);sprite(g,'workshop-horse',tx+37,base,85);
 // Idle is the original unaltered image. D07 overlays independent decals on
 // the apron, never recolouring the portrait. The happy reaction is a reused pose.
 shadow(g,x+13,y,39,7,.17);
 const tiger=s.happy?'tigress-happy':'tigress-idle';const im=images[tiger],h=155,sz=h*im.width/im.height;
 g.drawImage(im,x-sz/2,y-h,sz,h);
 const origin=[[tx-38,base-17],[tx+38,base-32],[tx+48,base-21]];
 const destination=[[x+21,y-40],[x+32,y-52],[x+13,y-56]];
 for(let k=0;k<3;k++){
  const a=origin[k],b=destination[k],v=s.happy?0:s.leak,px=mix(a[0],b[0],v),py=mix(a[1],b[1],v)-(s.less?0:Math.sin(Math.PI*v)*17);
  if(s.less&&s.bad){g.save();g.setLineDash([3,3]);g.strokeStyle='#8c7655';g.lineWidth=1.2;g.beginPath();g.arc(a[0],a[1],7,0,tau);g.stroke();g.restore()}
  marks(g,px,py,6.6,k);
 }
}
const draw={D01:swapToys,D02:rolling,D03:nesting,D04:symmetry,D05:growing,D06:palette,D07:tigress};
function add(g,list,visible){for(const [id,c] of Object.entries(cfg))if(visible(c.x,c.y,220))list.push({id:id+'-target',y:c.y,draw:()=>{const elapsed=repair?.id===id&&!reduced?clock-repair.start:null;draw[id](g,state(id,clock,reduced?(active(id)?0:1):fraction(id,c.d),reduced,elapsed))}})}
function preview(id,node,replay=false,fixed=false){
 const c=cfg[id];if(!c)return false;const view=document.createElement('canvas');view.width=600;view.height=250;view.className='scene-preview';view.setAttribute('role','img');view.setAttribute('aria-label',fixed||replay&&reduced?R.names[id]+': объект исправлен':R.descriptions[id]);node.append(view);
 const g=view.getContext('2d'),elapsedPreview=previewClock(),less=reduced||!replay,zoom=['D05','D04'].includes(id)?1.05:1.2;
 function paint(now){if(!view.isConnected)return;const t=elapsedPreview(now),e=replay&&!less&&t>=.65&&t<.65+c.d?t-.65:null,f=fixed||replay&&(less||t>=.65)?less||e===null?1:e/c.d:0;
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#d8c8a8';g.fillRect(0,0,600,250);g.translate(300,125);g.scale(zoom,zoom);g.translate(-c.x,-c.cy);g.drawImage(scene,0,0);draw[id](g,state(id,t,f,less,e));if(replay&&!less&&t<.85+c.d)requestAnimationFrame(paint)}
 requestAnimationFrame(paint);return true
}
return {cfg,state,duration,backdrop,add,preview};
})();
