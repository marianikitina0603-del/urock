const $=id=>document.getElementById(id)
const actors={
 push:[10,28,494,443,515,28,494,443,1023,28,494,443, 62,505,417,490,566,505,417,490,1071,505,417,490],
 jump:[0,65,412,320,416,79,423,273,860,0,390,410,0,456,416,306,418,456,416,306,838,456,416,306,9,807,401,435,418,807,401,435,838,807,408,435],
 tea:[42,0,350,410,459,0,335,410,856,0,347,410,48,414,350,417,456,414,351,417,954,414,188,417,58,834,297,420,461,834,270,420,865,834,316,420],
 office:[0,0,410,402,420,0,391,402,839,0,397,405, 20,423,390,370,445,432,367,361,834,427,405,368, 35,817,346,430,436,818,348,428,800,930,446,258],
 bear:[0,0,410,387, 418,0,400,390, 847,0,404,390, 0,406,393,386, 431,402,378,380, 846,410,390,381, 0,811,394,426, 424,800,400,429, 838,812,415,422],
 sheep:[0,0,402,431,420,0,375,429,800,0,454,434,0,433,423,376,430,437,348,374,787,440,467,368,0,814,403,440,408,817,398,413,811,810,443,444],
 tiger:[0,0,391,400,405,0,382,399,800,0,454,400,0,401,435,388,437,401,353,388,800,408,454,381,0,810,404,440,412,797,371,440,798,804,456,450],
 giraffe:[0,0,394,405,420,0,380,400,826,0,408,410,0,419,420,389,436,417,351,387,804,422,450,386,0,820,400,427,417,820,384,434,815,820,439,434],
 cat:[0,0,406,398,416,0,417,395,842,0,412,397,0,415,389,385,395,401,452,399,850,405,404,395,0,810,370,444,377,817,455,437,847,810,407,444],
 raccoon:[0,0,420,389,424,0,385,387,812,0,442,388,0,415,396,377,403,409,404,382,809,410,445,381,0,812,410,430,414,808,385,430,802,809,452,436]}
const names=['Карандаш','Яблочная катастрофа','Спящий контролёр','Неудачный ракурс','Чайная пауза','Освободившаяся коробочка','Коллективное ожидание','Общее фото']
const homes={bear:[0,515,289,0],giraffe:[43,270,258,0],tiger:[365,327,208,0],sheep:[452,373,205,2],cat:[242,371,150,0],raccoon:[774,448,205,5]}
// Paint each sheet once and reference it by name in all its frames.
const artSources=[...Object.keys(actors),'studio','props','crouch']
for(const key of artSources){
 let url=key+'.webp'
 if(typeof atlas!=='undefined'){
  const encoded=atlas[key],raw=atob(encoded.slice(encoded.indexOf(',')+1))
  const bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))
 }
 document.documentElement.style.setProperty('--art-'+key,'url("'+url+'")')
}
const props={
 stool:[37,89,320,268],bin:[412,78,263,280],pencil:[718,189,350,63],
 whole:[57,402,260,293],bite:[425,402,248,293],core:[789,402,220,293],
 folder0:[7,803,354,135],folder1:[367,804,349,134],folder2:[724,804,354,134],
 folder3:[8,1147,351,133],copies:[366,1135,353,174],proof:[761,1039,280,344]
}
function tile(key,[x,y,w,h],width,height,left=0,top=0){
 const [W,H]=key==='props'?[1086,1448]:['crouch','push'].includes(key)?[1536,1024]:[1254,1254]
 const n=div('tile')
 Object.assign(n.style,{backgroundImage:'var(--art-'+key+')',backgroundSize:W*100/w+'% '+H*100/h+'%',backgroundPosition:(W===w?0:x*100/(W-w))+'% '+(H===h?0:y*100/(H-h))+'%',aspectRatio:w+'/'+h})
 if(width)Object.assign(n.style,{width:width+'px',height:height+'px',left:left+'px',top:top+'px'})
 return n
}
function sprite(k,i,height){
 const rect=actors[k].slice(i*4,i*4+4)
 return tile(k,rect,height*rect[2]/rect[3],height,0,-height)
}
function decorate(){
 for(const [id,x,y,w,h] of [['stool',795,411,210,126],['bin',12,449,112,112],['pencil',-2,-3,94,17],['copies',674,343,86,35],['proof',-39,-53,78,106]]){
  $(id).replaceChildren(tile('props',props[id],w,h,x,y))
 }
}
const studioSize=new ResizeObserver(items=>{for(const {target,contentRect} of items)target.firstElementChild.style.transform='scale('+contentRect.width/1080+')'})
function place(node,x,y,angle=0,ox=0,oy=0){
 node.style.transform='translate('+x+'px,'+y+'px) translate('+ox+'px,'+oy+'px) rotate('+angle+'deg) translate('+(-ox)+'px,'+(-oy)+'px)'
}
let mountedSession=null
let audioCtx,raf=0,nextScene=0,nextSolo=0,lastInput=0,sceneIndex=0,playing=false,captionTimer,played={}
function unlock(){if(pref.sound&&window.AudioContext){audioCtx??=new AudioContext();audioCtx.resume()}}
document.addEventListener('pointerdown',unlock);document.addEventListener('keydown',unlock)
function sound(f){
 if(!audioCtx||!pref.sound||!pref.volume||document.hidden)return
 const c=audioCtx,t=c.currentTime,o=c.createOscillator(),g=c.createGain()
 o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*.4,t+.12)
 g.gain.value=pref.volume*.14;g.gain.exponentialRampToValueAtTime(.0001,t+.16);o.connect(g).connect(c.destination);o.start();o.stop(t+.5)
}
// A tap and a stroke are mutually exclusive. Repeated strokes keep one continuous purr.
const purrAudio=$('purr'),meowAudio=$('meow')
function stopCatAudio(){
 for(const clip of [purrAudio,meowAudio])if(!clip.paused)clip.pause()
}
function syncCatAudio(){
 const on=pref.sound&&pref.cat&&pref.volume>0&&!document.hidden
 for(const clip of [purrAudio,meowAudio]){
  const preview=$('try-'+clip.id)
  if(preview)preview.disabled=!on
  clip.volume=pref.volume
 }
 if(!on)stopCatAudio()
 return on
}
function playCatAudio(clip){
 if(!syncCatAudio()||!clip.paused)return
 stopCatAudio()
 const note=$('cat-note')
 if(note)note.textContent=''
 clip.currentTime=0
 clip.play().catch(err=>{
  if(err.name==='AbortError')return
  const msg='Звук Сони не загрузился. Попробуйте ещё раз.'
  if(note?.isConnected)note.textContent=msg
  else say(msg)
 })
}
function purr(){playCatAudio(purrAudio)}
function meow(){playCatAudio(meowAudio)}
function say(msg){const n=document.querySelector('.caption');if(n){clearTimeout(captionTimer);n.textContent=msg;captionTimer=setTimeout(()=>n.textContent='',3000)}}
function pose(k,i,x,y,angle=0){
 const a=$(k);if(!a)return
 const [l,b,h,f]=homes[k];i??=f
 if(a.dataset.frame!==String(i)){a.replaceChildren(sprite(k,i,h));a.dataset.frame=i
 if(k==='cat'&&i===0){
 const paw=sprite(k,i,h);paw.id='paw';a.append(paw)
 }}
 place(a,x??l,(y??b)+(k==='giraffe'?17:0),angle,105,-4)
}
function move(id,x,y,a=0){if($(id))place($(id),x,y,a)}
function folders(){
 if(!$('shelves'))return
 const g=$('shelves')
 g.replaceChildren()
 const groups=[['todo'],['manual','wait'],['redo'],['done']]
 groups.forEach((states,i)=>{
  const n=screen==='game'?s.docs.filter(d=>states.includes(d.state)).length:[5,2,1,3][i]
  for(let j=0;j<Math.min(n,6);j++){
   const sheet=tile('props',props['folder'+i],100,23,287+i*117,423-j*5)
   g.append(sheet)
  }
 })
}
function resetRoom(){
 if($('cat')){
  $('copies').style.opacity='1'
  $('cat').hidden=false;$('stool').style.zIndex=''
  for(const id of ['extras','bundle']){
   const n=$(id);n.replaceChildren();n.removeAttribute('style');delete n.dataset.frame;n.hidden=false
  }
 }
 for(const k in homes)pose(k)
 move('paw',0,0);move('pencil',311,369);fruit('whole',408,354);$('proof')?.setAttribute('hidden','');move('copies',0,0);move('stool',0,0)
}
function stop(){cancelAnimationFrame(raf);playing=false;resetRoom();say('')}
let petTimer
function pet(good=true){
 clearTimeout(petTimer)
 if(!pref.calm&&!playing&&!s?.ended){pose('cat',good?2:0);const node=$('cat');petTimer=setTimeout(()=>{if(node===$('cat')&&!playing)pose('cat')},good?4800:1700)}
 say(good?'Соня — Мур-р-р. Папка теперь наша.':'Соня — Мяу! Я здесь работаю.')
 if(good)purr()
 else meow()
}
// These sheets first appear in motion. Fetch them after the room is visible.
let warmed=false
function warmScenes(){
 if(warmed||typeof atlas!=='undefined')return
 warmed=true
 for(const file of ['crouch','office','jump','tea','push','scene7']){
  const img=new Image()
  img.fetchPriority='low'
  img.src=file+'.webp'
 }
}
function mount(){
 decorate()
 studioSize.disconnect()
 const viewport=document.querySelector('.viewport')
 viewport.firstElementChild.style.transform='scale('+viewport.getBoundingClientRect().width/1080+')'
 studioSize.observe(viewport)
 resetRoom();folders()
 if(screen==='game'||screen==='free')warmScenes()
 let stroke
 $('cat').onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  stroke={x:e.clientX,y:e.clientY,moved:false}
  e.currentTarget.setPointerCapture(e.pointerId)
 }
 function track(e){
  if(e.isPrimary&&stroke&&!stroke.moved&&Math.hypot(e.clientX-stroke.x,e.clientY-stroke.y)>12){
   stroke.moved=true
   pet()
  }
 }
 $('cat').onpointermove=track
 $('cat').onpointerup=e=>{
  if(!e.isPrimary||!stroke)return
  track(e)
  if(!stroke.moved)pet(false)
  stroke=null
 }
 $('cat').onpointercancel=e=>{if(e.isPrimary)stroke=null}
 if(!s||s!==mountedSession){nextScene=Date.now()+12000;nextSolo=Date.now()+22000}
 mountedSession=s
 if(s?.ended&&screen==='game')finishPose()
}
function finishPose(){
 if(!$('cat'))return
 $('copies').style.opacity='0'
 drawing('sheep','tea',1,488,373,209);pose('bear',7);pose('raccoon',4);pose('tiger',1);pose('cat',2,322,371);pose('giraffe',4)
 finalPortrait()
}
// Each drawing has its own ground anchor under the near foot.
// Paw coordinates are in sheet pixels and share the same world transform.
const squatFrames=[
 [215,485,247,372],[683,485,785,370],[1168,485,1325,432],
 [180,992,324,982],[687,993,839,878],[1202,993,1390,733]
]
function bearPickup(t,r,fruitOnly=false){
 const bear=$('bear'),step=t<1.78||t>=5.12?-1:
  t<2.35?0:t<2.58?1:t<2.78?2:t<3.36?3:t<3.52?2:t<3.84?4:t<4.76?5:0
 const ease=u=>u*u*(3-2*u)
 let grip
 if(step<0)pose('bear')
 else{
  const [fx,fy,px,py]=squatFrames[step],scale=.606
  const X=142,Y=512
  if(bear.dataset.frame!=='pick'+step){
   const col=step%3*512,line=Math.floor(step/3)*512
   bear.replaceChildren(tile('crouch',[col,line,512,512],512,512,col-fx,line-fy))
   bear.dataset.frame='pick'+step
   bear.style.transform='translate('+X+'px,'+Y+'px) scale('+scale+')'
  }
  grip=[X+(px-fx)*scale,Y+(py-fy)*scale]
 }
 if(fruitOnly)return grip
 // Slide off the front edge, fall, settle, then travel with the paws.
 const push=ease(r(.35,2)),fall=r(2,2.65),bounce=r(2.65,2.81)
 let x=353-48*push-76*fall,y=374+21*push+111*fall*fall-5*Math.sin(Math.PI*bounce)
 let angle=5*push-5*fall+40*Math.sin(Math.PI*fall)
 if(t>=3.0&&t<4.21){[x,y]=grip;angle=step===3?0:step===5?6:-12}
 if(t>=4.21){
  const drop=r(4.21,4.43),roll=ease(r(4.43,4.99))
  x=255.928+45.666*drop+51.406*roll;y=354.44+19.56*drop*drop
  angle=6*(1-drop)
 }
 place($('pencil'),x-42,y-5,angle,42,5)
}
const smooth=x=>x*x*(3-2*x)
function officePose(id,frame,x,bottom,height,angle=0){
 const node=$(id)
 if(node.dataset.frame!=='office'+frame){
  node.replaceChildren(sprite('office',frame,height))
  node.dataset.frame='office'+frame
 }
 place(node,x,bottom,angle,90,-10)
}
function fruit(stage,x,y,angle=0){
 const a=$('apple')
 if(!a)return
 if(a.dataset.stage!==stage){
  a.dataset.stage=stage
  a.hidden=stage==='gone'
  if(!a.hidden){
   const w=stage==='core'?27:40
   a.replaceChildren(tile('props',props[stage],w,44,-w/2,-25))
  }
 }
 move('apple',x,y,angle)
}
function appleScene(t,r,cue){
 const tap=smooth(r(.45,1.45)),fall=r(1.45,2.38),bounce=r(2.38,2.77)
 const retract=smooth(r(1.45,2.25)),lean=smooth(r(6.6,7.4))-smooth(r(8.15,8.85))
 if(t<.32||t>2.42)pose('cat',0,242-27*lean)
 else officePose('cat',8,225+9*tap-23*retract,376+9*tap,101,5*tap-5*retract)
 if(t<3.84){
  const grip=bearPickup(t,r,true)
  const x=408-13*tap-143*fall-23*bounce,y=354+19*tap+122*fall*fall-24*Math.sin(Math.PI*bounce)
  if(t<3.12)fruit('whole',x,y,-50*tap-340*fall-45*bounce)
  else fruit('whole',grip[0],grip[1]-11,-75+75*r(3.12,3.8))
 }else if(t<6.45){
  const chomp=(t>4.18&&t<4.64)||(t>5.04&&t<5.68)
  officePose('bear',chomp?7:6,65,514,294)
  const toss=r(5.8,6.45)
  fruit(t<4.18?'whole':t<5.04?'bite':'core',237-166*toss,311+7*Number(chomp)+202*toss-139*Math.sin(Math.PI*toss),-18-380*toss)
 }else if(t<7.12){
  fruit('gone',70,505);pose('bear',8)
 }else{
  const toss=r(7.12,7.89)
  if(t<7.94)bearPickup(4,r,true)
  else pose('bear')
  fruit('whole',255+153*toss,345+9*toss-133*Math.sin(Math.PI*toss),-360*toss)
 }
 if(t<1.46)cue(0,'Соня — А круглое быстрее?')
 else if(t<3.84)cue(1,'Мишка — А яблоко-то в чём виновато?',180)
 else if(t<4.18)cue(2,'')
 else if(t<5.04)cue(3,'Хрум!',320)
 else if(t<6.45)cue(4,'Хрум!',265)
 else cue(5,'Мишка — Следующее яблоко под охраной.')
}
function paperScene(t,r,cue){
 const walk=smooth(r(.9,3.05)),back=smooth(r(4.05,6.45))
 const stride=walk-back,step=stride*12
 const x=365+237*stride,y=327-5*Math.abs(Math.sin(Math.PI*step))
 const grab=smooth(r(3.1,3.6))-smooth(r(3.78,4.35))
 if(t<.9||t>=6.5)pose('tiger')
 else if(t>2.94&&t<4.4)officePose('tiger',2,x,y,208,grab*26)
 else officePose('tiger',Math.floor(step)%2,x,y,208)
 const sleep=smooth(r(.6,1))
 if(t<7.7)officePose('raccoon',t<.87?3:t<4.93?4:t<6.35?5:3,777,447,t>=.87&&t<4.93?186:205)
 else pose('raccoon',5)
 const proof=$('proof'),pull=smooth(r(3.65,4.27)),file=smooth(r(4.48,5.24)),next=smooth(r(5.7,6.62)),nap=smooth(r(7.06,7.69))
 proof.hidden=t>=7.69
 if(t<5.3){
  const lift=smooth(r(0,.5))
  move('proof',712+49*lift-30*pull-80*back,362-57*lift+17*sleep-39*pull+51*file,-82+54*lift+34*pull)
  proof.style.opacity=Math.min(1,lift*3)*(1-file)
 }else{
  move('proof',708+53*next,360-55*next+47*nap,-85+57*next-57*nap)
  proof.style.opacity=Math.min(1,next*4)*(1-nap)
 }
 if(t<.9)cue(0,'Енот — Последний лист, и я…')
 else if(t<2.1)cue(1,'Хр-р-р…',84)
 else if(t<4.75)cue(2,'Тигрица — Тихонько… Мне только рисунок.')
 else if(t<6.4)cue(3,'Енот — Я же его держал!',475)
 else cue(4,'Енот — Ладно. Проверю следующий.')
}

// The feet and the bottom of the box stay aligned across drawings.
const duration=[8.5,9,8.3,8.4,8.4,10.4,12,10.8]
function drawing(id,key,i,x,y,h,flip=false){
 const n=$(id),tag=key+'-'+i+'-'+h
 if(n.dataset.frame!==tag){
  const cell=sprite(key,i,h)
  n.replaceChildren(cell);n.dataset.frame=tag;n.dataset.w=parseFloat(cell.style.width)
 }
 n.style.transform='translate('+(x+(flip?+n.dataset.w:0))+'px,'+y+'px) scaleX('+(flip?-1:1)+')'
}
function stomp(t,start,x){
 const u=t-start
 const up=(u>.12&&u<.36)||(u>.62&&u<.86)
 const retreat=smooth(Math.max(0,Math.min(1,(u+.36)/.47)))-smooth(Math.max(0,Math.min(1,(u-1.11)/.51)))
 drawing('giraffe','tea',up?6:7,0,0,150)
 const scale=1+(1-retreat)*.72
 $('giraffe').style.transform='translate('+(x-38*(scale-1)-(up?6:0))+'px,'+(178+152*(scale-1))+'px) scale('+scale+')'
}
function angleScene(t,r,cue){
 const approach=smooth(r(.75,2.38)),leave=smooth(r(5.42,7.15)),f=approach-leave
 const pan=smooth(r(3.08,3.98))-smooth(r(6.6,7.9))
 if(t<.5||t>7.95)pose('giraffe')
 else if(t>4.02&&t<6.04)stomp(t,4.38,62)
 else pose('giraffe',2,43-63*pan,270)
 if(t<.75||t>=7.15)pose('tiger')
 else if(t<2.22||t>5.56){
  const phase=10*f
  drawing('tiger','office',Math.floor(phase)%2,365-187*f,327-4*Math.abs(Math.sin(Math.PI*phase)),210,t<2.22)
 }else drawing('tiger','tea',t<3.93?3:4,177+6*Math.sin(5*t),327,238)
 if(t<2.28)cue(0,'Жираф — Улыбнитесь! Сейчас вылетит…')
 else if(t<3.46)cue(1,'Щёлк!',1100)
 else if(t<4.76)cue(2,'Жираф — …хвост.',220)
 else if(t<6.53)cue(3,'Тигрица — А с какой стороны я лучше? ',165)
 else cue(4,'Жираф — С той, где нет полосок.',940)
}
function teaScene(t,r,cue){
 const reach=smooth(r(2.15,2.91))-smooth(r(3.29,4.05))
 const push=smooth(r(2.68,3.58))
 const stack=$('extras')
 if(!stack.firstChild)stack.append(tile('props',props.copies,94,34))
 place(stack,247+197*push,343+4*Math.sin(push*Math.PI))
 stack.style.opacity=String(Math.min(r(.02,.42),1-r(6.84,7.38)))
 const shift=smooth(r(.1,.77))-smooth(r(6.97,7.72))
 pose('cat',0,242+24*shift,371-41*shift)
 move('pencil',311-18*shift,369-29*shift);move('apple',408+14*shift,354-37*shift)
 if(t<.45||t>6.96)pose('sheep')
 else drawing('sheep','tea',t<1.53?0:t<3.37?1:t<6.3?2:0,488,373,209)
 if(reach>0)bearPickup(4,r,true)
 else if(t>=4.05&&t<6.44)drawing('bear','tea',8,52,515,290)
 else pose('bear')
 if(t<2.55)cue(0,'Овечка — Наконец-то. Всего один глоточек…')
 else if(t<4.48)cue(1,'Мишка — Раз уж у тебя освободились лапы…',310)
 else if(t<6.25)cue(2,'Овечка — Они. Заняты. Кружкой.')
 else cue(3,'Мишка — Я тогда тихонько здесь положу.')
}
function boxScene(t,r,cue){
 const into=smooth(r(0,.84)),out=smooth(r(9.42,10.32))
 const bx=464,by=548+172*(1-into+out)
 const occupied=t>=3.64&&t<8.24
 drawing('extras','jump',!occupied?3:t<5.4||t>7.79?4:5,bx,by,151)
 const pack=$('bundle')
 if(!pack.firstChild)pack.append(tile('props',props.copies,104,46))
 const take=smooth(r(1.35,1.98))
 place(pack,bx+57+149*take,by-102-62*take)
 pack.hidden=t>=1.97&&t<5.55
 if(t>=5.55){const put=smooth(r(5.55,5.92)),away=smooth(r(8.65,9.42));place(pack,633+49*put,437+59*put+110*away)}
 const walk=smooth(r(.32,1.55))-smooth(r(2,3.44))+smooth(r(4,5.22))-smooth(r(7.23,8.74))
 const rise=smooth(r(.25,.68))-smooth(r(8.43,8.99))
 if(t<.25||t>=8.99)pose('raccoon')
 else{
  const x=820-193*walk, y=448+92*rise-6*Math.abs(Math.sin(8*Math.PI*walk))
  if(t>=1.97&&t<5.55)drawing('raccoon','jump',6,x,y,197)
  else if(t>=5.55&&t<7.23)drawing('raccoon','jump',7,x,y,197,true)
  else drawing('raccoon','jump',8,x,y,197,t<2)
 }
 const cat=$('cat')
 cat.hidden=occupied
 if(!occupied){
  const u=smooth(r(2.64,3.64))-smooth(r(8.24,9.24))
  if(t<2||t>=9.61)pose('cat')
  else if(u===0)drawing('cat','jump',0,240,371,117)
  else{
   const returning=t>=8.24,phase=returning?1-u:u
   const frame=phase<.18?0:phase<.73?1:2
   drawing('cat','jump',frame,244+246*u,371+97*u-47*4*u*(1-u),[116,108,148][frame],returning)
  }
 }
 if(t<2)cue(0,'Енот — Всё, коробка свободна.')
 else if(t<3.65)cue(1,'Соня — Мр?',450)
 else if(t<5.48)cue(2,'Енот — Сейчас принесу ещё одну пачку.')
 else if(t<7.2)cue(3,'Енот — Я же на секунду отошёл!',185)
 else if(t<8.5)cue(4,'Овечка — Ты сказал «свободна». Она и заселилась.')
 else cue(5,'Соня — Мяу!')
}
function waitingScene(t,r,cue){
 const look=smooth(r(.32,.68))-smooth(r(6.48,7.15))
 if(look>.1)drawing('bear','tea',8,52,515,290)
 else pose('bear')
 if(t>.83&&t<2.82)stomp(t,1.19,110)
 else pose('giraffe')
 const peek=smooth(r(1.6,2.76))-smooth(r(5.04,6.45))
 pose('tiger',0,365-peek*32,327,11*peek)
 // Only the horizontal coordinate is shared by the stool and the paws.
 const slide=u=>{
  const stride=4*u,whole=Math.floor(stride)
  return (whole+smooth(stride-whole))/4
 }
 const left=r(2.94,5.08),right=r(8.06,10.18)
 const dx=-185*(slide(left)-slide(right))
 move('stool',dx,0)
 const gait=u=>[0,1,2,1][Math.floor(u*8)%4]
 function press(u,returning){
  const frame=gait(u),w=494*202/443
  const paw=(returning?837:957)+dx
  drawing('raccoon','push',frame,paw-(returning?w-5:5),546,202,returning)
 }
 if(t<1.86)pose('raccoon',t<1.45?5:1)
 else if(t<2.76){
  const u=smooth(r(1.86,2.76))
  drawing('raccoon','push',3+gait(u),810+100*u,448+98*u-34*Math.sin(Math.PI*u),202,true)
 }else if(t<5.36)press(left,false)
 else if(t<7.88){
  const u=smooth(r(5.36,7.88))
  drawing('raccoon','push',3+gait(u*1.6),765-274*u,546+21*Math.sin(Math.PI*u),202)
 }else if(t<10.35)press(right,true)
 else if(t<11.38){
  const u=smooth(r(10.35,11.38)),hop=smooth(r(10.78,11.38))
  drawing('raccoon','push',3+gait(u),651+166*u,546-98*hop-44*Math.sin(Math.PI*hop),202,true)
 }else pose('raccoon',t<11.68?1:5)
 pose('sheep',t>6.8&&t<8.9?3:2)
 if(t<1.55)cue(0,'Мишка — Слышите? Перестали тикать.',145)
 else if(t<3.5)cue(1,'Жираф — А если вот так?',155)
 else if(t<5.4)cue(2,'Енот — Сейчас пододвину табуретку.')
 else if(t<7.13)cue(3,'Тигрица — А кто полезет?')
 else if(t<8.62)cue(4,'Овечка — Погодите. Это же рисунок часов!')
 else if(t<10.82)cue(5,'Енот — Могли бы и пораньше сказать…')
 else cue(6,'Енот — Всё. Я спать.',98)
}

const officeScenes=[angleScene,teaScene,boxScene,waitingScene]
function play(i,test=false){
 if(!$('cat')||pref.calm||document.hidden||playing)return
 stop();playing=true
 const begin=performance.now(),owner=s
 let line=-1
 function frame(now){
  const t=(now-begin)/1000,r=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),wave=(a,b,c)=>r(a,b)-r(b,c)
  function cue(n,msg,hz){if(n!==line){line=n;say(msg);if(hz)sound(hz)}}
  if(i===0){
   bearPickup(t,r)
   pose('cat',0,242+12*wave(.3,2,3)+28*(r(3.35,3.8)-r(4.65,5.25)),371+13*wave(.3,2,3),6*wave(.3,2,3))
   const paw=$('paw')
   if(paw)place(paw,0,12*wave(.3,2,3))
   pose('tiger',0,365+65*wave(2.6,4.1,6),327,12*wave(2.6,4.1,6))
   pose('giraffe',t>3.1&&t<5.4?2:0)
   pose('raccoon',t<4.3||t>7?5:t<5?3:1)
   if(t<2)cue(0,'Соня — А если вот так?..')
   else if(t<4.3)cue(1,'Мишка — Опять карандаш!',190)
   else if(t<5)cue(2,'Щёлк!',1100)
   else if(t<7)cue(3,'Енот — Жираф, я проверял с закрытыми глазами.')
   else cue(4,'Енот — Продолжим…',100)
  }else if(i===1){
   appleScene(t,r,cue)
  }else if(i===2){
   paperScene(t,r,cue)
  }else if(i<7){
   officeScenes[i-3](t,r,cue)
  }else endFrame(t,r,cue)
  if(t<duration[i])raf=requestAnimationFrame(frame)
  else{
   stop()
   if(!test&&owner&&s===owner){
    record(s,'scene'+i);save();refreshChat()
   }
   if(i===7)finishPose()
   if(!test)played[i]=Date.now()
  }
 }
 raf=requestAnimationFrame(frame)
}
setInterval(()=>{
 if(document.hidden||playing||pref.calm||!['game','free'].includes(screen)||s?.ended||$('modal').open||$('zoom').open||Date.now()-lastInput<3500)return
 const now=Date.now()
 if(now>=nextScene){
  let i=sceneIndex%7
  if(!played[i]||now-played[i]>=300000){play(i);sceneIndex++;nextScene=now+(pref.fast?90000:145000)}
 }else if(now>nextSolo){
  const k=Object.keys(homes)[Math.floor(Math.random()*6)],node=$(k)
  pose(k,{sheep:3,raccoon:2,bear:1,giraffe:2,tiger:1,cat:2}[k])
  setTimeout(()=>{if(!playing&&node===$(k))pose(k)},2500);nextSolo=now+(pref.fast?20000:36000)
 }
},1000)
