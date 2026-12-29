/* P0 pure model. No renderer or DOM dependencies. */
(function(g){
'use strict';
const LEGACY_P0=['P01','P07','A01','A07','M01'], P0=[...LEGACY_P0,'S07'], ORDER='P01 A07 S07 T07 D07 M01 P07 A01 S01 T01 D01 P02 A02 S02 T02 D02 P03 A03 S03 T03 D03 P04 A04 S04 T04 D04 P05 A05 S05 T05 D05 P06 A06 S06 T06 D06'.split(' ');
const RETIRED_IDS=Object.freeze(['P05','S03']),isRetired=id=>RETIRED_IDS.includes(id),ACTIVE_ORDER=Object.freeze(ORDER.filter(id=>!isRetired(id))),ACTIVE_LIMIT=ACTIVE_ORDER.length;
const names={P01:'Утка с задержкой',P07:'Уши с независимой физикой',A01:'Обратная гравитация',A07:'Мост Мёбиуса',M01:'Ошибка коллизии',S07:'Ошибка округления'};
const descriptions={P01:'Утка плывёт, а её отражение запаздывает.',P07:'Заяц закончил прыжок, а уши всё ещё в пути!',A01:'Листья летят вверх вместо того, чтобы падать.',A07:'Лис проходит мост и возвращается на ту же сторону.',M01:'Медведь никак не может опуститься на скамейку.',S07:'У Баюна монеты стали квадратными и не проходят в круглое отверстие копилки.'};
const sceneNames={P02:['Рассинхронная карусель','Основание вращается, но фигурки остаются неподвижными.'],P03:['Перепутанные текстуры','Трава появилась в пруду, а на газоне — вода.'],P04:['Упрямый шарик','Шарик тянется вниз вместо того, чтобы взлетать.'],P05:['Бесконечная дорожка','Плитки движутся, как беговая дорожка.'],P06:['Сбой масштаба','Кабинки колеса обозрения меняют размер.'],A02:['Рекурсивное дерево','На ветках растут маленькие копии дерева.'],A03:['Ошибка координат','Скамейка ходит за прохожим вместо того, чтобы стоять на месте.'],A04:['Бесконечный полив','Лейка поливает саму себя.'],A05:['Потерянная тень','Тень ротонды гуляет отдельно от здания.'],A06:['Зацикленная бабочка','Бабочка не может отлететь от одного цветка.'],S01:['Перепутанные адреса','Вывески книжной лавки и пекарни поменялись местами.'],S02:['Бесконечная булочка','Булочки всё время дублируются.'],S03:['Ошибка дверной логики','Одна дверь открывается, а другая сразу закрывается.'],S04:['Неверный масштаб','Чашка стала больше столика.'],S05:['Инверсия освещения','Фонарь затемняет дорожку вместо освещения.'],S06:['Сбой анимации','Коврик у двери непрерывно сворачивается.']};
Object.assign(sceneNames,{
 T01:['Ошибка времени','Стрелки вымышленных часов вращаются назад.'],
 T02:['Несинхронный оркестр','Музыканты играют в разных темпах.'],
 T03:['Зацикленный занавес','Занавес открывается и закрывается снова и снова.'],
 T04:['Ошибка слоёв','Часть афиши скрылась под подложкой стенда.'],
 T05:['Перепутанные цвета','Цвет и узор шаров не совпадают со шнурами.'],
 T06:['Зависшая стая','Голуби машут крыльями, но остаются на месте.'],
 T07:['Ошибка кадрирования','Видоискатель Жирафа показывает только ноги.'],
 D01:['Перепутанные орнаменты','У барыни и коня перепутались орнаменты.'],
 D02:['Убегающие кружочки','Кружочки скатываются с глиняной фигурки на стол.'],
 D03:['Бесконечная матрёшка','Из матрёшки — гостьи другого промысла — появляются новые копии.'],
 D04:['Ошибка симметрии','Половина узора поворачивается и перестаёт совпадать с другой.'],
 D05:['Сбой масштаба','Расписной индюк растёт и уменьшается.'],
 D06:['Неправильная палитра','Кисть берёт одну краску, а рисует другой краской и узором.'],
 D07:['Утечка текстур','Орнаменты с игрушек перебрались на фартук Тигрицы.']});
for(const [id,[name,desc]] of Object.entries(sceneNames)){names[id]=name;descriptions[id]=desc}
const READY22=ORDER.filter(id=>!['T','D'].includes(id[0]));
const READY29=ORDER.filter(id=>!id.startsWith('D'));
const LEGACY_READY_ALGORITHM='p1-ready-22',LEGACY_THEATRE_ALGORITHM='p1-ready-29',NORMATIVE_ALGORITHM='normative-v1.3',READY_ALGORITHM='normative-v1.3-34';
const statusOf=pt=>pt.docs.every(d=>d.fixed)?'completed':pt.closedEarly?'closed':pt.activeSeconds>0||pt.docs.some(d=>d.attempts.length||d.hints.length||d.draft?.length)?'in-progress':'not-started';
function mappingFor(n,algorithm,i=0){
 if(algorithm===READY_ALGORITHM)return activeNormative(n);
 if(algorithm===NORMATIVE_ALGORITHM)return normative(n);
 if(algorithm===LEGACY_READY_ALGORITHM)return READY22.slice(0,n);
 if(algorithm===LEGACY_THEATRE_ALGORITHM)return READY29.slice(0,n);
 if(algorithm==='p0-fixture-1')return (i%3===0?LEGACY_P0:i%3===1?['P01','P07','M01','A01','A07']:['P01','P07','A07','M01','A01']).slice(0,n);
 return (i%3===0?['P01','P07','S07','A01','A07','M01']:i%3===1?['P01','P07','M01','A07','S07','A01']:['P01','P07','A07','M01','S07','A01']).slice(0,n)
}
function maxPart(algorithm){return algorithm===SCENARIO||algorithm===READY_ALGORITHM?ACTIVE_LIMIT:algorithm===NORMATIVE_ALGORITHM?36:algorithm===LEGACY_THEATRE_ALGORITHM?29:algorithm===LEGACY_READY_ALGORITHM?22:algorithm==='p0-fixture-1'?5:6}
const split=(B,L)=>{if(!Number.isInteger(L)||L<1||L>36)throw Error('Размер части: целое число от 1 до 36.');if(!B)return [];const k=Math.ceil(B/L),q=Math.floor(B/k),r=B%k;return Array.from({length:k},(_,i)=>q+(i<r?1:0))};
function normative(n){if(!Number.isInteger(n)||n<1||n>36)throw Error('N: 1–36');const prefix=['P01','A07','S07','T07','D07','M01'],out=prefix.slice(0,n),districts=['P','A','S','T','D'],qs={P:['P01','P07','P02','P03','P04','P05','P06']};for(const d of districts.slice(1))qs[d]=[d+'07',...Array.from({length:6},(_,i)=>d+'0'+(i+1))];while(out.length<n){const d=districts.filter(d=>qs[d].some(x=>!out.includes(x))).sort((a,b)=>out.filter(x=>x[0]===a).length-out.filter(x=>x[0]===b).length||districts.indexOf(a)-districts.indexOf(b))[0];out.push(qs[d].find(x=>!out.includes(x)))}return out}
function activeNormative(n){if(!Number.isInteger(n)||n<1||n>ACTIVE_LIMIT)throw Error('N: 1–'+ACTIVE_LIMIT);return ACTIVE_ORDER.slice(0,n)}
const id=()=>crypto.randomUUID();
function canonical(value){if(value===null||typeof value!=='object')return JSON.stringify(value);if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}'}
async function hash(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(value))))).map(b=>b.toString(16).padStart(2,'0')).join('')}
// Reject actual markup, not an unfinished mathematical comparison such as
// x<a, x<a+1 or x<a и x>b. Rendering still uses textContent / untrusted KaTeX.
const dangerTag=/<\/?(?:script|iframe|object|embed|svg|img|a|div|style|html|link|meta|input|form|video|audio|button)(?=[\s/>])(?:\s+[A-Za-z_:][-\w:.]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/i;
const objectRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const hashId=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function preview(b,sourceRows=null){
 if(!objectRecord(b)||(b.kind!==undefined&&b.kind!=='bank')||b.schemaVersion!==1||typeof b.title!=='string'||!Array.isArray(b.tasks)||b.tasks.length>100)throw Error('Нужен банк UROCK schemaVersion 1, не более 100 заданий.');
 let size;try{size=new TextEncoder().encode(JSON.stringify(b)).length}catch{throw Error('Слишком глубокая или некорректная структура банка.')}
 if(size>20*1024*1024)throw Error('Банк больше 20 МиБ.');
 const ids=new Map();for(const t of b.tasks)if(t?.id)ids.set(t.id,(ids.get(t.id)||0)+1);
 const accepted=[],acceptedIndices=[],rejected=[],warnings=[],seen=new Set();
 const sourceKind=sourceRows?'row':'task',label=i=>(sourceRows?'Строка ':'Задание ')+i;
 const walk=(x,d=0)=>{if(d>12)throw Error('Слишком глубокая структура');if(typeof x==='string'&&(dangerTag.test(x)||/javascript\s*:/i.test(x)))throw Error('Недопустимый HTML/JS');if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){if(['__proto__','constructor','prototype'].includes(k))throw Error('Опасный ключ');walk(v,d+1)}};
 walk({...b,tasks:[]});
 validateBank({...b,tasks:[],settings:{...b.settings,count:0}});
 if(!Number.isInteger(b.settings.count)||b.settings.count<0||b.settings.count>b.tasks.length)throw Error('Некорректное count');
 b.tasks.forEach((t,i)=>{const index=sourceRows?sourceRows[i]:i+1;try{
  walk(t);if(ids.get(t?.id)>1)throw Error('Дублирующийся ID');
  if(t?.type==='manual')throw Error('Ручная проверка не поддерживается игрой.');
  if(sourceRows&&['singleChoice','multipleChoice'].includes(t?.type))throw Error('Для заданий с выбором вариантов используйте JSON UROCK: в CSV/TSV нет поля вариантов.');
  validateBank({schemaVersion:1,title:b.title,tasks:[t],settings:{count:1,shuffle:false,frequency:'normal'}});
  if(t.prompt.length>24000||t.hints.some(x=>x.length>12000)||t.options?.some(o=>o.text.length>12000))throw Error('Слишком длинное условие или формула.');
  const sig=canonical([t.type,t.prompt,t.answers,t.options,t.images]);if(seen.has(sig))warnings.push(label(index)+': совпадает содержание.');seen.add(sig);
  accepted.push(t);acceptedIndices.push(index);
 }catch(e){rejected.push({index,id:t?.id||'—',reason:e.message.replace(/^Задание 1:\s*/, '')})}});
 return {bank:{schemaVersion:1,title:b.title,tasks:accepted,settings:{count:accepted.length,shuffle:false,frequency:'normal'}},acceptedIndices,sourceKind,rejected,warnings};
}
// Shared by the main thread and import worker. Never expose native JSON.parse
// exceptions or route primitives into the assignment/report handlers.
function parseImportText(text,ext){
 text=text.replace(/^\uFEFF/,'');
 if(ext==='csv'||ext==='tsv'){const {bank,sourceRows}=ext==='csv'?csvData(text):tableData(text,'\t');return {obj:bank,preview:preview(bank,sourceRows)}}
 if(ext!=='json')throw Error('Поддерживаются только файлы JSON, CSV и TSV.');
 let obj;try{obj=JSON.parse(text)}catch{throw Error('Файл не является корректным JSON. Проверьте содержимое файла.')}
 if(!objectRecord(obj))throw Error('Файл должен содержать объект JSON, а не массив, число или пустое значение.');
 if(obj.kind==='damaged-progress')throw Error('Это диагностический резерв повреждённого сохранения, а не игровой пакет.');
 if(['progress','assignment','report'].includes(obj.kind))return {obj,preview:null};
 return {obj,preview:preview(obj)};
}
const SCENARIO='teacher-scenes-v1';
function scenePlan(sizes,random=false){
 const pool=[...ACTIVE_ORDER];
 if(random)for(let i=pool.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [pool[i],pool[j]]=[pool[j],pool[i]];
 }
 let pos=0;
 return sizes.map(n=>Array.from({length:n},()=>pool[pos++%pool.length]));
}
function validatePlan(plan,sizes){
 if(!Array.isArray(plan)||plan.length!==sizes.length)throw Error('Проверьте число частей сценария.');
 for(const [i,n] of sizes.entries()){
  const row=plan[i];
  if(!Array.isArray(row)||row.length!==n||new Set(row).size!==n||!Array.from(row).every(id=>ACTIVE_ORDER.includes(id)))
   throw Error('Часть '+(i+1)+'. Каждому заданию нужна отдельная действующая сцена.');
 }
}
const algorithms=[SCENARIO,'p0-fixture-1','p0-fixture-2',LEGACY_READY_ALGORITHM,LEGACY_THEATRE_ALGORITHM,NORMATIVE_ALGORITHM,READY_ALGORITHM];
function createAssignment(bank,L,isDemo=false,algorithm=READY_ALGORITHM){
 if(!algorithms.includes(algorithm))throw Error('Неизвестная версия назначения.');
 const limit=maxPart(algorithm);
 if(!Number.isInteger(L)||L<1||L>36||(algorithm.startsWith('p0-')||algorithm===READY_ALGORITHM||algorithm===SCENARIO)&&L>limit)throw Error('Недопустимый размер части.');if(split(bank.tasks.length,L).some(n=>n>limit))throw Error('Часть больше '+limit+' доступных целей. Выберите меньший L.');
 if(!bank.tasks.length)throw Error('Нет принятых заданий.');
 if(algorithm===SCENARIO)validatePlan(bank.scenePlan,split(bank.tasks.length,L));
 const a={kind:'assignment',schemaVersion:1,assignmentId:id(),bank,bankHash:null,L,algorithm,isDemo,parts:[],created:Date.now(),partIndex:0,revision:0,operations:[],finalState:'incomplete',finalShown:false,homeOffset:0,finalRecipe:null};
 let pos=0;split(bank.tasks.length,L).forEach((n,i)=>{
  const ids=algorithm===SCENARIO?bank.scenePlan[i]:mappingFor(n,algorithm,i);
  a.parts.push({partId:id(),closedEarly:false,position:{x:330,y:470},stool:{state:'carried'},activeSeconds:0,docs:bank.tasks.slice(pos,pos+n).map((t,j)=>({taskId:t.id,bugId:ids[j],attempts:[],fixed:false,draft:'',hints:[],recipe:null}))});pos+=n;
 });return a;
}
// Validate the full package contract before hashing, role selection or storage.
// Legacy packages may omit role, nickname and the resource-manifest hash.
function validatePackage(b,role){
 if(!objectRecord(b)||b.kind!=='assignment'||b.schemaVersion!==1)throw Error('Неверный формат пакета назначения.');
 if(!validId(b.assignmentId))throw Error('Некорректный ID назначения.');
 if(!hashId(b.bankHash)||b.snapshotHash!==undefined&&!hashId(b.snapshotHash))throw Error('Некорректный хэш пакета назначения.');
 if(!algorithms.includes(b.algorithm))throw Error('Неизвестная версия назначения.');
 if(!Number.isInteger(b.L)||b.L<1||b.L>36)throw Error('Некорректный размер части назначения.');
 if(b.nickname!==undefined&&(typeof b.nickname!=='string'||b.nickname.length>80))throw Error('Некорректный псевдоним назначения (до 80 символов).');
 if(b.isDemo!==undefined&&typeof b.isDemo!=='boolean'||role!==undefined&&typeof role!=='boolean')throw Error('Некорректная роль назначения.');
 if(!Array.isArray(b.parts)||!b.parts.length||b.parts.length>100)throw Error('Некорректный список частей назначения.');
 const partIds=new Set();
 for(const [i,pt] of b.parts.entries()){
  if(!objectRecord(pt)||!validId(pt.partId)||partIds.has(pt.partId))throw Error('Часть '+(i+1)+': отсутствует или повторяется ID.');
  partIds.add(pt.partId);
  if(!Array.isArray(pt.mapping)||!pt.mapping.length||pt.mapping.length>36)throw Error('Часть '+(i+1)+': некорректный список привязок заданий.');
  for(const [j,m] of pt.mapping.entries())if(!objectRecord(m)||typeof m.taskId!=='string'||!m.taskId.length||!ORDER.includes(m.bugId))throw Error('Часть '+(i+1)+', привязка '+(j+1)+': некорректный ID задания или сцены.');
 }
 const pr=preview(b.bank);if(pr.rejected.length)throw Error('Пакет содержит недопустимые задания.');
 const a=createAssignment(b.bank,b.L,b.isDemo??role??false,b.algorithm);
 if(b.parts.length!==a.parts.length)throw Error('Число частей не совпадает с раскладкой.');
 a.assignmentId=b.assignmentId;a.bankHash=b.bankHash;a.nickname=b.nickname??'';
 a.parts.forEach((pt,i)=>{const src=b.parts[i];if(src.mapping.length!==pt.docs.length)throw Error('Часть '+(i+1)+': число привязок не совпадает с раскладкой.');pt.partId=src.partId;pt.docs.forEach((d,j)=>{if(src.mapping[j].taskId!==d.taskId||src.mapping[j].bugId!==d.bugId)throw Error('Часть '+(i+1)+', привязка '+(j+1)+': раскладка не совпадает.')})});
 return a;
}
function applyAttempt(a,partId,taskId,value,operationId,now=Date.now()){
 if(a.operations.includes(operationId))return {status:'duplicate',next:a};
 const p=a.parts.find(p=>p.partId===partId),d=p?.docs.find(d=>d.taskId===taskId),t=a.bank.tasks.find(t=>t.id===taskId);
 if(!d||!t||d.fixed||p.closedEarly)return {status:'closed',next:a};
 let result=check(t,value);if(result==='format'||result==='manual')return {status:'format',next:a};
 const n={...structuredClone({...a,bank:undefined}),bank:a.bank},doc=n.parts.find(p=>p.partId===partId).docs.find(d=>d.taskId===taskId);
 doc.attempts.push({attemptId:id(),operationId,time:now,value:structuredClone(value),result});doc.draft=structuredClone(value);
 if(result==='correct'){doc.fixed=true;doc.recipe=repairRecipe(a,partId,d.bugId);}
 n.finalState=finalState(n);n.operations.push(operationId);n.revision++;return {status:result,next:n};
}
const validId=v=>typeof v==='string'&&v.length>0&&v.length<=256;
const nonnegative=v=>Number.isFinite(v)&&v>=0;
const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=world.w&&p.y>=0&&p.y<=world.h;
function validDraft(t,v){return typeof v==='string'&&v.length<=24000||t.type.endsWith('Choice')&&Array.isArray(v)&&new Set(v).size===v.length&&v.every(x=>t.options.some(o=>o.id===x))}
function verifySnapshot(a){
 try{
  if(!a||a.kind!=='assignment'||a.schemaVersion!==1||!algorithms.includes(a.algorithm)||!validId(a.assignmentId)||typeof a.isDemo!=='boolean'||!Number.isSafeInteger(a.revision)||a.revision<0||!nonnegative(a.created)||!Array.isArray(a.operations)||!Array.isArray(a.parts)||!Number.isInteger(a.partIndex)||!a.parts[a.partIndex])return false;
  const pr=preview(a.bank);if(pr.rejected.length||!pr.bank.tasks.length||pr.bank.tasks.length!==a.bank.tasks.length)return false;
  const expected=createAssignment(a.bank,a.L,a.isDemo,a.algorithm);
  if(a.parts.length!==expected.parts.length||new Set(a.parts.map(p=>p.partId)).size!==a.parts.length||a.operations.some(x=>!validId(x))||new Set(a.operations).size!==a.operations.length)return false;
  const attempts=new Set(),ops=new Set();
  for(let i=0;i<a.parts.length;i++){
   const pt=a.parts[i],ep=expected.parts[i];
   if(!validId(pt.partId)||(pt.closedEarly!==undefined&&typeof pt.closedEarly!=='boolean')||pt.closedEarly&&pt.docs.every(d=>d.fixed)||!validPoint(pt.position)||!nonnegative(pt.activeSeconds)||!pt.stool||!['ground','carried'].includes(pt.stool.state)||(pt.stool.state==='ground'&&!validPoint(pt.stool))||!Array.isArray(pt.docs)||pt.docs.length!==ep.docs.length)return false;
   for(let j=0;j<pt.docs.length;j++){
    const d=pt.docs[j],ed=ep.docs[j],t=a.bank.tasks.find(t=>t.id===d.taskId);
    if(d.taskId!==ed.taskId||d.bugId!==ed.bugId||!t||!Array.isArray(d.attempts)||!Array.isArray(d.hints)||new Set(d.hints).size!==d.hints.length||d.hints.some(h=>!Number.isInteger(h)||h<0||h>=t.hints.length)||!validDraft(t,d.draft))return false;
    let fixed=false;
    for(const u of d.attempts){const op=u.operationId??u.attemptId;if(fixed||!validId(u.attemptId)||!validId(op)||(u.operationId!==undefined&&u.attemptId===u.operationId)||attempts.has(u.attemptId)||ops.has(op)||!nonnegative(u.time)||!validDraft(t,u.value)||!['correct','wrong'].includes(u.result)||check(t,u.value)!==u.result)return false;attempts.add(u.attemptId);ops.add(op);fixed=u.result==='correct'}
    if(d.fixed!==fixed||!!d.recipe!==fixed)return false;
    if(fixed){const r=d.recipe;if(r.assignmentId!==a.assignmentId||r.partId!==pt.partId||r.bugId!==d.bugId||r.anchorId!==d.bugId+'-anchor'||r.bankHash!==a.bankHash||(!Number.isSafeInteger(r.controllerVersion)||r.controllerVersion<1)||r.variant!==(sceneNames[d.bugId]?'p1':'p0')||r.params!==undefined&&!validRepairParams(d.bugId,r.params))return false}
   }
  }
  return validFinal(a)&&ops.size===a.operations.length&&a.operations.every(o=>ops.has(o));
 }catch{return false}
}
function verifyPending(a,raw){
 if(!raw||!validId(raw.operationId)||!validId(raw.partId)||!validId(raw.taskId)||raw.assignmentId!==undefined&&raw.assignmentId!==a.assignmentId||raw.bankHash!==undefined&&raw.bankHash!==a.bankHash)return null;
 const pt=a.parts.find(p=>p.partId===raw.partId),d=pt?.docs.find(d=>d.taskId===raw.taskId),t=a.bank.tasks.find(t=>t.id===raw.taskId);
 if(!d||!t||d.bugId!==raw.bugId||!validDraft(t,raw.value)||!['correct','wrong'].includes(check(t,raw.value)))return null;
 const applied=a.operations.includes(raw.operationId);
 if(applied&&!d.attempts.some(u=>(u.operationId??u.attemptId)===raw.operationId&&canonical(u.value)===canonical(raw.value)))return null;
 if(!applied&&(d.fixed||pt.closedEarly))return null;
 return {assignmentId:a.assignmentId,bankHash:a.bankHash,partId:pt.partId,taskId:d.taskId,bugId:d.bugId,value:structuredClone(raw.value),operationId:raw.operationId,tries:0};
}
function completed(a){return !!a?.parts?.length&&a.parts.every(p=>!p.closedEarly&&p.docs.length>0&&p.docs.every(d=>d.fixed))}
// Immutable home pad, separate from the movable world prop. +X is the axis.
const homeAnchor=Object.freeze({id:'raccoon-home-pad',district:'P',x:405,y:505,axis:'x',unitsPerMeter:226});
function repairParams(bugId){const a=anchors[bugId];return {districtId:districtForBug(bugId).id,anchorId:bugId+'-anchor',target:{x:a.tx,y:a.ty},approach:{x:a.x,y:a.y},...(bugId==='M01'?{benchId:'garden-m01-bench'}:{})}}
function validRepairParams(id,params){
 const key=canonical(params);
 if(key===canonical(repairParams(id)))return true;
 return id==='A02'&&key===canonical({districtId:'A',anchorId:'A02-anchor',target:{x:1355,y:120},approach:{x:1350,y:175}});
}
function repairRecipe(a,partId,bugId){return {assignmentId:a.assignmentId,partId,bugId,anchorId:bugId+'-anchor',bankHash:a.bankHash,controllerVersion:1,variant:sceneNames[bugId]?'p1':'p0',params:repairParams(bugId)}}
function finalState(a){return a.finalShown?'finalShown':completed(a)?'finalPending':'incomplete'}
function finaleRecipe(a){return {assignmentId:a.assignmentId,bankHash:a.bankHash,anchorId:homeAnchor.id,controllerVersion:1,variant:'home-pad',params:{districtId:homeAnchor.district,axis:homeAnchor.axis,from:0,to:.02}}}
function validFinal(a){
 const state=finalState(a);
 if(typeof a.finalShown!=='boolean'||(a.finalState!==undefined&&a.finalState!==state))return false;
 if(a.finalShown)return completed(a)&&a.homeOffset===.02&&Number.isSafeInteger(a.finalRecipe?.controllerVersion)&&a.finalRecipe.controllerVersion>=1&&canonical({...a.finalRecipe,controllerVersion:1})===canonical(finaleRecipe(a));
 return a.homeOffset===0&&a.finalRecipe==null;
}
// Caller persists in the same revision transaction as the offset and recipe.
function finishFinale(a){if(!completed(a)||a.finalShown)return false;a.finalShown=true;a.finalState='finalShown';a.homeOffset=.02;a.finalRecipe=finaleRecipe(a);return true}

const districts=[
 {id:'P',name:'Парк имени Кирова',start:0,walk:{x:330,y:470}},
 {id:'A',name:'Александровский сад',start:930,walk:{x:1150,y:480}},
 {id:'S',name:'Спасская улица',start:1700,walk:{x:2350,y:540}},
 {id:'T',name:'Театральная площадь',start:2880,walk:{x:3450,y:540}},
 {id:'D',name:'Дымковская мастерская',start:4080,walk:{x:4680,y:540}}
];
function districtAt(x){return districts[x>=4080?4:x>=2880?3:x>=1700?2:x>=930?1:0]}
function districtForBug(id){return districts.find(d=>d.id===(id==='M01'?'A':id[0]))}
// Decor's ground footprint is independent from its painted height. All park
// props remain normal scenery until their individual P1 controllers exist.
const parkObjects=[
 {id:'carousel',asset:'park-carousel',x:128,y:345,w:184,foot:{x:59,y:310,w:138,h:35}},
 {id:'ferris-wheel',asset:'park-wheel',x:845,y:350,w:183,foot:{x:775,y:315,w:140,h:35}},
 {id:'birch-nw',asset:'park-tree',x:77,y:139,w:132,foot:{x:63,y:125,w:27,h:18}},
 {id:'birch-north',asset:'park-tree',x:215,y:113,w:119,foot:{x:203,y:101,w:24,h:16}},
 {id:'birch-ne',asset:'park-tree',x:760,y:124,w:142,foot:{x:744,y:110,w:28,h:18}},
 {id:'birch-east',asset:'park-tree',x:899,y:160,w:118,foot:{x:887,y:148,w:24,h:17}},
 {id:'birch-sw',asset:'park-tree',x:77,y:765,w:154,foot:{x:62,y:749,w:28,h:20}},
 {id:'birch-s',asset:'park-tree',x:500,y:779,w:143,foot:{x:486,y:764,w:28,h:21}},
 {id:'birch-se',asset:'park-tree',x:890,y:773,w:142,foot:{x:875,y:758,w:29,h:20}},
 {id:'birch-side',asset:'park-tree',x:850,y:620,w:151,foot:{x:810,y:550,w:82,h:70}},
 {id:'bench-west',asset:'park-bench',x:174,y:640,w:158,foot:{x:107,y:608,w:134,h:32}},
 {id:'bench-east',asset:'park-bench',x:682,y:650,w:156,foot:{x:619,y:618,w:133,h:32}},
 {id:'flowers-west',asset:'park-flowers',x:84,y:535,w:83,foot:{x:49,y:518,w:70,h:17}},
 {id:'flowers-pond-west',asset:'park-flowers',x:230,y:396,w:76,foot:{x:204,y:381,w:55,h:15}},
 {id:'flowers-pond-east',asset:'park-flowers',x:749,y:395,w:73,foot:{x:723,y:380,w:52,h:15}},
 {id:'flowers-north',asset:'park-flowers',x:413,y:88,w:102,foot:{x:373,y:69,w:79,h:19}},
 {id:'flowers-south',asset:'park-flowers',x:414,y:704,w:104,foot:{x:372,y:683,w:84,h:21}},
 {id:'flowers-east',asset:'park-flowers',x:851,y:699,w:88,foot:{x:815,y:680,w:72,h:19}}
];
// The garden is painted in independently depth-sorted elements. The bridge
// is a real walkable strip; only the stream outside the deck is solid.
const gardenBridge={left:1054,right:1316,y:305,rect:{x:1029,y:239,w:312,h:99.2},frontY:325,stream:{x:1105,y:95,w:160,h:337}};
const gardenObjects=[
 {id:'garden-rotunda',asset:'garden-rotunda',x:1515,y:289,w:230,foot:{x:1415,y:251,w:200,h:38}},
 {id:'garden-maple',asset:'garden-maple',x:1280,y:705,w:220,foot:{x:1230,y:671,w:100,h:34}},
 {id:'garden-m01-bench',asset:'garden-bench',x:1490,y:401,w:145,foot:{x:1435,y:360,w:125,h:48}},
 {id:'garden-bench-south',asset:'garden-bench',x:1480,y:710,w:154,foot:{x:1365,y:676,w:230,h:34}},
 ...[[1015,133,138],[1305,190,146],[1650,150,150],[1005,770,140],[1650,745,152]].map(([x,y,w],i)=>({id:'garden-tree-'+i,asset:'park-tree',x,y,w,foot:{x:x-22,y:y-25,w:44,h:25}})),
 ...[[1375,407],[1648,552],[965,620]].map(([x,y],i)=>({id:'garden-lamp-'+i,asset:'garden-lantern',x,y,w:33,foot:{x:x-9,y:y-14,w:18,h:14}})),
 ...[[990,397,85],[1365,555,92],[1570,600,92],[1390,218,87],[1610,326,80]].map(([x,y,w],i)=>({id:'garden-flower-'+i,asset:'park-flowers',x,y,w,foot:{x:x-w*.38,y:y-19,w:w*.76,h:19}}))
];
// A07 has two distinct routes, never a blend of their positions. The broken
// route visibly reaches the far bank, pauses, vanishes, and reappears at the
// starting bank. A fixed route completes both legs with no hidden reset.
const foxTiming={brokenLeg:5.2,farHold:.65,fadeOut:.38,hidden:.22,fadeIn:.42,normalLeg:3.6,turnHold:.25};
const foxLength=gardenBridge.right-gardenBridge.left;
const foxBrokenCycle=foxTiming.brokenLeg+foxTiming.farHold+foxTiming.fadeOut+foxTiming.hidden+foxTiming.fadeIn;
function foxAt(x,dir,distance,moving,opacity=1,phase='walk'){
 return {x,y:gardenBridge.y,dir,dist:distance,moving,opacity,phase};
}
function foxNormalPose(time,distanceOffset=0){
 const {normalLeg:leg,turnHold:hold}=foxTiming,period=2*(leg+hold),t=Math.max(0,time);
 const cycles=Math.floor(t/period),u=t-cycles*period,d=distanceOffset+cycles*2*foxLength,v=foxLength/leg;
 if(u<leg)return foxAt(gardenBridge.left+u*v,1,d+u*v,true);
 if(u<leg+hold)return foxAt(gardenBridge.right,1,d+foxLength,false,1,'far-bank');
 const back=u-leg-hold;
 if(back<leg)return foxAt(gardenBridge.right-back*v,-1,d+foxLength+back*v,true);
 return foxAt(gardenBridge.left,-1,d+2*foxLength,false,1,'near-bank');
}
function foxPose(time,fix=1,reduced=false){
 // Intermediate fractions from callers of older controllers no longer blend
 // coordinates; repairs must use foxRepairPose with a captured initial pose.
 const t=reduced?2:Math.max(0,time),b=foxTiming;
 if(fix>=1){const p=foxNormalPose(t);return reduced?{...p,moving:false}:p}
 const u=t%foxBrokenCycle,base=Math.floor(t/foxBrokenCycle)*foxLength;
 if(u<b.brokenLeg){const k=u/b.brokenLeg;return foxAt(gardenBridge.left+foxLength*k,1,base+foxLength*k,!reduced)}
 const f=u-b.brokenLeg;
 if(f<b.farHold)return foxAt(gardenBridge.right,1,base+foxLength,false,1,'far-bank');
 if(f<b.farHold+b.fadeOut)return foxAt(gardenBridge.right,1,base+foxLength,false,1-(f-b.farHold)/b.fadeOut,'vanish');
 if(f<b.farHold+b.fadeOut+b.hidden)return foxAt(gardenBridge.left,1,base+foxLength,false,0,'reset');
 return foxAt(gardenBridge.left,1,base+foxLength,false,Math.min(1,(f-b.farHold-b.fadeOut-b.hidden)/b.fadeIn),'reappear');
}
function foxRepairPose(initial,elapsed,reduced=false){
 if(reduced)return foxPose(0,1,true);
 const b=foxTiming,v=foxLength/b.normalLeg,t=Math.max(0,elapsed),
  x=clamp(initial.x,gardenBridge.left,gardenBridge.right),opacity=clamp(initial.opacity,0,1),
  restore=opacity<.999?.28:0,forward=(gardenBridge.right-x)/v,base=initial.dist;
 if(t<restore)return foxAt(x,1,base,false,opacity+(1-opacity)*t/restore,'restore');
 const u=t-restore;
 if(u<forward)return foxAt(x+u*v,1,base+u*v,true);
 const farDist=base+gardenBridge.right-x,back=u-forward-b.turnHold;
 if(back<0)return foxAt(gardenBridge.right,1,farDist,false,1,'far-bank');
 if(back<b.normalLeg)return foxAt(gardenBridge.right-back*v,-1,farDist+back*v,true);
 if(back<b.normalLeg+b.turnHold)return foxAt(gardenBridge.left,-1,farDist+foxLength,false,1,'near-bank');
 return foxNormalPose(back-b.normalLeg-b.turnHold,farDist+foxLength);
}
const world={w:5280,h:850,pond:{x:490,y:235,rx:260,ry:125},obstacles:[{x:230,y:110,w:520,h:248},{x:1105,y:95,w:160,h:179},{x:1105,y:333,w:160,h:99},...parkObjects.map(o=>o.foot),...gardenObjects.map(o=>o.foot),
 // The storefronts are visual scenery, not traversable interiors.
 {x:1730,y:35,w:870,h:335},{x:2630,y:125,w:170,h:243},{x:2245,y:461,w:114,h:33},
 {x:1833,y:712,w:85,h:42},{x:2473,y:712,w:92,h:42},{x:307,y:558,w:43,h:22},{x:2048,y:392,w:86,h:30},{x:2468,y:497,w:54,h:27},
 {x:2950,y:65,w:1045,h:330},{x:3008,y:430,w:35,h:22},{x:3150,y:389,w:120,h:21},{x:3340,y:410,w:200,h:35},{x:3580,y:419,w:220,h:31},{x:2987,y:667,w:56,h:23},{x:3845,y:636,w:85,h:24},{x:3948,y:625,w:54,h:20},
 // The awning's back wall and the foremost feet of all independent props.
 {x:4140,y:62,w:1080,h:290},{x:4143,y:347,w:39,h:36},{x:4390,y:347,w:37,h:36},{x:4928,y:347,w:39,h:36},{x:5180,y:347,w:38,h:36},
 {x:4150,y:399,w:200,h:35},{x:4420,y:408,w:200,h:32},{x:4715,y:399,w:200,h:35},{x:5037,y:402,w:126,h:42},
 {x:4205,y:658,w:190,h:32},{x:4485,y:648,w:200,h:32},{x:4878,y:666,w:89,h:26},{x:4985,y:657,w:166,h:30}]};
const anchors={D01:{x:4250,y:485,tx:4250,ty:326},D02:{x:4520,y:490,tx:4520,ty:370},D03:{x:4815,y:485,tx:4815,ty:330},D04:{x:5100,y:490,tx:5100,ty:325},D05:{x:4300,y:740,tx:4300,ty:566},D06:{x:4585,y:735,tx:4585,ty:600},D07:{x:4920,y:745,tx:4920,ty:620},T01:{x:3010,y:490,tx:3025,ty:287},T04:{x:3220,y:455,tx:3210,ty:350},T03:{x:3430,y:490,tx:3440,ty:348},T02:{x:3710,y:490,tx:3690,ty:370},T05:{x:3080,y:700,tx:3015,ty:600},T06:{x:3395,y:735,tx:3400,ty:610},T07:{x:3850,y:705,tx:3930,ty:545},P02:{x:140,y:385,tx:128,ty:260},P03:{x:315,y:395,tx:299,ty:205},P04:{x:280,y:560,tx:330,ty:574},P05:{x:475,y:550,tx:431,ty:525},P06:{x:840,y:385,tx:845,ty:240},A02:{x:1340,y:258,tx:1305,ty:125},A03:{x:1480,y:635,tx:1480,ty:710},A04:{x:1325,y:585,tx:1365,ty:555},A05:{x:1645,y:290,tx:1515,ty:289},A06:{x:1630,y:655,tx:1570,ty:600},S01:{x:1910,y:405,tx:1870,ty:233},S02:{x:2090,y:465,tx:2090,ty:413},S03:{x:2190,y:405,tx:2170,ty:345},S04:{x:2450,y:555,tx:2495,ty:520},S05:{x:2595,y:455,tx:2595,ty:407},S06:{x:2540,y:405,tx:2540,ty:379},P01:{x:500,y:392,tx:500,ty:350},P07:{x:735,y:480,tx:800,ty:459},A01:{x:1190,y:725,tx:1280,ty:684},A07:{x:1320,y:350,tx:1188,ty:305},M01:{x:1490,y:465,tx:1490,ty:401},S07:{x:2280,y:555,tx:2300,ty:475}};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
// Static collision geometry; index by horizontal bands, independent of radius.
 // The original strict rectangle predicates and boundaries are unchanged.
 const OBSTACLE_BAND=160,staticObstacles=world.obstacles,staticCount=staticObstacles.length;
 const obstacleBands=Array.from({length:Math.floor(world.w/OBSTACLE_BAND)+1},()=>[]);
 for(const o of staticObstacles)for(let i=Math.max(0,Math.floor(o.x/OBSTACLE_BAND));i<=Math.min(obstacleBands.length-1,Math.floor((o.x+o.w)/OBSTACLE_BAND));i++)obstacleBands[i].push(o);
 function free(x,y,r=17){
  if(!(x>=r+25&&x<=world.w-r-25&&y>=r+35&&y<=world.h-r-25))return false;
  const left=x-r,right=x+r,top=y-r,bottom=y+r;
  if(r<0||world.obstacles!==staticObstacles||world.obstacles.length!==staticCount)return !world.obstacles.some(o=>right>o.x&&left<o.x+o.w&&bottom>o.y&&top<o.y+o.h);
  for(let i=Math.floor(left/OBSTACLE_BAND),end=Math.floor(right/OBSTACLE_BAND);i<=end;i++){
   for(const o of obstacleBands[i])if(right>o.x&&left<o.x+o.w&&bottom>o.y&&top<o.y+o.h)return false;
  }
  return true;
 }
function safePosition(p){
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return {x:330,y:470};
 if(free(p.x,p.y))return {x:p.x,y:p.y};
 // Existing saves may lie beneath newly drawn props. Search nearby in
 // increasing radius rather than moving the player back to the start.
 for(let radius=5;radius<=180;radius+=5){
  const n=Math.max(16,Math.ceil(radius*.4));
  for(let i=0;i<n;i++){const a=i*2*Math.PI/n,x=p.x+radius*Math.cos(a),y=p.y+radius*Math.sin(a);if(free(x,y))return {x,y}}
 }
 return {x:330,y:470};
}
function move(a,dx,dy,r=17){let n={x:a.x,y:a.y};const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/8));for(let i=0;i<steps;i++){if(free(n.x+dx/steps,n.y,r))n.x+=dx/steps;if(free(n.x,n.y+dy/steps,r))n.y+=dy/steps}return n}
function segment(a,b,r=17){let n=Math.max(1,Math.ceil(dist(a,b)/7));for(let i=0;i<=n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r))return false;return true}
function routeReference(a,b,r=17){if(segment(a,b,r))return [b];const step=35, key=(x,y)=>x+','+y, start={x:Math.round(a.x/step),y:Math.round(a.y/step)}, end={x:Math.round(b.x/step),y:Math.round(b.y/step)},q=[start],seen=new Map([[key(start.x,start.y),null]]);let found=false;
 for(let head=0;head<q.length;head++){const p=q[head];if(p.x===end.x&&p.y===end.y){found=true;break}for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,y=p.y+dy,k=key(x,y);if(!seen.has(k)&&free(x*step,y*step,r)){seen.set(k,p);q.push({x,y})}}}
 if(!found)return [];let p=end,out=[b];while(p){out.unshift({x:p.x*step,y:p.y*step});p=seen.get(key(p.x,p.y))}while(out.length&&segment(a,out[0],r)&&out.length>1&&segment(a,out[1],r))out.shift();return out.filter(p=>dist(a,p)>4);
}
// The 35-unit route grid is static. A compact occupancy grid, numeric
// FIFO and predecessor array preserve the old BFS neighbour order and
// endpoint pruning, but avoid string keys and repeated collision probes.
const ROUTE_STEP=35,routeCols=Math.floor(world.w/ROUTE_STEP)+1,routeRows=Math.floor(world.h/ROUTE_STEP)+1,routeSize=routeCols*routeRows;
const routeGrids=new Map(),routeDirs=[[1,0],[-1,0],[0,1],[0,-1]];
function routeGrid(r){
 let grid=routeGrids.get(r);if(grid){routeGrids.delete(r);routeGrids.set(r,grid);return grid}
 grid=new Uint8Array(routeSize);
 for(let y=0;y<routeRows;y++)for(let x=0;x<routeCols;x++)grid[y*routeCols+x]=free(x*ROUTE_STEP,y*ROUTE_STEP,r)?1:0;
 if(routeGrids.size>=8)routeGrids.delete(routeGrids.keys().next().value);routeGrids.set(r,grid);return grid
}
function route(a,b,r=17){
 if(segment(a,b,r))return [b];
 const step=ROUTE_STEP,sx=Math.round(a.x/step),sy=Math.round(a.y/step),ex=Math.round(b.x/step),ey=Math.round(b.y/step);
 const valid=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<routeCols&&y>=0&&y<routeRows;
 if(!valid(sx,sy)||!valid(ex,ey)||!Number.isFinite(r)||r<0||world.obstacles!==staticObstacles||world.obstacles.length!==staticCount)return routeReference(a,b,r);
 const start=sy*routeCols+sx,end=ey*routeCols+ex,grid=routeGrid(r),prev=new Int32Array(routeSize).fill(-2),q=new Int32Array(routeSize);let head=0,tail=1,found=false;
 q[0]=start;prev[start]=-1;
 while(head<tail){
  const at=q[head++];if(at===end){found=true;break}
  const x=at%routeCols,y=Math.floor(at/routeCols);
  for(const [dx,dy] of routeDirs){const nx=x+dx,ny=y+dy;if(!valid(nx,ny))continue;const n=ny*routeCols+nx;if(prev[n]===-2&&grid[n]){prev[n]=at;q[tail++]=n}}
 }
 if(!found)return [];
 const out=[b];for(let at=end;at>=0;at=prev[at])out.unshift({x:(at%routeCols)*step,y:Math.floor(at/routeCols)*step});
 while(out.length&&segment(a,out[0],r)&&out.length>1&&segment(a,out[1],r))out.shift();
 return out.filter(p=>dist(a,p)>4);
}
function pondLayers(p01,p03){return {duckDelay:p01?1:0,textureSwapped:!!p03,duckMask:{x:268,y:212,w:444,h:104},textureMask:{x:426,y:178,rx:86,ry:29},lawnMask:{x:430,y:378,rx:93,ry:18}}}
const phases=[['Осмотр',1.5],['Толкание',4],['Оценка',5.3],['Линейка',6.8],['Поворот',8.4],['Возврат',11],['Кивок',12.3]];
function newStool(){return {state:'carried',x:0,y:0,idle:0,clock:0,lastStart:-180,elapsed:0,phase:'',origin:null,safe:null,side:1}}
function cancelAutonomy(s,next='carried'){if(s.state==='autonomy'){s.x=s.origin.x;s.y=s.origin.y;}s.state=next;s.idle=0;s.elapsed=0;s.phase='';s.origin=null;return s}
const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
function stoolPosition(origin,side,t){return {x:origin.x+side*70*(ease((t-1.5)/2.5)-ease((t-8.4)/2.6)),y:origin.y}}
function stoolPose(origin,safe,s,t){
 const prop=stoolPosition(origin,s,t),dx=prop.x;let x=safe.x,y=safe.y,dir=s,moving=false,push=false;
 if(t<1.5){let k=ease(t/1.5);x=safe.x+(origin.x-s*58-safe.x)*k;y=safe.y+(origin.y-safe.y)*k;moving=t>.5}
 else if(t<4){x=dx-s*58;y=prop.y;push=true}
 else if(t<6.8){let k=ease((t-4)/.45);x=dx-s*(58+5*k);y=prop.y+10*k}
 else if(t<8.4){let k=ease((t-6.8)/1.6);x=dx-s*63+121*s*k;y=prop.y+10*(1-k)+Math.sin(k*Math.PI)*58;dir=k<.5?s:-s;moving=true}
 else if(t<11){x=dx+s*58;y=prop.y;dir=-s;push=true}
 else {let k=ease((t-11)/1.3);x=origin.x+s*58+(safe.x-origin.x-s*58)*k;y=prop.y+(safe.y-prop.y)*k;dir=-s;moving=true}
 return {x,y,dir,moving,dist:t*100,push};
}
function stoolTrajectorySafe(origin,safe,side){
 let last=safe,lastProp=origin;
 for(let i=0;i<=Math.ceil(12.3/.04);i++){
  const t=Math.min(12.3,i*.04),p=stoolPose(origin,safe,side,t),prop=stoolPosition(origin,side,t);
  if(!segment(last,p,20)||!segment(lastProp,prop,30))return false;
  // The drawn pushing sprite's stance is slightly behind its logical pivot.
  if(p.push&&!free(prop.x-p.dir*71,prop.y-1.5,20))return false;
  last=p;lastProp=prop;
 }
 return true;
}
function stoolTick(s,dt,player,moving,paused,reduced=false){
 if(paused){if(s.state==='autonomy')cancelAutonomy(s);return s}
 s.clock+=dt;if(moving){if(s.state!=='repair')cancelAutonomy(s);return s}
 if(s.state==='repair')return s;
 s.idle+=dt;
 if(s.state==='carried'&&s.idle>=2){for(const side of [1,-1]){const x=player.x+side*54,y=player.y+6;if(free(x,y,30)&&segment(player,{x,y},12)){Object.assign(s,{state:'ground',x,y,side});break}}}
 if(s.state==='ground'&&s.idle>=20&&s.clock-s.lastStart>=180&&!reduced&&s.clock>=(s.retryAt||0)){const side=s.side;s.retryAt=s.clock+2;if(stoolTrajectorySafe({x:s.x,y:s.y},player,side)){Object.assign(s,{state:'autonomy',lastStart:s.clock,origin:{x:s.x,y:s.y},safe:{...player},elapsed:0,phase:phases[0][0]})}}
 if(s.state==='autonomy'){s.elapsed+=dt;const t=s.elapsed;s.phase=phases.find(x=>t<x[1])?.[0]||'Кивок';s.x=stoolPosition(s.origin,s.side,t).x;if(t>=12.3){Object.assign(s,{state:'ground',x:s.origin.x,y:s.origin.y,phase:'',origin:null,idle:0,elapsed:0})}}
 return s;
}
g.Refactor={SCENARIO,scenePlan,validatePlan,P0,LEGACY_P0,READY22,READY29,LEGACY_READY_ALGORITHM,LEGACY_THEATRE_ALGORITHM,READY_ALGORITHM,NORMATIVE_ALGORITHM,statusOf,mappingFor,maxPart,sceneNames,algorithms,parkObjects,gardenObjects,gardenBridge,foxPose,foxRepairPose,foxTiming,foxBrokenCycle,districts,districtAt,districtForBug,ORDER,ACTIVE_ORDER,ACTIVE_LIMIT,RETIRED_IDS,isRetired,normative,activeNormative,names,descriptions,split,canonical,hash,preview,parseImportText,validatePackage,createAssignment,applyAttempt,verifySnapshot,verifyPending,completed,finalState,finishFinale,finaleRecipe,repairParams,homeAnchor,world,anchors,dist,clamp,free,safePosition,move,segment,route,pondLayers,phases,newStool,cancelAutonomy,stoolTick,stoolPose,stoolTrajectorySafe};
})(globalThis);
