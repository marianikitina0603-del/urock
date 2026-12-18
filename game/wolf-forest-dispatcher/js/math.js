(function(factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else(globalThis.WFD||={}).math=api})(function(){
'use strict';
const MAX_N=9999, rules=[2,3,5,9,10];
function int(n,min=1,max=MAX_N){if(typeof n!=='number'||!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError('Число вне допустимого диапазона');return n}
function parseDecimal(s,min=0,max=MAX_N){if(typeof s!=='string'||!/^\d+$/.test(s.trim()))throw new TypeError('Введи целое число цифрами');return int(Number(s.trim()),min,max)}
function divisors(n){int(n);const a=[],b=[];for(let i=1;i*i<=n;i++)if(n%i===0){a.push(i);if(i*i!==n)b.unshift(n/i)}return a.concat(b)}
function divmod(n,d){int(n,0);int(d);return {q:Math.floor(n/d),r:n%d}}
function isDivisible(n,d){return divmod(n,d).r===0}
function digitSum(n){int(n,0);return [...String(n)].reduce((s,c)=>s+Number(c),0)}
function marks(n){int(n);return rules.filter(d=>d===3||d===9?digitSum(n)%d===0:n% d===0)}
function isPrime(n){int(n);return n>1&&divisors(n).length===2}
function factorize(n){int(n);const a=[];for(let i=2;i*i<=n;i++)while(n%i===0){a.push(i);n/=i}if(n>1)a.push(n);return a}
function gcd(a,b){int(a);int(b);while(b)[a,b]=[b,a%b];return a}
function lcm(a,b){return a/gcd(a,b)*b}
function encodeBits(n,w){if(w!==4&&w!==5)throw new RangeError('Ширина 4 или 5');int(n,0,2**w-1);return n.toString(2).padStart(w,'0')}
const encode5=n=>encodeBits(n,5);
function decodeBits(s){if(typeof s!=='string'||!/^([01]{1,5})$/.test(s.trim()))throw new TypeError('Нужны от одной до пяти цифр 0 или 1');return Number.parseInt(s.trim(),2)}
function validateFactorTree(tree,n){try{int(n,2);const seen=new Set();let count=0;function f(t,v){if(!t||typeof t!=='object'||Array.isArray(t)||seen.has(t)||++count>2*n-1||t.n!==v||!Number.isInteger(v)||v<2||Object.keys(t).some(k=>!['n','children'].includes(k)))return false;seen.add(t);if(!t.children)return isPrime(v);if(!Array.isArray(t.children)||t.children.length!==2)return false;const [a,b]=t.children;return a&&b&&a.n>1&&b.n>1&&a.n*b.n===v&&f(a,a.n)&&f(b,b.n)}return f(tree,n)}catch(e){return false}}
function leaves(t){return t.children?t.children.flatMap(leaves):[t.n]}
function makeTree(n){int(n,2);const d=divisors(n)[1];return isPrime(n)?{n}:{n,children:[makeTree(d),makeTree(n/d)]}}
function setEqual(a,b){return Array.isArray(a)&&a.length===new Set(a).size&&a.length===b.length&&a.every(x=>b.includes(x))}
function classify(n){return n===1?'one':isPrime(n)?'prime':'composite'}
function candidates(n){const a=[];for(let i=2;i*i<=n;i++)a.push(i);return a}
function splits(n){const a=[];for(let i=2;i*i<=n;i++)if(n%i===0)a.push([i,n/i]);return a}
function sequence(n){const out=[];while(n){const {q,r}=divmod(n,2);out.push({n,q,r});n=q}return out}
function commonFactors(a,b){const x=factorize(a),y=factorize(b),res=[];for(const z of x){const i=y.indexOf(z);if(i>=0){res.push(z);y.splice(i,1)}}return res}
return {MAX_N,rules,int,parseDecimal,divisors,divmod,isDivisible,digitSum,marks,isPrime,factorize,gcd,lcm,encodeBits,encode5,decodeBits,validateFactorTree,leaves,makeTree,setEqual,classify,candidates,splits,sequence,commonFactors}
});
