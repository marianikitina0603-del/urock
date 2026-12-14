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
for(let key of ['fox','things','poses','friends','places','party']){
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
// Integrated torso, elbows and held object. Offsets align the neck and hips,
// excluding the backpack and the tails from the body centre.
const carried={
 honey:[0,0,-10,161],book:[1,0,-17,169],cover:[2,0,-17,166],
 wool:[0,1,-7,160],cup:[1,1,0,151],tea:[2,1,0,153]
}
// Inner shoulder anchors follow the rib cage, not the sprite bounds
// (the wolf and panda have a tail on one side of the image).
const shoulders=[[-23,26,43],[-32,34,48],[-18,34,47],[-16,27,42],[-32,32,45]]
function reach(k,x,y,tx,ty,thickness,side=Math.sign(x)){
 const im=k?atlas.friends:atlas.fox
 if(!im.complete||!im.naturalWidth)return
 const [sx,sy,sw,sh]=k?parts[k-1][2]:foxParts[4]
 const len=Math.hypot(tx-x,ty-y)
 // Keep the tip round at short distances. Bend the elbow a little
 // outwards on approach, and downwards when the paw is raised.
 const ex=(x+tx)/2+side*(1+5*ease((ty-y+10)/30)),ey=(y+ty)/2+(k===3&&x>0&&tx>80?21:Math.min(11,Math.abs(tx-x)*.22))
 const a=Math.atan2(ty-ey,tx-ex),r=Math.min(len*.29,k?12:10)
 const wx=tx-r*Math.cos(a),wy=ty-r*Math.sin(a)
 const cut=k===4?.72:k===0?.61:.66
 const h=thickness,steps=22
 for(let j=0;j<steps;j++){
  const u=(j+.5)/steps,v=1-u
  const dx=2*(v*(ex-x)+u*(wx-ex)),dy=2*(v*(ey-y)+u*(wy-ey))
  const width=Math.hypot(dx,dy)/steps+1.6,height=h*(1-v**4)
  group(x*v*v+2*ex*u*v+wx*u*u,y*v*v+2*ey*u*v+wy*u*u,1,Math.atan2(dy,dx),()=>{
   c.scale(1,side)
   c.drawImage(im,sx+sw*(.19+j*(cut-.19)/steps),sy,sw*(cut-.19)/steps+1,sh,-width/2,-height/2,width,height)
  })
 }
 group(wx,wy,1,a,()=>{
  c.scale(1,side)
  c.drawImage(im,sx+sw*cut-2,sy,sw*(1-cut)+2,sh,-2,-h/2,2*r+4,h)
 })
}
function foxFace(x,y,w,r){
 let blink=!state.reduced&&(t%9.1<.14||Math.abs(t%9.1-4.1)<.083)
 sprite('fox',foxParts[+blink],x,y,w,undefined,r)
}
// One complete foot per character. The last two values give the ankle
// and sole in source pixels. The two legs in the original atlas overlap.
const limb=[
 ['fox',772,1061,259,1136,1229],
 ['friends',31,1046,137,1104,1169],
 ['friends',345,1049,117,1109,1165],
 ['friends',661,1047,119,1111,1168],
 ['friends',991,1046,89,1122,1164]
]
// Coordinates local to a body travelling from 0 to length in even strides.
// Foot contact is fixed in world coordinates during the stance interval.
function stride(distance,length,i){
 if(!length)return [0,0]
 const count=2*Math.max(1,Math.round(length/52)),unit=length/count
 // Bookend the walk with two half-steps so both feet finish at rest.
 const z=cl(distance/length)*count,n=Math.floor(z+.5)
 const u=cl(n===0?2*z:n===count?1+2*(z-count):z-n+.5)
 const swinging=n%2===0?i===1:i===-1
 const x=swinging?Math.max(0,n-1)+(Math.min(count,n+1)-Math.max(0,n-1))*ease(u):n
 return [x*unit-distance,swinging?S(pi*u)**2:0]
}
function leg(k,i,move,lift,dy,sit){
 let [sheet,x,y,w,joint,sole]=limb[k],im=atlas[sheet]
 if(!im.naturalWidth)return
 const footWidth=[46,47,43,43,32][k],footHeight=(sole-joint)*footWidth/w
 let hip=i*(k===1?20:17),fx=i*[21,23,21,21,20][k]+move+sit*17
 const bottom=157-12*lift-sit*3,ankle=bottom-footHeight,top=dy+79
 shadow(fx,157,footWidth*.71*(1-.35*lift),6-2*lift)
 // Tilt the shin between the hip and ankle, keeping the foot level.
 const base=fx-footWidth*.12
 c.save()
 if(k===1){
  // The neighbouring leg starts at x=158 in the source.
  const edge=fx+footWidth*.37
  c.beginPath();c.moveTo(fx-100,top);c.lineTo(edge+hip-base,top)
  c.lineTo(edge,ankle);c.lineTo(edge,ankle+4);c.lineTo(fx-100,ankle+4);c.clip()
 }
 c.translate(base,ankle)
 c.transform(1,0,(base-hip)/Math.max(1,ankle-top),1,0,0)
 c.drawImage(im,x,y,w,joint-y+3,-footWidth*.38,top-ankle,footWidth,ankle-top+3)
 c.restore()
 if(k===1){
  c.save();c.beginPath();c.moveTo(fx-30,ankle-1);c.lineTo(fx+17,ankle-1)
  c.lineTo(fx+17,ankle+3);c.lineTo(fx+25,ankle+9);c.lineTo(fx+25,bottom+2);c.lineTo(fx-30,bottom+2);c.clip()
 }
 c.drawImage(im,x,joint,w,sole-joint+2,fx-footWidth/2,ankle,footWidth,footHeight+2*footWidth/w)
 if(k===1)c.restore()
}
function critter(k,x,y,size,opts={}){
 let {travel=0,route=0,sit=0,flip=false,tilt=0,left,right,hold,mirrorHead=false}=opts
 let feet=[stride(travel/size,route/size,-1),stride(travel/size,route/size,1)]
 let lift=feet[0][1]+feet[1][1],swing=(feet[0][0]-feet[1][0])*.45
 let delta=-lift*3.3+sit*19+S(t*2.7+k)*.85
 shadow(x,y+size*157,73*size,9*size)
 group(x,y,size,0,()=>{
 if(flip)c.scale(-1,1)
 if(!k){
  const turn=opts.turn||0
  sprite('fox',foxParts[3],-73+61*turn,95+delta,127,undefined,-.31+.1*S(t*2),true)
 }
 leg(k,1,...feet[1],delta,sit)
 leg(k,-1,...feet[0],delta,sit)
 group(-sit*4,delta,1,0,()=>{
 const poseData=carried[hold]
 if(poseData&&atlas.poses.naturalWidth){
 let [col,row,offset,width]=poseData
 sprite('poses',[col*512,row*512,512,512],offset,59,width,150)
 }else{
 // The far shoulder sits behind the apron.
 const behindApron=k===3&&right
 if(behindApron)reach(k,27,34,...right,42)
 if(k)sprite('friends',parts[k-1][1],k===2||k===3?-10:0,66,k==1?130:139,133)
 else sprite('fox',foxParts[2],0,70,111)
 if(hold)prop(hold,10,75,75,.05*S(t*2))
 for(let i of [-1,1]){
 let p=i<0?left:right
 if(p===false||(behindApron&&i>0))continue
 let [a,b]=p||[hold?10+i*29:i*43+i*swing,hold?84:96]
 if(!p&&i>0&&opts.raise){a+=(84-a)*opts.raise;b+=(22-b)*opts.raise}
 const [l,r,sy]=shoulders[k]
 reach(k,i<0?l:r,sy,a,b,k?41:35)}
 }
 let r=tilt+.026*S(t*1.8+k)
 if(k)sprite('friends',parts[k-1][0],0,k===4?-28:-40,153,undefined,r,mirrorHead)
 else foxFace(0,-41,157,r)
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
 return [x+.32*(X-x)+24*h,y+.32*(Y-y)+20*h]
}
// Keep the shoulder inside the orange fur. Follow a quadratic curve to
// the wrist, then rotate the entire paw along its final tangent.
function readingPaw(cx,sy,tx,ty,side){
 const im=atlas.fox
 if(!im.complete||!im.naturalWidth)return
 const sx=cx+side*34+6,ex=cx+side*59,ey=sy+30
 const angle=Math.atan2(Math.max(43,ty-ey),tx-ex)
 const wx=tx-25*Math.cos(angle),wy=ty-25*Math.sin(angle)
 const steps=36
 for(let i=0;i<steps;i++){
  const u=(i+.5)/steps,v=1-u
  const x=v*v*sx+2*u*v*ex+u*u*wx,y=v*v*sy+2*u*v*ey+u*u*wy
  const dx=2*(v*(ex-sx)+u*(wx-ex)),dy=2*(v*(ey-sy)+u*(wy-ey))
  const width=Math.hypot(dx,dy)/steps+1.3,h=57*(1-v**6)
  group(x,y,1,Math.atan2(dy,dx),()=>{
   c.scale(1,side)
   c.drawImage(im,745+i*235/steps,854,235/steps+1,182,-width/2,-h/2,width,h)
  })
 }
 group(wx,wy,1,angle,()=>{
  c.scale(1,side)
  c.drawImage(im,969,854,218,182,-4,-28.5,61,57)
 })
}
function reader(mode,u){
 let turn=mode=='turn',p=turn?ease((u-.39)/.71):0,m=turn?ease((u-.16)/.23)*(1-ease((u-1.10)/.20)):0
 let lean=(48*p-32*(1-p)**3)*m,breath=2*S(t*2.1),cx=263-lean
 let tea=mode=='tea',hint=mode=='hint'
 sprite('fox',foxParts[3],129,421,232,undefined,-.4+.06*S(t*2),true)
 sprite('fox',foxParts[2],cx,389+breath,213)
 let tilt=.03+.02*S(t*1.8)+(mode=='think'?-.18:turn?.09-.18*p:mode=='yes'?.12*S(u*7):0)
 if(bg.naturalWidth)c.drawImage(bg,0,975,1254,279,0,466.5,600,133.5)
 shadow(299,533,258,64)
 prop('spread',300,479,433)
 let [a,b]=page(p),xx=365+(a-365)*m,yy=408+(b-408)*m
 let lx=177+21*m*(1-p)**3-60*m*ease((p-.42)/.4),ly=412+37*m
 if(mode=='read'||mode=='write'){let row=u*.32%4,d=row%1;xx=257+122*(ease(d/.78)-ease((d-.78)/.22));yy=433+15*(Math.floor(row)+(row<3?1:-3)*ease((d-.78)/.22))}
 if(mode=='scarf'){prop('scarf',450,399,157);xx+=50*ease(u);yy-=24*ease(u)}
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
 readingPaw(cx,327+breath,lx,ly,-1)
 readingPaw(cx,327+breath,xx,yy,1)
 foxFace(cx-5,182+breath-9*m,304,tilt)
 if(tea)for(let i=-1;i<=1;i++)path('M'+(271+i*13)+' 379q'+(15*S(t*2+i))+' -18 0 -33t0 -26',null,'#fff7',2)
}
// Draw the panda's paws above the tabletop. Keep the pads at a fixed
// size and bend the forearm between the moving shoulder and the grip.
function pandaPaw(sx,sy,ex,ey,tx,ty){
 const im=atlas.friends
 if(!im.complete||!im.naturalWidth)return
 const angle=Math.atan2(ty-ey,tx-ex)
 const wx=tx-19*Math.cos(angle),wy=ty-19*Math.sin(angle)
 const steps=40
 for(let i=0;i<steps;i++){
  const u=(i+.5)/steps,v=1-u
  const x=v*v*sx+2*u*v*ex+u*u*wx,y=v*v*sy+2*u*v*ey+u*u*wy
  const dx=2*(v*(ex-sx)+u*(wx-ex)),dy=2*(v*(ey-sy)+u*(wy-ey))
  const width=Math.hypot(dx,dy)/steps+1.25,h=(69-7*u)*(1-v**7)
  group(x,y,1,Math.atan2(dy,dx),()=>{
   c.drawImage(im,353+i*182/steps,707,182/steps+1,162,-width/2,-h/2,width,h)
  })
 }
 group(wx,wy,1,angle,()=>c.drawImage(im,527,707,98,162,-4,-31,42,62))
}
function memory(k,u){
 plate('places',k-1)
 let q=S(5*u)
 if(k==1){
 prop('honey',133,324,88)
 const walk=scene=='film'?57*u:0
 critter(1,scene=='film'?206+walk:335,316,1.28,{travel:walk,route:walk?285:0,hold:'honey'});return}
 if(k==3){
 let f=ease(u/1.6)
 group(362,331+q*27,1,.65,()=>{line(0,22,0,-87,'#4e2816',15);line(0,22,0,-87,'#d58a45',10)})
 critter(3,227,292,1.42,{left:[-37,101],right:[94,27+q*19],tilt:q*.052})
 group(362,331+q*27,1,.65,()=>{

 line(-26,-74,26,-74,ink,34);line(-26,-74,26,-74,'#9b7952',28);line(-26,-81,26,-81,'#e1ba76',5)})
 if(f==1)oval(417,263,7+2*q,7+2*q,'#ffec9880',null)}
 if(k==4){
 critter(4,351,295,1.54,{left:false,right:false,tilt:q*.055,flip:true})
 prop('scarf',351,458,132)
 for(let i of [-1,1]){
  const y=414+i*q*10
  line(351+i*68,y+16,351-i*45,323+i*q*17,'#804b26',6)
  line(351+i*68,y+16,351-i*45,323+i*q*17,paper,3)
  reach(4,351+i*44,353+1.31*S(t*2.7+4),351+i*46,y-3,63,i)
 }
 path('M350 468Q320 546 211 501',null,'#9f301a',4)
 prop('wool',185,495,109)}
 if(k==2){
 const f=ease(u/2),lay=ease((u-2.2)/2)
 const bx=219+7*lay,by=442+31*lay,r=.17-.42*lay
 const lx=357+20*f,ly=393+50*f
 const dy=1.48*.85*S(t*2.7+2)
 critter(2,246,291,1.48,{left:false,right:false,tilt:.055*q})
 if(atlas.places.naturalWidth)c.drawImage(atlas.places,631,456,619,165,0,439,600,161)
 shadow(404,526,179,38)
 prop('spread',403,475,270)
 prop('leaf',lx,ly,85,.33)
 shadow(bx,by+54,52,10)
 prop('book',bx,by,96,r)
 pandaPaw(224,342+dy,151,391+31*lay,bx-32*Math.cos(r),by-32*S(r))
 pandaPaw(290,346+dy,312+7*f,399+27*f,lx-27,ly+21)}
}
function stool(x,y){
 group(x,y,1,0,()=>{
 shadow(0,30,67,12)
 const velvet=c.createLinearGradient(-55,0,55,0)
 velvet.addColorStop(0,'#3c1414');velvet.addColorStop(.52,'#ae4f2d');velvet.addColorStop(1,'#481c18')
 path('M-54 0 L-50 24 Q0 44 50 24 L54 0Z',velvet,ink)
 oval(0,0,54,13,'#9b4128',gold)
 path('M-50 20 Q0 39 50 20',null,gold,1.3)})
}
function party(u,tea=false){
 let f=ease(u/4),sit=ease((u-1)/2),a=S(u*3)
 plate('party',tea?2:1)
 if(!tea){
 critter(2,225,279,.81,{hold:'book'})
 critter(4,365,279,.81,{flip:true,hold:'wool',tilt:.06*a})
 critter(1,86,311,.96,{hold:'honey'})
 critter(3,529-27*f,318,.93,{travel:27*f,route:27,flip:true,hold:'cover'})
 const hug=ease(u-4)*(1-ease((u-10)/2))
 critter(0,134+167*f,396,.95,{travel:167*f,route:167,
 left:[-50-47*hug,94-64*hug+a*5],right:[50+47*hug,94-64*hug-a*5]})
 return
 }
 const sip=ease((u-4)/2)*(1-ease((u-8)/2))
 const cupX=184,cupY=361-17*sip+.646*S(t*2.7+2)
 critter(2,186,289,.76,{left:false,right:false,tilt:.055*sip})
 critter(4,416,288,.76,{flip:true,hold:'wool',tilt:.05*a})
 stool(57,418)
 critter(1,72,314,.82,{sit,hold:'tea',tilt:.08*S(pi*sit)})
 stool(543,418)
 critter(3,530,314,.82,{flip:true,sit:ease((u-2)/2),left:[-37,98],right:[67+a*2,93]})
 critter(0,301,302,.81,{hold:'cup',tilt:.055*S(u)})
 if(atlas.party.naturalWidth){
 c.save();c.beginPath();c.ellipse(300,546,268,129,0,0,pi*2);c.clip();c.drawImage(atlas.party,632,687,615,315,30,413,540,269);c.restore()}
 prop('cup',cupX,cupY,57)
 for(let i of [-1,1])reach(2,186+(i<0?-14:24),319+.646*S(t*2.7+2),cupX+i*20,cupY+6,30,i)
 for(let x of [91,509])prop('cup',x,509,57)
 prop('honey',453,550,52)
}
// Close the left board around the spine. Only the visible face of the
// moving board is painted. Keep the stationary pages under the cover.
function closeAlbum(u){
 const p=ease(u/2.7),d=Math.cos(pi*p),lift=33*S(pi*p)
 const x=300-74*ease((p-.45)/.55),y=508,w=148,h=157
 const [sx,sy,sw,sh]=items.spread
 group(x,y,1,0,()=>{
  shadow(0,68,142,18)
  if(d>0){
   sprite('things',[sx+sw/2,sy,sw/2,sh],w/2,0,w,h)
   c.save();c.transform(d,lift/w,0,1,0,0)
   sprite('things',[sx,sy,sw/2,sh],-w/2,0,w,h)
   c.restore()
  }else{
   if(p<1){
    const inset=ease((p-.64)/.34)
    sprite('things',[sx+sw/2,sy,sw/2,sh],w/2,-5*inset,w-28*inset,h-35*inset)
   }
   c.save();c.transform(-d,-lift/w,0,1,0,0)
   sprite('things',items.cover,w/2,0,w,h)
   c.restore()
  }
  if(Math.abs(d)<.05)line(0,-h/2-lift,0,h/2,'#674328',3)
 })
}
function door(u,shelf){
 let p=shelf?ease(u/2.2)*(1-ease((u-2.8)/2.2)):ease(u/5),a=ease((u-5)/1.35)
 if(shelf)plate('places',2)
 else{plate('party',0);c.save();c.globalAlpha=a;plate('party',1);c.restore()}
 critter(0,110+243*p,shelf?333:278+55*ease(u)-38*S(pi*cl(u)),1.08,{travel:243*(shelf&&u>2.5?1-p:p),route:243,turn:shelf?ease(1-Math.abs(u-2.5)/.32):0,flip:shelf&&u>2.5,raise:shelf?ease((u-1.42)/.55)*(1-ease((u-2)/.48)):ease((u-3.5)/1.1)})
}
function movie(u){
 if(u<10){room();reader('read',u)}
 else if(u<30)memory([3,4,2,1][Math.floor((u-10)/5)],u%5)
 else if(u<35){room();reader('write',u-30)}
 else if(u<42)door(u-35,false)
 else if(u<56)party(u-42)
 else if(u<72)party(u-56,true)
 else {party(u-56,true);closeAlbum(u-72)}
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
