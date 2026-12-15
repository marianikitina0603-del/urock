'use strict';
function value(r){const [a,b=1]=r.split('/');return Number(a)/Number(b)}
function power(r,k){
 const [a,b=1]=r.split('/'),n=Math.abs(k);
 return rational(k<0?b**n+'/'+a**n:a**n+'/'+b**n)
}
function logValue(a,x){
 const y=Math.log(value(x))/Math.log(value(a));
 return (Math.abs(y-Math.round(y))<1e-10?'= '+Math.round(y):'≈ '+y.toFixed(3).replace('.',','))+
  ' ('+(y===0?'ноль':y>0?'положительный':'отрицательный')+')'
}
let chartId=0;
// A logarithm is drawn parametrically as (a^t,t). This also keeps x strictly positive.
function chart(base,kind,points=[],alt=''){
 const a=value(base),mini=kind.startsWith('mini'),mirror=kind==='mirror',exp=kind==='miniExp';
 const max=Math.max(4,...points.flatMap(p=>p.slice(0,2)));
 const x0=mirror?-3:mini?-2:-.72, x1=mini?5:max+.85, y0=mirror?x0:mini?-3.5:-4.3,y1=mirror?x1:mini?3.5:4.3;
 const unit=Math.min(340/(x1-x0),296/(y1-y0)),w=unit*(x1-x0)+44,h=unit*(y1-y0)+44;
 const X=x=>22+unit*(x-x0),Y=y=>22+unit*(y1-y),clip='area'+chartId++;
 const line=(x,y,u,v,s='#dbd6bd',extra='')=>'<path d="M'+X(x)+' '+Y(y)+' L'+X(u)+' '+Y(v)+'" stroke="'+s+'" '+extra+'/>';
 const txt=(x,y,t)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="#573e2d" font-size="'+(mini?28:13)+'">'+t+'</text>';
 let grid='',paths='',labels='';
 for(let i=Math.ceil(x0);i<x1;i++){
  grid+=line(i,y0,i,y1);
  if(i&&(!mini||i===1))labels+=txt(X(i),Y(0)+(mini?29:16),i)
 }
 for(let j=Math.ceil(y0);j<y1;j++){
  grid+=line(x0,j,x1,j);
  if(j&&(!mini||j===1))labels+=txt(X(0)-(mini?21:13),Y(j)+5,j)
 }
 grid+=line(x0,0,x1,0,'#705a43','stroke-width="1.6"')+line(0,y0,0,y1,'#705a43','stroke-width="1.6"');
 labels+=txt(X(x1)+9,Y(0)-7,'x')+txt(X(0)+10,15,'y')+txt(X(0)-11,Y(0)+16,'0');
 if(mirror)grid+=line(x0,x0,x1,x1,'#8a6c58','stroke-dasharray="5 4" stroke-width="2"');
 if(!mini&&kind==='log')grid+=line(0,y0,0,y1,'#a94c32','stroke-dasharray="6 4" stroke-width="2.5"');
 function curve(inverse,color){
  let d='';
  for(let i=0;i<=640;i++){
   let t=-6+i/40,z=a**t;
   d+=(i?'L':'M')+X(inverse?z:t).toFixed(2)+','+Y(inverse?t:z).toFixed(2)
  }
  return '<path d="'+d+'" stroke="'+color+'" stroke-width="'+(mini?6:3)+'" fill="none"/>'
 }
 if(!exp)paths+=curve(true,'#136c65');
 if(exp||mirror)paths+=curve(false,mini?'#136c65':'#ba4a22');
 for(let [x,y,col,r=5] of points){
  if(r>=5)paths+=line(x,y,x,0,col,'stroke-dasharray="3 3"')+line(x,y,0,y,col,'stroke-dasharray="3 3"');
  paths+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="'+r+'" fill="'+col+'" stroke="white" stroke-width="1.5"/>'
 }
 return '<svg class="chart" role="img" aria-label="'+esc(alt)+'" viewBox="0 0 '+w+' '+h+'"><defs><clipPath id="'+clip+'"><rect x="22" y="22" width="'+(w-44)+'" height="'+(h-44)+'"/></clipPath></defs>'+grid+'<g clip-path="url(#'+clip+')">'+paths+'</g>'+labels+'</svg>'
}
function miniGraphs(){
 return '<div class="graphs">'+[['2','mini','А, кривая проходит через (1, 0) и (2, 1)'],['1/2','mini','Б, кривая проходит через (1, 0) и (2, −1)'],['1/2','miniExp','В, кривая проходит через (0, 1) и (1, 1/2)']].map(([a,k,t])=>'<div>'+chart(a,k,[],t)+'<b>'+t[0]+'</b></div>').join('')+'</div>'
}
function numberLine(L,M,R){
 return '<svg viewBox="0 0 300 60" role="img" aria-label="Пересечение выбранных условий"><path d="M8 28 H292 l-6 -4 m6 4 l-6 4" stroke="#60472d" fill="none"/><path d="M'+(L?60:8)+' 28 H'+(R?255:286)+'" stroke="#157469" stroke-width="5"/>'+
 [[60,2,L],[93,3,M],[255,8,R]].map(([x,n,on])=>'<circle cx="'+x+'" cy="28" r="'+(on?5:1.5)+'" stroke="#493223" fill="#ffffec" stroke-width="2"/><text text-anchor="middle" x="'+x+'" y="51">'+n+'</text>').join('')+'</svg>'
}
