/* Exact symbolic polynomial checker; no eval, no sampling. */
(function(G){
'use strict';
const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a||1n};
const Q=(n,d=1n)=>{if(!d)throw Error('Деление на ноль');if(d<0n){n=-n;d=-d}const g=gcd(n,d);return [n/g,d/g]};
const addq=(a,b)=>Q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]), mulq=(a,b)=>Q(a[0]*b[0],a[1]*b[1]), negq=a=>[-a[0],a[1]], divq=(a,b)=>Q(a[0]*b[1],a[1]*b[0]);
const one=Q(1n), zero=Q(0n), eqQ=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const normalize=s=>String(s).trim().replace(/[−–—]/g,'-').replace(/[×·∙]/g,'*').replace(/÷/g,'/').replace(/\s/g,'').replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,m=>'^'+[...m].map(x=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(x)).join('')).replace(/,/g,'.').toLowerCase().replace(/[ахувс]/g,c=>({а:'a',х:'x',у:'y',в:'b',с:'c'}[c]));
function parse(src){
 const s=normalize(src);if(!s||s.length>240)throw Error('Введите выражение (до 240 символов)');
 const t=s.match(/\d+(?:\.\d+)?|[a-z]|[()+\-*/^]/g)||[];
 if(t.join('')!==s||t.length>180)throw Error('Проверьте символы и скобки');
 let i=0,depth=0;
 function atom(){const v=t[i++];if(v==='('){if(++depth>24)throw Error('Слишком много скобок');const a=sum();if(t[i++]!==')')throw Error('Не закрыта скобка');depth--;return a}if(/^\d/.test(v||'')){const [p,f='']=v.split('.');return {k:'n',q:Q(BigInt(p+f),10n**BigInt(f.length)),s:v}}if(/^[a-z]$/.test(v||''))return {k:'v',v};throw Error('Ожидалось число, переменная или скобка')}
 function power(){let a=atom();if(t[i]==='^'){i++;const v=t[i++];if(!/^\d+$/.test(v||'')||Number(v)>12)throw Error('Степень должна быть целой от 0 до 12');a={k:'^',a,e:Number(v)}}return a}
 function unary(){if(t[i]==='+'||t[i]==='-'){let k=t[i++];return k==='+'?unary():{k:'neg',a:unary()}}return power()}
 function prod(){let a=unary();while(i<t.length){let k=t[i];if(k==='*'||k==='/'){i++;a={k,a,b:unary()}}else if(k==='('||/^[a-z0-9]/.test(k)){a={k:'*',a,b:unary()}}else break}return a}
 function sum(){let a=prod();while(t[i]==='+'||t[i]==='-'){let k=t[i++];a={k,a,b:prod()}}return a}
 const a=sum();if(i!==t.length)throw Error('Лишняя скобка или знак');return a
}
function mapq(q){return q[0]?new Map([['',q]]):new Map()}
function put(m,k,q){let v=addq(m.get(k)||zero,q);if(v[0])m.set(k,v);else m.delete(k)}
function add(a,b,sg=1){let m=new Map(a);for(const [k,q] of b)put(m,k,sg===1?q:negq(q));return m}
function mul(a,b){let m=new Map();if(a.size*b.size>20000)throw Error('Слишком сложное выражение');for(const [k,v] of a)for(const [l,w] of b){let key=[...k+l].sort().join('');if(key.length>16)throw Error('Слишком высокая степень');put(m,key,mulq(v,w))}if(m.size>500)throw Error('Слишком много слагаемых');return m}
function pol(a){switch(a.k){case'n':return mapq(a.q);case'v':return new Map([[a.v,one]]);case'neg':return mul(mapq(Q(-1n)),pol(a.a));case'+':return add(pol(a.a),pol(a.b));case'-':return add(pol(a.a),pol(a.b),-1);case'*':return mul(pol(a.a),pol(a.b));case'/':{let b=pol(a.b);if(b.size!==1||!b.has(''))throw Error('В знаменателе допустима только ненулевая числовая константа');return mul(pol(a.a),mapq(divq(one,b.get(''))))}case'^':{let p=mapq(one),b=pol(a.a);for(let i=0;i<a.e;i++)p=mul(p,b);return p}default:throw Error('Неизвестная операция')}}
function same(a,b){return a.size===b.size&&[...a].every(([k,v])=>b.has(k)&&eqQ(v,b.get(k)))}
function vars(a){if(a.k==='v')return [a.v];return [...(a.a?vars(a.a):[]),...(a.b?vars(a.b):[])]}
function terms(a){return a.k==='+'||a.k==='-'?[...terms(a.a),...terms(a.b)]:[a]}
function monomial(a){switch(a.k){case'n':case'v':return true;case'neg':return monomial(a.a);case'*':case'/':return monomial(a.a)&&monomial(a.b);case'^':return a.a.k==='v';default:return false}}
function expanded(a){let ts=terms(a),keys=ts.map(t=>[...pol(t).keys()][0]||'');return ts.every(monomial)&&new Set(keys).size===keys.length&&(ts.length===1||ts.every(t=>pol(t).size===1))}
function factors(a){if(a.k==='*')return [...factors(a.a),...factors(a.b)];if(a.k==='neg')return [{k:'n',q:Q(-1n)},...factors(a.a)];if(a.k==='^'&&a.e<=12)return Array.from({length:a.e},()=>factors(a.a)).flat();return [a]}
function sig(p){const v=[...p.entries()].sort(([a],[b])=>a.localeCompare(b));if(v.length===0||v.length===1&&v[0][0]==='')return null;let lead=v[0][1];return v.map(([k,q])=>{let [n,d]=divq(q,lead);return k+':'+n+'/'+d}).join('|')}
function fs(a){return factors(a).map(pol).map(sig).filter(Boolean).sort().join('~')}
function latex(a){switch(a.k){case'n':return a.s||String(a.q[0]);case'v':return a.v;case'neg':return '-'+(a.a.k==='+'||a.a.k==='-'?'\\left('+latex(a.a)+'\\right)':latex(a.a));case'+':case'-':return latex(a.a)+a.k+latex(a.b);case'*':return wrap(a.a)+ (a.b.k==='n'?'\\cdot ':'')+wrap(a.b);case'/':return '\\frac{'+latex(a.a)+'}{'+latex(a.b)+'}';case'^':return (['n','v'].includes(a.a.k)?latex(a.a):'\\left('+latex(a.a)+'\\right)')+'^{'+a.e+'}'}}
function wrap(a){return ['+','-'].includes(a.k)?'\\left('+latex(a)+'\\right)':latex(a)}
function rootList(s){let x=String(s).replace(/[−–]/g,'-').replace(/x\s*=/gi,'').trim();if(x.startsWith('±'))x=x.slice(1)+';-'+x.slice(1);return [...new Set(x.split(/[;\s,]+/).filter(Boolean).map(z=>{let p=pol(parse(z));if(p.size>1||p.size&&!p.has(''))throw Error('Укажите числовые корни');let q=p.get('')||zero;return q.join('/')}))].sort().join(';')}
function check(task,input){try{
 if(task.type==='roots')return rootList(input)===rootList(task.answer)?{ok:true}:{ok:false,msg:'Проверьте все корни. Если их два, разделите точкой с запятой.'};
 let a=parse(input),b=parse(task.answer),pa=pol(a),pb=pol(b);
 if(vars(a).some(v=>!new Set(vars(b)).has(v)))return {ok:false,msg:'В ответе появилась лишняя переменная.'};
 if(!same(pa,pb))return {ok:false,msg:'Результат не равносилен исходному. Проверьте знаки, коэффициенты и степени.'};
 if(task.type==='factor'&&fs(a)!==fs(b))return {ok:false,partial:true,msg:'Равносильно! Но разложение ещё не завершено. Проверьте каждый множитель.'};
 if(task.type==='square'&&!(a.k==='^'&&a.e===2))return {ok:false,partial:true,msg:'Равносильно, но нужен именно квадрат выражения.'};
 if(task.type==='expand'&&!expanded(a))return {ok:false,partial:true,msg:'Равносильно! Теперь раскройте скобки и приведите подобные слагаемые.'};
 if(task.type==='number'&&!/^[-+]?\d+(?:[.,]\d+)?$/.test(String(input).trim())&&!/^[-+]?\d+\/\d+$/.test(String(input).trim()))return {ok:false,partial:true,msg:'Запишите окончательное число.'};
 return {ok:true};
 }catch(e){return {ok:false,msg:e.message}}}
G.MathCore={parse,pol,same,check,latex,normalize,fs,rootList};
})(typeof window==='undefined'?globalThis:window);
