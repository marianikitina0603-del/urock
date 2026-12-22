const TYPES={number:'Число',text:'Текст',unorderedNumbers:'Набор чисел',singleChoice:'Один вариант',multipleChoice:'Несколько вариантов',sequence:'Последовательность',manual:'Ручная проверка'};
const emptyBank=()=>({schemaVersion:1,title:'Новый банк',tasks:[],settings:{count:0,shuffle:true,frequency:'normal'}});
const newTask=()=>({id:crypto.randomUUID(),type:'number',prompt:'',images:[],answers:[''],options:[],hints:[],topic:'',caseSensitive:false});
function decimal(s){
 s=String(s).trim().replace(',','.').replace(/^−/,'-');
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))return null;
 let neg=s[0]==='-';s=s.replace(/^[+-]/,'');let [a,b='']=s.split('.');
 a=a.replace(/^0+/,'')||'0';b=b.replace(/0+$/,'');return (neg&&(a!=='0'||b)?'-':'')+a+(b?'.'+b:'');
}
function list(s){return Array.isArray(s)?s.map(String):String(s).trim().split(/[;\n]+/).map(x=>x.trim()).filter(Boolean)}
function eq(a,b){return JSON.stringify(a)===JSON.stringify(b)}
function check(t,value){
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
function validateBank(b){
 assert(b&&b.schemaVersion===1&&typeof b.title==='string'&&Array.isArray(b.tasks)&&b.tasks.length<=100,'Неверная схема или больше 100 заданий.');
 assert(new TextEncoder().encode(JSON.stringify(b)).length<=20*1024*1024,'Банк превышает 20 МБ.');
 const ids=new Set();
 for(const [i,t] of b.tasks.entries()){
  const pre='Задание '+(i+1)+': ';
  assert(t&&typeof t.id==='string'&&t.id.length&& !['__proto__','constructor','prototype'].includes(t.id)&& !ids.has(t.id),pre+'повтор или отсутствие ID');ids.add(t.id);
  assert(typeof t.type==='string'&&Object.hasOwn(TYPES,t.type)&&typeof t.prompt==='string'&&t.prompt.trim(),pre+'нет условия или неизвестный тип');
  assert((t.topic==null||typeof t.topic==='string')&&(t.caseSensitive==null||typeof t.caseSensitive==='boolean'),pre+'проверьте тему и настройку регистра');
  assert(t.options==null||Array.isArray(t.options)&&t.options.every(o=>o&&typeof o.id==='string'&&typeof o.text==='string'),pre+'некорректный список вариантов');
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
function parseTable(text,delimiter){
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
function csvBank(text){
 // Try both common spreadsheet dialects. Never guess when both parse differently.
 const valid=[],errors=[]
 for(const delimiter of [',',';']){
  try{valid.push(bankFromTable(text,delimiter))}catch(e){errors.push(e)}
 }
 if(!valid.length)throw errors[text.split(/\r?\n/)[0].includes(';')?1:0]
 assert(valid.length===1,'Неоднозначный CSV. Заключите поля с разделителями в кавычки или используйте TSV.')
 return valid[0]
}
function bankFromTable(text,delimiter){
 let rows=parseTable(text,delimiter);if(/^(условие|prompt)$/i.test(rows[0]?.[0]?.trim()))rows.shift();
 assert(rows.length,'В таблице нет заданий.');
 const b=emptyBank();b.title='Импорт заданий';
 b.tasks=rows.map((r,i)=>{
  if(r.length<2||r.length>3)throw Error('Строка '+(i+1)+': ожидаются условие, ответ, тип');
  const t=newTask();t.prompt=r[0];t.type=r[2]?.trim()||'number';
  t.answers=t.type==='manual'?[]:r[1].split(';').map(x=>x.trim());
  return t;
 });b.settings.count=b.tasks.length;return validateBank(b);
}
function seeded(seed){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const uid=()=>crypto.randomUUID(), clone=structuredClone
const statusNames={todo:'К выполнению',redo:'На доработке',wait:'У Енота',manual:'У учителя',done:'Принят'}
const available=d=>['todo','redo'].includes(d.state)
const batch=b=>({often:1,normal:3,rare:5})[b.settings.frequency]
const task=(b,d)=>b.tasks.find(t=>t.id===d.id)
function create(b,version,demo=false){
 validateBank(b)
 assert(b.settings.count,'Выберите хотя бы одно обязательное задание.')
 let ids=b.tasks.map(t=>t.id)
 if(b.settings.shuffle)for(let i=ids.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
 return {id:uid(),version,demo,created:Date.now(),updated:Date.now(),ended:0,current:0,events:[],docs:ids.slice(0,b.settings.count).map(id=>({id,state:'todo',draft:'',hints:[],ms:0,attempts:[]}))}
}
const last=d=>d.attempts.at(-1)
function record(s,key){if(!s.events.some(e=>e.key===key))s.events.push({key,time:Date.now()})}
function settle(s,b,force=false){
 const q=s.docs.filter(d=>d.state==='wait')
 if(force||q.length>=batch(b)||!s.docs.some(available))for(const d of q){
  const a=last(d)
  a.result=check(task(b,d),a.value);a.checked=Date.now()
  d.state=a.result==='correct'?'done':'redo'
 }
 if(!available(s.docs[s.current]||{})){
  s.current=s.docs.findIndex(d=>d.state==='todo')
  if(s.current<0)s.current=s.docs.findIndex(available)
 }
 if(s.docs.some(d=>d.state==='done'))record(s,'accepted')
 if(s.docs.some(d=>d.state==='done'&&d.attempts.length>1))record(s,'fixed')
 if(!s.ended&&s.docs.every(d=>d.state==='done')){s.ended=Date.now();record(s,'finish')}
}
function submit(s,b){
 const d=s.docs[s.current]
 if(!d||!available(d))return false
 const t=task(b,d)
 if(check(t,d.draft)==='format')return false
 d.attempts.push({id:uid(),time:Date.now(),value:clone(d.draft),result:'pending',comment:''})
 d.state=t.type==='manual'?'manual':'wait'
 record(s,'sent');settle(s,b);return true
}
function decide(s,b,d,ok,comment=''){
 if(d.state!=='manual'||!s.docs.includes(d))return
 Object.assign(last(d),{result:ok?'approved':'returned',comment,checked:Date.now()})
 d.state=ok?'done':'redo';settle(s,b)
}
function answerText(t,value){
 if(!Array.isArray(value))return value||'В тетради'
 return value.map(id=>id+' · '+t.options.find(o=>o.id===id).text).join('; ')
}
function metrics(s){
 const a=s.docs, n=f=>a.filter(f).length, state=k=>n(d=>d.state===k), count=k=>a.flatMap(d=>d.attempts).filter(v=>v.result===k).length
 const auto=n(d=>['correct','wrong'].includes(d.attempts[0]?.result)),first=n(d=>d.attempts[0]?.result==='correct'),wrong=d=>d.attempts.some(v=>v.result==='wrong')
 return {'Обязательные документы':a.length,'Отправлено':n(d=>d.attempts.length),'Проверено':n(d=>d.attempts.some(v=>v.result!=='pending')),'Принято':state('done'),'Пройдено':Math.round(100*state('done')/a.length)+'%','Правильно с первой попытки':first,'Успешность первой попытки':auto?Math.round(first*100/auto)+'%':'Нет данных','Математические ошибки':count('wrong'),'Задания с ошибками':n(wrong),'Исправлено':n(d=>wrong(d)&&d.state==='done'),'Возвращено преподавателем':count('returned'),'На доработке':state('redo'),'Ожидает проверки':state('wait'),'Ожидает ручной проверки':state('manual'),'Использовано подсказок':a.reduce((r,d)=>r+d.hints.length,0),'Время открытого задания, с':Math.round(a.reduce((r,d)=>r+d.ms,0)/1000),'Календарная продолжительность, с':Math.round(((s.ended||Date.now())-s.created)/1000)}
}
const gameId='urock-sheep-deadline'
function verify(file){
 const {session:s,bank:b}=file,bad='Нарушена структура сохранения.'
 assert(file.game===gameId&&file.kind==='save'&&file.version===1,'Нужен файл сохранения Овечки версии 1.')
 validateBank(b)
 const time=x=>Number.isSafeInteger(x)&&x>=0&&x<8640000000000000
 assert(s&&typeof s.id==='string'&&s.id&&typeof s.demo==='boolean'&&time(s.created)&&time(s.updated)&&time(s.ended)&&(!s.ended||s.ended>=s.created)&&Array.isArray(s.events)&&s.events.every(e=>e&&typeof e.key==='string'&&time(e.time))&&Array.isArray(s.docs)&&s.docs.length&&s.docs.length===b.settings.count&&new Set(s.docs.map(d=>d.id)).size===s.docs.length,bad)
 const ids=new Set()
 for(const d of s.docs){
  const t=task(b,d),valid=x=>t.type.endsWith('Choice')?x===''||Array.isArray(x)&&new Set(x).size===x.length&&x.every(k=>t.options.some(o=>o.id===k))&&(t.type!=='singleChoice'||x.length<=1):typeof x==='string'
  assert(t&&valid(d.draft)&&Array.isArray(d.hints)&&new Set(d.hints).size===d.hints.length&&d.hints.every(i=>Number.isInteger(i)&&i>=0&&i<t.hints.length)&&time(d.ms)&&Array.isArray(d.attempts),bad)
  let state='todo'
  for(const a of d.attempts){
   assert(a&&['todo','redo'].includes(state)&&valid(a.value)&&typeof a.id==='string'&&!ids.has(a.id)&&time(a.time)&&typeof a.comment==='string',bad);ids.add(a.id)
   const result=check(t,a.value)
   assert(result!=='format'&&(a.result==='pending'||(time(a.checked)&&(result==='manual'?['approved','returned'].includes(a.result):result===a.result))),bad)
   state=a.result==='pending'?(result==='manual'?'manual':'wait'):['wrong','returned'].includes(a.result)?'redo':'done'
  }
  assert(state===d.state,bad)
 }
 const q=s.docs.filter(d=>d.state==='wait').length
 assert(Number.isInteger(s.current)&&(s.docs.some(available)?available(s.docs[s.current]||{}):s.current===-1&&!q)&&q<batch(b)&&!!s.ended===s.docs.every(d=>d.state==='done'),bad)
 return s
}
