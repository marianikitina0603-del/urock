/* Theatre Square: visual-only controllers, no storage or task mutations. */
const TheatreScenes=(()=>{
const tau=2*Math.PI,mix=(a,b,k)=>a+(b-a)*k,ease=f=>{f=R.clamp(f,0,1);return f*f*(3-2*f)};
const cfg={
 T01:{x:3025,y:452,cy:338,period:4,d:2.8,family:'CycleTransform'},
 T02:{x:3690,y:450,cy:390,period:6,d:3.6,family:'DelayAndSync'},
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
 const beats=[1,2,3].map((n,i)=>e===null?mix(Math.sin(tau*t*n/6+i*.8),Math.sin(tau*t/1.5),f):Math.sin(mix(tau*t*n/6+i*.8,tau*t/1.5,f)));
 const opening=(1+Math.cos(tau*phase))/2;
 const open=e!==null?mix((1+Math.cos(tau*start/4))/2,1,ease(e/.85)):mix(opening,1,f);
 const balloonOrder=[0,1,2].map(i=>f===1?i:(i+1+Math.floor(phase*4)%2)%3);
 const arc=e===null?(t%8)/8:R.clamp(e/c.d,0,1);
 return {id,f,bad,t,phase,period:c.period,less,elapsed:e,angle,direction:e!==null?2*e/c.d-1:2*f-1,beats,open,mime:e!==null&&e>=.85&&e<5.85&&!less,
 balloonOrder,birdOffset:less?[0,0]:[mix(0,104*Math.sin(tau*arc),f),mix(0,-29*(1-Math.cos(tau*arc)),f)],frame: f===0?'legs':e!==null&&e<1.85?'giraffe':e!==null?'raccoon':'giraffe'};
}
function sprite(g,name,x,y,h){const im=images[name],w=h*im.width/im.height;g.drawImage(im,x-w/2,y-h,w,h)}
function arrow(g,x,y,dx,dy){line(g,[[x,y],[x+dx,y+dy]],'#614c39',2.4);const a=Math.atan2(dy,dx);line(g,[[x+dx-7*Math.cos(a-.6),y+dy-7*Math.sin(a-.6)],[x+dx,y+dy],[x+dx-7*Math.cos(a+.6),y+dy-7*Math.sin(a+.6)]],'#614c39',2.4)}
function backdrop(g){
 const left=2880,right=4080,grad=g.createLinearGradient(left,0,right,H);grad.addColorStop(0,'#c7b9a2');grad.addColorStop(.4,'#e1d4bc');grad.addColorStop(1,'#cbbda2');
 g.fillStyle=grad;g.fillRect(left,0,right-left,H);
 g.fillStyle='#cec0a3';g.fillRect(left,338,right-left,H-338);
 const tiles=['#d8cbb1','#d0bea5','#c6b59e','#e0d1b6','#cdbfa9','#d4c7af'];g.save();g.beginPath();g.rect(left,338,right-left,H-338);g.clip();
 for(let row=0;row<24;row++){const y=346+row*23;for(let x=left-22+(row%2)*24;x<right;x+=48)rounded(g,x+1,y+1,46,21,3,tiles[Math.floor(rand()*tiles.length)],'#b9ab94')}
 g.restore();g.fillStyle='#e2d2b7';g.fillRect(left,348,right-left,46);line(g,[[left,394],[right,394]],'#a9957b',3);
 for(let x=left+12;x<right;x+=40)line(g,[[x,354],[x,390]],'#c5b49b',1.2);
 for(let i=0;i<5600;i++)ellipse(g,left+rand()*(right-left),400+rand()*(H-400),.6+rand(),.5+rand()*.65,i%2?'rgba(75,61,44,.04)':'rgba(255,244,204,.09)');
 shadow(g,3480,383,524,19,.17);g.drawImage(images['theatre-facade'],2940,35,1080,360);
}
function clockDraw(g,s){
 const x=3025,y=452,cy=287;
 shadow(g,x,y,38,7,.19);sprite(g,'theatre-clock',x,y,224);
 // The original face is blank. The two independent hands share its fixed pivot.
 // Printed Roman numerals stay visible on the painted face.
 for(const [a,r,w] of [[s.angle/4,12,2.7],[s.angle,20,1.8]])line(g,[[x,cy],[x+Math.sin(a)*r,cy-Math.cos(a)*r]],'#473b31',w);
 ellipse(g,x,cy,2.5,2.5,'#805d42');
 if(s.less&&s.bad){g.strokeStyle='#65492e';g.lineWidth=2;g.beginPath();g.arc(x,cy,27,-.8,Math.PI*1.35,true);g.stroke();arrow(g,x-13,cy-24,-6,9)}
}
function orchestra(g,s){
 const x=3690,y=450;shadow(g,x,y,110,12,.2);rounded(g,x-113,y-22,226,22,6,'#a47c56','#76543d');rounded(g,x-115,y-26,230,9,3,'#c4a17a','#866446');
 const players=[['hedgehog',x-72,97],['mouse',x,104],['squirrel',x+72,102]];
 for(let i=0;i<3;i++){const [name,px,h]=players[i],beat=s.beats[i],py=y-17;shadow(g,px,py,22,5,.15);sprite(g,'theatre-'+name,px,py,h);const k=s.less?0:beat*6;
  if(i===0){ellipse(g,px+9,py-40,11,7,'#b57642');line(g,[[px+9,py-42],[px+26,py-53]],'#7a4f35',5);line(g,[[px-14,py-48],[px+23+k,py-28+k]],'#d1a26f',2.2);ellipse(g,px-9,py-45+k*.3,5,6,'#aa8b70')}
  if(i===1){line(g,[[px+7,py-60],[px+16+k*.35,py-25]],'#4d433b',5);for(let n=0;n<3;n++)ellipse(g,px+10+n*2,py-53+n*7,1.2,1.2,'#d4b28b');ellipse(g,px+14+k*.3,py-40,5,5,'#b49a7e')}
  if(i===2){rounded(g,px+2,py-35,31,24,5,'#a95745','#795139');ellipse(g,px+17,py-34,16,6,'#f0d7b3');for(const d of [-1,1]){line(g,[[px+d*10,py-43+d*k],[px+17+d*8,py-35-Math.max(0,d*k)]],'#966b46',2.4);ellipse(g,px+d*10,py-43+d*k,4,4,'#a47750')}}
  const pulse=s.less?1:Math.max(.15,(beat+1)/2);g.save();g.globalAlpha=.5+.5*pulse;const count=s.less&&s.bad?i+1:1;for(let j=0;j<count;j++){line(g,[[px-8+(j-1)*7,py-h-4],[px-8+(j-1)*7,py-h-13-pulse*4]],'#8b6841',2.6);ellipse(g,px-11+(j-1)*7,py-h-4,4,2.6,'#8b6841')}g.restore();
 }
}
function silhouette(g,x,y,t,i){const gait=Math.sin(t*5+i*2),wave=Math.sin(t*3+i*1.8);g.save();g.translate(x,y);const ink='#201e26';ellipse(g,0,-31,10,10,ink);ellipse(g,0,-16,11,17,ink);for(const d of [-1,1]){line(g,[[d*3,-8],[d*7+gait*d*5,0],[d*8+gait*d*9,8]],ink,6);line(g,[[d*6,-25],[d*15,-22+wave*d*7],[d*20,-25+wave*d*11]],ink,5)}g.restore()}
function stage(g,s){
 const x=3440,y=445;shadow(g,x,y,108,10,.21);sprite(g,'theatre-stage',x,y,216);
 g.save();g.beginPath();g.roundRect(x-73,y-157,146,117,6);g.clip();const back=g.createLinearGradient(x,y-157,x,y-40);back.addColorStop(0,'#46363b');back.addColorStop(1,'#a07860');g.fillStyle=back;g.fillRect(x-74,y-158,148,120);
 ellipse(g,x,y-49,65,13,'#c4a07b');if(s.mime){for(let i=0;i<2;i++)silhouette(g,x+(i?32:-32)+Math.sin(s.elapsed*1.9+i)*10,y-57,s.elapsed,i)}
 const w=73*(1-s.open)+8;for(const d of [-1,1]){const xx=d===-1?x-74:x+74-w,grad=g.createLinearGradient(xx,0,xx+w,0);grad.addColorStop(0,'#864a43');grad.addColorStop(.48,'#bc7461');grad.addColorStop(1,'#73403c');g.fillStyle=grad;g.fillRect(xx,y-158,w,117);for(let j=0;j<7;j++)line(g,[[xx+j*w/7,y-157],[xx+j*w/7+2,y-46]],'rgba(80,34,32,.31)',1.5)}
 g.restore();if(s.less&&s.bad){arrow(g,x-14,y-100,-36,0);arrow(g,x+14,y-100,36,0);arrow(g,x-48,y-79,30,0);arrow(g,x+48,y-79,-30,0)}
}
function poster(g,s){
 const x=3210,y=410;shadow(g,x,y,58,8,.16);sprite(g,'theatre-poster',x,y,112);
 const xx=x-31+14*s.f,yy=y-94;g.save();rounded(g,xx,yy,57,78,3,'#f2dfb6','#87684a');g.fillStyle='#704c3e';g.textAlign='center';g.font='600 10px Georgia';g.fillText('ТЕАТР',xx+28,yy+14);
 for(const d of [-1,1]){ellipse(g,xx+28+d*12,yy+36,10,13,d===1?'#ba8162':'#9d5a48');for(const j of [-1,1])ellipse(g,xx+28+d*12+j*4,yy+33,2,1.6,'#f2dfb6');line(g,[[xx+25+d*12,yy+42],[xx+28+d*12,yy+43+3*d],[xx+31+d*12,yy+42]],'#f2dfb6',1.8)}
 for(let i=0;i<3;i++)line(g,[[xx+9,yy+56+i*5],[xx+48,yy+56+i*5]],'#b79c72',1.5);
 if(s.bad>.001){g.save();g.globalAlpha=s.bad;rounded(g,x-45,yy-3,36,85,2,'#bdad93','#a49176');for(let i=0;i<5;i++)line(g,[[x-44,yy+10+i*15],[x-10,yy+10+i*15]],'#9e8c73',1);g.setLineDash([4,3]);g.strokeStyle='#66513b';g.lineWidth=1.5;g.strokeRect(xx,yy,Math.max(1,36-14*s.f),78);g.restore()}g.restore()
}
const colors=['#b85d52','#bc9c52','#769a86'],ink='#715d45';
function pattern(g,x,y,p,r){g.save();g.strokeStyle='#f9ebce';g.fillStyle='#f9ebce';g.lineWidth=2.2;g.beginPath();g.ellipse(x,y,r,r*1.2,0,0,tau);g.clip();if(p===0){for(let j=-2;j<=2;j++)line(g,[[x-r,y+j*8],[x+r,y+j*8-4]],'#f9ebce',2.3)}else if(p===1){for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)ellipse(g,x+j*9,y+k*10,2,2,'#f9ebce')}else{for(let j=-1;j<=1;j++)line(g,[[x+j*10-4,y+5],[x+j*10,y-4],[x+j*10+4,y+5]],'#f9ebce',2)}g.restore()}
function balloons(g,s){
 const x=3015,y=690;shadow(g,x,y,39,7,.2);rounded(g,x-30,y-11,60,11,4,'#9b7955','#725337');rounded(g,x-5,y-63,10,58,3,'#ab865e','#75573e');
 for(let i=0;i<3;i++){const bx=x+(i-1)*34+(s.less?0:Math.sin(s.t*1.3+i)*3),by=y-112-(i%2)*24+(s.less?0:Math.sin(s.t*1.8+i)*3),p=s.balloonOrder[i];line(g,[[x+(i-1)*6,y-50],[bx+(i-1)*3,by+23]],ink,1.3);rounded(g,x+(i-1)*13-5,y-58,10,13,2,colors[i]);pattern(g,x+(i-1)*13,y-52,i,5);const grad=g.createRadialGradient(bx-7,by-9,1,bx,by,24);grad.addColorStop(0,'#ead5ba');grad.addColorStop(.6,colors[p]);grad.addColorStop(1,colors[p]);ellipse(g,bx,by,21,26,grad);pattern(g,bx,by,p,20);ellipse(g,bx,by+26,3,3,colors[p]);}
}
function bird(g,x,y,t,i,less,bad){const flap=less?.55:Math.sin(t*12+i*1.2),wing=flap*13;g.save();g.translate(x,y);const shade=['#7b8182','#96958f','#8a8a91'][i%3];for(const d of [-1,1]){g.fillStyle=shade;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(d*13,-10+wing,d*24,-16+wing);g.quadraticCurveTo(d*18,3+wing*.5,d*5,5);g.closePath();g.fill();line(g,[[d*7,0],[d*15,-2+wing*.6]],'#5a6265',2)}ellipse(g,0,0,10,6,'#a2a19a');ellipse(g,9,-3,5,5,'#7c8587');ellipse(g,11,-4,1.1,1.1,'#413b34');line(g,[[14,-2],[18,-1]],'#9b7253',1.8);if(less&&bad){line(g,[[-26,-8],[-29,-16]],ink,1.6);line(g,[[26,-8],[29,-16]],ink,1.6)}g.restore()}
function pigeons(g,s){for(let i=0;i<6;i++){const x=3400+(i%3-1)*52+(i>=3?20:0)+s.birdOffset[0],y=610+Math.floor(i/3)*36+(i%2)*9+s.birdOffset[1];shadow(g,x,y+34,16,3,.1);bird(g,x,y,s.t,i,s.less,s.bad)}}
function portrait(g,name,x,y,w,h,legs=false){const im=images[name],sx=legs?im.width*.18:im.width*.20,sy=legs?im.height*.68:im.height*.025,sw=im.width*(legs?.66:.65),sh=im.height*(legs?.30:.58);g.save();g.beginPath();g.roundRect(x,y,w,h,4);g.clip();g.fillStyle='#d5c6a9';g.fillRect(x,y,w,h);g.drawImage(im,sx,sy,sw,sh,x,y,w,h);g.restore()}
function photographer(g,s){
 const x=3883,y=660,im=s.frame==='legs'?'giraffe-photo':s.elapsed!==null?'giraffe-happy':(s.less||Math.sin(s.t*.7)<0?'giraffe-idle':'giraffe-photo');
 shadow(g,x,y,39,8,.17);sprite(g,im,x,y,150);const px=3975,py=645;
 shadow(g,px,py,29,6,.16);for(const d of [-1,1])line(g,[[px,py-68],[px+d*20,py]],'#836044',5);line(g,[[px,py-68],[px,py]],'#6f503a',4);
 rounded(g,px-50,py-129,100,75,7,'#695342','#4d3b31');portrait(g,s.frame==='raccoon'?'raccoon-idle':'giraffe-idle',px-44,py-123,88,63,s.frame==='legs');
 for(const d of [-1,1])for(const v of [-1,1])line(g,[[px+d*36,py-91+v*24],[px+d*36,py-91+v*29],[px+d*28,py-91+v*29]],'#fff0d6',2);
 if(s.less&&s.bad){g.save();g.setLineDash([4,3]);g.strokeStyle='#f5ecd7';g.lineWidth=2;g.strokeRect(px-19,py-119,38,39);g.restore()}
}
const draw={T01:clockDraw,T02:orchestra,T03:stage,T04:poster,T05:balloons,T06:pigeons,T07:photographer};
let clockEpoch=null,birdEpoch=null;
function resetPhases(){clockEpoch=birdEpoch=null}
function begin(id,time){if(id==='T01')clockEpoch=time;if(id==='T06')birdEpoch=time}
function add(g,list,visible){for(const [id,c] of Object.entries(cfg))if(visible(c.x,c.y,220))list.push({id:id+'-target',y:c.y,draw:()=>{const elapsed=repair?.id===id&&!reduced?clock-repair.start:null;const s=state(id,clock,reduced?(active(id)?0:1):fraction(id,c.d),reduced,elapsed);if(!reduced&&!active(id)&&elapsed===null){if(id==='T01'&&clockEpoch!==null)s.angle=tau*(clock-2*clockEpoch-c.d)/4;if(id==='T06'&&birdEpoch!==null){const a=tau*(clock-birdEpoch-c.d)/8;s.birdOffset=[104*Math.sin(a),-29*(1-Math.cos(a))]}}draw[id](g,s)}})}
function preview(id,node,replay=false,fixed=false){
 const c=cfg[id];if(!c)return false;const view=document.createElement('canvas');view.width=600;view.height=250;view.className='scene-preview';view.setAttribute('role','img');view.setAttribute('aria-label',fixed?R.names[id]+': объект исправлен':R.descriptions[id]);node.append(view);const g=view.getContext('2d'),elapsedPreview=previewClock(),less=reduced||!replay,zoom=['T01','T03'].includes(id)?1.05:1.32;
 function paint(now){if(!view.isConnected)return;const t=elapsedPreview(now),e=replay&&!less&&t>=.6&&t<.6+c.d?t-.6:null,f=fixed||replay&&(less||t>=.6)?less||e===null?1:e/c.d:0;g.setTransform(1,0,0,1,0,0);g.fillStyle='#d4c5a9';g.fillRect(0,0,600,250);g.translate(300,125);g.scale(zoom,zoom);g.translate(-c.x,-c.cy);g.drawImage(scene,0,0);draw[id](g,state(id,t,f,less,e));if(replay&&!less&&t<.8+c.d)requestAnimationFrame(paint)}
 requestAnimationFrame(paint);return true
}
let soundEnabled=true,cue=null;try{soundEnabled=localStorage.getItem('raccoon-theatre-sound')!=='off'}catch{}
function stopCue(){if(cue){cue.pause();cue.currentTime=0}}
function playCue(){if(!soundEnabled||document.hidden||typeof Soundscape!=='undefined'&&!Soundscape.unlocked||typeof Prefs!=='undefined'&&(!Prefs.get('effects')||Prefs.get('effectsVolume')===0))return false;try{stopCue();cue=new Audio(typeof THEATRE_AUDIO_DATA==='string'?THEATRE_AUDIO_DATA:'assets/theatre-orchestra.mp3');cue.volume=typeof Prefs!=='undefined'?Prefs.get('effectsVolume')/100:.55;cue.play().catch(()=>{});return true}catch{return false}}
function setSound(v){soundEnabled=!!v;if(!soundEnabled)stopCue();try{localStorage.setItem('raccoon-theatre-sound',soundEnabled?'on':'off')}catch{}}
return {cfg,state,duration,begin,resetPhases,backdrop,add,preview,playCue,stopCue,setSound,get soundEnabled(){return soundEnabled},get cue(){return cue}};
})();
