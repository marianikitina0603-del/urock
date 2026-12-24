// Comparative micro-benchmark only: same 5 actors, two independent moving
// elements and a prepainted background; not a substitute for in-game metrics.
(async function(){
 const root=document.getElementById('root'),paths=['bear','raccoon-idle','fox','rabbit','props','rabbit','raccoon-idle'];
 const ims=await Promise.all(paths.map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='../assets/'+n+'.webp'})));
 function measure(mode){
  root.replaceChildren();let g=null,dom=[];
  if(mode==='canvas'){let c=document.createElement('canvas');c.width=1000;c.height=560;root.append(c);g=c.getContext('2d',{alpha:false})}
  else {for(let i=0;i<ims.length;i++){let im=ims[i].cloneNode();root.append(im);dom.push(im)}}
  const dt=[],work=[];return new Promise(ok=>{let start=0,last=0;
   function frame(now){if(!start)start=now;if(last)dt.push(now-last);last=now;let t=now*.001,a=performance.now();
    if(g){g.fillStyle='#abc3a2';g.fillRect(0,0,1000,560)}
    for(let i=0;i<ims.length;i++){let x=40+i*128+36*Math.sin(t*1.6+i*.4),y=200+i%3*70+12*Math.sin(t*4+i),w=112,h=112;if(g)g.drawImage(ims[i],x,y,w,h);else dom[i].style.transform='translate('+x+'px,'+y+'px)'}
    work.push(performance.now()-a);if(now-start<4500){requestAnimationFrame(frame);return}
    const q=(v,p)=>[...v].sort((a,b)=>a-b)[Math.round((v.length-1)*p)];ok({mode,frames:dt.length,p95:q(dt,.95),p99:q(dt,.99),jsP95:q(work,.95),miss:dt.filter(x=>x>33.3).length/dt.length*100})
   }requestAnimationFrame(frame)
  })
 }
 window.probeResults=[await measure('canvas'),await measure('dom')];
 document.body.append(document.createTextNode(JSON.stringify(window.probeResults)));
})()
