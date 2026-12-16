'use strict'
// Scene art uses the very same X, Y and node IDs as the student's graph.
// Pose anchors are measured in the original cells before webp encoding.
const scenery=[null,'site1.webp','site2.webp','site3.webp','site4.webp','site5.webp','site6.webp','site7.webp','site8.webp']
const poses=[null,'pose1.webp','pose2.webp','pose3.webp','pose4.webp','pose5.webp','pose6.webp','pose7.webp','pose8.webp']
const bankArt='bank.webp',meadowArt='trail.webp'
const joints=[null,
 {id:'A',pin:403,base:545,k:.243,head:326,ear:12,desc:'резное перильце у опоры A'},
 {id:'P4',pin:451,base:519,k:.238,head:359,ear:88,desc:'синие бортики всех четырёх понтонов'},
 {id:'A',pin:310,base:553,k:96/528,head:313,ear:40,desc:'левый металлический раскос A–E'},
 {id:'A',pin:266,base:530,k:.315,head:301,ear:72,desc:'песчаниковый парапет над аркой'},
 {id:'D2',pin:402,base:623,k:.257,head:294,ear:36,desc:'башня подвесного моста у D2'},
 {id:'C',pin:417,base:623,k:.27,head:307,ear:38,desc:'центральный пилон над точкой C'},
 {id:'L',pin:392,base:618,k:.228,head:270,ear:44,desc:'береговая стойка с фонарём у L'},
 {id:'A',pin:376,base:618,k:.254,head:263,ear:30,desc:'старые каменные перила, увитые плющом'}
]
function stageFrame(i,W,Y,y){
 const w=[0,667,737,551,1020,925,948,816,1010][i],h=w/1.78
 const bottom=Y(0)+[0,48,69,39,117,65,57,126,48][i]
 return [(W-w)/2,bottom-h,w,h]
}
// Cutouts for the completed bridges. Only the drafting layer draws straight construction lines.
const painted={
 copper:'art-copper.webp',silver:'art-silver.webp',sun:'art-sun.webp',moon:'art-moon.webp',moss:'art-moss.webp',
 oak:'art-oak.webp',pier:'art-pier.webp',float:'art-float.webp',rocks:'art-rocks.webp',
 sandstone:'art-sandstone.webp',abbey:'art-abbey.webp',blocks:'art-blocks.webp',
 iron:'art-iron.webp',tower:'art-tower.webp',marble:'art-marble.webp',rope:'art-rope.webp',
 plank:'art-plank.webp',blue:'art-blue.webp',wing:'art-wing.webp',lamp:'art-lamp.webp',
 support:'art-support.webp',disc:'art-disc.webp',gear:'art-gear.webp',wave:'art-wave.webp',sail:'art-sail.webp'
}
function ground(i,b,cam,X,Y,screen){
 const [,,,,a,z,y]=b,[left,top,w,h]=cam,deck=Y(y),water=Y(0),bottom=top+h+(screen?600:0)
 const tones=['','#468d8e','#548a99','#386f8f','#398580','#314a68','#386f93','#4b385e','#295f55']
 // Locate the distant shore just above y=0, including in the tall harbour viewport.
 const horizon=[0,.71,.71,.72,.72,.71,.64,.65,.68][i]
 const artH=Math.max(w*462/830,(water-top-18)/horizon,(top+h-water+18)/(1-horizon))
 const artW=artH*830/462
 let s=screen?'':'<image href="'+scenery[i]+'" x="'+(left+(w-artW)/2)+'" y="'+(water-18-artH*horizon)+'" width="'+artW+'" height="'+artH+'" preserveAspectRatio="xMidYMid slice"/>'
 const pat='riverbed'+i,scale=i==4||i==8?311:221,stone=i==4||i==8,night=i==7
 s+='<defs><pattern id="'+pat+'" width="'+scale+'" height="'+scale+'" patternUnits="userSpaceOnUse" patternTransform="translate(0 11)"><image width="'+(scale+1)+'" height="'+(scale+1)+'" href="'+painted.rocks+'"/></pattern></defs>'
 s+='<rect x="'+(screen?-3000:left)+'" y="'+water+'" width="'+(screen?6500:w)+'" height="'+Math.max(0,bottom-water)+'" fill="'+tones[i]+'" opacity=".35"/>'
 s+='<defs><linearGradient id="turfSoft'+i+'" x2="0" y2="100%"><stop offset=".73" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient><mask id="turfEnd'+i+'" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#turfSoft'+i+')"/></mask></defs>'
 for(let side of [-1,1]){
  const x=side<0?X(a):X(z),width=screen?3000:side<0?x-left:left+w-x
  const bankH=stone?94:126
  s+='<g transform="translate('+x+' '+deck+') scale('+(-side)+' 1)">'
  s+='<rect x="'+(-width)+'" width="'+width+'" height="'+(bottom-deck+3)+'" fill="'+(night?'#231d30':i==8?'#34442c':i==4?'#b8613a':'#5f4531')+'"/>'
  s+='<rect x="'+(-width)+'" width="'+width+'" height="'+(bottom-deck+3)+'" fill="url(#'+pat+')" opacity="'+(night ? .44 : stone ? .65 : .86)+'"/>'
  s+='<image x="'+(6-bankH*2166/320)+'" y="'+(-bankH*.48)+'" width="'+(bankH*2166/320)+'" height="'+bankH+'" mask="url(#turfEnd'+i+')" href="'+bankArt+'" '+(night?'style="filter:brightness(.65)"':'')+'/>'
  s+='</g>'
 }
 return s
}
function bridgePaint(i,nodes,edges,X,Y,deckY,kind){
 const deck=Y(deckY),water=Y(0),px=k=>X(nodes[k][0]),py=k=>Y(nodes[k][1])
 const parts=new Set(),pref='span-'+i+'-'+kind+'-'
 let s=''
 // Reference each WebP once, even for the multi-section spans in the offline edition.
 function piece(name,x,y,width,height,extra=''){
  parts.add(name)
  s+='<use data-piece="'+name+'" href="#'+pref+name+'" transform="translate('+x+' '+y+') scale('+(width/100)+' '+(height/100)+')" '+extra+'/>'
 }
 function link(name,j,k,thickness,overhang=0){
  const x=px(j),y=py(j),dx=px(k)-x,dy=py(k)-y
  s+='<g data-edge="'+j+'-'+k+'" transform="translate('+x+' '+y+') rotate('+(Math.atan2(dy,dx)*180/Math.PI)+')">'
  piece(name,-overhang,-thickness/2,Math.hypot(dx,dy)+2*overhang,thickness)
  s+='</g>'
 }
 function wake(x,y,w){piece('wave',x-w/2,y-w*.065,w,w*.13,'opacity=".87"')}
 function bolt(x,y,d){piece('disc',x-d/2,y-d/2,d,d)}
 function deckFrom(name,a,b,height,up,extra=0){piece(name,px(a)-extra,deck-up,px(b)-px(a)+extra*2,height)}
 if(i==1){
  for(const k of ['C','D']){
   piece('pier',px(k)-26,deck+1,52,py(k)-deck+3)
   wake(px(k),py(k)+3,92)
  }
  deckFrom('oak','A','B',108,94,15.5)
 }
 if(i==2){
  // The missing P2 stays missing until the pupil returns it.
  for(const id of Object.keys(nodes)){
   const x=px(id),y=py(id)
   piece('float',x-51,deck-50,102,106)
   wake(x,y+7,105)
  }
 }
 if(i==3){
  deckFrom('plank','A','D',18,6,10)
  for(const edge of edges){
   const [a,b]=edge.split('-')
   if(py(a)!=deck||py(b)!=deck)link('iron',a,b,14,2)
  }
  for(const k of Object.keys(nodes))bolt(px(k),py(k),16)
 }
 // The outer stonework is decorative. The inner course passes through all five
 // surveyed anchors. Its two sides are assembled independently in drawing units.
 if(i==4||i==8){
  const old=i==8,stone=old?'silver':'copper',medal=old?'moon':'sun'
  const points=['C','E','G','F','D'],l=px('C'),r=px('D'),clip=pref+'intrados'
  const profile=points.map(id=>px(id)+','+py(id)).join(' ')
  s+='<defs><clipPath id="'+clip+'"><polygon points="'+(l-24)+','+(deck+8)+' '+(l-24)+','+water+' '+profile+' '+(r+24)+','+water+' '+(r+24)+','+(deck+8)+'"/></clipPath></defs>'
  s+='<g clip-path="url(#'+clip+')" style="filter:brightness(.80)">'
  for(let x=l-25;x<r+24;x+=154)piece(old?'moss':'blocks',x,deck,155,water-deck+1)
  s+='</g>'
  if(!old)for(const [k,to] of [['C','H'],['D','I']]){
   const x=px(k)+(k=='C'?-12:12)
   piece('blocks',x-39,water-10,78,py(to)-water+11,'opacity=".83"')
  }
  if(!old)for(const k of ['H','I'])piece('sun',px(k)-11,py(k)-11,22,22,'opacity=".84"')
  deckFrom(old?'abbey':'sandstone','A','B',water-deck+(old?124:85),old?117:79,old?36:7)
  for(let j=1;j<points.length;j++)link(stone,points[j-1],points[j],old?26:23,2)
  for(const k of points){
   const d=k==='G'?40:k==='E'||k==='F'?30:33
   piece(medal,px(k)-d/2,py(k)-d/2,d,d)
  }
  for(const k of ['C','D'])wake(px(k)+(k=='C'?-14:14),water+5,old?126:104)
 }
 if(i==5||i==6){
  const suspension=i==5
  for(const edge of edges){
   const [a,b]=edge.split('-')
   if(py(a)==deck&&py(b)==deck)continue
   const vertical=px(a)==px(b)
   if(vertical&&(!suspension||!a.startsWith('C')))continue
   link('rope',a,b,vertical?4.7:7.6,1.9)
  }
  if(suspension){
   for(const [foot,cap] of [['U','L'],['V','R']]){
    link('tower',foot,cap,24,10)
    wake(px(foot),water+6,86)
   }
   for(const k of ['K','N'])piece('disc',px(k)-6,py(k)-6,12,12)
  }else{
   link('marble','T','P',31,11)
   wake(px('T'),water+8,92)
  }
  deckFrom('blue',suspension?'D1':'A',suspension?'D7':'E',46,39,5)
 }
 if(i==7){
  for(const [side,base] of [['L','BL'],['R','BR']]){
   const x=px(side),y=py(base)
   piece('support',x-24,deck-1,48,y-deck+3)
   piece('gear',x-23,y-23,46,46)
   wake(x,water,91)
  }
  for(const [a,b] of [['L','M'],['M','R']]){
   const left=a=='L',pivot=left?px(a):px(b)
   if(kind=='lift')s+='<g class="leaf" style="transform-origin:'+pivot+'px '+deck+'px;transform:rotate('+(S.open?(left?-53:53):0)+'deg)">'
   deckFrom('wing',a,b,48,35,.6)
   if(kind=='lift')s+='</g>'
  }
  for(const k of ['L','R']){
   const x=px(k)+(k=='L'?-13:13)
   piece('lamp',x-15.5,deck-142,31,139)
   bolt(px(k),deck+3,20)
  }
  if(kind=='lift'&&S.open){
   // Everything is local to the same waterline as the two pier wakes.
   // Twelve units of hull sit below the surface. The reflection starts at
   // the cut through the hull and runs down into the river.
   const lip=pref+'level',fade=pref+'fade',veil=pref+'veil'
   s+='<defs><clipPath id="'+lip+'"><rect x="-78" y="-141" width="156" height="141"/></clipPath>'
   s+='<linearGradient id="'+fade+'" x1="0" x2="0" y1="0" y2="1"><stop stop-color="white" stop-opacity=".48"/><stop offset=".42" stop-color="white" stop-opacity=".16"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>'
   s+='<mask id="'+veil+'" maskUnits="userSpaceOnUse" x="-80" y="0" width="160" height="50"><rect x="-80" y="0" width="160" height="50" fill="url(#'+fade+')"/></mask></defs>'
   s+='<g data-waterline="0" transform="translate('+X(0)+' '+water+')"><g class="boat">'
   s+='<g mask="url(#'+veil+')" aria-hidden="true"><g transform="scale(1 -.48)" style="filter:blur(1.6px)"><use href="#'+pref+'sail" transform="translate(-65 -119) scale(1.3 1.31)"/></g></g>'
   s+='<ellipse cx="-4" cy="1" rx="60" ry="3.1" fill="#331b27" opacity=".48"/>'
   s+='<g clip-path="url(#'+lip+')"><g class="hull">'
   piece('sail',-65,-119,130,131)
   s+='</g></g>'
   piece('wave',-109,-11,204,22,'opacity=".96"')
   piece('wave',-68,-3.6,134,11,'opacity=".83"')
   s+='</g></g>'
  }

 }
 let defs=''
 for(const name of parts)defs+='<image id="'+pref+name+'" width="100" height="100" href="'+painted[name]+'" preserveAspectRatio="none"/>'
 return '<defs>'+defs+'</defs><g data-bridge="'+i+'">'+s+'</g>'
}
// Coordinates of the visible contact area in each untrimmed sprite.
// Fifth value is the centre of the feet, not the centre of the tail and ears.
const soles={
 fox:[460,460,448,164,255],draw:[460,460,449,232,268],
 wolf:[460,460,448,205,240],bunny:[205,310,293,120,81],
 panda:[310,310,303,201,149],bear:[310,297,283,117,163],
 snow:[310,310,305,110,123],cat:[310,310,304,109,137],white:[310,310,304,103,116]
}
function footprint(key,flip=false){
 const [w,h,base,span,centre]=soles[key],unit=Math.max(w,h)
 return {pad:(h-base)/unit,centre:.5+(centre-w/2)/unit*(flip?-1:1),spread:span/unit+.105}
}
function embrace(i,X,Y,cam,deckY,kind,liveStory){
 const J=joints[i],{id,pin,base,k,desc}=J,n=models[i].n
 const x0=X(n[id][0])-(i==7?13:0),deck=Y(deckY),foot=deck-([2,5,6].includes(i)?3:.5)
 const h=i==3?96:i==2?112:Math.round((base-J.ear)*k)
 const w=cam[2],fx=x0-([0,105,159,98,89,143,155,134,152][i])*k
 const animate=liveStory&&!S.settings.less&&!skip
 const multiple=i==2&&kind=='hug'&&animate
 const xFrom=Math.max(cam[0]+h*.45,X(bounds[i][4])-58)
 const travel=animate&&!multiple&&view!='again'&&view!='memory'&&Math.abs(fx-xFrom)>12
 const duration=travel?Math.max(.7,Math.min(2.6,Math.abs(fx-xFrom)/155)):0
 let s='<g data-touch="'+id+'" role="img" aria-label="Лисёнок. '+desc+'">'
 if(travel)s+=journey(xFrom,fx,foot,h,duration)
 function pose(x,seq){
  let sway=i==3?-((48-(505-310)*k)/528):0
  let top=foot-base*k,tx=x-pin*k-sway*base
  let cls=multiple?'montage m'+seq:travel?'settle':''
  s+='<g class="'+cls+'" style="--time:'+duration+'s">'
  s+='<ellipse cx="'+(x+(fx-x0))+'" cy="'+foot+'" rx="'+h*.28+'" ry="4" fill="#2a180f55"/>'
  if(kind=='walk'){
   const sole=footprint('fox'),size=h*1.04
   s+='<image x="'+(fx-sole.centre*size)+'" y="'+(foot-size*(1-sole.pad))+'" width="'+size+'" height="'+size+'" href="'+files.fox+'"/>'
  }
  else s+='<g transform="matrix('+[k,0,sway,k,tx,top].join(' ')+')"><image data-pose="'+i+'" href="'+poses[i]+'" width="627" height="'+(i<5?570:684)+'"/></g>'
  s+='</g>'
 }
 if(multiple)for(let j=1;j<=4;j++)pose(X(n['P'+j][0]),j)
 else pose(x0,4)
 s+='</g>'
 if(liveStory){
  let right=cam[0]+cam[2],size=Math.min(h*1.04,w*.194)
  const flip=[1,3].includes(i),sole=footprint(pics[i],flip),floor=deck+.5
  const space=right-X(bounds[i][5]),guideX=right-Math.min(space*.52,size*.65)
  const bodyX=guideX+(.5-sole.centre)*size
  let gxHead=bodyX+(i==7?-.08:-.1)*size
  s+='<g class="companion" data-actor="'+i+'"><ellipse cx="'+guideX+'" cy="'+floor+'" rx="'+size*sole.spread/2+'" ry="3.5" fill="#24120955"/><g transform="translate('+bodyX+' '+(floor+size*sole.pad)+') scale('+(flip?-1:1)+' 1)"><image preserveAspectRatio="xMidYMax meet" href="'+files[pics[i]]+'" x="'+(-size/2)+'" y="'+(-size)+'" width="'+size+'" height="'+size+'"/></g></g>'
  for(let [actor,x,y] of [[0,x0+(J.head-pin)*k,foot-h],[i,gxHead,floor-size*(1-sole.pad)]]){
   s+='<circle data-anchor="'+actor+'" cx="'+x+'" cy="'+y+'" r=".5" fill="none"/>'
  }
 }
 return s
}
function journey(from,to,y,h,time){
 let dx=from-to,steps=Math.max(2,Math.round(Math.abs(dx)/(.185*h)))
 let s='<g class="traveller" style="--dx:'+dx+'px;--time:'+time+'s;--stride:'+(time*2/steps)+'s"><g transform="translate('+to+' '+y+') scale('+h/110+')"><ellipse rx="28" ry="3" cy="-2" fill="#36230c55"/>'
 function part(crop,x,y,ww,hh){s+='<svg x="'+x+'" y="'+y+'" width="'+ww+'" height="'+hh+'" viewBox="'+crop+'" overflow="hidden"><image href="'+files.parts+'" width="1254" height="1254"/></svg>'}
 s+='<g transform="translate(-8 -35) scale(-1 1) rotate(-17)">';part('617 591 617 265',0,-11,48,22);s+='</g>'
 for(let k=0;k<2;k++){s+='<g class="foot leg'+k+'">';part('759 1048 284 193',k?-18:-4,-17,24,17);s+='</g>'}
 s+='<g class="bob">';part('49 618 567 624',-25,-64,51,55);part('27 9 609 556',-33,-109,70,64)
 s+='<g transform="translate(-10 -45) rotate(60)">';part('658 854 529 182',-7,-6,32,12)
 return s+'</g></g></g></g>'
}
