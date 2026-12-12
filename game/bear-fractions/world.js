const $=s=>document.querySelector(s),canvas=$('#world'),ctx=canvas.getContext('2d');
function images(folder,n){return Array.from({length:n},(_,i)=>{let v=new Image;v.src='assets/'+folder+'/'+i+'.webp';return v})}
const bears=images('characters',9),items=images('items',9),places=images('backgrounds',5);
let gait=0;
let pos=0,goal=0,facing=1,distance=0,then=0,arrive=null,pose=0,poseUntil=0,held=0,idle=0,lastPaint=0;
function act(n,ms=1200){pose=n;poseUntil=performance.now()+ms}
function go(x,fn){goal=x;arrive=fn;idle=0;poseUntil=0}
function jump(x){gait=0;distance=0;pos=goal=x;held=0;arrive=null;poseUntil=idle=0;facing=1}
const floorAt=[.8,.793,.78,.85,.85];
function frame(ms){
 requestAnimationFrame(frame);
 let dt=Math.min(.05,(ms-then)/1000);then=ms;
 if(document.hidden)return;
 const W=canvas.clientWidth,H=canvas.clientHeight,scale=Math.min(2,devicePixelRatio);
 if(!W||!H)return;
 const home=view==='home',l=home?0:S.loc,solve=view==='task'||view==='intro',end=view==='finish',stop=$('#modal').open;
 const ground=H*(home&&W<H?.87:solve&&W<700?.98:.806);
 const height=Math.max(W*.58,ground/floorAt[l],(H-ground)/(1-floorAt[l]))+1,width=height*2;
 const size=Math.min(height*.49,H*(home?(W<H?.35:.51):solve&&W<700?.7:.355),W*(home?.56:.41));
 const span=Math.min(width*(l===4?.50:.72),size*4.3),start=Math.max(size*.55,width*(l===4?.635:.85)-span);
 if(held&&!stop&&view==='road')goal=held>0?limit():0;
 let moving=Math.abs(goal-pos)>1e-6&&!stop;
 if(moving){
 facing=Math.sign(goal-pos);
 const left=Math.abs(goal-pos)*span/size;
 const speed=.78*Math.min(1,.32+gait,.28+left*5);
 let step=Math.min(Math.abs(goal-pos),dt*size*speed/span);
 gait=Math.min(1,gait+dt*6,Math.max(0,left*6));
 if(pref.reduce)step=Math.abs(goal-pos);
 pos+=step*facing;const before=distance;distance+=step*span*398/size;
 if(Math.floor(before/(stride/2))!==Math.floor(distance/(stride/2)))tone(108,.08);
 if(Math.abs(pos-goal)<1e-6){
 pos=goal;moving=false;idle=0;gait=0;distance=0;let fn=arrive;arrive=null;
 if(fn){fn();return}
 }
 }else if(!stop){
  idle+=dt;
  gait=Math.max(0,gait-dt*6);
  if(!gait)distance=0;
 }
 if(ms-lastPaint<(moving?15:pref.reduce?100:32))return;lastPaint=ms;
 if(canvas.width!==Math.round(W*scale)||canvas.height!==Math.round(H*scale)){canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale)}
 const c=ctx;c.setTransform(scale,0,0,scale,0,0);
 const t=ms/1000,u=pref.bg&&!pref.reduce?t:0;
 const wx=start+pos*span,offset=home?(width-W)*.45:Math.min(width-W,Math.max(0,wx-W*(end?.37:.25+pos*.4)));
 let bx=home?W*(W<H?.51:.754):wx-offset;
 if(solve&&W>=700)bx=Math.min(bx,(W-Math.min(550,W*.54))*.45);
 const top=ground-floorAt[l]*height;
 c.fillStyle='#badff1';c.fillRect(0,0,W,H);
 c.drawImage(places[l],-offset,top,width,height);
 function img(i,x,y,h){c.drawImage(items[i],x-h/2,y-h,h,h)}
 function oval(x,y,a,b,color,r=0){c.beginPath();c.ellipse(x,y,a,b,r,0,7);c.fillStyle=color;c.fill()}
 if([0,3,4].includes(l))for(let i=0;i<4;i++)oval((u*5+i*30)%(W+200)-100,H*.17+Math.sin(i)*10,60,13,'#fff5');
 for(let i=0;i<28;i++){
 let x=(i*.618%1)*W,y=ground-H*(.2+.49*Math.sin(i*17)**2);
 if((l===2||l===4)&&i<21){y=ground-H*(.14+.27*(i%9)/9)+Math.sin(u*2+i)*3;oval(x+Math.sin(u+i)*18,y,9+7*Math.sin(i+u),1.2,'#ffffffe0')}
 else oval(x+Math.sin(u+i)*11,y+Math.cos(u+i)*12,2,2,'#fff6b8bf')
 }
 if(l===2){
 const edge=start+span*limit()+size*.26;
 for(let x=-offset-45;x<edge-offset;x+=41){
 c.fillStyle='#56301c';c.fillRect(x,ground-7,43,29);
 c.fillStyle=x%3<1?'#bd8042':'#cd9550';c.fillRect(x,ground-9,39,19);
 c.fillStyle='#ffe2a1';c.fillRect(x,ground-9,39,3);oval(x+9,ground+3,2,2,'#56301c')
 }
 for(let x=-offset;x<edge-offset;x+=165){c.fillStyle='#65391e';c.fillRect(x,ground+16,20,H);c.fillStyle='#a76935';c.fillRect(x+4,ground+22,7,H)}
 }
 for(let i=0;i<(l===3?6:2);i++){
 const x=W*(.52+.32*Math.sin(i*7+u*.44)),y=ground-H*(.32+.089*Math.cos(i*13+u*.9))+Math.sin(u*3+i)*8;
 let bee=l===3||l===1;
 for(let j of [-1,1])oval(x+5*j,y-6,bee?5:7,(bee?6:10)+4*Math.cos(u*14),bee?'#fffce5db':i?'#ffb329':'#8cdaff',.6*j);
 oval(x,y,bee?8:2,5,'#4e2c14');if(bee)for(let j of [-4,2])oval(x+j,y,2,4,'#ffb929')
 }
 let state=moving||gait>0?'walk':ms<poseUntil?pose:end&&l===4?(pref.reduce?7:[7,4,8,7][Math.floor(t*1.4)%4]):idle>32&&!home?6:0;
 if(l===4){
 let px=end?bx+size*.81:width*.81-offset;
 img(end&&!pref.reduce?1+Math.floor(t*1.4)%2:0,px,ground,size*.88);
 if(end)loot().forEach((i,j)=>img(i,bx+size*(.15+.27*j),ground+size*.15,size*.32))
 }
 if(state===5){img(reward[l]??3,bx+size*(.58-.22*Math.min(1,1-(poseUntil-ms)/700)),ground-size*.4,size*.27)}
 drawBear(c,bx,ground,size,home?-1:facing,pref.reduce?1:t,distance,pref.reduce&&state===4?7:state,gait*gait*(3-2*gait));
 for(let i of [0,1]){
 let h=Math.min(H*.31,W*.29);
 c.save();c.translate(i*W+(width-W-2*offset)*.056,-.02*H);c.scale(i?1:-1,1);c.rotate(Math.sin(u*.8+i)*.049);img(8,-h*.26,h*.94,h);c.restore();
 if(l!==2){c.save();c.translate(i*W+(width-W-2*offset)*.1,H);c.rotate(Math.sin(u*1.4+i)*.056);img(7,0,h*.27,h);c.restore()}
 }
}
let audio;
function soundOn(){if(pref.volume){audio??=new AudioContext();audio.resume()}}
function tone(freq,d=.18,delay=0,bg=false){
 if(!audio||!pref.volume||bg&&!pref.ambient)return;
 let o=audio.createOscillator(),g=audio.createGain(),s=audio.currentTime+delay;
 o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*(bg?1.32:.92),s+d);
 g.gain.setValueAtTime(.00001,s);g.gain.linearRampToValueAtTime(pref.volume*(bg?.00023:.0012),s+.025);g.gain.exponentialRampToValueAtTime(.00001,s+d);
 o.connect(g).connect(audio.destination);o.start(s);o.stop(s+d)
}
setInterval(()=>{
 if(!audio||!pref.volume||!pref.ambient||document.hidden)return;
 if(S.loc!==2&&S.loc!==4){tone(1630,.18,0,true);tone(1980,.22,.21,true)}
 const n=audio.sampleRate*3,b=audio.createBuffer(1,n,audio.sampleRate),data=b.getChannelData(0);
 let v=0;for(let i=0;i<n;i++)data[i]=(v=.93*v+.07*(Math.random()*2-1))*Math.sin(Math.PI*i/n)**2;
 let src=audio.createBufferSource(),g=audio.createGain();g.gain.value=pref.volume*([2,4].includes(S.loc)?.004:.001);src.buffer=b;src.connect(g).connect(audio.destination);src.start()
},4500)
