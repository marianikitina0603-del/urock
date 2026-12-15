'use strict';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function rationalPair(raw) {
 if(typeof raw!=='string'&&typeof raw!=='number')return null;
 const s=String(raw??'').trim().replaceAll('−','-').replace(',','.');
 if(s.length>24||!/^[-+]?\d+(?:\.\d+|\/[-+]?\d+)?$/.test(s))return null;
 let [a,b='1']=s.split('/');
 if(a.includes('.')){b='1'+'0'.repeat(a.split('.')[1].length);a=a.replace('.','')}
 let n=BigInt(a),d=BigInt(b);
 if(!d)return null;
 if(d<0n){n=-n;d=-d}
 let p=n<0n?-n:n,q=d;
 while(q)[p,q]=[q,p%q];
 return [n/p,d/p]
}
function rational(raw){
 const pair=rationalPair(raw);if(!pair)return null;
 const [n,d]=pair;
 return d===1n?String(n):n+'/'+d
}
// Compare exact endpoints, including the two unbounded ends.
function cmp(a,b){
 if(a===b)return 0;
 if(a==='−∞'||b==='+∞')return -1;
 if(a==='+∞'||b==='−∞')return 1;
 const [n,d=1n]=a.split('/').map(BigInt),[m,k=1n]=b.split('/').map(BigInt);
 return n*k<m*d?-1:1
}
function domain(d,k){
 const read=(key,sign)=>d[k+key+'Inf']?sign:rational(d[k+key]);
 const interval=(l,r)=>[read(l,'−∞'),read(r,'+∞'),!!d[k+l+'C']&&!d[k+l+'Inf'],!!d[k+r+'C']&&!d[k+r+'Inf']];
 let ranges=[interval('l','r')];
 if(d[k+'mode']==='two')ranges.push(interval('u','v'));
 if(ranges.some(r=>r[0]===null||r[1]===null))return null;
 if(ranges.some(([a,b])=>cmp(a,b)>=0))return {error:'domain_boundary'};
 ranges.sort((x,y)=>cmp(x[0],y[0])||Number(y[2])-Number(x[2]));
 if(ranges.length===2){
  const [a,b]=ranges,t=cmp(a[1],b[0]),end=cmp(a[1],b[1]);
  if(t>0||t===0&&(a[3]||b[2])){
   if(end<0){a[1]=b[1];a[3]=b[3]}else if(!end)a[3]||=b[3];
   ranges.pop()
  }
 }else if(d[k+'ex']?.trim()){
  const x=rational(d[k+'ex']);if(x===null)return null;
  const [a,b,c,e]=ranges[0];
  if(cmp(a,x)<0&&cmp(x,b)<0)ranges=[[a,x,c,false],[x,b,false,e]];
  if(a===x)ranges[0][2]=false;
  if(b===x)ranges[0][3]=false
 }
 return ranges
}
const expectedDomain=([a,b,x])=>x==null?[[String(a),String(b),false,false]]:[[String(a),String(x),false,false],[String(x),String(b),false,false]];
const codes={
 selection_missing:'Пропущен хотя бы один допустимый логарифм.',
 selection_extra:'Есть лишние варианты.',
 role_swap:'Проверь, какое число возводят в степень, а какое получают.',
 exponent_sign:'Проверь знак показателя. Отрицательная степень даёт обратное число.',
 fractional_exponent:'Подумай, какой корень соответствует дробному показателю.',
 base_nonpositive:'Основание должно быть строго положительным.',
 base_one:'Единица в любой степени остаётся единицей. Такое основание не подходит.',
 argument_nonpositive:'Аргумент должен быть больше нуля.',
 domain_boundary:'Проверь порядок концов интервала и строгие границы условий.',
 domain_exclusion:'Проверь, исключена ли именно та точка, где основание равно единице.',
 inverse_base_mismatch:'Сравни числа в основании степени и логарифма.',
 composition_order:'Выполни внутреннее действие и проверь внешнее.',
 monotonicity:'Сравни основание с единицей. Что происходит с порядком аргументов?',
 log_sign:'Сравни аргумент и основание с единицей по отдельности.',
 graph_domain:'Проверь, где определена функция и какие точки ей принадлежат.',
 product_rule:'Какой операции над аргументами соответствует сумма логарифмов?',
 quotient_rule:'Проверь порядок деления аргументов.',
 power_rule:'Что происходит с показателем при вынесении за знак логарифма?',
 change_base:'Для перехода к новому основанию проверь числитель и знаменатель.',
 sum_trap:'Сравни сумму аргументов с их произведением.',
 property_domain:'Проверь положительность каждого нового аргумента.',
 generic:'Проверь вычисление ещё раз.'
};
function check(task,draft){
 const results=task.fields.map((f,i)=>{
  const k='f'+i,v=draft[k],ans=f.key;
  if(f.kind==='domain'){
   const r=domain(draft,k);if(!r)return null;
   if(r.error)return r.error;
   const ex=expectedDomain(ans);
   if(JSON.stringify(r)===JSON.stringify(ex))return '';
   if(r[0][0]!==ex[0][0]||r.at(-1)[1]!==ex.at(-1)[1]||r[0][2]||r.at(-1)[3]||ex.length===1)return 'domain_boundary';
   return 'domain_exclusion'
  }
  if(f.kind==='many'){
   if(v!=null&&(!Array.isArray(v)||v.some(n=>!Number.isInteger(n))))return null;
   const chosen=new Set(v??[]);
   const extra=[...chosen].filter(n=>!ans.includes(n));
   const errors=[];
   if(ans.some(n=>!chosen.has(n)))errors.push('selection_missing');
   if(extra.length)errors.push('selection_extra',...extra.map(n=>f.errors[n]||'generic'));
   return errors.length?errors:''
  }
  if(f.kind==='choice'){
   if(v==null||!f.options.includes(v))return null;
   return v===ans?'':f.code
  }
  let n=rational(v);if(n===null)return null;
  if(n===String(ans))return '';
  if(f.code==='power_rule'||f.code==='change_base')return f.code;
  if(n!=='0'&&n.replace('-','')===String(ans).replace('-',''))return 'exponent_sign';
  if(f.code==='role_swap'&&task.fields.some(g=>String(g.key)===n))return f.code;
  return f.code==='exponent_sign'||f.code==='role_swap'?'generic':f.code
 });
 const format=results.indexOf(null);
 if(format>=0)return {format:true,index:format};
 return {correct:!results.some(Boolean),errors:[...new Set(results.flat().filter(Boolean))],index:results.findIndex(Boolean)}
}
// Only authored text uses L{base} and ^[exponent]. Numeric inputs are never HTML.
function math(s){
 let a=esc(s).replaceAll('-','−');
 const alt=a.replace(/L\{([^}]+)\}/g,'логарифм по основанию ($1) от ').replace(/\^\[([^\]]+)\]/g,' в степени ($1)');
 a=a.replace(/(\d+)\/(\d+)/g,'<span class="frac"><span>$1</span><span>$2</span></span>')
 .replace(/L\{([^}]+)\}/g,'<span class="log">log<sub>$1</sub></span> ')
 .replace(/\^\[([^\]]+)\]/g,'<sup>$1</sup>');
 return '<span class="math" role="math" aria-label="'+alt+'">'+a+'</span>'
}
