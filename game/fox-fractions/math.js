'use strict'
const gcd=(a,b)=>b?gcd(b,a%b):a,lcm=(a,b)=>a/gcd(a,b)*b
function rat(n,d){
 if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||n<0||d<1)throw Error('Диапазон')
 let g=gcd(n,d);return {n:n/g,d:d/g}
}
function parse(v){
 let m=String(v).trim().replace(/\s*[/⁄∕]\s*/g,'/').match(/^(?:(\d{1,6})\s+)?(\d{1,6})\/(\d{1,6})$|^(\d{1,6})$/)
 if(!m)return null
 let w=+(m[1]||m[4]||0),a=+(m[2]||0),b=+(m[3]||1)
 if(!b||m[1]&&a>=b)return null
 return {w,a,b,...rat(w*b+a,b),canonical:!!m[4]||a>0&&a<b&&gcd(a,b)==1&&(!m[1]||w>0)}
}
const fmt=({n,d})=>d===1?String(n):(n>=d?Math.floor(n/d)+' ':'')+n%d+'/'+d
const calc=(x,y,s=1)=>rat(x.n*y.d+s*y.n*x.d,x.d*y.d)
function solve(e){
 let [x,y,z]=e.match(/(?:\d+ )?\d+\/\d+|\d+/g).map(parse),s=/−|меньше/.test(e)?-1:1,word=/[а-я]/i.test(e),mid=z?calc(x,y,-1):calc(x,y,s),out=z?calc(mid,z,-1):word?calc(x,mid):mid
 return {e,x,y,z,s,word,mid,out,D:lcm(x.b,y.b),key:fmt(out),unit:!word?'':e.includes('кг')?'кг':e.includes('га')?'га':'м'}
}
function grade(v,t){
 let p=parse(v)
 return !p?'invalid':fmt(p)!=t.key?'wrong':p.canonical?'correct':'equivalent_noncanonical'
}
const good=r=>['correct','equivalent_noncanonical'].includes(r)
const ids=Object.keys(bank).slice(0,27),exam=ids.slice(-5),short=ids.filter((_,i)=>![2,3,5,7,9,11,15,21].includes(i))
const reserve=id=>'R'+String([1,2,2,2,3,4,4,5,5,6,6,7,7,13,8,9,10,10,10,11,16,16,12,13,14,15,16][ids.indexOf(id)]).padStart(2,'0')
function signature(e){
 let t=solve(e),a=e.match(/(?:\d+ )?\d+\/\d+|\d+/g).map(v=>fmt(parse(v)))
 if(!t.word&&t.s===1)a.sort()
 if(t.z)a=[a[0],...a.slice(1).sort()]
 return [t.word,t.s,...a].join('|')
}
function generate(id,seed,used=[]){
 let t=solve(bank[id]),state=seed>>>0,rand=n=>1+Math.floor(((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)*n)
 const seen=new Set(used.map(signature))
 for(let i=0;i<500;i++){
 let {x,y,s,word,z}=t,b=x.b,d=y.b,a=x.a?rand(b-1):0,c=rand(d-1),w=x.w?rand(9):0,u=y.w?rand(9):0
 if(s<0&&w*b*d+a*d<u*b*d+c*b)continue
 if(x.w&&!word&&x.a&&(s===1?(a*d+c*b>=b*d)!=(x.a*d+y.a*b>=b*d):(a*d<c*b)!=(x.a*d<y.a*b)))continue
 if(z&&w<u+3)continue
 let f=(w,a,b)=>a?(w?w+' ':'')+a+'/'+b:String(w)
 let vals=[f(w,a,b),f(u,c,d),z&&f(1,1,z.b)]
 let e=t.e.replace(/(?:\d+ )?\d+\/\d+|\d+/g,()=>vals.shift())
 if(!seen.has(signature(e)))return {e,seed,key:solve(e).key}
 }
 let e=id=="V03"?bank.V03.replace("5 1/4","6 1/4"):bank[reserve(id)]
 return {e,seed,key:solve(e).key,fallback:true}
}
