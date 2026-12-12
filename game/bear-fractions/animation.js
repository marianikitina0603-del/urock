// Local coordinates, 398 units high. Each leg follows a linear stance and an arched return.
function drawBear(c,x,y,H,dir,t,dist,state){
 c.save();c.translate(x,y);c.scale(dir*H/398,H/398);
 c.fillStyle='#422b1f44';c.beginPath();c.ellipse(0,1,116,14,0,0,Math.PI*2);c.fill();
 const walk=state==='walk',p=dist/252%1, swing=Math.cos(p*2*Math.PI),lift=Math.sin(p*2*Math.PI)**2;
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
 function leg(f,far){
 let s=f<.5?1-4*f:4*f-3,up=f<.5?0:Math.sin((f-.5)*Math.PI*2);
 c.save();c.translate(205+63*s,381-up*47);c.rotate(up*.24*(s-.1));c.translate(-183,-381);
 if(far){c.globalAlpha=.99}
 cut('M136 329 Q140 298 189 301 Q225 302 219 351 Q244 375 218 386 L130 386 Z');
 if(far){c.fillStyle='#3218034a';c.beginPath();c.ellipse(183,347,42,30,0,0,7);c.fill()}
 c.restore()
 }
 function arm(side){
 c.save();c.translate(side===1?173:294,205);c.rotate(side*swing*.67);c.translate(-173,-205);
 cut('M136 213 Q161 153 197 187 Q220 207 201 276 Q187 313 151 291 Q121 275 136 213');c.restore()
 }
 leg((p+.5)%1,true);arm(-1);
 c.save();c.translate(0,-11*lift);
 cut('M115 0 H355 V154 L303 167 Q327 230 313 291 Q297 347 214 346 Q136 352 115 308 L115 280 L145 261 L150 159 L115 152 Z');
 c.save();c.translate(0,5*swing);cut('M70 154 L155 157 L148 268 L115 284 H70 Z');c.restore();
 c.save();c.translate(0,-4*lift);cut('M125 0 H253 V48 L186 101 H125Z');c.restore();
 // Continue the coat behind the swinging foreleg.
 c.save();
 c.clip(new Path2D('M130 213 Q153 160 204 190 Q219 225 204 280 Q182 320 135 291Z'));
 c.drawImage(base,221,176,68,124,128,172,90,132);
 c.restore();
 c.restore();leg(p,false);c.translate(0,-11*lift);arm(1)
 }else{
 c.drawImage(base,0,0);
 c.translate(0,breath*2);cut('M120 0 H352 V147 H120Z');
 if(t%4.3<.15){cut('M255 73 H271 V95 H255Z',15,0);c.strokeStyle='#352216';c.lineWidth=3;c.beginPath();c.arc(263,81,6,.2,2.9);c.stroke()}
 }
 c.restore()
}
