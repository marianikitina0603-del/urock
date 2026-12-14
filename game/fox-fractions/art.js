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
function box(x,y,a,b,f,r=3,h=ink){let p=new Path2D();p.roundRect(x,y,a,b,r);paint(p,f,h)}
function line(x,y,a,b,h,w=2){path('M'+x+' '+y+'L'+a+' '+b,null,h,w)}
function shade(a,b,y=80){let g=c.createLinearGradient(-60,y,65,-40);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function prop(k,x,y,s=1,r=0){group(x,y,s,r,()=>{
 if(k=='cup'||k=='tea'){oval(21,-2,10,10,null,gold,5);box(-21,-14,42,36,paper,11);oval(0,-12,20,5,'#8e4320');for(let i=-1;i<2;i++)path('M'+(i*10)+' -18 q12 -10 0 -18 t0 -17',null,'#fff6',2)}
 if(k=='honey'){oval(0,3,33,32,'#b76029');box(-30,-27,60,11,gold);path('M-28 -18Q-20 1 -11 -9Q0 -19 6 6Q14 18 18 -7L27 -18Z','#ffbf28');oval(-10,10,6,4,paper,null)}
 if(k=='book'||k=='stand'){box(-39,-28,78,56,k=='book'?'#225979':'#ac6838');box(-32,-22,64,44,null,2,gold);path('M0 -15L13 0L0 15L-13 0Z',gold);line(-26,-27,-26,27,gold)}
 if(k=='wool'){oval(0,0,26,26,red);for(let i=-2;i<=2;i++)path('M-19 -15Q'+(i*17)+' 0 18 17',null,'#f49970');path('M18 18q22 28 45 4t40 4',null,red,4)}
 if(k=='leaf'){path('M-24 24Q-36 -16 29 -30Q32 24 -24 24Z','#d58d28');line(-32,32,21,-21,ink);for(let j=0;j<3;j++)line(-17+j*11,17-j*11,-18+j*11,-2-j*11,ink)}
 if(k=='scarf'){box(-24,-62,48,124,red);for(let j=-54;j<60;j+=26)path('M-23 '+j+'l12 9 11 -9 12 9 11 -9',null,paper,5);for(let j=-20;j<=20;j+=8)line(j,61,j,76,red,4)}
 if(k=='stump'){box(-54,-32,108,75,'#79402c',10);for(let j=-45;j<50;j+=15)line(j,-20,j-3,35,ink,3);oval(0,-30,54,14,'#daa365');oval(0,-30,36,9,null,'#905133')}
 if(k=='shelf'){box(-84,-123,168,246,'#79412b');box(-76,-115,152,230,'#ab6538');for(let j of [-44,44])box(j-26,-97,52,194,'#683523');prop('stand',0,0,1.3)}
})}
const skins=[['#a73819','#ff963c'],['#583128','#ae6d40'],['#872722','#ef7434'],['#41505a','#a7b3b0'],['#c4b397','#fffae2']]
function critter(k,x,y,size,opts={}){
 let {walk=0,sit=0,look=0,tilt=0,left,right,hold,hide=false,smile=0,ears=0}=opts
 let v=t*10,step=S(v)*walk,bob=Math.abs(step)*6+S(t*2.7)*1.3,dy=-bob+sit*24
 group(x,y+dy,size,0,()=>{
 let [dark,light]=skins[k],fur=shade(dark,light),paw=k==4?'#795343':k==3?'#3b4144':'#40221c',cream='#ffebbf'
 if(k==0||k==2||k==3)group(-21,102,1,S(t*2)*.10,()=>{
 path('M0 25Q-114 62 -123 -56Q-94 -24 -54 -26Q-11 -28 0 25Z',fur)
 path('M-123 -56Q-109 -40 -76 -29L-81 -17L-68 -21L-78 3L-69 1L-77 23Q-117 4 -123 -56',cream)})
 if(k==1&&walk)box(-72,34,72,82,'#416238',20)
 if(!hide)for(let i of [-1,1]){
 let a=i*24+i*step*21+sit*14,b=154-Math.max(0,i*Math.cos(v))*walk*18-sit*23+bob/size
 line(i*21,97,a,b,dark,28);oval(a+5,b,21,11,paw)}
 oval(0,77,55,61,fur)
 path('M-43 38Q-34 96 0 119Q38 93 41 36Z',cream,null)
 group(look*5,0,1,tilt+S(t*1.6)*.025,()=>{
 for(let i of [-1,1])group(i*48,-35,1,i*(.12+S(t*2+k)*.03+.16*ears),()=>{
 if(k==1||k==4){oval(i*6,k==1?-8:22,26,24,fur);oval(i*6,k==1?-8:22,15,14,dark)}
 else {c.scale(i,1);path('M-35 -1Q8 -61 24 -65Q38 -19 20 24Z',fur);path('M-14 -7L19 -49Q26 -22 14 6Z','#ffcb88',null);path('M16 -58L24 -65L28 -38Z',paw,null)}})
 if(k==1||k==4||k==2)oval(0,0,70,62,k==4?'#bf926e':fur)
 else{
 path('M-87 25L-75 10L-83 12Q-67 -1 -61 -23Q-47 -54 -9 -54L4 -65L4 -56L23 -61L18 -53Q58 -46 67 -8L82 11L73 10L88 26Q39 53 0 59Q-51 52 -87 25Z',fur)
 path('M-85 25Q-58 5 -34 22Q-12 37 0 24Q14 37 34 22Q57 5 85 25L68 29L75 32Q28 54 0 59Q-36 53 -75 32L-66 29Z',cream,null)}
 if(k==4)for(let j=-3;j<=3;j++)oval(j*17,-49+j*j*2,20,21,cream,null)
 if(k==2)for(let i of [-1,1]){oval(i*34,-22,21,13,cream,null);oval(i*32,7,18,21,'#56281d',null);oval(i*28,34,21,12,cream,null)}
 if(k==1||k==4||k==2)oval(0,28,34,23,cream,null)
 let blink=(t+k*.41)%9.1<.14||Math.abs((t+k*.41)%9.1-4.1)<.07
 for(let i of [-1,1]){
 let X=i*31+look*9
 if(blink)line(X-8,6,X+8,6,ink,3)
 else{oval(X+look*4,7,8,12,ink);oval(X+look*4-2,2,3,4,'white',null)}
 if(k==0||k==2){oval(X,3,26,28,'#ffecac29',ink,4);path('M'+(X-18)+' -10q5 -9 14 -9',null,'#fff9',3);line(X+i*26,0,i*71,-6,ink,3)}
 }
 if(k==0||k==2)path('M'+(look*9-5)+' 3q5 -7 10 0',null,ink,3)
 group(look*17,25,1,0,()=>{path('M-10 0Q0 -6 10 0Q9 7 0 10Q-9 7 -10 0',ink);path('M0 9q0 12 14 '+(smile?-1:5),null,ink,2.4);oval(-3,1,3,1,'#fffa',null)})
 })
 function arm(i,a,b){
 let bx=i*39,by=52,dx=a-bx,dy=b-by,L=Math.hypot(dx,dy)
 group(bx,by,1,Math.atan2(dy,dx),()=>{
 path('M0 -15Q'+L*.55+' -22 '+L+' -11L'+L+' 12Q'+L*.45+' 21 0 16Q-20 0 0 -15',fur)
 oval(L,0,19,14,paw);line(L+6,-7,L+10,-3,'#ac7052');line(L+6,1,L+10,5,'#ac7052')})}
 if(hold)prop(hold,0,83,.96)
 for(let i of [-1,1]){
 let p=i<0?left:right
 if(p!==false)arm(i,...(p||[i*(hold?29:51)-i*step*20,hold?88:104]))}
 })
}
function room(stars=false){
 if(bg.naturalWidth)c.drawImage(bg,0,0,600,600)
 else box(0,0,600,600,pine)
 for(let i=0;i<64;i++){
 let x=403+i*59%190,y=(i*89+t*(stars?0:173))%348
 if(stars)oval(x,y,1.5,1.5,paper,null)
 else line(x,y,x-2,y+12,'#dcffff47',1)}
 let g=c.createRadialGradient(512,299,4,512,299,130);g.addColorStop(0,'#ffcf6d55');g.addColorStop(1,'#ffcf6d00');oval(512,299,130,130,g,null)
}
function book(p=0,close=false){
 oval(300,537,227,35,'#190e0977',null)
 path('M128 441L470 441L511 553Q394 539 300 566Q195 539 89 553Z',pine,ink,5)
 for(let i of [-1,1])group(300,0,1,0,()=>{c.scale(i,1)
 for(let j=12;j>=0;j-=4)group(0,j,1,0,()=>path('M0 446Q64 410 167 430L202 529Q88 508 0 546Z',j?'#d8ae6f':shade('#e8b868','#fff0bc'),'#91613c',1))
 for(let j=0;j<7;j++)path('M17 '+(452+j*11)+'q60 -23 '+(124+j*4)+' -9',null,'#a9674488',2)})
 let a=pi*p,h=S(a),x=300+167*Math.cos(a),y=430-86*h,X=300+202*Math.cos(a),Y=529-h*107
 if(p>0&&p<1)path('M300 446Q'+(300+(x-300)*.64+55*h)+' '+(414-h*68)+' '+x+' '+y+'Q'+(x+58*h)+' '+(y+74)+' '+X+' '+Y+'Q'+(300+(X-300)*.65+65*h)+' '+(502-h*140)+' 300 546Z',close?pine:shade('#d09b59','#fff3c9'),'#855630')
 return [x,y]
}
function reader(mode,u){
 let turn=mode=='turn',p=turn?ease((u-.39)/.71):0,m=turn?ease((u-.16)/.23)*(1-ease((u-1.10)/.20)):0
 let a=300+167*Math.cos(pi*p),b=430-86*S(pi*p),xx=389+(a-389)*m,yy=420+(b-420)*m
 if(mode=='read'||mode=='write'){xx=254+116*(u*.33%1);yy=454+Math.floor(u*.33)%4*14}
 if(mode=='scarf'){prop('scarf',444,380,1.2);xx+=55*ease(u);yy-=50*ease(u)}
 let tea=mode=='tea',hint=mode=='hint'
 critter(0,281-54*m*p,296,1.48,{hide:true,look:turn?.8-1.6*p:mode=='read'&&u>6?.9:.24,tilt:mode=='think'?-.18:turn?.1-.18*p:mode=='yes'?.12*S(u*7):.04,smile:mode=='yes'||tea,ears:mode=='write'&&u>3?1:0,left:tea?[-26,77]:[-60,82],right:false})
 book(p)
 if(tea||hint)prop(tea?'cup':'book',292,411,1.75)
 if(mode=='letter'){group(300,468-70*ease(u),1,0,()=>{box(-80,-47,160,94,paper);path('M-80 -47L0 '+(15-130*ease(u-.45))+'L80 -47Z','#e7bb78');oval(0,10,15,15,[red,pine,'#79412b','#963955','#ac6520',ink][chapterArt])})}
 if(mode=='paste'){
 let yyPic=346+128*ease(u),xPic=392
 group(xPic,yyPic,1,-.12,()=>{box(-43,-32,86,64,paper,3,'#a06930');prop(['honey','leaf','stand','scarf','book','leaf'][chapterArt],0,0,chapterArt==3?.4:.76)})
 xx=423-32*ease(u-1);yy=yyPic-25-24*ease(u-1)
 }
 if(mode=='letter'){xx=368;yy=485-70*ease(u)}
 if(tea||hint){xx=336;yy=417}
 if(mode=='write')line(xx-15,yy+7,xx+45,yy-95,ink,6)
 // Shoulder and fingertip share the paper's exact coordinates throughout the turn.
 let shoulder=338-54*m*p,elbowX=shoulder+(xx-shoulder)*.42,elbowY=397+(yy-397)*.5+17
 let d='M'+shoulder+' 371 Q'+elbowX+' '+elbowY+' '+xx+' '+yy
 path(d,null,ink,43);path(d,null,shade('#a43c1a','#ff8a36'),38)
 oval(xx,yy-3,27,21,'#41261f');for(let j=-1;j<2;j++)line(xx+j*10,yy+5,xx+j*10+2,yy+11,'#97614a',2)
}
const captions=[
[0,'Так вот откуда всё это…'],[10,'Волчонок вырезал узор на дверцах.'],[15,'Барашек вязал шарф для долгих вечеров.'],[20,'Пандочка спрятала между страницами золотой лист.'],[25,'А Мишка принёс мёд. Одну баночку он так и оставил на пне.'],[30,'Сегодня я наконец узнал историю своей библиотеки.'],[34,'Тук-тук-тук… Кто там?'],[42,'— Мы думали, ты уже нашёл нашу книгу!'],[50,'— Только сегодня!'],[56,'Оказывается, она построена не только из дерева, бумаги и чернил.'],[64,'Она построена из маленьких частей большой дружбы.'],[72,'Самые прекрасные истории складываются из маленьких частей, которыми мы делимся друг с другом.']]
function memory(k,u){
 let q=S(5*u)
 if(k==1){
 box(0,0,600,600,'#325553')
 for(let j=0;j<20;j++){let x=j*83%600;box(x,0,24,485,'#243d35');oval(x,120,54,151,'#376447',null)}
 oval(300,552,520,124,'#85904d',null);prop('stump',138,462,1.45);prop('honey',138,383);critter(1,182+64*u,327,1.2,{walk:1,hold:'honey',look:.84});return}
 box(0,0,600,600,['','','#24453c','#71503b','#774532'][k])
 for(let i=0;i<12;i++)line(i*52,0,i*52,600,'#170f1630',4)
 box(24,30,250,235,'#cb965a',10);box(37,43,224,208,'#31585a')
 for(let j=0;j<18;j++)oval(50+j*67%200,60+j*51%170,2,2,gold,null)
 box(0,450,600,180,'#a76437')
 if(k==3){
 prop('shelf',416,306,1.68);critter(3,180,302,1.23,{right:[113,27+q*23],look:.8,tilt:q*.07});prop('stand',140,514,.86)
 group(320,335+q*28,1,.6,()=>{box(-6,-45,12,100,gold);box(-29,-54,58,25,'#494c49')})}
 if(k==4){
 prop('scarf',145,285,1.72);critter(4,335,273,1.52,{left:[-37,66+q*12],right:[37,66-q*12],tilt:q*.055})
 prop('scarf',330,456,1.13)
 for(let i of [-1,1])line(335+i*60,374-i*q*18,335-i*45,300+i*q*17,paper,5)
 prop('wool',479,484,1.75)}
 if(k==2){
 let f=ease(u/2)
 for(let i=0;i<4;i++)prop('leaf',89+i*44,181-i*17,.86,i*.5)
 critter(2,246,286,1.4,{look:.5,right:[65+32*f,42+48*f],tilt:.09*q})
 for(let i=0;i<3;i++)prop('book',421,503-i*34,1.2)
 prop('leaf',337+45*f,351+55*f,.94,.33);prop('book',432,245+125*ease((u-2.2)/2),1.2,.25*(1-ease(u/4)))}
}
function party(u,tea=false,credits=false){
 let f=ease(u/4),sit=ease((u-1)/2),a=S(u*3)
 if(!tea){box(126,56,460,457,'#1f3938',105,gold);for(let i=0;i<12;i++)oval(142+i*38,116+44*S(i*.27),7,8,gold,null)}
 else {box(117,428,105,72,red,28);box(473-36*ease(u/3),280,116,206,'#964e31',28,gold)}
 critter(1,101+f*72,319+sit*18,.97,{sit:tea?sit:0,walk:u<4?1:0,hold:tea?'': 'honey',right:credits?[10,35+a*6]:undefined,look:.6})
 critter(3,530-38*f,298,.92,{hold:tea?'':'stand',left:tea?[-66+a*8,88]:undefined,look:-.6,sit:credits?1:0})
 critter(2,251,226,.8,{hold:tea?'':'book',right:tea?[50,90+a*9]:undefined,look:.4})
 critter(4,398,220,.86,{hold:tea?'':'wool',left:tea?[-46,83+a*7]:undefined,tilt:.09*a})
 critter(0,70+237*f,tea?339:373,.92,{walk:u<4?1:0,smile:1,look:a*.5,left:tea?[-34,86]:[-58-41*ease(u-4),49-28*ease(u-4)+a*7],right:tea?[36,84]:[58+43*ease(u-4),49-28*ease(u-4)-a*7]})
 if(tea){
 oval(300,491,290,70,'#87452a',gold,4)
 for(let i=0;i<5;i++)prop('cup',109+92*i,478+25*S(i*2),.87)
 prop('tea',223,394+12*a,1.38,.8+a*.2);if(a>-.4)line(249,408,293,446,'#ebac60',4)
 prop('wool',421,352+101*ease(u/5)+a*4,1,a*.32)}
}
function door(u,shelf){
 let p=shelf?S(pi*cl(u/5)):ease(u/5),a=ease((u-4)/2)
 box(368,120,215,389,'#20373a',36,gold)
 if(shelf)prop('shelf',469,316,1.43)
 else group(580,131,1,0,()=>{c.scale(1-.8*a,1);box(-201,0,201,370,'#823e26',22,gold);box(-174,32,151,296,'#64301f',12,gold);oval(-174,208,12,12,gold)})
 box(35,302,143,156,red,31,gold)
 critter(0,106+246*p+76*a*(shelf?0:1),287+51*ease(u)-38*S(pi*cl(u)),1.03,{walk:p>.03&&p<.98?1:0,look:shelf&&u>2.5?-.85:.83,right:p>.85?[56+(shelf?0:69*a),5]:undefined})
}
function movie(u){
 room(u>65)
 if(u<10){prop('scarf',130,351,1.08);reader('read',u)}
 else if(u<30)memory([3,4,2,1][Math.floor((u-10)/5)],u%5)
 else if(u<35)reader('write',u-30)
 else if(u<42)door(u-35,false)
 else if(u<56)party(u-42)
 else if(u<72)party(u-56,true)
 else {party(u-72+4,true,true);let a=ease((u-72)/3)
 group(0,8,1,0,()=>{book(a,true);if(a>=1){box(88,419,424,148,pine,12,gold);box(100,431,400,123,null,6,gold);prop('leaf',302,493,1.4)}})}
}
function draw(){
 c.setTransform(canvas.width/600,0,0,canvas.width/600,0,0);c.lineJoin=c.lineCap='round'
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
