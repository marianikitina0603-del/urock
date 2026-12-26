'use strict';
const $=id=>document.getElementById(id), wa=worldAPI, store=new ProgressStore(), panel=$('panel'), body=$('panelBody');
let assignment=null, pending=null, loading=true, memory=false, draftTimer=null, currentTask=null, busy=false, queue=Promise.resolve(), lastSavedPos=null,lastStoolState='', modalType='', noticeTimer=null, previewData=null, beforePanel='world',lastDistrict='';
const el=(tag,attrs={},...children)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v==null)continue;if(k==='class')n.className=v;else if(k.startsWith('on')&&typeof v==='function')n.addEventListener(k.slice(2),v);else if(['checked','disabled','value','hidden','selected'].includes(k))n[k]=v;else n.setAttribute(k,String(v))}for(const c of children.flat(Infinity))if(c!=null&&c!==false)n.append(c instanceof Node?c:document.createTextNode(String(c)));return n};
const p=(t,c='')=>el('p',{class:c},t),div=(c,...x)=>el('div',{class:c},...x),btn=(t,fn,c='',disabled=false,attrs={})=>el('button',{type:'button',class:c,onclick:fn,disabled,...attrs},t);
function mathText(text){const node=div('task-text'),re=/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/g;for(const part of String(text).split(re)){if(!part)continue;const display=part.startsWith('$$')||part.startsWith('\\[');if((part.startsWith('$')||part.startsWith('\\(')||part.startsWith('\\['))&&globalThis.katex){const cut=part.startsWith('$$')||part.startsWith('\\')?2:1,span=el('span',{class:display?'math-display':''});try{katex.render(part.slice(cut,-cut),span,{output:'mathml',displayMode:display,trust:false,throwOnError:true,strict:'ignore',maxExpand:200,maxSize:8});node.append(span)}catch{node.append(document.createTextNode(part))}}else node.append(document.createTextNode(part))}return node}
function download(name,data){const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function say(who,text){const n=$('speech');if(n.dataset.text===text&&n.dataset.who===who)return;n.dataset.text=text;n.dataset.who=who;n.replaceChildren(el('b',{},who),el('span',{},text))}
function notice(text){$('status').textContent=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{$('status').textContent=''},4000)}
function part(){return assignment?.parts[assignment.partIndex]}function dFor(bug){return part()?.docs.find(d=>d.bugId===bug)}
function sync(){if(assignment)wa.setDocs(part().docs);hud()}
function setText(n,v){if(n.textContent!==v)n.textContent=v}
function hud(){
 const pt=part();if(!pt)return;
 const district=R.districtAt(wa.player.x);setText($('district'),district.name);
 if(district.id!==lastDistrict){
  if(wa.mode==='world'&&district.id==='S')say('Баюн',wa.active('S07')?'Добро пожаловать на Спасскую! У меня монетки перестали помещаться в копилку.':'Добро пожаловать на Спасскую! Здесь пахнет свежим хлебом и кофе.');
  lastDistrict=district.id;
 }
 setText($('partLabel'),(assignment.isDemo?'ДЕМО · ':'')+'Часть '+(assignment.partIndex+1)+' из '+assignment.parts.length);
 const n=pt.docs.filter(d=>d.fixed).length;setText($('progressText'),'Исправлено '+n+' из '+pt.docs.length);const progressWidth=(n/pt.docs.length*100)+'%';if($('progressBar').style.width!==progressWidth)$('progressBar').style.width=progressWidth;
 setText($('saveStatus'),pending?'Ответ принят, не сохранён':memory?'Режим без сохранения':store.locked?'Прогресс локальный · revision '+assignment.revision:'Только чтение · другая вкладка');
 const target=wa.target();setText($('interact'),target?(target.active?'Осмотреть: ':'Осмотреть исправленное: ')+R.names[target.id]:'Подойти к объекту');$('interact').disabled=!target||busy||wa.mode!=='world';
 $('skip').hidden=!wa.repair;
 if(wa.prop.state==='autonomy')say('Енот',wa.prop.phase+' табуреточки…');else if(wa.prop.state==='ground'&&$('speech').textContent.includes('табуреточки…'))say('Енот','Теперь она стоит идеально. Кажется.');
}
function openPanel(title,type,children){sampleClock();beforePanel=wa.mode;modalType=type;wa.setMode(type==='task'?'task':'menu');$('modalTitle').textContent=title;body.replaceChildren(...children);if(!panel.open)panel.showModal();$('close').focus()}
function closePanel(){if(busy)return;sampleClock();if(modalType==='task'){saveDraftNow();currentTask=null;wa.exitRepair()}else if(!$('titleScreen').hidden)wa.setMode('idle');else wa.setMode('world');modalType='';if(panel.open)panel.close();hud()}
$('close').onclick=closePanel;panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
function serialize(fn){const run=queue.then(fn);queue=run.catch(()=>{});return run}
// Accumulate visible gameplay time independently of position writes. Buckets are
// keyed by assignment and part, and removed only after a successful transaction.
let clockLast=performance.now(),clockKey=null,timeBuckets=new Map(),tickSaving=false;
function sampleClock(){
 const now=performance.now(),pt=part(),key=assignment&&pt&&!document.hidden&&((wa.mode==='world'&&wa.prop.state!=='autonomy')||(wa.mode==='task'&&currentTask))&&(store.locked||memory)?assignment.assignmentId+'|'+pt.partId:null;
 if(key&&key===clockKey){const sec=Math.min(1,Math.max(0,(now-clockLast)/1000));const old=timeBuckets.get(key)||{assignmentId:assignment.assignmentId,partId:pt.partId,seconds:0};old.seconds+=sec;timeBuckets.set(key,old)}
 clockLast=now;clockKey=key;
}
function applyTime(next){const used=[];for(const [key,b] of timeBuckets){if(b.assignmentId!==next.assignmentId)continue;const pt=next.parts.find(p=>p.partId===b.partId);if(pt&&b.seconds>0){pt.activeSeconds+=b.seconds;used.push([key,b.seconds])}}return used}
function consumeTime(used){for(const [key,seconds] of used){const b=timeBuckets.get(key);if(!b)continue;b.seconds=Math.max(0,b.seconds-seconds);if(b.seconds<.001)timeBuckets.delete(key)}}
async function mutate(fn,op=null){const expectedId=assignment?.assignmentId;return serialize(async()=>{if(!assignment||assignment.assignmentId!==expectedId)throw Error('Назначение изменилось');let old=assignment,next=structuredClone(old);fn(next);const used=applyTime(next);next.revision=old.revision+1;assignment=await store.write(next,old.revision,false,op);consumeTime(used);wa.setDocs(part().docs);hud();return assignment})}
async function flushClock(){sampleClock();if(!assignment||!Array.from(timeBuckets.values()).some(b=>b.assignmentId===assignment.assignmentId&&b.seconds>.001))return;await mutate(()=>{})}
async function roleSnapshot(role){return assignment?.isDemo===role?assignment:await store.readRole(role)}
async function updateRoleButtons(){const alt=$('resumeOther');if(assignment)$('resume').textContent=assignment.isDemo?'Продолжить демо':'Продолжить учебное назначение';try{const other=assignment&&await store.readRole(!assignment.isDemo);alt.hidden=!other;if(other){alt.textContent=other.isDemo?'Продолжить сохранённое демо':'Продолжить учебное назначение';alt.onclick=async()=>{try{let a=await store.readRole(!assignment.isDemo);if(a&&await verifyProgress(a)){await installAssignment(a);closePanel();launch()}}catch(e){notice(e.message);alert(e.message)}}}}catch{alt.hidden=true}}
async function installAssignment(a){
 if(pending)throw Error('Сначала завершите сохранение ответа.');
 if(!memory&&!store.locked)throw new StorageFault('WRITER','Другая вкладка: импорт недоступен.');
 await flushClock();
 assignment=await serialize(()=>store.write(a,assignment?.revision,true,null,assignment?.assignmentId??null));
 timeBuckets.clear();clockKey=null;await updateRoleButtons();
}
async function start(bank,L,isDemo){
 const old=await roleSnapshot(isDemo);
 if(old&&!confirm(isDemo?'Начать новое демо вместо сохранённого демо? Учебный прогресс не изменится.':'Заменить текущее учебное назначение? Сначала можно выгрузить резервную копию.'))return;
 const a=R.createAssignment(bank,L,isDemo);a.bankHash=await R.hash(bank);
 await installAssignment(a);closePanel();launch();
}
function launch(){currentTask=null;pending=null;lastDistrict='';clockKey=null;wa.poseAtStart(part().position,part().stool);lastSavedPos={...wa.player};lastStoolState=wa.prop.state;wa.setDocs(part().docs);$('titleScreen').hidden=true;wa.setMode('world');say('Медведь',dFor('P01')?.fixed?'Давай поищем, кому ещё нужна помощь.':'Давай к пруду. У утки что-то не так с отражением!');hud()}
function toHome(){if(pending){notice('Сначала завершите сохранение ответа.');return}sampleClock();$('titleScreen').hidden=false;wa.setMode('idle');$('resume').hidden=!assignment;updateRoleButtons();flushClock().catch(e=>notice(e.message))}
const mk=(id,type,prompt,answers,options=[],hints=[])=>({id,type,prompt,answers,options,hints,images:[],topic:'Пробный банк',caseSensitive:false});
const options=[{id:'A',text:'12'},{id:'B',text:'18'},{id:'C',text:'24'}];
const demoBank={schemaVersion:1,title:'Пробный банк P0',settings:{count:12,shuffle:false,frequency:'normal'},tasks:[
 mk('demo-01','number','Реши уравнение: $3x+5=20$. Найди $x$.',['5'],[],['Вычти 5 из обеих частей.']),
 mk('demo-02','number','Вычисли: $\\frac{3}{4}+\\frac{1}{4}$.',['1'],[],['Знаменатели одинаковые.']),
 mk('demo-03','text','Как называется отрезок, соединяющий центр окружности с её точкой?',['радиус']),
 mk('demo-04','singleChoice','Найди $3\\cdot6$.', ['B'],options),
 mk('demo-05','unorderedNumbers','Найди корни уравнения $x^2=9$. Запиши через ;.',['-3','3']),
 mk('demo-06','sequence','Расположи по возрастанию: 0,7; 0,09; 0,12.',['0,09','0,12','0,7']),
 mk('demo-07','multipleChoice','Выбери числа, которые делятся на 4.',['A','C'],options),
 mk('demo-08','number','Вычисли $\\sqrt{144}+2$.',['14']),
 mk('demo-09','number','Найди 25% от 80.',['20']),
 mk('demo-10','text','Как называется треугольник, у которого все стороны равны?',['равносторонний']),
 mk('demo-11','number','Вычисли $2^5$.',['32']),
 mk('demo-12','number','Вычисли $7,5-2,8$.',['4,7'])
]};
$('demo').onclick=async()=>{if(loading)return;try{await start(demoBank,5,true)}catch(e){notice(e.message);alert(e.message)}};
$('resume').onclick=()=>{if(assignment)launch()};$('home').onclick=toHome;
function draftValue(){
 if(!currentTask)return '';const t=currentTask.task;if(t.type.endsWith('Choice'))return [...body.querySelectorAll('input:checked')].map(e=>e.value);return body.querySelector('#answer')?.value??'';
}
function saveDraftNow(){clearTimeout(draftTimer);if(!currentTask||!assignment||pending||!store.locked&&!memory)return;const {doc}=currentTask,v=draftValue(),partId=part().partId;
 if(JSON.stringify(v)===JSON.stringify(dFor(doc.bugId).draft))return;
 mutate(a=>{let d=a.parts.find(p=>p.partId===partId).docs.find(d=>d.taskId===doc.taskId);if(!d.fixed)d.draft=v}).catch(e=>notice(e.message));
}
function diagnostics(id){return div('diagnostic',R.descriptions[id],el('small',{},id==='P01'?'Сравни положение птицы и отражения.':id==='P07'?'Сравни остановку тела и ушей.':id==='S07'?'Квадратная монета не входит в круглое отверстие.':'Сравни видимое движение объекта с обычным.'))}
function displayTask(id){
 const doc=dFor(id);if(!doc)return;if(doc.fixed){openPanel(R.names[id],'view',[el('span',{class:'badge'},'Исправлено'),p('Всё работает как надо.'),btn('Посмотреть в альбоме',showAlbum)]);return}
 if(busy||pending){notice('Ожидается сохранение предыдущего ответа.');return}
 if(!store.locked&&!memory){notice('Другая вкладка уже редактирует эту сессию.');return}
 if(!wa.enterRepair(id))return;const t=assignment.bank.tasks.find(x=>x.id===doc.taskId);currentTask={doc,task:t,started:performance.now()};
 let nodes=[div('row',el('span',{class:'badge'},id),el('span',{class:'muted small'},'Ремонт объекта')),diagnostics(id)];
 if(id==='P07')nodes.push(p('Заяц: «Я уже приземлился, а уши ещё прыгают!»'));
 if(id==='A07')nodes.push(p('Лис: «Я снова на этой стороне моста. Что за чудеса?»'));
 if(id==='M01')nodes.push(p('Медведь: «Кажется, скамейка меня не замечает».'));
 nodes.push(div('card',mathText(t.prompt),...t.images.map(im=>el('img',{src:im.dataUrl,alt:im.alt,class:'task-img',onclick:()=>{const img=el('img',{src:im.dataUrl,alt:im.alt,class:'zoomed'});const d=el('dialog',{class:'image-zoom'},btn('Закрыть',()=>{d.close();d.remove()}),img);document.body.append(d);d.showModal();d.addEventListener('cancel',()=>d.remove())}}))));
 const change=()=>{clearTimeout(draftTimer);draftTimer=setTimeout(saveDraftNow,500)};
 if(t.type.endsWith('Choice'))nodes.push(div('stack',...t.options.map(o=>el('label',{class:'answer-option'},el('input',{type:t.type==='singleChoice'?'radio':'checkbox',name:'answer',value:o.id,checked:Array.isArray(doc.draft)&&doc.draft.includes(o.id),onchange:change}),mathText(o.text)))));
 else nodes.push(el('label',{class:'field'},'Твой ответ',el('input',{id:'answer',maxlength:24000,value:typeof doc.draft==='string'?doc.draft:'',autocomplete:'off',placeholder:['sequence','unorderedNumbers'].includes(t.type)?'Значения через ;':'Введите ответ',oninput:change})));
 if(t.hints.length){const used=div('stack',...doc.hints.map(i=>mathText(t.hints[i])));const hint=btn('Подсказка',async()=>{const d=dFor(id);let i=t.hints.findIndex((_,i)=>!d.hints.includes(i));if(i<0)return;try{await mutate(a=>a.parts[a.partIndex].docs.find(x=>x.taskId===doc.taskId).hints.push(i));used.append(mathText(t.hints[i]));hint.disabled=dFor(id).hints.length>=t.hints.length}catch(e){notice(e.message)}},'',doc.hints.length>=t.hints.length);nodes.push(used,hint)}
 const f=el('p',{id:'feedback',class:'feedback',role:'status'});nodes.push(f,div('row',btn('Проверить и исправить',()=>submitTask(f),'primary',false,{id:'submit'}),btn('Вернуться к прогулке',closePanel)));
 openPanel(R.names[id],'task',nodes);$('answer')?.focus();
}
async function submitTask(f){
 if(busy||pending||!currentTask)return;const value=draftValue(),task=currentTask.task,result=check(task,value);if(result==='format'||result==='manual'){f.textContent='Проверь формат ответа. Это не считается попыткой.';f.className='feedback wrong';return}
 busy=true;clearTimeout(draftTimer);$('submit').disabled=true;const id=currentTask.doc.bugId,op=crypto.randomUUID();pending={assignmentId:assignment.assignmentId,bankHash:assignment.bankHash,partId:part().partId,taskId:task.id,value,operationId:op,bugId:id,tries:0};busy=false;await flushPending(f);
}
async function flushPending(f){
 const op=pending;if(!op||busy)return;busy=true;try{
 const res=await serialize(async()=>{
  let a=assignment;if(!R.verifyPending(a,op))throw new StorageFault('REVISION','Ответ не соответствует текущему назначению.');
  let r=R.applyAttempt(a,op.partId,op.taskId,op.value,op.operationId);
  if(r.status==='format'||r.status==='closed')throw new StorageFault('REVISION','Ответ больше не соответствует незавершённому заданию.');
  if(r.status!=='duplicate'){const used=applyTime(r.next);assignment=await store.write(r.next,a.revision,false,op.operationId);if(assignment.revision===r.next.revision)consumeTime(used)}
  const doc=assignment.parts.find(p=>p.partId===op.partId).docs.find(d=>d.taskId===op.taskId),attempt=doc.attempts.find(u=>(u.operationId??u.attemptId)===op.operationId);
  if(!attempt)throw new StorageFault('REVISION','Не удалось подтвердить запись операции.');
  return {status:attempt.result};
 });
 pending=null;busy=false;wa.setDocs(part().docs);hud();
 if(res.status==='wrong'){if(currentTask&&f?.isConnected){f.textContent='Пока не получилось. Мир не изменился — попробуй ещё раз.';f.className='feedback wrong';$('submit')&&($('submit').disabled=false)}else{closePanel();notice('Неверная попытка сохранена. Можно продолжить.')}return}
 const animate=currentTask&&part().partId===op.partId;currentTask=null;if(panel.open)panel.close();modalType='';wa.exitRepair();if(animate)wa.transition(idFrom(op));say('Енот','Готово! '+R.names[idFrom(op)]+' — исправлено.');if(part().docs.every(d=>d.fixed))setTimeout(()=>{if(wa.mode==='world')notice('Часть завершена. Следующая часть — в меню объектов.')},2800);hud();
 }catch(e){busy=false;op.tries++;const code=storageCode(e);
  if(code==='REVISION'){try{const latest=await store.read();if(latest?.assignmentId===op.assignmentId&&await verifyProgress(latest)&&R.verifyPending(latest,op)){assignment=latest;sync()}}catch{}}
  f=f?.isConnected?f:body.appendChild(p('','pending-feedback'));
  f.textContent='Ответ принят, не сохранён. '+e.message;f.className='feedback wrong';f.append(div('row',btn('Повторить запись',()=>flushPending(f)),btn('Резервная копия',exportBackup)));
  if(op.tries>=3&&['QUOTA','TEMPORARY'].includes(code)&&store.locked&&navigator.locks&&!store.invalidated)f.append(btn('Продолжить без сохранения',()=>{if(confirm('Данные после этого могут быть потеряны. Скачайте резервную копию. Продолжить в памяти?')){memory=true;store.memory=true;store.mem=assignment;flushPending(f)}}));hud()
 }
}
function offerRecovered(){const f=p('','pending-feedback');openPanel('Восстановление ответа','menu',[p('В резервной копии есть принятый, но ещё не подтверждённый ответ. Проверьте и продолжите запись.'),p('Объект: '+R.names[pending.bugId]),p('Ответ: '+(Array.isArray(pending.value)?pending.value.join('; '):pending.value)),f,btn('Продолжить сохранение ответа',()=>flushPending(f),'primary'),btn('Резервная копия',exportBackup)])}
function idFrom(op){return op.bugId}
function interact(){const t=wa.target();if(t&&!busy)displayTask(t.id);else notice('Подойди ближе к утке, Зайцу или другому объекту.')}
$('interact').onclick=interact;$('skip').onclick=()=>wa.clearRepair();
window.addEventListener('keydown',e=>{if(wa.mode!=='world')return;let k=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d','Shift'].includes(k)){e.preventDefault();wa.keys.add(k)}if(k==='e'||k==='Enter'){e.preventDefault();if(!e.repeat)interact()}if(k==='Tab'&&wa.nearest().length>1){e.preventDefault();wa.cycle();hud()}});
window.addEventListener('keyup',e=>wa.keys.delete(e.key.length===1?e.key.toLowerCase():e.key));window.addEventListener('blur',()=>wa.keys.clear());
const directions={up:[0,-.8],down:[0,.8],left:[-.8,0],right:[.8,0]};document.querySelectorAll('[data-dir]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);wa.setTouch(...directions[b.dataset.dir])});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>wa.setTouch(0,0))});
function showObjects(){
 if(!assignment){notice('Сначала начните игру');return}
 let docs=part().docs;
 const areas=R.districts.map(d=>{
  const count=docs.filter(o=>o.bugId!=='M01'&&!o.fixed&&R.districtForBug(o.bugId)?.id===d.id).length;
  return div('card object-row',div('',el('strong',{},d.name),p(count?'Осталось исправить: '+count:'Свободная прогулка')),btn('Идти',()=>{closePanel();if(!wa.navigateDistrict(d.id))notice('Подойди к свободной дорожке и попробуй снова.')},'',['P','A','S'].includes(d.id)?false:true,{'aria-label':'Идти: '+d.name}));
 });
 openPanel('Карта и объекты','menu',[p('Три района соединены свободными дорожками. Можно гулять даже там, где нет заданий.'),el('h3',{},'Районы'),...areas,el('h3',{},'Неисправности'),...docs.map(d=>div('card object-row',div('',el('strong',{},R.names[d.bugId]),p((R.districtForBug(d.bugId)?.name||'Город')+' · '+(d.fixed?'исправлен':'нужна помощь'))),btn('Подойти',()=>{closePanel();if(!wa.navigate(d.bugId)&&confirm('Маршрут недоступен. Перейти к безопасному якорю?'))wa.snapFor(d.bugId)}),btn('Перейти',()=>{if(confirm('Перейти к безопасному якорю без ходьбы?')){closePanel();wa.snapFor(d.bugId);hud()}}))),el('h3',{},'Части назначения'),...assignment.parts.map((pt,i)=>btn('Часть '+(i+1)+' · '+pt.docs.filter(d=>d.fixed).length+'/'+pt.docs.length,async()=>{if(pending)return;try{await mutate(a=>a.partIndex=i);closePanel();launch()}catch(e){notice(e.message)}},i===assignment.partIndex?'primary':''))]);
}
$('objects').onclick=showObjects;
function showAlbum(){if(!assignment)return;const nodes=assignment.parts.flatMap((pt,i)=>pt.docs.filter(d=>d.fixed).map(d=>div('card',el('span',{class:'badge'},'Часть '+(i+1)+' · '+d.bugId),el('strong',{},R.names[d.bugId]),p('Исправлено. Рецепт ремонта сохранён.'),btn('Посмотреть статичную диагностику',()=>openPanel(R.names[d.bugId],'album',[diagnostics(d.bugId),p('После ремонта объект работает нормально. Просмотр не меняет прогресс.'),btn('Назад',showAlbum)])))));openPanel('Альбом ремонтов','album',nodes.length?nodes:[p('Пока пусто. Первый исправленный объект останется здесь.')])}
$('album').onclick=showAlbum;
function reportObject(){return {kind:'report',schemaVersion:1,assignmentId:assignment.assignmentId,bankHash:assignment.bankHash,isDemo:assignment.isDemo,parts:assignment.parts.map(pt=>({partId:pt.partId,total:pt.docs.length,fixed:pt.docs.filter(d=>d.fixed).length,activeSeconds:pt.activeSeconds,results:pt.docs.map(d=>({taskId:d.taskId,bugId:d.bugId,fixed:d.fixed,first:d.attempts[0]||null,attempts:d.attempts,hints:d.hints}))}))}}
function exportBackup(){if(assignment)download('raccoon-progress.json',{kind:'progress',schemaVersion:1,assignmentId:assignment.assignmentId,bankHash:assignment.bankHash,revision:assignment.revision,assignment,pending:pending?structuredClone(pending):null})}
function showSettings(){openPanel('Настройки','menu',[el('label',{class:'answer-option'},el('input',{type:'checkbox',checked:wa.reduced,onchange:e=>wa.reduced=e.target.checked}),'Уменьшить движение'),p('Звуки в P0 не используются. Все сбои можно заметить без звука.'),p('Прогресс хранится только в этом браузере. Для переноса выгрузите резервную копию.'),btn('Загрузить банк учителя',teacher),btn('Экспорт банка',()=>assignment&&download('raccoon-bank.json',assignment.bank),'',!assignment),btn('Резервная копия прогресса',exportBackup,'',!assignment),pending?btn('Повторить запись принятого ответа',()=>flushPending(body.querySelector('.pending-feedback')||body.appendChild(p('','pending-feedback')))):null,btn('Отчёт учителю (JSON)',()=>download('raccoon-report.json',reportObject()),'',!assignment),btn('Экспорт назначения',()=>download('raccoon-assignment.json',{kind:'assignment',schemaVersion:1,assignmentId:assignment.assignmentId,bankHash:assignment.bankHash,bank:assignment.bank,L:assignment.L,algorithm:assignment.algorithm,isDemo:assignment.isDemo,parts:assignment.parts.map(pt=>({partId:pt.partId,mapping:pt.docs.map(d=>({taskId:d.taskId,bugId:d.bugId}))}))}),'',!assignment),btn('Главное меню',()=>{closePanel();toHome()})])}
$('settings').onclick=showSettings;
async function decodeImages(preview){for(const [i,t] of preview.bank.tasks.entries()){try{for(const im of t.images){const image=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('Изображение повреждено'));i.src=im.dataUrl});if(image.naturalWidth*image.naturalHeight>12000000)throw Error('Изображение больше 12 млн пикселей.')}}catch(e){preview.rejected.push({id:t.id,index:'—',reason:e.message});t._reject=true}}preview.bank.tasks=preview.bank.tasks.filter(t=>!t._reject);preview.bank.settings.count=preview.bank.tasks.length;return preview}
function teacher(){if(loading||currentTask||pending)return;const file=el('input',{type:'file',accept:'.json,.csv,.tsv',id:'bankFile'}),feedback=p('','feedback');file.addEventListener('change',async()=>{const f=file.files[0];if(!f)return;feedback.textContent='Проверяем файл…';try{if(f.size>64*1024*1024)throw Error('Файл больше 64 МиБ.');if(!/\.json$/i.test(f.name)&&f.size>20*1024*1024)throw Error('Банк больше 20 МиБ.');const txt=(await f.text()).replace(/^\uFEFF/,'');let b=/\.csv$/i.test(f.name)?csvBank(txt):/\.tsv$/i.test(f.name)?bankFromTable(txt,'\t'):JSON.parse(txt);if(b.kind==='progress'){await importBackup(b);return}if(b.kind==='assignment'){await importPackage(b);return}if(f.size>20*1024*1024)throw Error('Банк больше 20 МиБ.');previewData=await decodeImages(R.preview(b));showPreview(previewData)}catch(e){feedback.textContent='Импорт отменён: '+e.message}});openPanel('Банк учителя','teacher',[p('Совместим с банками игры «Овечка. Дедлайн был вчера»: JSON v1, CSV или TSV. Ручная проверка не поддерживается.'),el('label',{class:'field'},'Выбрать файл',file),feedback,btn('Скачать пример банка',()=>download('raccoon-demo-bank.json',demoBank)),el('a',{href:'../sheep-deadline/',target:'_blank',rel:'noopener'},'Подготовить задания в редакторе «Овечки»'),p('P0: временная раскладка шести реализованных багов, до 6 задач в отдельном мире. Все принятые задания распределяются без повторов.','warning')])}
$('teacher').onclick=teacher;
function showPreview(pr){const l=el('input',{type:'number',id:'partSize',min:1,max:6,value:6}),splitInfo=p(''),accept=el('input',{type:'checkbox',checked:!pr.rejected.length,id:'acceptPartial'}),go=btn('Запустить назначение',async()=>{try{if(pr.rejected.length&&!accept.checked)throw Error('Подтвердите частичный импорт.');await start(pr.bank,Number(l.value),false)}catch(e){notice(e.message);alert(e.message)}},'primary',!pr.bank.tasks.length);const update=()=>{try{let v=Number(l.value);if(!Number.isInteger(v)||v<1||v>6)throw Error('Размер от 1 до 6.');splitInfo.textContent='Части: '+R.split(pr.bank.tasks.length,v).join(' + ');go.disabled=!pr.bank.tasks.length}catch(e){splitInfo.textContent=e.message;go.disabled=true}};l.addEventListener('input',update);update();openPanel('Предпросмотр импорта','teacher',[p(pr.bank.title),div('row',el('span',{class:'badge'},'Принято '+pr.bank.tasks.length),el('span',{class:'warning'},'Отклонено '+pr.rejected.length)),...pr.rejected.map(r=>p(r.index+' · '+r.reason,'warning')),...pr.warnings.map(x=>p(x,'warning')),div('card',...pr.bank.tasks.slice(0,8).map(t=>p(t.id+' · '+TYPES[t.type]+' · '+t.prompt.slice(0,90))),pr.bank.tasks.length>8?p('… ещё '+(pr.bank.tasks.length-8)):null),el('label',{class:'field'},'Максимум задач в части P0',l),splitInfo,pr.rejected.length?el('label',{class:'answer-option'},accept,'Подтверждаю частичный импорт'):null,go,btn('Назад',teacher)])}
async function replaceAssignment(a,recovered=null){
 if(!await verifyProgress(a))throw Error('Некорректный снимок прогресса');
 const imageCheck=await decodeImages(R.preview(a.bank));if(imageCheck.rejected.length)throw Error('Снимок содержит недопустимое изображение');
 const old=await roleSnapshot(a.isDemo);
 if(old?.assignmentId===a.assignmentId&&old.revision>a.revision)throw Error('В браузере уже есть более новая revision.');
 if(old&&!confirm('Заменить сохранённое '+(a.isDemo?'демо':'учебное назначение')+'?'))return false;
 await installAssignment(a);closePanel();launch();if(recovered){pending=recovered;offerRecovered();hud()}return true;
}
async function verifyProgress(a){try{return R.verifySnapshot(a)&&typeof a.bankHash==='string'&&await R.hash(a.bank)===a.bankHash}catch{return false}}
async function importBackup(b){
 if(b.schemaVersion!==1||b.assignmentId!==b.assignment?.assignmentId||b.bankHash!==b.assignment?.bankHash||b.revision!==b.assignment?.revision||!await verifyProgress(b.assignment))throw Error('Неверная резервная копия');
 const recovered=b.pending==null?null:R.verifyPending(b.assignment,b.pending);
 if(b.pending!=null&&!recovered)throw Error('Неподтверждённый ответ не соответствует резервной копии.');
 await replaceAssignment(b.assignment,recovered);
}
async function importPackage(b,role){
 if(b.schemaVersion!==1||!R.algorithms.includes(b.algorithm)||await R.hash(b.bank)!==b.bankHash)throw Error('Неверный пакет назначения');
 const pr=R.preview(b.bank);if(pr.rejected.length)throw Error('Пакет содержит недопустимые задания');
 if(b.isDemo!==undefined&&typeof b.isDemo!=='boolean')throw Error('Некорректная роль назначения.');
 if(b.isDemo===undefined&&role===undefined){openPanel('Старый пакет назначения','teacher',[p('В пакете не указано, демо это или учебное назначение. Выберите роль. До выбора записи не меняются.'),btn('Импортировать как демо',()=>importPackage(b,true).catch(e=>alert(e.message))),btn('Импортировать как учебное',()=>importPackage(b,false).catch(e=>alert(e.message))),btn('Отмена',teacher)]);return}
 const a=R.createAssignment(b.bank,b.L,b.isDemo??role,b.algorithm);
 if(b.parts?.length!==a.parts.length)throw Error('Неверная раскладка');
 a.assignmentId=b.assignmentId;a.bankHash=b.bankHash;
 a.parts.forEach((pt,i)=>{const src=b.parts[i];if(src.mapping.length!==pt.docs.length)throw Error('Неверное назначение');pt.partId=src.partId;pt.docs.forEach((d,j)=>{if(src.mapping[j].taskId!==d.taskId||src.mapping[j].bugId!==d.bugId)throw Error('Раскладка не совпадает')})});
 await replaceAssignment(a);
}
setInterval(sampleClock,200);
setInterval(async()=>{
 if(!assignment||pending||busy||tickSaving||!store.locked&&!memory)return;
 const pt=part(),p={x:wa.player.x,y:wa.player.y},world=wa.mode==='world'&&!document.hidden&&R.free(p.x,p.y)&&wa.prop.state!=='autonomy';
 const stool={state:wa.prop.state==='ground'?'ground':'carried',x:wa.prop.x,y:wa.prop.y};
 const changed=world&&(!lastSavedPos||R.dist(lastSavedPos,p)>5||lastStoolState!==wa.prop.state);
 const timed=Array.from(timeBuckets.values()).some(b=>b.assignmentId===assignment.assignmentId&&b.seconds>=.85);
 if(!changed&&!timed)return;
 tickSaving=true;
 try{await mutate(a=>{if(changed){const target=a.parts.find(x=>x.partId===pt.partId);if(target){target.position=p;target.stool=stool}}});if(changed&&part().partId===pt.partId){lastSavedPos=p;lastStoolState=stool.state}}catch(e){notice(e.message)}finally{tickSaving=false}
},1000);
setInterval(hud,150);
document.addEventListener('visibilitychange',()=>{clockKey=null;clockLast=performance.now();if(document.hidden){if(currentTask)saveDraftNow();if(!pending&&!busy)flushClock().catch(e=>notice(e.message))}});
async function init(){try{await wa.load();try{assignment=await store.open();$('saveStatus').textContent=store.locked?'Хранилище готово':'Другая вкладка · чтение';}catch(e){$('saveStatus').textContent='Хранилище недоступно';if(!store.db&&storageCode(e)==='UNAVAILABLE'&&confirm('Хранилище недоступно. Запустить режим без сохранения?')){store.memory=true;memory=true;store.mem=null}else throw e}if(assignment){if(!await verifyProgress(assignment))throw Error('Сохранение не прошло проверку.');$('resume').hidden=false;await updateRoleButtons()}loading=false}catch(e){$('saveStatus').textContent='Ошибка запуска: '+e.message;notice(e.message)}}
init();
