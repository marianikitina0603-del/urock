/* Isolated album / finale canvases. No position, input, clock, or prop writes. */
const Finale=(()=>{
 const duration=8.5, ease=x=>{x=R.clamp(x,0,1);return x*x*(3-2*x)};
 function view(node,label,w=600,h=310){const c=document.createElement('canvas');c.width=w;c.height=h;c.className='scene-preview finale-preview';c.setAttribute('role','img');c.setAttribute('aria-label',label);node.append(c);return c}
 // Time advances only while visible. Removing the canvas cancels the loop.
 function timeline(c,seconds,paint,done,staticTime=null){
  let t=0,last=null;function frame(now){if(!c.isConnected)return;if(last!==null&&!document.hidden)t+=Math.min(.1,(now-last)/1000);last=now;
   const less=wa.reduced,at=less?(staticTime??seconds):Math.min(t,seconds);paint(c.getContext('2d'),at,less);
   if(at>=seconds){done?.();return}requestAnimationFrame(frame)}
  requestAnimationFrame(frame)
 }
 function local(g,cx,cy,zoom,w,h,decor=true){g.setTransform(1,0,0,1,0,0);g.fillStyle='#d5cbb0';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.scale(zoom,zoom);g.translate(-cx,-cy);g.drawImage(scene,0,0);if(decor)for(const o of [...R.parkObjects,...R.gardenObjects])if(Math.abs(o.x-cx)<w/2/zoom+o.w&&Math.abs(o.y-cy)<h/2/zoom+o.w)parkSprite(g,o)}
 function caption(t){return t<1.6?'Медведь: Мы исправили всё! Все части завершены.':t<3.6?'Енот: Осталась одна маленькая проверка.':t<6.4?'Енот аккуратно передвигает табуреточку на 2 см.':'Енот: Теперь всё оптимально.'}
 function paint(g,t,less){
  const shift=R.homeAnchor.unitsPerMeter*.02,base=R.homeAnchor,dx=shift*ease((t-3.6)/2.3),x=base.x+dx,y=base.y;
  local(g,base.x-20,base.y-49,1.8,600,310);
  drawHomePad(g,t>=6.4?.02:0);
  // One prop in this vignette. The world prop stays where the player left it.
  stool(g,x,y,1);
  shadow(g,base.x+78,y-11,34,8,.18);drawMascot(g,'bear',{x:base.x+78,y:y-11,dir:-1,dist:0,moving:false},132);
  const approach=32*ease((t-.8)/.8),raccoonX=base.x-78+approach;
  if(t>=3.6&&t<6.4&&!less){paintPush(g,{x,y,scale:1},1,18*ease((t-3.6)/2.3))}
  else{drawMascot(g,'raccoon',{x:raccoonX-(t>=6.4?18:0),y:y-2,dir:1,moving:t>.8&&t<1.6,dist:approach},113);
   if(t>=1.6&&t<3.6&&!less){const k=ease((t-1.6)/.6),ry=y-42-10*Math.sin(Math.PI*k);PaintedArt.box(g,'ruler',x-38,ry,44,8)}
  }
  g.setTransform(1,0,0,1,0,0);
  if(t>=1.6){rounded(g,203,252,194,44,9,'#fff6e8','#ad916b');const px=251,py=273;line(g,[[px,py],[px+98,py]],'#8b6744',2);for(let i=0;i<=4;i++)line(g,[[px+i*24.5,py-6],[px+i*24.5,py+5]],'#8b6744',1.2);g.fillStyle='#694b33';g.textAlign='center';g.font='12px system-ui';g.fillText('0',px,290);g.fillText('2 см',px+98,290);const dot=px+98*ease((t-3.6)/2.3);ellipse(g,dot,py-8,4,4,'#a24b39')}
 }
 function play(node,captionNode,done){const c=view(node,'Медведь поздравляет Енота. Енот измеряет табуреточку и перемещает её на два сантиметра.');timeline(c,duration,(g,t,less)=>{paint(g,t,less);const msg=caption(t);if(captionNode.textContent!==msg)captionNode.textContent=msg},done);return c}
 const areas={P01:[490,245,1.12],P07:[800,400,1.65],A01:[1250,648,1.25],A07:[1185,285,1.22],M01:[1490,331,1.18],S07:[2260,440,1.65]};
 function repair(id,node){if(id==='S07')return P1Scenes.preview(id,node,true);const area=areas[id];if(!area)return false;const c=view(node,Nav.finished[id],600,250);
  if(id==='A01'){
   // Canonical stationary-player version; preview owns its own plan.
   const actor={x:R.anchors.A01.x,y:R.anchors.A01.y,dir:1,moving:false,dist:0};
   const lead=1.25,initial=lead+.6,plan=LeafGravity.create(initial,actor,{allowHead:true,
    ground:from=>LeafGravity.groundPoint(actor,from,R.free)});
   timeline(c,lead+LeafGravity.DURATION+.7,(g,t,less)=>{
    const bad=!less&&t<lead,elapsed=t-lead;
    const pose=LeafGravity.frame(bad?.6+t:LeafGravity.rawAt(initial,elapsed),bad,less,
     !less&&!bad&&elapsed<LeafGravity.DURATION?plan:null,elapsed);
    local(g,...area,600,250);
    drawLeaves(g,{pose,less,bad});
    if(!pose.special?.contact)drawLeafPose(g,pose.special,true);
    drawMascot(g,'raccoon',actor,113);
    if(pose.special?.contact)drawLeafPose(g,pose.special,true);
   });return true;
  }
  if(id==='A07'){
   // Show the faulty reset first, then a complete repaired round trip.
   // Isolated from the actual fox's saved state and the world clock.
   const lead=R.foxTiming.brokenLeg-.8,cut=R.foxBrokenCycle-lead+.15,initial=R.foxPose(lead+cut,0),
    seconds=cut+2*(R.foxTiming.normalLeg+R.foxTiming.turnHold)+.3;
   timeline(c,seconds,(g,t,less)=>{
    const bad=!less&&t<cut,pose=less?R.foxPose(0,1,true):bad?R.foxPose(lead+t,0):R.foxRepairPose(initial,t-cut);
    local(g,...area,600,250);fox(g,pose,{less,bad});bridgeFront(g);
   });return true;
  }
  if(id==='M01'){
   const lead=.85,initial=BearSeat.hover(BearSeat.ENTRY+lead),seconds=lead+BearSeat.DURATION+.45;
   timeline(c,seconds,(g,t,less)=>{
    const pose=less?BearSeat.repair(1.4):t<lead?BearSeat.hover(BearSeat.ENTRY+t):BearSeat.repair(t-lead,initial);
    local(g,...area,600,250,false);drawM01Bench(g,pose);drawM01Bear(g,pose,1,less,!less&&t<lead)
   });return true;
  }
  if(id==='P07'){
   // Finish a delayed jump, then play the exact same one-shot repair
   // and return to the ordinary five-second movement. No world writes.
   const lead=1.05,cut=2.80-lead,initial=lead+cut,seconds=cut+RabbitEars.DURATION+2.25;
   timeline(c,seconds,(g,t,less)=>{
    const pose=less?RabbitEars.cycle(0,false,true):t<cut?RabbitEars.cycle(lead+t,true):
     t<cut+RabbitEars.DURATION?RabbitEars.repair(t-cut,initial):RabbitEars.cycle(t-cut-RabbitEars.DURATION,false);
    local(g,...area,600,250);rabbit(g,{pose,less,bad:false})
   });return true;
  }
  if(id==='P01'){
   const lead=1.8,start=.52,seconds=lead+ParkMotion.DUCK_REPAIR+1.1;
   timeline(c,seconds,(g,t,less)=>{
    const f=less?1:Math.max(0,Math.min(1,(t-lead)/ParkMotion.DUCK_REPAIR));
    local(g,490,253,1.39,600,250,false);drawPond(g,{fix:f,bad:f<1,less,time:start+t,swapped:false});
   });return true;
  }
  timeline(c,4.2,(g,t,less)=>{const f=less?1:ease((t-.55)/2.45),o={fix:f,bad:f<1,less,time:t,swapped:false,repair:f<1};local(g,...area,600,250,id!=='M01');
  });return true
 }
 return {play,repair,duration}
})();
