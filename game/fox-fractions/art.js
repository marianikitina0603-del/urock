'use strict'
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),bg=new Image()
bg.src='library.webp'
const ink='#381f19',paper='#ffe6af',gold='#ecb759',pine='#10574d',red='#bc4431',pi=Math.PI,S=Math.sin,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>cl(x)**2*(3-2*cl(x))
let t=0,scene='',since=0,paused=false,film=0,chapterArt=0
function pose(name){scene=name;since=t}
function group(x,y,s,r,fn){c.save();c.translate(x,y);c.scale(s,s);c.rotate(r);fn();c.restore()}
function paint(p,f,h=ink,w=2){if(f){c.fillStyle=f;c.fill(p)}if(h){c.strokeStyle=h;c.lineWidth=w;c.stroke(p)}}
function path(d,...a){paint(new Path2D(d),...a)}
function oval(x,y,a,b,...z){let p=new Path2D();p.ellipse(x,y,a,b,0,0,pi*2);paint(p,...z)}
function line(x,y,a,b,h,w=2){path('M'+x+' '+y+'L'+a+' '+b,null,h,w)}
const captions=[
[0,'Так вот откуда всё это…'],[10,'Волчонок вырезал узор на дверцах.'],[15,'Барашек вязал шарф для долгих вечеров.'],[20,'Пандочка спрятала между страницами золотой лист.'],[25,'А Мишка принёс мёд. Одну баночку он так и оставил на пне.'],[30,'Сегодня я наконец узнал историю своей библиотеки.'],[34,'Тук-тук-тук… Кто там?'],[42,'— Мы думали, ты уже нашёл нашу книгу!'],[50,'— Только сегодня!'],[56,'Оказывается, она построена не только из дерева, бумаги и чернил.'],[64,'Она построена из маленьких частей большой дружбы.'],[72,'Самые прекрасные истории складываются из маленьких частей, которыми мы делимся друг с другом.']]
const atlas={}
for(let key of ['fox','things','friends','places','party']){
 let im=atlas[key]=new Image()
 im.onload=()=>draw()
 im.onerror=()=>warn('Не удалось загрузить часть иллюстраций. Задачи доступны. Обновите страницу для повторной загрузки.')
 im.src=key+'.webp'
}
const items={mail:[28,55,369,285],spread:[413,97,429,228],cover:[907,23,294,358],leaf:[63,436,304,358],cup:[432,496,374,284],honey:[876,431,334,370],scarf:[13,837,389,402],wool:[456,850,353,377],book:[886,836,309,398]}
const foxParts=[[27,9,609,556],[635,9,609,556],[49,618,567,624],[617,591,617,265],[658,854,529,182],[759,1048,284,193]]
const parts=[
 [[16,31,297,267],[10,335,303,320],[11,706,301,165],[24,939,278,243]],
 [[322,32,307,264],[314,352,315,307],[318,707,307,162],[332,936,275,243]],
 [[640,19,293,283],[630,345,308,313],[630,703,307,165],[650,936,288,247]],
 [[935,49,318,247],[937,329,317,326],[940,694,305,171],[962,937,281,242]]]
function sprite(sheet,b,x,y,w,h=w*b[3]/b[2],r=0,mirror=false){
 let im=atlas[sheet];if(!im.naturalWidth)return
 group(x,y,1,r,()=>{if(mirror)c.scale(-1,1);c.drawImage(im,...b,-w/2,-h/2,w,h)})
}
function prop(k,x,y,w,r=0){sprite('things',items[k],x,y,w,undefined,r)}
function plate(key,i){
 let im=atlas[key]
 if(im.naturalWidth)c.drawImage(im,4+627*(i%2),4+627*Math.floor(i/2),619,619,0,0,600,600)
}
function room(stars=false){
 if(bg.naturalWidth)c.drawImage(bg,0,0,600,600)
 for(let i=0;i<64;i++){
 let x=403+i*59%190,y=(i*89+t*(stars?0:173))%348
 if(stars)oval(x,y,1.5,1.5,paper,null)
 else line(x,y,x-2,y+12,'#dcffff47',1)}
 let g=c.createRadialGradient(512,299,4,512,299,130);g.addColorStop(0,'#ffcf6d55');g.addColorStop(1,'#ffcf6d00');oval(512,299,130,130,g,null)
}
function shadow(x,y,w,h){
 group(x,y,1,0,()=>{c.scale(1,h/w);let g=c.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,'#241005bb');g.addColorStop(1,'#180d0300');oval(0,0,w,w,g,null)})
}
function reach(k,x,y,tx,ty,thickness){
 let len=Math.hypot(tx-x,ty-y),a=Math.atan2(ty-y,tx-x)
 let w=Math.max(len*1.35,thickness*1.12),box=k?parts[k-1][2]:foxParts[4]
 group(x,y,1,a,()=>{if(Math.cos(a)<0)c.scale(1,-1);sprite(k?'friends':'fox',box,len*.48,0,w,thickness)})
}
function foxFace(x,y,w,r){
 let blink=!state.reduced&&(t%9.1<.14||Math.abs(t%9.1-4.1)<.083)
 sprite('fox',foxParts[+blink],x,y,w,undefined,r)
}
function critter(k,x,y,size,opts={}){
 let {walk=0,sit=0,flip=false,tilt=0,left,right,hold,mirrorHead=false}=opts
 let phase=t*8.6,step=S(phase)*walk,bob=Math.abs(step)*5+S(t*2.7)*1.5
 shadow(x,y+size*158,91*size,16*size)
 group(x,y,size,0,()=>{
 if(flip)c.scale(-1,1)
 let delta=-bob+sit*23
 if(!k)sprite('fox',foxParts[3],-73,95+delta,127,undefined,-.31+.1*S(t*2),true)
 for(let i of [-1,1]){
 let lift=walk*Math.max(0,i*Math.cos(phase)),dy=157-lift*17
 let px=24*i+step*i*11+sit*13
 if(k){
 let [bx,by,bw,bh]=parts[k-1][3],split=[.52,.51,.51,.51][k-1]
 let piece=i<0?[bx,by,bw*split,bh]:[bx+bw*split,by,bw*(1-split),bh]
 sprite('friends',piece,px,dy-40+sit*9,53,85-17*sit,.17*step*i-.32*sit)
 }else sprite('fox',foxParts[5],px,dy-21,55,54,-.22*lift)
 }
 group(0,delta,1,0,()=>{
 if(k)sprite('friends',parts[k-1][1],k===2||k===3?-10:0,66,k==1?130:139,133)
 else sprite('fox',foxParts[2],0,70,111)
 if(hold)prop(hold,10,75,75,.05*S(t*2))
 for(let i of [-1,1]){
 let p=i<0?left:right
 if(p===false)continue
 let [a,b]=p||[hold?10+i*29:i*52-i*step*18,hold?84:103]
 reach(k,i*40,49,a,b,k?42:36)}
 let r=tilt+.026*S(t*1.8+k)
 if(k)sprite('friends',parts[k-1][0],0,-21,166,undefined,r,mirrorHead)
 else foxFace(0,-23,167,r)
 })
 })
}
function page(p){
 let a=pi*p,h=S(a),x=300+137*Math.cos(a),y=404-66*h,X=300+168*Math.cos(a),Y=526-86*h
 if(p>.001&&p<.999){
 let sheet=new Path2D('M300 412 Q'+(300+(x-300)*.65+40*h)+' '+(386-h*70)+' '+x+' '+y+' Q'+(x+32*h)+' '+(y+76)+' '+X+' '+Y+' Q'+(300+(X-300)*.65+58*h)+' '+(506-h*126)+' 300 539Z')
 let g=c.createLinearGradient(300,535,x,y)
 g.addColorStop(0,'#be8547');g.addColorStop(.32,'#f1bc7d');g.addColorStop(.7,'#ffe7b7');g.addColorStop(1,'#fff4d8')
 paint(sheet,g,'#9b5b28',1.2)
 c.save();c.clip(sheet)
 for(let i=1;i<=9;i++){
 let f=i/11,sy=412+127*f,ex=x+(X-x)*f,ey=y+(Y-y)*f
 path('M300 '+sy+' Q'+((ex+300)*.5+36*h)+' '+((sy+ey)*.5-27)+' '+ex+' '+ey,null,'#a85e284d',1.4)}
 c.restore()}
 return [x,y]
}
// The shoulder sits under the cheek. Keep the paw at a constant scale
// and vary only the length of the orange forearm as the page turns.
function readingPaw(sx,sy,tx,ty,side){
 const im=atlas.fox
 if(!im.naturalWidth)return
 const angle=Math.atan2(ty-sy,tx-sx),dist=Math.hypot(tx-sx,ty-sy)
 const cuff=Math.max(9,dist-38)
 group(sx,sy,1,angle,()=>{
  c.scale(1,side)
  c.drawImage(im,658,854,323,182,-26,-35,cuff+27,70)
  c.drawImage(im,980,854,207,182,cuff,-35,69,70)
 })
}
function reader(mode,u){
 let turn=mode=='turn',p=turn?ease((u-.39)/.71):0,m=turn?ease((u-.16)/.23)*(1-ease((u-1.10)/.20)):0
 let lean=44*p*m,breath=2*S(t*2.1),cx=263-lean
 let tea=mode=='tea',hint=mode=='hint'
 sprite('fox',foxParts[3],129,421,232,undefined,-.4+.06*S(t*2),true)
 sprite('fox',foxParts[2],cx,389+breath,213)
 let tilt=.03+.02*S(t*1.8)+(mode=='think'?-.18:turn?.09-.18*p:mode=='yes'?.12*S(u*7):0)
 if(bg.naturalWidth)c.drawImage(bg,0,975,1254,279,0,466.5,600,133.5)
 shadow(299,533,258,64)
 prop('spread',300,479,433)
 let [a,b]=page(p),xx=382+(a-382)*m,yy=417+(b-417)*m
 let lx=161-44*m*ease((p-.42)/.4),ly=431+18*m
 if(mode=='read'||mode=='write'){xx=257+122*(u*.32%1);yy=437+Math.floor(u*.32)%4*18}
 if(mode=='scarf'){prop('scarf',450,399,157);xx+=62*ease(u);yy-=50*ease(u)}
 if(tea||hint){prop(tea?'cup':'book',278,411,tea?138:108,-.08);xx=330;yy=420;lx=224;ly=423}
 if(mode=='letter'){
 let f=ease(u),z=ease((u-.65)/.7)
 group(300,471-25*f,1,-.06,()=>{
 if(z>0){c.save();c.translate(0,-51*z);c.fillStyle='#ffedcd';c.fillRect(-78,-49,156,101);prop('leaf',0,-20,47);c.restore()}
 prop('mail',0,12,217)})
 xx=395;yy=485-25*f;lx=203;ly=477-25*f}
 if(mode=='paste'){
 let yp=366+99*ease(u);group(386,yp,1,-.12,()=>{c.fillStyle=paper;c.fillRect(-47,-38,94,76)
 if(chapterArt<4&&atlas.places.naturalWidth)c.drawImage(atlas.places,(chapterArt%2)*627+32,Math.floor(chapterArt/2)*627+90,560,442,-43,-34,86,68)
 else prop(chapterArt==5?'cover':'mail',0,0,51)})
 xx=422-33*ease(u-1);yy=yp-22-25*ease(u-1)}
 if(mode=='write')line(xx-14,yy+11,xx+51,yy-91,ink,5)
 readingPaw(cx-50-14*p*m,312+breath-9*m,lx,ly,-1)
 readingPaw(cx+57,315+breath-9*m,xx,yy,1)
 foxFace(cx-5,202+breath-9*m,327,tilt)
 if(tea)for(let i=-1;i<=1;i++)path('M'+(271+i*13)+' 379q'+(15*S(t*2+i))+' -18 0 -33t0 -26',null,'#fff7',2)
}
function memory(k,u){
 plate('places',k-1)
 let q=S(5*u)
 if(k==1){
 prop('honey',133,324,88)
 critter(1,206+57*u,316,1.28,{walk:1,hold:'honey'});return}
 if(k==3){
 let f=ease(u/1.6)
 critter(3,227,292,1.42,{right:[94,27+q*19],tilt:q*.052})
 group(362,331+q*27,1,.65,()=>{
 line(0,22,0,-87,'#4e2816',15);line(0,22,0,-87,'#d58a45',10)
 line(-26,-74,26,-74,ink,34);line(-26,-74,26,-74,'#9b7952',28);line(-26,-81,26,-81,'#e1ba76',5)})
 if(f==1)oval(417,263,7+2*q,7+2*q,'#ffec9880',null)}
 if(k==4){
 critter(4,351,295,1.54,{left:[-37,62+q*10],right:[37,62-q*10],tilt:q*.055,flip:true})
 prop('scarf',351,458,132)
 for(let i of [-1,1])line(351+i*60,391-i*q*17,351-i*45,323+i*q*17,paper,4)
 path('M350 468Q320 546 211 501',null,'#9f301a',4)
 prop('wool',185,495,109)}
 if(k==2){
 let f=ease(u/2)
 critter(2,246,291,1.48,{right:[68+31*f,42+48*f],tilt:.055*q})
 if(bg.naturalWidth&&atlas.places.naturalWidth)c.drawImage(atlas.places,631,456,619,165,0,439,600,161)
 shadow(404,526,179,38)
 prop('spread',403,475,270)
 prop('leaf',347+44*f,355+89*f,85,.33)
 prop('book',515-28*ease(u/3),312+151*ease((u-2.2)/2),96,.17)}
}
function party(u,tea=false,credits=false){
 let f=ease(u/4),sit=ease((u-1)/2),a=S(u*3)
 plate('party',tea?2:1)
 critter(1,99+f*10,tea?315:309,.98,{sit:tea?sit:0,walk:u<2?1:0,hold:tea?'':'honey',right:credits?[12,28+a*5]:undefined})
 critter(3,528-32*f,311,.95,{flip:true,hold:tea?'':'cover',left:tea?[-66+a*8,88]:undefined,sit:credits?1:0})
 critter(2,238,tea?213:209,.82,{hold:tea?'':'book',left:tea?[-18,131+a*9]:undefined})
 critter(4,382,tea?207:203,.85,{flip:true,hold:tea?'':'wool',right:tea?[46,83+a*7]:undefined,tilt:.08*a})
 critter(0,tea?305:134+167*f,tea?349:366,.96,{walk:!tea&&u<4?1:0,left:tea?[-34,86]:[-58-49*ease(u-4),49-28*ease(u-4)+a*7],right:tea?[36,84]:[58+49*ease(u-4),49-28*ease(u-4)-a*7]})
 if(tea){
 if(atlas.party.naturalWidth){
 c.save();c.beginPath();c.ellipse(300,537,297,128,0,0,pi*2);c.clip();c.drawImage(atlas.party,632,687,615,315,0,405,600,269);c.restore()}
 for(let i=0;i<5;i++)prop('cup',109+94*i,486+26*S(i*2),72)
 prop('cup',227,353+12*a,80,.8+a*.2);if(a>-.4)line(234,374,205,486,'#ebac60',3)
 prop('wool',431,345+102*ease(u/5)+a*4,80,a*.23)
 prop('honey',305,540,76)}
}
function door(u,shelf){
 let p=shelf?S(pi*cl(u/5)):ease(u/5),a=ease((u-5)/1.35)
 if(shelf)plate('places',2)
 else{plate('party',0);c.save();c.globalAlpha=a;plate('party',1);c.restore()}
 critter(0,110+243*p,278+55*ease(u)-38*S(pi*cl(u)),1.08,{walk:p>.03&&p<.98?1:0,flip:shelf&&u>2.5,right:p>.82?[56,-38]:undefined})
}
function movie(u){
 if(u<10){room();reader('read',u)}
 else if(u<30)memory([3,4,2,1][Math.floor((u-10)/5)],u%5)
 else if(u<35){room();reader('write',u-30)}
 else if(u<42)door(u-35,false)
 else if(u<56)party(u-42)
 else if(u<72)party(u-56,true)
 else {party(u-72+4,true,true);let a=ease((u-72)/3)
 if(a<1){prop('spread',300,494,395);page(a)}
 group(300,481,1,-.14,()=>{c.globalAlpha=a;prop('cover',0,0,163)})}
}
function draw(){
 c.setTransform(canvas.width/600,0,0,canvas.width/600,0,0);c.lineJoin=c.lineCap='round'
 c.imageSmoothingQuality='low'
 c.fillStyle='#153931';c.fillRect(0,0,600,600)
 let u=t-since
 if(scene=='film')return movie(film)
 room()
 if(scene=='art'){
 if(chapterArt<4)memory([1,2,3,4][chapterArt],2.35)
 else if(chapterArt==4)party(6)
 else reader('paste',2)
 }else if(scene=='shelf'&&u<5)door(u,true)
 else reader(scene,u)
}
let audio,noise,beat=-1
function sound(f=310,d=.22,vol=.035){
 if(!audio||!state.sound||paused||document.hidden)return
 let o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime
 o.frequency.value=f;g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.0001,now+d);o.connect(g).connect(audio.destination);o.start();o.stop(now+d)}
function audioStart(){
 try{
 if(!audio){audio=new AudioContext();let b=audio.createBuffer(1,audio.sampleRate,audio.sampleRate),v=b.getChannelData(0)
 for(let j=1;j<v.length;j++)v[j]=.87*v[j-1]+.13*(Math.random()*2-1)
 noise=audio.createGain();let n=audio.createBufferSource();n.buffer=b;n.loop=true;n.connect(noise).connect(audio.destination);n.start()}
 if(state.sound&&!paused&&!document.hidden)audio.resume();else audio.suspend()
 noise.gain.value=.056
 }catch{}
}
function score(){
 if(!audio)return
 noise.gain.value=scene=='film'?.056*(1-ease((film-60)/10)):scene=='turn'&&t-since<1?.29:.056
 let b=Math.floor(film*2)
 if(scene=='film'&&beat!=b){beat=b
 if([67,68,69].includes(b))sound(105,.18,.12)
 else if(b>=20&&b<30)sound(164,.1)
 else if(b>=20&&b%2==0)sound([294,370,440,554,494,440,330,370][b/2%8],1.6,.026)}
}
