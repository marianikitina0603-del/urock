export const TYPES={number:'Число',text:'Текст',unorderedNumbers:'Набор чисел',singleChoice:'Один вариант',multipleChoice:'Несколько вариантов',sequence:'Последовательность',manual:'Ручная проверка'};
export const emptyBank=()=>({schemaVersion:1,title:'Новый банк',tasks:[],settings:{count:0,shuffle:true,frequency:'normal'}});
export const newTask=()=>({id:crypto.randomUUID(),type:'number',prompt:'',images:[],answers:[''],options:[],hints:[],topic:'',caseSensitive:false});
export function decimal(s){
 s=String(s).trim().replace(',','.').replace(/^−/,'-');
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))return null;
 let neg=s[0]==='-';s=s.replace(/^[+-]/,'');let [a,b='']=s.split('.');
 a=a.replace(/^0+/,'')||'0';b=b.replace(/0+$/,'');return (neg&&(a!=='0'||b)?'-':'')+a+(b?'.'+b:'');
}
function list(s){return Array.isArray(s)?s.map(String):String(s).trim().split(/[;\n]+/).map(x=>x.trim()).filter(Boolean)}
function eq(a,b){return JSON.stringify(a)===JSON.stringify(b)}
export function check(t,value){
 const ans=t.answers||[],norm=x=>t.caseSensitive?String(x).trim():String(x).trim().toLocaleLowerCase('ru');
 if(t.type==='manual')return 'manual';
 if(t.type==='number'){
  const n=decimal(value);return n===null?'format':ans.some(a=>decimal(a)===n)?'correct':'wrong';
 }
 if(t.type==='text')return !String(value).trim()?'format':ans.some(a=>norm(a)===norm(value))?'correct':'wrong';
 if(t.type==='sequence'||t.type==='unorderedNumbers'){
  const parts=list(value);if(!parts.length)return 'format';
  if(t.type==='sequence')return eq(parts.map(norm),ans.map(norm))?'correct':'wrong';
  const ns=parts.map(decimal);if(ns.some(n=>n===null))return 'format';
  if(new Set(ns).size!==ns.length)return 'format';
  return eq(ns.sort(),ans.map(decimal).sort())?'correct':'wrong';
 }
 const chosen=Array.isArray(value)?value:[value];
 if(!chosen.length||chosen.some(x=>!t.options.some(o=>o.id===x)))return 'format';
 if(t.type==='singleChoice')return chosen.length===1&&ans.includes(chosen[0])?'correct':'wrong';
 if(t.type==='multipleChoice')return eq([...chosen].sort(),[...ans].sort())?'correct':'wrong';
 return 'format';
}
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
export function validateBank(b){
 assert(b&&b.schemaVersion===1&&typeof b.title==='string'&&Array.isArray(b.tasks)&&b.tasks.length<=100,'Неверная схема или больше 100 заданий.');
 assert(new TextEncoder().encode(JSON.stringify(b)).length<=20*1024*1024,'Банк превышает 20 МБ.');
 const ids=new Set();
 for(const [i,t] of b.tasks.entries()){
  const pre='Задание '+(i+1)+': ';
  assert(t&&typeof t.id==='string'&&t.id.length&& !['__proto__','constructor','prototype'].includes(t.id)&& !ids.has(t.id),pre+'повтор или отсутствие ID');ids.add(t.id);
  assert(Object.hasOwn(TYPES,t.type)&&typeof t.prompt==='string'&&t.prompt.trim(),pre+'нет условия или неизвестный тип');
  assert(Array.isArray(t.answers)&&t.answers.every(a=>typeof a==='string')&&(t.type==='manual'||t.answers.length&&t.answers.every(a=>a.trim())),pre+'нет ответа');
  assert(Array.isArray(t.hints)&&t.hints.length<=3&&t.hints.every(x=>typeof x==='string'),pre+'неверные подсказки');
  assert(Array.isArray(t.images)&&t.images.every(x=>x&&typeof x.alt==='string'&&typeof x.dataUrl==='string'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(x.dataUrl)&&x.dataUrl.split(',')[1].length*3/4<=2*1024*1024+2),pre+'недопустимое изображение');
  if(['number','unorderedNumbers'].includes(t.type))assert(t.answers.every(a=>decimal(a)!==null),pre+'ответ должен быть конечным десятичным числом');
  if(t.type==='unorderedNumbers')assert(new Set(t.answers.map(decimal)).size===t.answers.length,pre+'числа повторяются');
  if(['singleChoice','multipleChoice'].includes(t.type)){
   assert(Array.isArray(t.options)&&t.options.length>=2&&t.options.every(o=>o&&typeof o.id==='string'&&o.id&&typeof o.text==='string'&&o.text.trim())&&new Set(t.options.map(o=>o.id)).size===t.options.length,pre+'неверные варианты');
   assert(t.answers.every(a=>t.options.some(o=>a===o.id))&&new Set(t.answers).size===t.answers.length&&(t.type!=='singleChoice'||t.answers.length===1),pre+'ответы должны быть ID вариантов');
  }
 }
 const s=b.settings;
 assert(s&&Number.isInteger(s.count)&&s.count>=0&&s.count<=b.tasks.length&&typeof s.shuffle==='boolean'&&['rare','normal','often'].includes(s.frequency),'Неверные настройки банка.');
 return b;
}
export function parseTable(text,delimiter){
 const rows=[];let row=[],cell='',quoted=false;
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 for(let i=0;i<text.length;i++){
  const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else if(quoted||cell==='')quoted=!quoted;else cell+=c}
  else if(!quoted&&c===delimiter){row.push(cell);cell=''}
  else if(!quoted&&c==='\n'){row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell=''}
  else cell+=c;
 }
 if(quoted)throw Error('Незакрытые кавычки.');
 row.push(cell);if(row.some(x=>x.trim()))rows.push(row);return rows;
}
export function bankFromTable(text,delimiter){
 let rows=parseTable(text,delimiter);if(/^(условие|prompt)$/i.test(rows[0]?.[0]?.trim()))rows.shift();
 const b=emptyBank();b.title='Импорт заданий';
 b.tasks=rows.map((r,i)=>{
  if(r.length<2||r.length>3)throw Error('Строка '+(i+1)+': ожидаются условие, ответ, тип');
  const t=newTask();t.prompt=r[0];t.type=r[2]?.trim()||'number';
  t.answers=t.type==='manual'?[]:r[1].split(';').map(x=>x.trim());
  return t;
 });b.settings.count=b.tasks.length;return validateBank(b);
}
export function seeded(seed){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export function schedule(b,seed){
 const rng=seeded(seed),a=b.tasks.map(t=>t.id);
 if(b.settings.shuffle)for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 const ids=a.slice(0,b.settings.count),step={rare:4,normal:2,often:1}[b.settings.frequency],slots=[];
 for(let n=2;n<=19;n+=step)slots.push(n);if(slots.at(-1)!==19)slots.push(19);
 const sorted=ids.map((_,i)=>slots[Math.min(slots.length-1,Math.floor((i+rng())*slots.length/ids.length))]).sort((a,b)=>a-b);
 return ids.map((id,i)=>({id,after:sorted[i]}));
}
