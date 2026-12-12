// One stride in character coordinates. The grounded foot moves back at walking speed.
const stride=212;
let pawTexture,shadowPaw;
function makePaw(base){
 const sheet=document.createElement('canvas');
 sheet.width=106;sheet.height=112;
 const g=sheet.getContext('2d');
 g.drawImage(base,155,300,65,41,0,0,106,77);
 g.save();
 g.clip(new Path2D('M0 74 H91 L88 77 Q104 86 99 108 H0Z'));
 g.drawImage(base,-130,-274);
 g.restore();
 const fade=g.createLinearGradient(0,0,0,68);
 fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
 g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,106,112);
 for(let side of [0,106]){
  let soft=g.createLinearGradient(side,0,side===0?28:78,0);
  soft.addColorStop(0,'transparent');soft.addColorStop(1,'black');
  g.save();g.beginPath();g.rect(0,0,106,50);g.clip();g.fillStyle=soft;g.fillRect(0,0,106,50);g.restore()
 }
 return sheet
}
function drawBear(c,x,y,H,dir,t,dist,state,weight=1){
 c.save();c.translate(x,y);c.scale(dir*H/398,H/398);
 c.fillStyle='#422b1f44';c.beginPath();c.ellipse(0,1,116,14,0,0,Math.PI*2);c.fill();
 const walk=state==='walk',p=dist/stride%1, swing=weight*Math.cos(p*2*Math.PI),lift=weight*Math.sin(p*2*Math.PI)**2;
 const base=bears[0], breath=Math.sin(t*2.7);
 function cut(path,dx=0,dy=0){
 c.save();c.clip(new Path2D(path));c.drawImage(base,dx,dy);c.restore()
 }
 if(typeof state==='number'&&state>0){
 const img=bears[state],h=state===6?339:state===4?412:398;
 c.drawImage(img,-h*209/img.height,-h+10-(state===4?Math.abs(Math.sin(t*6))*42:0),418*h/img.height,h);
 c.restore();return
 }
 c.translate(-209,-381);
 if(walk){
 // The thigh stays under the coat. Only the ankle travels the full arc.
 if(!base.naturalWidth){c.restore();return}
 if(!pawTexture){
  pawTexture=makePaw(base);shadowPaw=makePaw(base);
  const g=shadowPaw.getContext('2d');g.globalCompositeOperation='source-atop';
  g.fillStyle='#34180852';g.fillRect(0,0,106,112)
 }
 const rise=6*lift,lean=.024*swing;
 function leg(f,far){
  const u=Math.max(0,2*f-1),arc=Math.sin(Math.PI*u)**2;
  const travel=f<.5?1-4*f:2*u-1-Math.sin(2*Math.PI*u)/Math.PI;
  const hip=far?247:183,coat=far?shadowPaw:pawTexture;
  const ankle=hip+weight*((far?224:199)-hip+stride*.25*travel);
  const h=352-arc*weight*17,top=278-rise;
  const bend=arc*5*weight;
  const mid=(hip+ankle)/2+bend;
  c.save();
  c.beginPath();
  c.moveTo(hip-40,top);
  c.quadraticCurveTo(mid-49,top+35,ankle-44,h+2);
  c.lineTo(ankle-43,h+31);c.lineTo(ankle+49,h+31);
  c.lineTo(ankle+47,h+10);c.lineTo(ankle+36,h);
  c.quadraticCurveTo(mid+46,top+35,hip+42,top);
  c.clip();
  // Fur spans from hip to heel, with a soft edge high inside the torso.
  c.save();
  c.transform(1,0,(ankle-hip)/(h-top),(h-top+6)/82,hip-53,top-5);
  c.drawImage(coat,0,0,106,82,0,0,106,82);
  c.restore();
  c.translate(ankle,h);c.rotate(.14*weight*arc*(1-2*u));
  c.drawImage(coat,0,74,106,38,-53,-4,106,38);

  c.restore()
 }
 function arm(side){
 c.save();c.translate(side===1?173:294,205);c.rotate(side*swing*.39);c.translate(-173,-205);
 cut('M136 213 Q161 153 197 187 Q220 207 201 276 Q187 313 151 291 Q121 275 136 213');c.restore()
 }
 leg((p+.5)%1,true);
 c.save();c.translate(208,290-rise);c.rotate(lean);c.translate(-208,-290);arm(-1);
 cut('M115 0 H355 V154 L303 167 Q327 230 313 291 Q297 347 214 346 Q136 349 115 308 L115 280 L145 261 L150 159 L115 152 Z');
 c.save();c.translate(0,5*swing);cut('M70 154 L155 157 L148 268 L115 284 H70 Z');c.restore();
 c.save();c.translate(0,-4*lift);cut('M125 0 H253 V48 L186 101 H125Z');c.restore();
 // Continue the coat behind the swinging foreleg.
 c.save();
 c.clip(new Path2D('M130 213 Q153 160 204 190 Q219 225 204 280 Q182 320 135 291Z'));
 c.drawImage(base,221,176,68,124,128,172,90,132);
 c.restore();
 c.restore();leg(p,false);c.translate(208,290-rise);c.rotate(lean);c.translate(-208,-290);arm(1)
 }else{
 c.drawImage(base,0,0);
 c.translate(0,breath*2);cut('M120 0 H352 V147 H120Z');
 if(t%4.3<.15){cut('M255 73 H271 V95 H255Z',15,0);c.strokeStyle='#352216';c.lineWidth=3;c.beginPath();c.arc(263,81,6,.2,2.9);c.stroke()}
 }
 c.restore()
}
