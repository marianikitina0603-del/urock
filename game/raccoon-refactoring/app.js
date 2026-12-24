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
function openPanel(title,type,children){beforePanel=wa.mode;modalType=type;wa.setMode(type==='task'?'task':'menu');$('modalTitle').textContent=title;body.replaceChildren(...children);if(!panel.open)panel.showModal();$('close').focus()}
function closePanel(){if(busy)return;if(modalType==='task'){saveDraftNow();currentTask=null;wa.exitRepair()}else if(!$('titleScreen').hidden)wa.setMode('idle');else wa.setMode('world');modalType='';if(panel.open)panel.close();hud()}
$('close').onclick=closePanel;panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
function serialize(fn){const run=queue.then(fn);queue=run.catch(()=>{});return run}
async function mutate(fn,op=null){return serialize(async()=>{if(!assignment)throw Error('Нет сессии');let old=assignment,next=structuredClone(old);fn(next);next.revision=old.revision+1;assignment=await store.write(next,old.revision,false,op);wa.setDocs(part().docs);hud();return assignment})}
async function start(bank,L,isDemo){
 if(assignment&&!confirm('Начать новое назначение? Текущее можно предварительно выгрузить в настройках.'))return;
 const a=R.createAssignment(bank,L,isDemo);a.bankHash=await R.hash(bank);
 if(!memory&&!store.locked)throw Error('Другая вкладка: импорт недоступен.');
 assignment=await serialize(()=>store.write(a,assignment?.revision,true));
 launch();closePanel();
}
function launch(){currentTask=null;pending=null;lastDistrict='';wa.poseAtStart(part().position,part().stool);lastSavedPos={...wa.player};lastStoolState=wa.prop.state;wa.setDocs(part().docs);$('titleScreen').hidden=true;wa.setMode('world');say('Медведь','Давай к пруду. У утки что-то не так с отражением!');hud()}
function toHome(){if(pending){notice('Сначала завершите сохранение ответа.');return}$('titleScreen').hidden=false;wa.setMode('idle');$('resume').hidden=!assignment}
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
 else nodes.push(el('label',{class:'field'},'Твой ответ',el('input',{id:'answer',value:typeof doc.draft==='string'?doc.draft:'',autocomplete:'off',placeholder:['sequence','unorderedNumbers'].includes(t.type)?'Значения через ;':'Введите ответ',oninput:change})));
 if(t.hints.length){const used=div('stack',...doc.hints.map(i=>mathText(t.hints[i])));const hint=btn('Подсказка',async()=>{const d=dFor(id);let i=t.hints.findIndex((_,i)=>!d.hints.includes(i));if(i<0)return;try{await mutate(a=>a.parts[a.partIndex].docs.find(x=>x.taskId===doc.taskId).hints.push(i));used.append(mathText(t.hints[i]));hint.disabled=dFor(id).hints.length>=t.hints.length}catch(e){notice(e.message)}},'',doc.hints.length>=t.hints.length);nodes.push(used,hint)}
 const f=el('p',{id:'feedback',class:'feedback',role:'status'});nodes.push(f,div('row',btn('Проверить и исправить',()=>submitTask(f),'primary',false,{id:'submit'}),btn('Вернуться к прогулке',closePanel)));
 openPanel(R.names[id],'task',nodes);$('answer')?.focus();
}
async function submitTask(f){
 if(busy||pending||!currentTask)return;const value=draftValue(),task=currentTask.task,result=check(task,value);if(result==='format'||result==='manual'){f.textContent='Проверь формат ответа. Это не считается попыткой.';f.className='feedback wrong';return}
 busy=true;clearTimeout(draftTimer);$('submit').disabled=true;const id=currentTask.doc.bugId,op=crypto.randomUUID();pending={partId:part().partId,taskId:task.id,value,operationId:op,bugId:id,tries:0};await flushPending(f);
}
async function flushPending(f){
 const op=pending;if(!op)return;busy=true;try{
 const res=await serialize(async()=>{let a=assignment,r=R.applyAttempt(a,op.partId,op.taskId,op.value,op.operationId);if(['closed','duplicate'].includes(r.status))return r;assignment=await store.write(r.next,a.revision,false,op.operationId);return r});
 pending=null;busy=false;wa.setDocs(part().docs);hud();
 if(res.status==='wrong'){if(!f.isConnected){notice('Неверная попытка сохранена. Можно продолжить.');return}f.textContent='Пока не получилось. Мир не изменился — попробуй ещё раз.';f.className='feedback wrong';$('submit')&&($('submit').disabled=false);return}
 if(res.status==='correct'||res.status==='duplicate'||res.status==='closed'){currentTask=null;panel.close();modalType='';wa.exitRepair();wa.transition(idFrom(op));say('Енот','Готово! '+R.names[idFrom(op)]+' — исправлено.');if(part().docs.every(d=>d.fixed))setTimeout(()=>{if(wa.mode==='world')notice('Часть завершена. Следующая часть — в меню объектов.')},2800);hud()}
 }catch(e){busy=false;op.tries++;f.textContent='Ответ принят, не сохранён. '+e.message;f.className='feedback wrong';f.append(div('row',btn('Повторить запись',()=>flushPending(f)),btn('Резервная копия',exportBackup)));if(op.tries>=3&&store.locked)f.append(btn('Продолжить без сохранения',()=>{if(confirm('Данные могут быть потеряны после закрытия. Продолжить?')){memory=true;store.memory=true;store.mem=assignment;flushPending(f)}}));hud()}
}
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
function showSettings(){openPanel('Настройки','menu',[el('label',{class:'answer-option'},el('input',{type:'checkbox',checked:wa.reduced,onchange:e=>wa.reduced=e.target.checked}),'Уменьшить движение'),p('Звуки в P0 не используются. Все сбои можно заметить без звука.'),p('Прогресс хранится только в этом браузере. Для переноса выгрузите резервную копию.'),btn('Загрузить банк учителя',teacher),btn('Экспорт банка',()=>assignment&&download('raccoon-bank.json',assignment.bank),'',!assignment),btn('Резервная копия прогресса',exportBackup,'',!assignment),pending?btn('Повторить запись принятого ответа',()=>flushPending(body.querySelector('.pending-feedback')||body.appendChild(p('','pending-feedback')))):null,btn('Отчёт учителю (JSON)',()=>download('raccoon-report.json',reportObject()),'',!assignment),btn('Экспорт назначения',()=>download('raccoon-assignment.json',{kind:'assignment',schemaVersion:1,assignmentId:assignment.assignmentId,bankHash:assignment.bankHash,bank:assignment.bank,L:assignment.L,algorithm:assignment.algorithm,parts:assignment.parts.map(pt=>({partId:pt.partId,mapping:pt.docs.map(d=>({taskId:d.taskId,bugId:d.bugId}))}))}),'',!assignment),btn('Главное меню',()=>{closePanel();toHome()})])}
$('settings').onclick=showSettings;
async function decodeImages(preview){for(const [i,t] of preview.bank.tasks.entries()){try{for(const im of t.images){const image=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('Изображение повреждено'));i.src=im.dataUrl});if(image.naturalWidth*image.naturalHeight>12000000)throw Error('Изображение больше 12 млн пикселей.')}}catch(e){preview.rejected.push({id:t.id,index:'—',reason:e.message});t._reject=true}}preview.bank.tasks=preview.bank.tasks.filter(t=>!t._reject);preview.bank.settings.count=preview.bank.tasks.length;return preview}
function teacher(){if(loading||currentTask||pending)return;const file=el('input',{type:'file',accept:'.json,.csv,.tsv',id:'bankFile'}),feedback=p('','feedback');file.addEventListener('change',async()=>{const f=file.files[0];if(!f)return;feedback.textContent='Проверяем файл…';try{if(f.size>20*1024*1024)throw Error('Файл больше 20 МиБ.');const txt=(await f.text()).replace(/^\uFEFF/,'');let b=/\.csv$/i.test(f.name)?csvBank(txt):/\.tsv$/i.test(f.name)?bankFromTable(txt,'\t'):JSON.parse(txt);if(b.kind==='progress'){await importBackup(b);return}if(b.kind==='assignment'){await importPackage(b);return}previewData=await decodeImages(R.preview(b));showPreview(previewData)}catch(e){feedback.textContent='Импорт отменён: '+e.message}});openPanel('Банк учителя','teacher',[p('Совместим с банками игры «Овечка. Дедлайн был вчера»: JSON v1, CSV или TSV. Ручная проверка не поддерживается.'),el('label',{class:'field'},'Выбрать файл',file),feedback,btn('Скачать пример банка',()=>download('raccoon-demo-bank.json',demoBank)),el('a',{href:'../sheep-deadline/',target:'_blank',rel:'noopener'},'Подготовить задания в редакторе «Овечки»'),p('P0: временная раскладка шести реализованных багов, до 6 задач в отдельном мире. Все принятые задания распределяются без повторов.','warning')])}
$('teacher').onclick=teacher;
function showPreview(pr){const l=el('input',{type:'number',id:'partSize',min:1,max:6,value:6}),splitInfo=p(''),accept=el('input',{type:'checkbox',checked:!pr.rejected.length,id:'acceptPartial'}),go=btn('Запустить назначение',async()=>{try{if(pr.rejected.length&&!accept.checked)throw Error('Подтвердите частичный импорт.');await start(pr.bank,Number(l.value),false)}catch(e){notice(e.message);alert(e.message)}},'primary',!pr.bank.tasks.length);const update=()=>{try{let v=Number(l.value);if(!Number.isInteger(v)||v<1||v>6)throw Error('Размер от 1 до 6.');splitInfo.textContent='Части: '+R.split(pr.bank.tasks.length,v).join(' + ');go.disabled=!pr.bank.tasks.length}catch(e){splitInfo.textContent=e.message;go.disabled=true}};l.addEventListener('input',update);update();openPanel('Предпросмотр импорта','teacher',[p(pr.bank.title),div('row',el('span',{class:'badge'},'Принято '+pr.bank.tasks.length),el('span',{class:'warning'},'Отклонено '+pr.rejected.length)),...pr.rejected.map(r=>p(r.index+' · '+r.reason,'warning')),...pr.warnings.map(x=>p(x,'warning')),div('card',...pr.bank.tasks.slice(0,8).map(t=>p(t.id+' · '+TYPES[t.type]+' · '+t.prompt.slice(0,90))),pr.bank.tasks.length>8?p('… ещё '+(pr.bank.tasks.length-8)):null),el('label',{class:'field'},'Максимум задач в части P0',l),splitInfo,pr.rejected.length?el('label',{class:'answer-option'},accept,'Подтверждаю частичный импорт'):null,go,btn('Назад',teacher)])}
async function replaceAssignment(a){if(!await verifyProgress(a))throw Error('Некорректный снимок прогресса');if(assignment&&assignment.assignmentId===a.assignmentId&&assignment.revision>a.revision)throw Error('В браузере уже есть более новая revision.');if(assignment&&!confirm('Заменить текущее назначение?'))return;assignment=await serialize(()=>store.write(a,assignment?.revision,true));closePanel();launch()}
async function verifyProgress(a){try{if(!a||a.kind!=='assignment'||a.schemaVersion!==1||!R.algorithms.includes(a.algorithm)||typeof a.assignmentId!=='string'||!Number.isSafeInteger(a.revision)||a.revision<0||await R.hash(a.bank)!==a.bankHash)return false;let pr=R.preview(a.bank);if(pr.rejected.length||pr.bank.tasks.length!==a.bank.tasks.length||!Array.isArray(a.parts)||!a.parts.length||!a.parts[a.partIndex]||!Array.isArray(a.operations))return false;let ids=new Set(),ops=new Set();for(const pt of a.parts){if(!pt.docs.length||pt.docs.length>(a.algorithm==='p0-fixture-1'?5:6)||new Set(pt.docs.map(d=>d.bugId)).size!==pt.docs.length)return false;for(const d of pt.docs){if(ids.has(d.taskId)||!(a.algorithm==='p0-fixture-1'?R.LEGACY_P0:R.P0).includes(d.bugId))return false;ids.add(d.taskId);const t=a.bank.tasks.find(t=>t.id===d.taskId);if(!t||!Array.isArray(d.attempts)||!Array.isArray(d.hints))return false;let fixed=false;for(const u of d.attempts){if(fixed||ops.has(u.attemptId)||!a.operations.includes(u.attemptId)||check(t,u.value)!==u.result||!['correct','wrong'].includes(u.result))return false;fixed=u.result==='correct';ops.add(u.attemptId)}if(d.fixed!==fixed||!!d.recipe!==fixed)return false}}return ids.size===a.bank.tasks.length}catch{return false}}
async function importBackup(b){if(b.schemaVersion!==1||b.assignmentId!==b.assignment?.assignmentId||b.bankHash!==b.assignment?.bankHash||b.revision!==b.assignment?.revision)throw Error('Неверная резервная копия');await replaceAssignment(b.assignment);if(b.pending)notice('В копии есть неподтверждённый ответ. Решите задание заново.')}
async function importPackage(b){if(b.schemaVersion!==1||!R.algorithms.includes(b.algorithm)||await R.hash(b.bank)!==b.bankHash)throw Error('Неверный пакет назначения');const pr=R.preview(b.bank);if(pr.rejected.length)throw Error('Пакет содержит недопустимые задания');const a=R.createAssignment(b.bank,b.L,false,b.algorithm);if(b.parts?.length!==a.parts.length)throw Error('Неверная раскладка');a.assignmentId=b.assignmentId;a.bankHash=b.bankHash;a.parts.forEach((pt,i)=>{const src=b.parts[i];if(src.mapping.length!==pt.docs.length)throw Error('Неверное назначение');pt.partId=src.partId;pt.docs.forEach((d,j)=>{if(src.mapping[j].taskId!==d.taskId||src.mapping[j].bugId!==d.bugId)throw Error('Раскладка не совпадает')})});await replaceAssignment(a)}
setInterval(()=>{if(!assignment||wa.mode!=='world'||pending||busy||document.hidden||!store.locked&&!memory)return;let p={x:wa.player.x,y:wa.player.y};if(!R.free(p.x,p.y))return;if(!lastSavedPos||R.dist(lastSavedPos,p)>5||lastStoolState!==wa.prop.state||Math.floor(wa.clock)%10===0){lastSavedPos=p;lastStoolState=wa.prop.state;mutate(a=>{let p0=a.parts[a.partIndex];p0.position=p;p0.stool={state:wa.prop.state==='ground'?'ground':'carried',x:wa.prop.x,y:wa.prop.y};p0.activeSeconds+=1}).catch(e=>notice(e.message))}},1000);
setInterval(hud,150);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&currentTask)saveDraftNow()});
async function init(){try{await wa.load();try{assignment=await store.open();$('saveStatus').textContent=store.locked?'Хранилище готово':'Другая вкладка · чтение';}catch(e){$('saveStatus').textContent='Хранилище недоступно';if(confirm('Хранилище недоступно. Запустить режим без сохранения?')){store.memory=true;memory=true;store.mem=null}else throw e}if(assignment){if(!await verifyProgress(assignment))throw Error('Сохранение не прошло проверку.');$('resume').hidden=false}loading=false}catch(e){$('saveStatus').textContent='Ошибка запуска: '+e.message;notice(e.message)}}
init();
