'use strict';
function gcd(a,b){while(b)[a,b]=[b,a%b];return a}
function reduced([a,b]){let m=gcd(a,b);return [a/m,b/m]}
function equal([a,b],[c,d]){return BigInt(a)*BigInt(d)===BigInt(b)*BigInt(c)}
function product(row){return row.reduce((a,b)=>a*b,1)}
function values(t){return t.f?t.f.map(product):t.n}
function verdict(t){
 const n=values(t);
 if(!t.claim)return gcd(...n)===1?0:2;
 return !equal(n,t.claim)?2:gcd(...t.claim)===1?0:1
}
function validate(t,key){
 let n=values(t);
 if(![...n,...(t.f||[]).flat()].every(x=>Number.isSafeInteger(x)&&x>0)||String(reduced(n))!==String(key))throw Error(t.id+' → '+reduced(n))
 return t
}
function read(s){return /^\d{1,8}$/.test(s.trim())&&+s>0?+s:null}
function diagnose([a,b],[c,d],m){
 if(equal([a,b],[c,d]))return ['format','Значение сохранилось. Проверь, на какое число ты разделил обе части.']
 if(m&&a/m===c&&b===d)return ['one','Ты разделил только числитель. Раздели и знаменатель на то же число.']
 if(m&&b/m===d&&a===c)return ['one','Изменился только знаменатель. Раздели и числитель на то же число.']
 if(m&&!(a%c||b%d)&&a/c!==b/d)return ['different','Получились разные делители ('+a/c+' и '+b/d+'). Значение изменилось. Нужен один общий делитель.']
 if(m)return ['division','Проверь оба частных. Умножь каждое на '+m+' и сравни с исходным числом.']
 return ['value','Значение изменилось. Проверь перекрёстные произведения или покажи делитель ниже.']
}
