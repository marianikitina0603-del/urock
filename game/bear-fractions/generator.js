const pick=a=>a[Math.floor(Math.random()*a.length)], rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const signature=t=>t.f?t.f.map(r=>[...r].sort((a,b)=>a-b).join('*')).join('/'):t.n.join('/');
function generate(l,level,used,kind='auto'){
 for(let i=0;i<2000;i++){
 let k=kind==='auto'?(['regular','regular','mixed','product',pick(['review','prime','whole','regular'])][l]):kind;
 let m=pick([[2,3,4,5,6,9,10],[11,13,17,19,23,12,15,18,24,35],[29,31,37,41,43,47,51,77,91,119]][level]);
 let low=[2,7,17][level],high=[19,47,91][level],a=rand(low,high),b=rand(low,high);
 if(gcd(a,b)!==1)continue;
 if(k==='mixed'&&a<b||k!=='mixed'&&k!=='prime'&&a>b)[a,b]=[b,a];
 if(k==='prime')m=1;
 if(k==='whole'){b=1;a=rand(2,15)}
 let t={id:'G'+Math.random().toString(36).slice(2,7),l};
 if(k==='product'){
 let h=pick([2,3,4,5,7,11,13]);t.f=[[a*h,m],[m*b,h]];
 if(level===2){let z=pick([3,5,7]);t.f=[[a*h,m,z*2],[m*b,h*2,z]]}
 }else{
 if(k==='review'){
 t.review=true;
 let v=rand(0,4);
 if(v===1)m*=2;
 if(v===3)m=1;
 t.claim=[[a,b],[2*a,2*b],[a,b+1],null,null][v]
 }
 t.n=[a*m,b*m]
 }
 if(used.has(signature(t))||Math.max(...values(t))>9999&&!t.f)continue;
 used.add(signature(t));return validate(t,[a,b])
 }
 throw Error('Нет свободных примеров')
}
const routes=[
 ['A1 A3 A5','B1 B3 B6','C1 C3 C5','D1 D3 D4 D6','F9 E1 E2 E5'],
 ['A2','B2','C2','D2','E3'],
 ['A1 A2 A4','B1','C1 C2','D1','E1 E2 E3'],
 ['A3 A5 A6','B4 B6 F1 F3 F6','C3 C4 C6','D5 F11 F12 F13','F10 E3 E4 E5 E6']
];
function plan(r){
 const a=routes[r].map(s=>s.split(' ').map(id=>bank[id])),used=new Set(Object.values(bank).map(signature));
 if(r===2)for(let l of [1,1,2,3])a[l].unshift(generate(l,0,used));
 return a
}
