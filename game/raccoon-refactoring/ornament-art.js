/* Reuse the painted Dymkovo motif atlas. All marks are raster drawings;
   only dashed empty-socket diagnostics use paths. */
const OrnamentArt=(()=>{
 let triangle=null;
 function prepare(){
  const [name,x,y,w,h]=PaintedArt.entry('motif-triangle');
  triangle=canvas(80,h);const q=triangle.getContext('2d');
  // Select exactly the centre triangle from the existing three-triangle border.
  q.save();q.beginPath();q.moveTo(40,0);q.lineTo(79,77);q.lineTo(79,86);q.lineTo(0,86);q.lineTo(0,77);q.closePath();q.clip();
  q.drawImage(images[name],x+78,y,80,h,0,0,80,h);q.restore()
 }
 function paint(g,d){
  const {kind,x,y,w,h}=d;
  g.save();
  if(d.onApron){
   g.beginPath();OrnamentMotion.D07.apronMask.forEach((v,i)=>i?g.lineTo(v.x,v.y):g.moveTo(v.x,v.y));g.closePath();g.clip()
  }
  if(kind==='rings'){
   const k=w/43;
   PaintedArt.center(g,'motif-ring',x-17*k,y+6*k,9*k,9*k);
   PaintedArt.center(g,'motif-ring',x+17*k,y+6*k,9*k,9*k);
   PaintedArt.center(g,'motif-ring',x,y,26*k,26*k)
  }else if(kind==='ring')PaintedArt.center(g,'motif-ring',x,y,w,h);
  else if(kind==='band')PaintedArt.box(g,'motif-triangle',x-w/2,y-h/2,w,h);
  else if(kind==='triangle'){
   if(!triangle)prepare();g.drawImage(triangle,x-w/2,y-h/2,w,h)
  }else if(kind==='zigzag')PaintedArt.tinted(g,'motif-zigzag',x,y,w,h,'#394e44');
  g.restore()
 }
 function empty(g,d){
  // The missing motif is indicated by its own shape, not by colour.
  const {kind,x,y,w,h}=d;
  g.save();g.strokeStyle='#fff3db';g.lineWidth=3.1;g.beginPath();
  if(kind==='ring')g.ellipse(x,y,w*.47,h*.47,0,0,2*Math.PI);
  else if(kind==='triangle'){g.moveTo(x,y-h*.46);g.lineTo(x+w*.48,y+h*.45);g.lineTo(x-w*.48,y+h*.45);g.closePath()}
  else for(let i=0;i<7;i++){const xx=x-w*.49+i*w*.98/6,yy=y+(i%2===0?1:-1)*h*.38;i?g.lineTo(xx,yy):g.moveTo(xx,yy)}
  g.stroke();g.strokeStyle='#665746';g.lineWidth=1.35;g.setLineDash([3,3]);g.stroke();g.restore()
 }
 return {prepare,paint,empty}
})();
