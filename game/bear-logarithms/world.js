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
const bears=[0,1,2,3,4,5,6,7].map(i=>[0,2,4,7].includes(i)?art(i):null);
[0,1,2].forEach(i=>art('friend'+i));
art('bg'+(view()==='home'?0:S.location));
for(let n=0;n<9;n++)art('item'+n);
art('panda');
const scrollWalkSeconds=3.2;
let last=0,painted=0,dist=0,gait=0,dir=1,goal=null,walking=false,afterWalk=null,held=0,pose=0,until=0;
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
function stopWalk(){clearInterval(walkTimeout);pose=until=0;goal=null;walking=false;held=0;afterWalk=null;dist=gait=0;dir=1}
function goTo(p,then){goal=p;walking=true;afterWalk=then}
function walkBy(dir){if(view()==='road'&&!modal.open&&!afterWalk)goTo(Math.max(0,Math.min(1,S.position+dir*.21)),null)}
// Position speech in the same CSS pixels as the characters on the path.
function placeSpeech(W,H,ground,size,bx,catX,pandaX,road,guest){
 const bubble=ui.querySelector('.speech');
 if(!bubble)return;
 const hidden=road&&walking;
 if(bubble.hidden!==hidden)bubble.hidden=hidden;
 if(hidden)return;
 const who=bubble.dataset.speaker;
 const target={bear:bx+size*.095,cat:catX-size*.1,panda:pandaX-size*.08,fox:W*.862-size*.14,leopard:W*.862-size*.155}[who];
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
 if(document.hidden)return;
 const W=canvas.clientWidth,H=canvas.clientHeight,scale=Math.min(devicePixelRatio,2);
 if(!W||!H)return;
 const scene=view(),home=scene==='home',road=scene==='road',end=scene==='epilogue',intro=scene==='prologue',isTask=scene==='practice'||scene==='final',study=isTask||scene==='scroll';
 const reduced=S.prefs.reduce,l=home||intro?0:S.retry?Math.min(current().group,4):S.location,c=ctx,small=W<760&&H>560||W/H<1.04;
 const ratio=W/H,t=reduced?1:ms/1000;
 if(road&&!modal.open&&!issue){
  if(held&&!afterWalk)goTo(held<0?0:1,null);
  if(walking){
   const dx=goal-S.position;
   dir=Math.sign(dx)||1;
   const speed=afterWalk?1/scrollWalkSeconds:.64;
   const step=Math.min(Math.abs(dx),reduced?1:dt*speed);
   gait=Math.min(1,gait+dt*7,Math.abs(dx)*24);
   const before=dist;dist+=step*398*(small?1.8:1.55);
   if(Math.floor(before/(stride/2))!==Math.floor(dist/(stride/2)))tone(108,.07);
   S.position+=step*dir;
   if(Math.abs(S.position-goal)<.00001){
    S.position=goal;
    const fn=afterWalk;stopWalk();
    if(fn){fn();return}
    if(S.position===1){onArrival();return}
    save()
   }
  }
 }
 if(ms-painted<(walking?15:reduced?100:32))return;
 painted=ms;
 if(canvas.width!==Math.round(W*scale)||canvas.height!==Math.round(H*scale)){canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale)}
 c.setTransform(scale,0,0,scale,0,0);
 const ground=H*(small&&!study?.853:.813),floor=[.813,.817,.82,.824,.814][l];
 const h=Math.max(ground/floor,(H-ground)/(1-floor),W/2),w=h*2;
 const won=isTask&&S.records[idNow()]?.solved&&!S.records[idNow()].skipped;
 const progress=won&&!reduced&&!small?Math.max(0,Math.min(1,(ms-until)/880)):0;
 const strolling=progress>0&&progress<1&&!modal.open;
 const mid=road?([.36,.74,.50,.84,.89][l]+(S.position-.5)*(small?.14:.24)):home?.60:study?.45+progress*.10:l===1||l===3||l===4?.85:.5;
 const x=-(w-W)*mid,y=ground-h*floor;
 const bg=art('bg'+l);
 if(bg.naturalWidth)c.drawImage(bg,x,y,w,h);
 else{let grad=c.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#9ccdd3');grad.addColorStop(.8,'#ffdea2');grad.addColorStop(1,'#b99156');c.fillStyle=grad;c.fillRect(0,0,W,H)}
 if(!reduced)for(let j=0;j<24;j++){
  const px=(W*(j*.618%1)+24*Math.cos(t*.55+j)+W)%W,py=(H*j/24+t*(l===3?19:12))%H;
  c.beginPath();c.ellipse(px,py,l===3?2:3,l===3?2:1.7,t+j,0,7);c.fillStyle=l===3?'#fff9':'#ffdf95a8';c.fill()
 }
 function sprite(name,cx,feet,height,flip=false,shade=true,tilt=0){
  let img=art(name);
  if(!img.naturalWidth)return;
  c.save();c.translate(cx,feet);
  if(shade){c.fillStyle='#46260e3b';c.beginPath();c.ellipse(0,0,height*.33,height*.041,0,0,7);c.fill()}
  if(flip)c.scale(-1,1);
  c.rotate(tilt);c.drawImage(img,-height/2,-height,height,height);c.restore()
 }
 const area=study?Math.max(W*.36,W-810):W;
 let size=home?Math.min(H*.455,W*.31):road?Math.min(H*.327,W*.29):study?Math.min(H*.35,area*.51):Math.min(H*.38,W*.245);
 if(small&&!study)size=Math.min(H*(road?.234:.254),W*(road?.38:home?.46:.34));
 const guest=l===3||l===4;
 let bx=road?W*(.14+S.position*(guest?.33:.47)):study?area*.326:W*(home?.67:.641);
 if(small&&!road)bx=W*(home?.342:.21);
 if(study&&!small)bx+=size*(progress-.5)*.16;
 if(end){size=small?Math.min(H*.23,W*.31):Math.min(H*.355,W*.21);bx=small?W*.36:W*.735}
 const span=Math.min(W,H*1.72);
 const pandaX=small?W*.515:W*.5;
 if(intro){
  size=small?Math.min(H*.25,W*.36):Math.min(H*.37,W*.284);
  bx=W*.5-span*(small?.334:.227)
 }
 let catX=bx+size*.785;
 if(road)catX=bx+size*.666;
 if(small&&road&&guest)catX=bx+size*.61;
 if(intro)catX=W*.5+span*(small?.332:.219);
 if(end)catX=small?W*.113:W*.603;
 if(road||intro)placeSpeech(W,H,ground,size,bx,catX,pandaX,road,guest);
 let catSize=size*.67;
 if(study&&small)return;
 const jump=ms<until&&pose===4&&!reduced&&!walking;
 const nod=jump?Math.sin((until-ms)*.008)*.07:0;
 if(road){
  const scrollX=W*(.87+(1-S.position)*.01);
  if(!guest&&S.speech)sprite('item5',scrollX,ground-size*(.23+.045*Math.sin(t*2)+S.position*.52),size*.42,false,false);
  else if(guest){
   sprite('friend'+(l-2),W*.862,ground,Math.min(size*(l===4?.94:.8),W*.295),false,true,.025*Math.sin(t*2)+nod);
   if(S.speech)sprite('item5',W*(ratio>1.92?.943:.848),ground-size*(1.025+.04*Math.sin(t*2)),size*.30,false,false)
  }
 }
 if(intro){
  sprite('panda',pandaX,ground,size*.79,false,true,!reduced&&S.speech===1?.027*Math.sin(t*3):0);
  sprite('item8',pandaX-size*.38,ground+size*.036,size*.185)
 }
 if(end){
  sprite('friend2',small?W*.842:W*.907,ground,size*.97,false,true,nod);
  sprite('item7',small?W*.59:W*.822,ground+size*.035,size*.51);
  if(!reduced)for(let j=0;j<3;j++){
   const k=(t*.57+j/3)%1;
   c.beginPath();c.arc((small?W*.59:W*.822)+Math.sin(k*6)*4,ground-size*(.42+.2*k),size*.025*k,0,7);c.fillStyle='rgba(255,255,255,'+(1-k)*.62+')';c.fill()
  }
 }
 sprite('friend0',catX,ground,catSize,end,true,nod+(!reduced&&(intro&&S.speech===3||road&&S.speech===1)&&!walking?.022*Math.sin(t*3):0)+(!reduced&&walking&&!modal.open?Math.sin(afterWalk?2*Math.PI*dist/stride:t*11)*.034:0));
 const state=strolling||walking&&!modal.open?'walk':jump?4:scene==='scroll'||ms<until&&pose===2?2:end||scene==='reward'?7:0;
 if(bears[0].naturalWidth){
  if(!state||typeof state==='number'&&!bears[state]?.naturalWidth)drawBear(c,bx,ground,size,dir,t,0,0);
  else drawBear(c,bx,ground+(state===7?size*.052:state===2?size*.018:0),size,dir,t,strolling?progress*stride:dist,state,strolling?Math.min(1,progress*8,(1-progress)*8):gait*gait*(3-2*gait));
  if(!home&&!intro&&S.rewards.includes(3)&&(!state||state==='walk'||state===7)){
   c.save();c.translate(bx,ground);c.scale(dir*size/398,size/398);
   const knitted=art('item3');
   if(state===7){c.translate(-41,-10);c.rotate(-.08)}
   if(state==='walk'){c.translate(0,-4*gait);c.rotate(.013*Math.sin(dist/stride*6.28))}
   if(knitted.naturalWidth){
    // Use the wool texture of the reward. Keep the two layers tied at the shoulder.
    c.save();c.translate(54,-219);c.rotate(.13);
    c.clip(new Path2D('M-22 0 Q0 -11 22 0 L23 84 Q3 93 -21 85Z'));
    c.drawImage(knitted,96,98,63,104,-27,-1,53,95);c.restore();
    const neck=new Path2D('M-61 -231 Q-70 -248 -49 -246 Q22 -228 86 -244 Q104 -247 99 -216 Q105 -205 90 -201 Q9 -184 -53 -202 Q-65 -209 -61 -231Z');
    c.clip(neck);c.drawImage(knitted,33,45,138,69,-70,-251,178,65)
   }
   c.restore()
  }
 }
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
