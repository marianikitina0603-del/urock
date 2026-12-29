/* Theatre Square: visual-only controllers, no storage or task mutations. */
const TheatreScenes=(()=>{
const tau=2*Math.PI,mix=(a,b,k)=>a+(b-a)*k,ease=f=>{f=R.clamp(f,0,1);return f*f*(3-2*f)};
const cfg={
 T01:{x:3025,y:452,cy:338,period:4,d:2.8,family:'CycleTransform'},
 T02:{x:3690,y:450,cy:380,period:6,d:OrchestraMotion.DURATION,family:'DelayAndSync'},
 T03:{x:3440,y:445,cy:341,period:4,d:6.25,family:'CycleTransform'},
 T04:{x:3210,y:410,cy:350,period:0,d:2.6,family:'SwapAndStyle'},
 T05:{x:3015,y:690,cy:611,period:4,d:2.6,family:'SwapAndStyle'},
 T06:{x:3400,y:645,cy:611,period:4,d:3.2,family:'CycleTransform'},
 T07:{x:3930,y:665,cy:585,period:5,d:4.2,family:'VignettePopup'}
};
const duration=id=>cfg[id]?.d||0;
function state(id,time,fix=1,less=false,elapsed=null){
 const c=cfg[id],f=ease(fix),bad=1-f,t=less?(c.period||4)*.32:time,period=c.period||4,phase=((t%period)+period)%period/period;
 const e=less?null:elapsed,start=e===null?t:t-e;
 let angle=tau*t/4*(2*f-1);
 if(e!==null&&id==='T01')angle=-tau*start/4+tau/4*(-e+e*e/c.d);
 const orchestra=id==='T02'?OrchestraMotion.state(t,f===0,less,e!==null?start:f>0&&f<1?t-f*OrchestraMotion.ALIGN:null):null;
 const beats=orchestra?.beats??[0,0,0];
 const opening=(1+Math.cos(tau*phase))/2;
 const open=e!==null?mix((1+Math.cos(tau*start/4))/2,1,ease(e/.85)):mix(opening,1,f);
 const balloonOrder=[0,1,2].map(i=>f===1?i:(i+1+Math.floor(phase*4)%2)%3);
 const arc=e===null?(t%8)/8:R.clamp(e/c.d,0,1);
 return {id,f,bad,t,phase,period:c.period,less,elapsed:e,angle,direction:e!==null?2*e/c.d-1:2*f-1,beats,orchestra,open,mime:e!==null&&e>=.85&&e<5.85&&!less,
 balloonOrder,birdOffset:less?[0,0]:[mix(0,104*Math.sin(tau*arc),f),mix(0,-29*(1-Math.cos(tau*arc)),f)],frame: f===0?'legs':e!==null&&e<1.85?'giraffe':e!==null?'raccoon':'giraffe'};
}
function sprite(g,name,x,y,h){const im=images[name],w=h*im.width/im.height;g.drawImage(im,x-w/2,y-h,w,h)}
function arrow(g,x,y,dx,dy){line(g,[[x,y],[x+dx,y+dy]],'#614c39',2.4);const a=Math.atan2(dy,dx);line(g,[[x+dx-7*Math.cos(a-.6),y+dy-7*Math.sin(a-.6)],[x+dx,y+dy],[x+dx-7*Math.cos(a+.6),y+dy-7*Math.sin(a+.6)]],'#614c39',2.4)}
function backdrop(g){
 // The stone phase and material blend are drawn just once by terrainBackdrop.
 shadow(g,3480,383,524,19,.17);g.drawImage(images['theatre-facade'],2940,35,1080,360);
}
function clockDraw(g,s){
 const x=3025,y=452,cy=287;shadow(g,x,y,38,7,.19);sprite(g,'theatre-clock',x,y,224);
 for(const [name,a,w,h] of [['hour-hand',s.angle/4,4.7,15],['minute-hand',s.angle,4.2,24]]){g.save();g.translate(x,cy);g.rotate(a);PaintedArt.box(g,name,-w/2,-h+2,w,h);g.restore()}
 if(s.less&&s.bad){g.strokeStyle='#65492e';g.lineWidth=2;g.beginPath();g.arc(x,cy,27,-.8,Math.PI*1.35,true);g.stroke();arrow(g,x-13,cy-24,-6,9)}
}
function orchestra(g,s){
 const x=3690,y=450;shadow(g,x,y,114,12,.2);PaintedArt.box(g,'orchestra-platform',x-122,y-26,244,26);
 const players=[x-76,x-1,x+70],m=s.orchestra;
 for(let i=0;i<3;i++){
  const px=players[i],py=y-17,phase=m.phases[i];
  shadow(g,px,py,22,5,.15);OrchestraRig.draw(g,i,px,py,phase);
  // A non-colour rhythm signature: identical ruler lengths, two/three/
  // four tick marks when broken, six equally spaced marks when fixed.
  // Active beat accents grow and fade; reduced-motion has no animation.
  const n=m.marks[i],left=px-19,right=px+19,yy=py-116;
  if(s.less){
   line(g,[[left,yy],[right,yy]],'#68513b',1.6);
   for(let j=0;j<n;j++){const xx=left+(right-left)*(j+.5)/n;line(g,[[xx,yy-5],[xx,yy+5]],'#68513b',2.4)}
  }else{
   const pulse=Math.pow(Math.max(0,Math.cos(phase*Math.PI*4)),5);
   g.save();g.globalAlpha=.22+.78*pulse;g.fillStyle='#775132';g.font='600 17px Georgia';g.textAlign='center';g.fillText('♪',px,yy-4-pulse*4);g.restore();
  }
 }
}
function silhouette(g,x,y,t,i){
 const gait=Math.sin(t*5+i*2),wave=Math.sin(t*3+i*1.8);g.save();g.translate(x,y+gait*2);g.rotate(wave*.09);g.scale(i?-1:1,1);PaintedArt.bottom(g,i?'puppet-hare':'puppet-bear',0,8,47,63);g.restore();
}
function stage(g,s){
 const x=3440,y=445;shadow(g,x,y,108,10,.21);sprite(g,'theatre-stage',x,y,216);
 g.save();g.beginPath();g.roundRect(x-73,y-157,146,117,6);g.clip();PaintedArt.box(g,'stage-interior',x-74,y-158,148,120);
 if(s.mime){for(let i=0;i<2;i++)silhouette(g,x+(i?32:-32)+Math.sin(s.elapsed*1.9+i)*10,y-57,s.elapsed,i)}
 const w=73*(1-s.open)+8;for(const d of [-1,1]){const xx=d===-1?x-74:x+74-w;g.save();if(d===1){g.translate(xx+w,0);g.scale(-1,1);PaintedArt.box(g,'curtain',0,y-158,w,117)}else PaintedArt.box(g,'curtain',xx,y-158,w,117);g.restore()}
 g.restore();if(s.less&&s.bad){arrow(g,x-14,y-100,-36,0);arrow(g,x+14,y-100,36,0);arrow(g,x-48,y-79,30,0);arrow(g,x+48,y-79,-30,0)}
}
// A portrait-shaped opening constructed from the existing painted frame.
// Headpiece, finials and legs keep their aspect ratio; only vertical uprights
// and blank backing elongate. The poster never extends beyond the opening.
const posterLayout=(()=>{
 const x=3210,y=410,k=.25,src={w:379,h:409,top:93,bottom:279,left:53,right:324};
 const apertureW=(src.right-src.left)*k,innerW=apertureW-2,innerH=innerW*221/193,apertureH=innerH+2;
 const topH=src.top*k,bottomH=(src.h-src.bottom)*k,w=src.w*k,h=topH+apertureH+bottomH,left=x-w/2,top=y-h;
 return {x,y,k,src,w,h,left,top,topH,apertureH,bottomH,art:{x:left+src.left*k+1,y:top+topH+1,w:innerW,h:innerH}};
})();
function poster(g,s){
 const p=posterLayout,a=p.art,im=images['theatre-poster'],src=p.src;
 shadow(g,p.x,p.y,p.w*.55,8,.16);
 g.drawImage(im,0,0,src.w,src.top,p.left,p.top,p.w,p.topH);
 g.drawImage(im,0,src.top,src.w,src.bottom-src.top,p.left,p.top+p.topH,p.w,p.apertureH);
 g.drawImage(im,0,src.bottom,src.w,src.h-src.bottom,p.left,p.top+p.topH+p.apertureH,p.w,p.bottomH);
 // The opaque backing hides the left part of the portrait during the fault.
 // Reveal it from right to left without moving or stretching the illustration.
 const occluded=a.w*.44*s.bad;
 g.save();g.beginPath();g.rect(a.x+occluded,a.y,a.w-occluded,a.h);g.clip();
 PaintedArt.box(g,'theatre-poster-art',a.x,a.y,a.w,a.h);g.restore();
 if(s.bad>.001){g.save();g.globalAlpha=s.bad*.72;g.strokeStyle='#7c6346';g.lineWidth=.85;g.beginPath();g.moveTo(a.x+occluded,a.y);g.lineTo(a.x+occluded,a.y+a.h);g.stroke();g.restore()}
}
const ink='#715d45',balloonArt=['balloon-stripe','balloon-dot','balloon-chevron'],tagArt=['tag-stripe','tag-dot','tag-chevron'];
function balloons(g,s){
 const x=3015,y=690;shadow(g,x,y,39,7,.2);PaintedArt.box(g,'balloon-stand',x-30,y-64,60,64);
 for(let i=0;i<3;i++){const bx=x+(i-1)*34+(s.less?0:Math.sin(s.t*1.3+i)*3),by=y-112-(i%2)*24+(s.less?0:Math.sin(s.t*1.8+i)*3),p=s.balloonOrder[i];line(g,[[x+(i-1)*6,y-50],[bx+(i-1)*3,by+23]],ink,1.3);PaintedArt.box(g,tagArt[i],x+(i-1)*13-5,y-58,10,13);PaintedArt.box(g,balloonArt[p],bx-21,by-26,42,57)}
}
function bird(g,x,y,t,i,less,bad){const flap=less?.55:Math.sin(t*12+i*1.2),name=flap>.33?'pigeon-up':flap<-.33?'pigeon-down':'pigeon-level';g.save();g.translate(x,y);PaintedArt.center(g,name,0,0,48,38);if(less&&bad){line(g,[[-26,-8],[-29,-16]],ink,1.6);line(g,[[26,-8],[29,-16]],ink,1.6)}g.restore()}
function pigeons(g,s){for(let i=0;i<6;i++){const x=3400+(i%3-1)*52+(i>=3?20:0)+s.birdOffset[0],y=610+Math.floor(i/3)*36+(i%2)*9+s.birdOffset[1];shadow(g,x,y+34,16,3,.1);bird(g,x,y,s.t,i,s.less,s.bad)}}
function portrait(g,name,x,y,w,h,legs=false){const im=images[name],sx=legs?im.width*.18:im.width*.20,sy=legs?im.height*.68:im.height*.025,sw=im.width*(legs?.66:.65),sh=im.height*(legs?.30:.58);g.save();g.beginPath();g.roundRect(x,y,w,h,4);g.clip();PaintedArt.box(g,'sample-tile',x,y,w,h);g.drawImage(im,sx,sy,sw,sh,x,y,w,h);g.restore()}
function photographer(g,s){
 const x=3883,y=660,im=s.frame==='legs'?'giraffe-photo':s.elapsed!==null?'giraffe-happy':(s.less||Math.sin(s.t*.7)<0?'giraffe-idle':'giraffe-photo');
 shadow(g,x,y,39,8,.17);sprite(g,im,x,y,150);const px=3975,py=645;
 shadow(g,px,py,29,6,.16);PaintedArt.box(g,'camera-tripod',px-52,py-137,104,137);portrait(g,s.frame==='raccoon'?'raccoon-idle':'giraffe-idle',px-37,py-124,74,47,s.frame==='legs');
 for(const d of [-1,1])for(const v of [-1,1])line(g,[[px+d*32,py-101+v*19],[px+d*32,py-101+v*21],[px+d*26,py-101+v*21]],'#fff0d6',2);
 if(s.less&&s.bad){g.save();g.setLineDash([4,3]);g.strokeStyle='#f5ecd7';g.lineWidth=2;g.strokeRect(px-19,py-119,38,39);g.restore()}
}
const draw={T01:clockDraw,T02:orchestra,T03:stage,T04:poster,T05:balloons,T06:pigeons,T07:photographer};
let clockEpoch=null,birdEpoch=null,orchestraEpoch=null,orchestraCue=null;
function resetPhases(){clockEpoch=birdEpoch=orchestraEpoch=null;orchestraCue=null}
function begin(id,time){
 if(id==='T01')clockEpoch=time;if(id==='T06')birdEpoch=time;
 if(id==='T02'){orchestraEpoch=time+OrchestraMotion.ALIGN;orchestraCue=reduced?null:{at:orchestraEpoch,fired:false}}
}
function updateCue(time){
 if(!orchestraCue||orchestraCue.fired||time<orchestraCue.at)return;
 orchestraCue.fired=true;if(!reduced&&repair?.id==='T02'&&mode==='world'){playCue();Soundscape.update()}
}
function orchestraWorldPose(){
 if(reduced)return OrchestraMotion.state(0,active('T02'),true);
 if(repair?.id==='T02')return OrchestraMotion.state(clock,false,false,repair.start);
 return OrchestraMotion.state(active('T02')?clock:clock-(orchestraEpoch??0),active('T02'));
}
function add(g,list,visible){for(const [id,c] of Object.entries(cfg))if(visible(c.x,c.y,220))list.push({id:id+'-target',y:c.y,draw:()=>{const elapsed=repair?.id===id&&!reduced?clock-repair.start:null;const s=state(id,clock,reduced?(active(id)?0:1):fraction(id,c.d),reduced,elapsed);if(id==='T02')s.orchestra=orchestraWorldPose();if(!reduced&&!active(id)&&elapsed===null){if(id==='T01'&&clockEpoch!==null)s.angle=tau*(clock-2*clockEpoch-c.d)/4;if(id==='T06'&&birdEpoch!==null){const a=tau*(clock-birdEpoch-c.d)/8;s.birdOffset=[104*Math.sin(a),-29*(1-Math.cos(a))]}}draw[id](g,s)}})}
function orchestraPreview(node,replay,fixed){
 const c=cfg.T02,view=document.createElement('canvas');view.width=600;view.height=250;view.className='scene-preview';
 view.setAttribute('role','img');view.setAttribute('aria-label',fixed||replay&&reduced?Nav.finished.T02:R.descriptions.T02);node.append(view);
 const g=view.getContext('2d'),previewTime=previewClock(),lead=OrchestraMotion.PERIOD,zoom=1.48;let fired=false;
 function paint(now){
  if(!view.isConnected)return;
  const t=previewTime(now),less=reduced||!replay,done=fixed||replay&&less,repairing=replay&&!less&&t>=lead;
  if(replay&&less)view.setAttribute('aria-label',Nav.finished.T02);
  const m=done?OrchestraMotion.state(0,false,true):less?OrchestraMotion.state(0,true,true):repairing?OrchestraMotion.state(t,false,false,lead):OrchestraMotion.state(t,true);
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#d4c5a9';g.fillRect(0,0,600,250);g.translate(300,125);g.scale(zoom,zoom);g.translate(-c.x,-c.cy);g.drawImage(scene,0,0);orchestra(g,{orchestra:m,less});
  if(repairing&&!fired&&!document.hidden&&t>=lead+OrchestraMotion.ALIGN){fired=true;playCue()}
  if(replay&&!less&&t<lead+OrchestraMotion.DURATION)requestAnimationFrame(paint);
 }
 requestAnimationFrame(paint);return true;
}
function preview(id,node,replay=false,fixed=false){
 if(id==='T02')return orchestraPreview(node,replay,fixed);
 const c=cfg[id];if(!c)return false;const view=document.createElement('canvas');view.width=600;view.height=250;view.className='scene-preview';view.setAttribute('role','img');view.setAttribute('aria-label',fixed||replay&&reduced?Nav.finished[id]:R.descriptions[id]);node.append(view);const g=view.getContext('2d'),elapsedPreview=previewClock(),zoom=['T01','T03'].includes(id)?1.05:1.32;
 function paint(now){if(!view.isConnected)return;const t=elapsedPreview(now),less=reduced||!replay,e=replay&&!less&&t>=.6&&t<.6+c.d?t-.6:null,f=fixed||replay&&(less||t>=.6)?less||e===null?1:e/c.d:0;if(replay&&less)view.setAttribute('aria-label',Nav.finished[id]);g.setTransform(1,0,0,1,0,0);g.fillStyle='#d4c5a9';g.fillRect(0,0,600,250);g.translate(300,125);g.scale(zoom,zoom);g.translate(-c.x,-c.cy);g.drawImage(scene,0,0);draw[id](g,state(id,t,f,less,e));if(replay&&!less&&t<.8+c.d)requestAnimationFrame(paint)}
 requestAnimationFrame(paint);return true
}
let soundEnabled=true,cue=null;try{soundEnabled=localStorage.getItem('raccoon-theatre-sound')!=='off'}catch{}
function stopCue(){orchestraCue=null;if(cue){cue.pause();cue.currentTime=0}}
function playCue(){if(!soundEnabled||document.hidden||typeof Soundscape!=='undefined'&&!Soundscape.unlocked||typeof Prefs!=='undefined'&&(!Prefs.get('effects')||Prefs.get('effectsVolume')===0))return false;try{if(cue){cue.pause();cue.currentTime=0}cue=new Audio(typeof THEATRE_AUDIO_DATA==='string'?THEATRE_AUDIO_DATA:'assets/theatre-orchestra-v2.mp3');cue.volume=typeof Prefs!=='undefined'?Prefs.get('effectsVolume')/100:.55;cue.play().catch(()=>{});return true}catch{return false}}
function setSound(v){soundEnabled=!!v;if(!soundEnabled)stopCue();try{localStorage.setItem('raccoon-theatre-sound',soundEnabled?'on':'off')}catch{}}
return {posterLayout,cfg,state,duration,begin,resetPhases,backdrop,add,preview,playCue,stopCue,updateCue,orchestraWorldPose,setSound,get soundEnabled(){return soundEnabled},get cue(){return cue}};
})();
