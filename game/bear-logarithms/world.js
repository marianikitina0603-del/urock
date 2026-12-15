'use strict';
const canvas=document.querySelector('#world'),ctx=canvas.getContext('2d');
const assets={};
function art(name){
 if(!assets[name]){
  const im=assets[name]=new Image();
  im.onload=()=>{painted=-1000};im.src='assets/'+name+'.webp'
 }
 return assets[name]
}
let wrappedBears;
const bears=[0,1,2,3,4,5,6,7].map(i=>[0,2,4,7].includes(i)?art(i):null);
[0,1,2].forEach(i=>art('friend'+i));
art('bg'+(view()==='home'?0:S.location));
for(let n=0;n<9;n++)art('item'+n);
art('panda');
function prepareScarf(){
 const sheet=art('bear-scarf');
 if(!wrappedBears&&sheet.naturalWidth)wrappedBears=scarfPoses(sheet);
 return wrappedBears
}
if(S.rewards.includes(3))prepareScarf();
const scrollWalkSeconds=3.2;
let guideSide=S.facing===-1?-1:1,guideTravel=0,guideWeight=0,guideFacing=guideSide;
const lead=.74,catRatio=.67;
const groundLines=[.812,.818,.821,.816,.817];
// Registration points are measured inside the artwork, including transparent padding.
// Feet are expressed as [centre, baseline, width radius] in source pixels.
const anchors={
 friend1:{origin:[163,431],feet:[[126,429,49],[202,431,53]]},
 friend2:{origin:[169,431],feet:[[131,428,52],[209,431,55]]},
 panda:{origin:[193,406],feet:[[102,397,68],[198,406,85],[293,397,86]]},
 item8:{origin:[103,176],feet:[[103,176,77]]}
};
function grounded(c,name,x,y,h){
 const image=art(name),pin=anchors[name];
 if(!image.naturalWidth)return;
 const [cx,cy]=pin.origin;
 c.save();c.translate(x,y);c.scale(h/image.height,h/image.height);c.translate(-cx,-cy);
 contact(c,cx,cy,image.width*.37,image.width*.046,.62);
 for(const [a,b,r] of pin.feet)contact(c,a,b,r,10);
 c.drawImage(image,0,0);c.restore()
}
function roadLayout(W,H,small,guest){
 const size=Math.min(H*(small?.24:.327),W*(guest?.267:.304));
 // Reserve room on either side for reversing. The companion always has his own lane.
 const from=Math.max(W*.145,size*1.055+5),to=W*(guest?.838:.88)-size*(guest?1.355:1.04);
 return {size,from,run:to-from}
}
function advanceWalk(dt,layout,reduced){
 if(held&&!afterWalk)goTo(held<0?0:1,null);
 if(!walking)return;
 const dx=goal-S.position,want=Math.sign(dx)||dir;
 if(guideSide!==want&&!reduced){
  // The guide goes round the back of the stationary bear before they set off.
  const shift=Math.sign(want-guideSide)*Math.min(Math.abs(want-guideSide),dt*2/.72);
  guideSide+=shift;guideFacing=want;
  guideTravel+=Math.abs(shift)*lead*440/catRatio;
  guideWeight=Math.min(1,guideWeight+dt*9);gait=0;
  if(Math.abs(guideSide)<.5)dir=want;
  return
 }
 dir=guideSide=guideFacing=want;S.facing=want;
 const step=Math.min(Math.abs(dx),reduced?1:dt*(afterWalk?1/scrollWalkSeconds:.64));
 const px=step*layout.run,previous=dist;
 dist+=px*398/layout.size;guideTravel+=px*440/(layout.size*catRatio);
 if(Math.floor(previous/(stride/2))!==Math.floor(dist/(stride/2)))tone(108,.07);
 gait=Math.min(1,gait+dt*10,Math.abs(dx)*25);guideWeight=gait;
 S.position+=step*dir;
 if(Math.abs(S.position-goal)<.00001){
  S.position=goal;
  const fn=afterWalk;stopWalk();
  if(fn||S.position===1){onArrival();return true}
  save()
 }
}

let last=0,painted=0,dist=0,gait=0,dir=guideSide,goal=null,walking=false,afterWalk=null,held=0,pose=0,until=0;
function react(i){pose=i;until=performance.now()+1150;tone(i===4?620:270);if(i===4)tone(820,.13,.11)}
let walkTimeout;
function resumeWalk(){
 if(afterWalk||view()!=='road'||!S.autoWalk)return;
 goTo(1,onArrival);
 ui.querySelectorAll('.walk button,.speech button').forEach(b=>b.disabled=true);
 // The destination is durable. Finish even if the canvas stops producing frames.
 let remaining=scrollWalkSeconds*1000+1800;
 walkTimeout=setInterval(()=>{
  if(document.hidden||modal.open||issue)return;
  remaining-=250;
  if(remaining<=0){try{onArrival()}finally{clearInterval(walkTimeout)}}
 },250)
}
function stopWalk(){clearInterval(walkTimeout);pose=until=0;goal=null;walking=false;held=0;afterWalk=null;dist=gait=guideTravel=guideWeight=0;
 dir=guideSide=guideFacing=S.facing===-1?-1:1
}
function goTo(p,then){
 if(!then&&p===S.position&&!walking)return;
 goal=p;walking=true;afterWalk=then
}
function walkBy(dir){if(view()==='road'&&!modal.open&&!afterWalk)goTo(Math.max(0,Math.min(1,S.position+dir*.21)),null)}
// Position speech in the same CSS pixels as the characters on the path.
function placeSpeech(W,H,ground,size,bx,catX,pandaX,road,guest){
 const bubble=ui.querySelector('.speech');
 if(!bubble)return;
 const hidden=road&&walking;
 if(bubble.hidden!==hidden)bubble.hidden=hidden;
 if(hidden)return;
 const who=bubble.dataset.speaker;
 const target={bear:bx+size*.095,cat:catX+(road?guideFacing:-1)*size*.08,panda:pandaX-size*.08,fox:W*.838-size*.14,leopard:W*.838-size*.155}[who];
 const top=road&&guest&&['fox','leopard'].includes(who)?.94:who==='bear'?1:who==='cat'?.7:.8;
 const width=bubble.offsetWidth;
 const left=Math.max(12,Math.min(W-width-12,target-width*.5));
 const besideBear=left<bx+size*.31&&left+width>bx-size*.31;
 const high=besideBear&&who!=='panda'?1:top;
 const safeTop=ui.querySelector('.sceneSign')?.getBoundingClientRect().bottom??ui.getBoundingClientRect().top;
 const bottom=Math.min(ground-high*size-28,ground-size*top-32);
 const y=Math.max(safeTop+(H>500?22:8),bottom-bubble.offsetHeight);
 const anchor=Math.min(width-35,Math.max(31,target-left));
 const rect=[Math.round(left),Math.round(y),Math.round(anchor)].join('/');
 if(bubble.dataset.at!==rect){
  bubble.dataset.at=rect;
  bubble.style.left=left+'px';bubble.style.top=y+'px';
  bubble.style.setProperty('--pin',anchor+'px');
  bubble.classList.toggle('flipTail',anchor<width*.48)
 }
}
function drawScene(ms){
 requestAnimationFrame(drawScene);
 const dt=Math.min(.05,(ms-last)/1000);last=ms;
 if(document.hidden||view()==='epilogue')return;
 const W=canvas.clientWidth,H=canvas.clientHeight,scale=Math.min(devicePixelRatio,2);
 if(!W||!H)return;
 const scene=view(),home=scene==='home',road=scene==='road',intro=scene==='prologue',isTask=scene==='practice'||scene==='final',study=isTask||scene==='scroll';
 const reduced=S.prefs.reduce,l=home||intro?0:S.retry?Math.min(current().group,4):S.location,c=ctx,small=W<760&&H>560||W/H<1.04;
 const ratio=W/H,t=reduced?1:ms/1000,guest=l===3||l===4;
 const layout=roadLayout(W,H,small,guest);
 if(road&&!modal.open&&!issue&&advanceWalk(dt,layout,reduced))return;
 if(ms-painted<(walking?15:reduced?100:32))return;
 painted=ms;
 if(canvas.width!==Math.round(W*scale)||canvas.height!==Math.round(H*scale)){canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale)}
 c.setTransform(scale,0,0,scale,0,0);
 const ground=Math.min(H*(small&&!study?.848:.813),road||intro?H-Math.max(70,H*.1):H),floor=groundLines[l];
 const h=Math.max(ground/floor,(H-ground)/(1-floor),W/2),w=h*2;
 const mid=road?[.36,.74,.50,.84,.89][l]:home?.60:study?.45:l===1||l===3||l===4?.85:.5;
 const x=-(w-W)*mid,y=ground-h*floor;
 const bg=art('bg'+l);
 if(bg.naturalWidth)c.drawImage(bg,x,y,w,h);
 else{let grad=c.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#9ccdd3');grad.addColorStop(.8,'#ffdea2');grad.addColorStop(1,'#b99156');c.fillStyle=grad;c.fillRect(0,0,W,H)}
 if(!reduced)for(let j=0;j<24;j++){
  const px=(W*(j*.618%1)+24*Math.cos(t*.55+j)+W)%W,py=(H*j/24+t*(l===3?19:12))%H;
  c.beginPath();c.ellipse(px,py,l===3?2:3,l===3?2:1.7,t+j,0,7);c.fillStyle=l===3?'#fff9':'#ffdf95a8';c.fill()
 }
 if(study&&small)return;
 const area=study?Math.min(W*.394,Math.max(W*.363,W-830)):W;
 let size=home?Math.min(H*.455,W*.31):road?layout.size:study?Math.min(H*.35,area*.51):Math.min(H*.38,W*.245);
 if(small&&!study&&!road)size=Math.min(H*.254,W*(home?.46:.34));
 let bx=road?layout.from+S.position*layout.run:study?area*.287:W*(home?.67:.641);
 if(small&&!road)bx=W*(home?.342:.21);
 const span=Math.min(W,H*1.72),pandaX=small?W*.515:W*.5;
 if(intro){
  size=small?Math.min(H*.25,W*.36):Math.min(H*.37,W*.284);
  bx=W*.5-span*(small?.334:.227)
 }
 let catX=bx+size*(road?guideSide*lead:.765);
 if(intro)catX=W*.5+span*(small?.332:.219);
 if(road||intro)placeSpeech(W,H,ground,size,bx,catX,pandaX,road,guest);
 if(road){
  if(guest)grounded(c,'friend'+(l-2),W*.838,ground,size*(l===4?.94:.8));
  if(S.speech&&(walking||!guest)){
   const scroll=art('item5'),sw=size*(guest?.30:.42);
   const sx=guest?W*(ratio>1.92?.925:.838):W*.88;
   const sy=ground-size*((guest?1.025:.23+S.position*.52)+.04*Math.sin(t*2));
   if(scroll.naturalWidth)c.drawImage(scroll,sx-sw/2,sy-sw,sw,sw)
  }
 }
 if(intro){
  grounded(c,'panda',pandaX,ground,size*.79);
  grounded(c,'item8',pandaX-size*.38,ground+size*.024,size*.185)
 }
 const turning=road?1-guideSide**2:0;
 const depth=Math.max(0,turning);
 drawGuide(c,art('friend0'),catX,ground-depth*Math.min(size*.178,H*.047),size*catRatio*(1-depth*.15),
   road?guideFacing:-1,guideTravel,road&&walking&&!reduced?guideWeight:0);
 const jump=ms<until&&pose===4&&!reduced&&!walking;
 const state=road&&walking&&gait>0&&!reduced?'walk':jump?4:scene==='scroll'||ms<until&&pose===2?2:scene==='reward'?7:0;
 if(l>=3||S.rewards.includes(3))prepareScarf();
 const equipped=S.rewards.includes(3)&&wrappedBears;
 const lift=jump?Math.sin(Math.PI*(until-ms)/1150)*63:0;
 drawBear(c,bx,ground,size,road?dir:1,t,dist,state,gait*gait*(3-2*gait),equipped||bears,lift);

}
let audio;
function toggleAudio(){
 try{
  if(S.prefs.sound){audio??=new AudioContext();audio.resume();tone(510)}
  else audio?.suspend()
 }catch{S.prefs.sound=false;warn('Звук недоступен в этом браузере.')}
}
function tone(hz,len=.16,delay=0){
 if(!audio||!S.prefs.sound||document.hidden)return;
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;
 o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len)
}
setInterval(()=>{
 if(!audio||!S.prefs.sound||document.hidden||view()!=='road')return;
 let n=audio.sampleRate*3,b=audio.createBuffer(1,n,audio.sampleRate),d=b.getChannelData(0),v=0;
 for(let j=0;j<n;j++)d[j]=(v=.93*v+.07*(Math.random()*2-1))*Math.sin(Math.PI*j/n)**2*.08;
 const src=audio.createBufferSource();src.buffer=b;src.connect(audio.destination);src.start()
},4500);
