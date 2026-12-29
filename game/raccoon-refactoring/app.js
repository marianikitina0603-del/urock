'use strict';
const $=id=>document.getElementById(id), wa=worldAPI, store=new ProgressStore(), panel=$('panel'), body=$('panelBody');
let finalPlaying=null,finalIdleSince=0,finalAutoFailed=null;
let assignment=null, pending=null, loading=true, starting=false, memory=false, draftTimer=null, currentTask=null, busy=false, queue=Promise.resolve(), lastSavedPos=null,lastStoolState='', modalType='', noticeTimer=null, previewData=null, beforePanel='world',lastDistrict='',returnFocus=null;
const el=(tag,attrs={},...children)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v==null)continue;if(k==='class')n.className=v;else if(k.startsWith('on')&&typeof v==='function')n.addEventListener(k.slice(2),v);else if(['checked','disabled','value','hidden','selected'].includes(k))n[k]=v;else n.setAttribute(k,String(v))}for(const c of children.flat(Infinity))if(c!=null&&c!==false)n.append(c instanceof Node?c:document.createTextNode(String(c)));return n};
const p=(t,c='')=>el('p',{class:c},t),div=(c,...x)=>el('div',{class:c},...x),btn=(t,fn,c='',disabled=false,attrs={})=>el('button',{type:'button',class:c,onclick:fn,disabled,...attrs},t);
function mathText(text){const node=div('task-text'),re=/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/g;for(const part of String(text).split(re)){if(!part)continue;const display=part.startsWith('$$')||part.startsWith('\\[');if((part.startsWith('$')||part.startsWith('\\(')||part.startsWith('\\['))&&globalThis.katex){const cut=part.startsWith('$$')||part.startsWith('\\')?2:1,span=el('span',{class:display?'math-display':''});try{katex.render(part.slice(cut,-cut),span,{output:'mathml',displayMode:display,trust:false,throwOnError:true,strict:'warn',maxExpand:200,maxSize:8});node.append(span)}catch{node.append(document.createTextNode(part))}}else node.append(document.createTextNode(part))}return node}
function download(name,data){const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function say(who,text){const n=$('speech');if(n.dataset.text===text&&n.dataset.who===who)return;n.dataset.text=text;n.dataset.who=who;n.replaceChildren(el('b',{},who),el('span',{},text))}
function notice(text){$('status').textContent=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{$('status').textContent=''},4000)}
// Keep every title-screen entry point unavailable until art AND IndexedDB
// are ready. The window between rendering the title and opening the DB is
// significant on a cold network connection.
const testLaunch=$('test36');
const launchControlIds=['demo','resume','resumeOther','teacher','catalog','objects','album','settings','home'];
function setLaunchControls(){
 const wait=loading||starting;
 testLaunch.disabled=wait;for(const id of launchControlIds)$(id).disabled=wait;
 $('titleButtons').setAttribute('aria-busy',String(wait));
}
function launchStatus(message='',error=false){
 const n=$('launchStatus');n.hidden=!message;n.textContent=message;n.classList.toggle('startup-error',error);
}
$('retryStartup').onclick=()=>location.reload();
function idleLaunchStatus(){
 if(memory)return launchStatus('Режим без сохранения. Прогресс можно выгрузить вручную.');
 if(store.damaged.length)return launchStatus('Есть повреждённые сохранения ('+store.damaged.length+'). Они изолированы. Резерв доступен в кабинете учителя.',true);
 launchStatus()
}
function startFromTitle(bank,L,nickname=''){
 if(loading||starting)return;
 return start(bank,L,true,R.READY_ALGORITHM,nickname).catch(e=>{launchStatus('Не удалось начать игру: '+e.message,true);notice(e.message)});
}
function part(){return assignment?.parts[assignment.partIndex]}function dFor(bug){return part()?.docs.find(d=>d.bugId===bug)}
function sync(){if(assignment)wa.setDocs(part().closedEarly?part().docs.filter(d=>d.fixed):part().docs);hud()}
function setText(n,v){if(n.textContent!==v)n.textContent=v}
const searchClock=new Nav.SearchClock();let searchLast=performance.now();
function resetSearch(){searchClock.reset(R.districtAt(wa.player.x).id);searchLast=performance.now();wa.setHint(null);$('searchHint').hidden=true}
function searchTick(){
 const now=performance.now(),dt=(now-searchLast)/1000;searchLast=now;
 if(!assignment){wa.setHint(null);$('searchHint').hidden=true;return}
 const district=R.districtAt(wa.player.x).id,eligible=wa.mode==='world'&&!document.hidden&&wa.prop.state!=='autonomy'&&!wa.repair,
 found=eligible?wa.nearest().find(t=>t.active)?.id:null,
 local=Nav.nearestRemaining(part().docs,district,wa.player,R,part().closedEarly).local;
 const id=searchClock.step({district,dt,eligible,found,local,enabled:Prefs.get('glow')});wa.setHint(eligible?id:null);
 $('searchHint').hidden=!(id&&eligible);if(id&&eligible)setText($('searchHint'),'Ориентир: '+Nav.hints[id]);
}
function focusWorld(){if(!$('titleScreen').hidden)return;$('world').focus({preventScroll:true})}
function applyPrefs(){
 const prefs=Prefs.snapshot();document.documentElement.style.setProperty('--ui-scale',prefs.scale/100);
 document.documentElement.dataset.reduced=String(prefs.reduced);wa.reduced=prefs.reduced;
 $('accessList').hidden=!prefs.accessList||wa.mode!=='world';if(!prefs.glow){wa.setHint(null);$('searchHint').hidden=true}
 Soundscape.update();
}
Prefs.subscribe(applyPrefs);
// Do not let large-text/mobile action rows cover story text.
const actionStack=document.querySelector('.context-actions'),stage=document.querySelector('.stage');
if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(()=>stage.style.setProperty('--controls-height',Math.ceil(actionStack.getBoundingClientRect().height)+'px'));observer.observe(actionStack)}


function hud(){
 if(loading)return;
 wa.setHomeOffset(assignment?.homeOffset);
 const pt=part();if(!pt)return;
 const district=R.districtAt(wa.player.x);setText($('district'),district.name);
 if(wa.mode==='world'&&district.id!==lastDistrict){
  if(lastDistrict){const guide=Nav.guides[district.id];say(guide.name,guide.hello)}
  lastDistrict=district.id;
 }
 setText($('partLabel'),(assignment.isDemo?'ДЕМО · ':'')+'Часть '+(assignment.partIndex+1)+' из '+assignment.parts.length+(pt.closedEarly?' · закрыта досрочно':''));
 const n=pt.docs.filter(d=>d.fixed).length;setText($('progressText'),'Исправлено '+n+' из '+pt.docs.length);const progressWidth=(n/pt.docs.length*100)+'%';if($('progressBar').style.width!==progressWidth)$('progressBar').style.width=progressWidth;
 setText($('saveStatus'),pending?'Ответ принят, не сохранён':memory?'Режим без сохранения':store.locked?'Прогресс локальный · revision '+assignment.revision:'Только чтение · другая вкладка');
 const target=wa.target(),playing=wa.mode==='world'&&$('titleScreen').hidden;
 const label=target?target.kind==='bug'?(target.id==='M01'&&target.active&&!wa.m01Ready()?'Медведь подходит к скамейке…':(target.active?'Осмотреть: ':'Осмотреть исправленное: ')+R.names[target.id]):'Поговорить: '+target.name:'Подойти к объекту';
 setText($('interact'),label);$('interact').disabled=!target||busy||!playing;
 $('cycleTarget').hidden=!playing||wa.nearest().length<2;$('guideHint').hidden=!playing;$('accessList').hidden=!playing||!Prefs.get('accessList');
 $('skip').hidden=!wa.repair;$('finalRequest').hidden=!playing||R.finalState(assignment)!=='finalPending';$('finalRequest').disabled=!!pending||busy||!(store.locked||memory);
 if(wa.prop.state==='autonomy')say('Енот',wa.prop.phase+' табуреточки…');else if(wa.prop.state==='ground'&&$('speech').textContent.includes('табуреточки…'))say('Енот','Теперь она стоит идеально. Кажется.');
}
function openPanel(title,type,children){
 sampleClock();if(!panel.open)returnFocus=document.activeElement;beforePanel=wa.mode;modalType=type;wa.setMode(type==='task'?'task':'menu');Soundscape.update();
 $('modalTitle').textContent=title;body.replaceChildren(...children.filter(x=>x!=null&&x!==false));if(!panel.open)panel.showModal();$('modalTitle').tabIndex=-1;$('modalTitle').focus({preventScroll:true});hud()
}
function closePanel(){
 if(busy)return;if(modalType==='finale'){if(finalPlaying?.failed){finalPlaying=null;modalType='menu'}else{commitFinale();return}}TheatreScenes.stopCue();sampleClock();const wasTask=modalType==='task',wasDialogue=modalType==='dialogue';
 if(wasTask){saveDraftNow();currentTask=null;wa.exitRepair()}else if(!$('titleScreen').hidden)wa.setMode('idle');else wa.setMode('world');
 modalType='';if(panel.open)panel.close();const f=returnFocus;returnFocus=null;
 if(wasTask||wasDialogue||!f?.isConnected||f.hidden||f.disabled)focusWorld();else f.focus({preventScroll:true});
 Soundscape.update();hud()
}
function dismissPanel(){const back=body.querySelector('[data-scene-back]');if(back)back.click();else closePanel()}
$('close').onclick=dismissPanel;panel.addEventListener('cancel',e=>{e.preventDefault();dismissPanel()});
function serialize(fn){const run=queue.then(fn);queue=run.catch(()=>{});return run}
// Accumulate visible gameplay time independently of position writes. Buckets are
// keyed by assignment and part, and removed only after a successful transaction.
let clockLast=performance.now(),clockKey=null,timeBuckets=new Map(),tickSaving=false;
function sampleClock(){
 const now=performance.now(),pt=part(),key=assignment&&pt&&!document.hidden&&((wa.mode==='world'&&wa.prop.state!=='autonomy')||(wa.mode==='task'&&currentTask))&&!pt.closedEarly&&(store.locked||memory)?assignment.assignmentId+'|'+pt.partId:null;
 if(key&&key===clockKey){const sec=Math.min(1,Math.max(0,(now-clockLast)/1000));const old=timeBuckets.get(key)||{assignmentId:assignment.assignmentId,partId:pt.partId,seconds:0};old.seconds+=sec;timeBuckets.set(key,old)}
 clockLast=now;clockKey=key;
}
function applyTime(next){const used=[];for(const [key,b] of timeBuckets){if(b.assignmentId!==next.assignmentId)continue;const pt=next.parts.find(p=>p.partId===b.partId);if(pt&&b.seconds>0){pt.activeSeconds+=b.seconds;used.push([key,b.seconds])}}return used}
function consumeTime(used){for(const [key,seconds] of used){const b=timeBuckets.get(key);if(!b)continue;b.seconds=Math.max(0,b.seconds-seconds);if(b.seconds<.001)timeBuckets.delete(key)}}
async function mutate(fn,op=null){const expectedId=assignment?.assignmentId;return serialize(async()=>{if(!assignment||assignment.assignmentId!==expectedId)throw Error('Назначение изменилось');let old=assignment,next={...structuredClone({...old,bank:undefined}),bank:old.bank};fn(next);const used=applyTime(next);next.revision=old.revision+1;assignment=await store.write(next,old.revision,false,op);consumeTime(used);wa.setDocs(part().closedEarly?part().docs.filter(d=>d.fixed):part().docs);hud();return assignment})}
async function flushClock(){sampleClock();if(!assignment||!store.locked&&!memory||!Array.from(timeBuckets.values()).some(b=>b.assignmentId===assignment.assignmentId&&b.seconds>.001))return;await mutate(()=>{})}
const partLabels={'not-started':'Не начата','in-progress':'В процессе','completed':'Завершена','closed':'Закрыта досрочно'};
function playable(a){return a.parts.every(pt=>pt.docs.every(d=>R.ORDER.includes(d.bugId)))}
async function updateRoleButtons(){
 const alt=$('resumeOther');$('resume').hidden=!assignment;
 if(assignment)$('resume').textContent=assignment.isDemo?'Продолжить демо':'Продолжить учебное назначение';
 try{const other=assignment&&await store.readRole(!assignment.isDemo);alt.hidden=!other;if(other){alt.textContent=other.isDemo?'Продолжить сохранённое демо':'Продолжить учебное назначение';alt.onclick=()=>openAssignment(other.assignmentId).catch(e=>alert(e.message))}}catch{alt.hidden=true}
}
async function openAssignment(id,force=false){
 if(loading||starting)return;
 if(pending||currentTask)throw Error('Сначала завершите ответ или сохраните резерв.');
 await flushClock();const a=await serialize(()=>store.select(id,force));
 if(!a||!await verifyProgress(a)||!playable(a))throw Error('Назначение не готово для этой версии.');
 assignment=a;timeBuckets.clear();clockKey=null;await updateRoleButtons();closePanel();launch()
}
async function installAssignment(a,expected){
 if(loading)throw new StorageFault('NOT_READY','Игра ещё загружается.');
 if(pending)throw Error('Сначала завершите сохранение ответа.');
 await flushClock();assignment=await serialize(()=>store.install(a,expected));timeBuckets.clear();clockKey=null;await updateRoleButtons();
}
async function start(bank,L,isDemo,algorithm=R.READY_ALGORITHM,nickname=''){
 if(loading)throw new StorageFault('NOT_READY','Дождитесь загрузки игры и хранилища.');
 if(starting)return;
 starting=true;setLaunchControls();launchStatus('Готовим назначение…');
 try{
  const a=R.createAssignment(bank,L,isDemo,algorithm);a.bankHash=await R.hash(bank);a.nickname=nickname.trim().slice(0,80);
  await installAssignment(a);closePanel();launch();launchStatus()
 }finally{starting=false;setLaunchControls();if(!$('titleScreen').hidden)idleLaunchStatus()}
}
async function showCatalog(){
 if(loading||starting||currentTask)return;
 const records=await store.list();
 const isolated=store.damaged.map(item=>div('card',
  el('strong',{},item.title),p(item.reason,'warning'),p('Запись: '+String(item.key).slice(0,100),'small muted'),
  p('Исходные данные сохранены. Эта запись не используется для игры или отчётов.','small muted'),
  btn('Скачать повреждённое сохранение',async()=>{try{
   download('raccoon-damaged-progress.json',await store.recoveryBackup(item.source,item.key))
  }catch(e){alert('Не удалось выгрузить резерв: '+e.message)} })));
 const cards=records.map(a=>{
  const fixed=a.parts.flatMap(p=>p.docs).filter(d=>d.fixed).length,total=a.parts.reduce((n,p)=>n+p.docs.length,0);
  return div('card',div('row',el('span',{class:'badge'},a.isDemo?'ДЕМО':'Учебное'),el('strong',{},a.nickname||a.title)),p(fixed+' из '+total+' · '+a.parts.length+' частей · '+(R.completed(a)?'Завершено':'Сохранено'),'muted small'),
  div('row',btn('Продолжить',()=>openAssignment(a.assignmentId).catch(e=>alert(e.message)),'primary'),btn('Переименовать',async()=>{const name=prompt('Псевдоним или название (необязательно)',a.nickname||'');if(name!==null){try{await store.rename(a.assignmentId,name.trim().slice(0,80));if(assignment?.assignmentId===a.assignmentId)assignment.nickname=name.trim().slice(0,80);showCatalog()}catch(e){alert(e.message)}}}),btn('Отчёт',async()=>{try{if(assignment?.assignmentId===a.assignmentId)await flushClock();const saved=await store.read(a.assignmentId);showImportedReport(reportObject(saved),()=>showCatalog().catch(e=>alert(e.message)))}catch(e){alert(e.message)}}),btn('JSON отчёта',async()=>{try{if(assignment?.assignmentId===a.assignmentId)await flushClock();const saved=await store.read(a.assignmentId);download('raccoon-report.json',reportObject(saved))}catch(e){alert(e.message)}}),btn('Копия для ученика',async()=>{try{const saved=await store.read(a.assignmentId);const copy=R.createAssignment(saved.bank,saved.L,saved.isDemo,saved.algorithm);copy.bankHash=saved.bankHash;copy.snapshotKey=saved.snapshotKey;download('raccoon-scenario.json',packageObject(copy))}catch(e){alert(e.message)}}),btn('Резерв',async()=>{const saved=await store.read(a.assignmentId);download('raccoon-progress.json',backupObject(saved,a.assignmentId===assignment?.assignmentId?pending:null))}),btn('Удалить',async()=>{if(!confirm('Удалить только это назначение и его прогресс? Общие ресурсы остальных будут сохранены.'))return;if(pending){alert('Сначала сохраните принятый ответ.');return}try{await flushClock();await serialize(()=>store.remove(a.assignmentId));if(assignment?.assignmentId===a.assignmentId){assignment=null;wa.setDocs([]);toHome();$('resume').hidden=true;$('resumeOther').hidden=true}showCatalog()}catch(e){alert(e.message)}})),
  el('details',{},el('summary',{},'Части назначения'),...a.parts.map((pt,i)=>p('Часть '+(i+1)+' · '+partLabels[R.statusOf(pt)]+' · '+pt.docs.filter(d=>d.fixed).length+'/'+pt.docs.length,'small')))
  )
 });
 openPanel('Кабинет учителя · назначения','teacher',[p('Независимые учебные и демонстрационные записи в этом браузере.'),div('row',btn('Новое назначение',teacher,'primary'),btn('Галерея анимаций',()=>sceneGallery()),testLaunch,btn('Тестовый банк на 34 ремонта',()=>download('raccoon-34-test-bank.json',testBank))),...cards,records.length?null:p('Нет доступных сохранённых назначений.'),
  ...isolated.length?[el('h3',{},'Изолированные сохранения'),p('Повреждённые записи не удаляются. Файл резерва предназначен для диагностики и ручного восстановления.'),...isolated]:[]])
}
$('catalog').onclick=()=>showCatalog().catch(e=>alert(e.message));
function launch(){
 finalPlaying=null;finalIdleSince=0;finalAutoFailed=null;
 currentTask=null;pending=null;lastDistrict='';clockKey=null;wa.poseAtStart(part().position,part().stool);lastSavedPos={...wa.player};lastStoolState=wa.prop.state;
 wa.setDocs(part().closedEarly?part().docs.filter(d=>d.fixed):part().docs);$('titleScreen').hidden=true;wa.setMode('world');resetSearch();
 const district=R.districtAt(wa.player.x).id;lastDistrict=district;
 const first=dFor('P01');say('Медведь',first&&!first.fixed&&district==='P'&&!part().closedEarly?'Давай к пруду. Стрелки или WASD — идти, E — осмотреть. Потом Енот поставит табуреточку.':'Пойдём, посмотрим, кому ещё нужна помощь. '+Nav.orient(part().docs,district,wa.player,R,part().closedEarly));
 if(R.finalState(assignment)==='finalPending')say('Медведь','Все части завершены! Посмотрим, что получилось?');else if(assignment.finalShown)say('Медведь','Всё исправлено. Теперь можно просто гулять!');
 focusWorld();Soundscape.update();hud()
}
function toHome(){if(loading||starting)return;if(pending){notice('Сначала завершите сохранение ответа.');return}sampleClock();$('titleScreen').hidden=false;wa.setMode('idle');resetSearch();Soundscape.update();$('resume').hidden=!assignment;updateRoleButtons().then(idleLaunchStatus);flushClock().catch(e=>notice(e.message))}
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
$('demo').onclick=()=>startFromTitle(demoBank,12);
const testBank22={schemaVersion:1,title:'Проверка 22 ремонтов',settings:{count:22,shuffle:false,frequency:'normal'},tasks:Array.from({length:22},(_,i)=>mk('p1-'+(i+1),'number','Проверочный пример: $'+(i+1)+'+1$.',[String(i+2)]))};
const testBank29={schemaVersion:1,title:'Проверка 29 ремонтов',settings:{count:29,shuffle:false,frequency:'normal'},tasks:Array.from({length:29},(_,i)=>mk('p17-'+(i+1),'number','Проверочный пример: $'+(i+1)+'+1$.',[String(i+2)]))};
const testBank={schemaVersion:1,title:'Проверка 34 ремонтов',settings:{count:R.ACTIVE_LIMIT,shuffle:false,frequency:'normal'},tasks:Array.from({length:R.ACTIVE_LIMIT},(_,i)=>mk('p18-'+(i+1),'number','Проверочный пример: $'+(i+1)+'+1$.',[String(i+2)]))};
$('test36').onclick=()=>startFromTitle(testBank,R.ACTIVE_LIMIT,'Проверка 34 сцен');
$('resume').onclick=()=>{if(!loading&&!starting&&assignment)launch()};$('home').onclick=toHome;
function draftValue(){
 if(!currentTask)return '';const t=currentTask.task;if(t.type.endsWith('Choice'))return [...body.querySelectorAll('input:checked')].map(e=>e.value);return body.querySelector('#answer')?.value??'';
}
function saveDraftNow(){clearTimeout(draftTimer);if(!currentTask||!assignment||pending||!store.locked&&!memory)return;const {doc}=currentTask,v=draftValue(),partId=part().partId;
 if(JSON.stringify(v)===JSON.stringify(dFor(doc.bugId).draft))return;
 mutate(a=>{let d=a.parts.find(p=>p.partId===partId).docs.find(d=>d.taskId===doc.taskId);if(!d.fixed)d.draft=v}).catch(e=>notice(e.message));
}
function diagnostics(id,fixed=false){
 if(R.isRetired(id))return div('diagnostic',p('Эта сцена удалена из города.'),p(fixed?'Ответ и результат сохранены в старом назначении.':'Реши оставшееся учебное задание. Возвращаться к месту удалённого объекта не нужно.','small'));
 const desc=fixed?Nav.finished[id]:R.descriptions[id],node=div('diagnostic',desc,el('small',{},fixed?'Состояние после ремонта.':'Наблюдай за объектом. Описание помогает заметить сбой без звука, цвета и движения.'));
 if(id==='S07'||R.sceneNames[id])P1Scenes.preview(id,node,false,fixed);else specialDiagnostic(id,node,fixed);
 return node
}
function specialDiagnostic(id,node,fixed=false){
 const view=el('canvas',{class:'scene-preview',role:'img','aria-label':fixed?Nav.finished[id]:R.descriptions[id]});view.width=600;view.height=210;node.append(view);
 const g=view.getContext('2d');g.fillStyle='#efe1c9';g.fillRect(0,0,600,210);
 const mark=(txt,x,y)=>{g.fillStyle='#3a2e26';g.font='600 17px system-ui';g.textAlign='center';g.fillText(txt,x,y)};
 const arrow=(x,y,X,Y)=>{g.strokeStyle='#58432b';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();const a=Math.atan2(Y-y,X-x);g.beginPath();g.moveTo(X,Y);g.lineTo(X-11*Math.cos(a-.5),Y-11*Math.sin(a-.5));g.lineTo(X-11*Math.cos(a+.5),Y-11*Math.sin(a+.5));g.closePath();g.fillStyle='#58432b';g.fill()};
 const img=(name,x,y,w,h,flip=false)=>{const im=images[name];if(!im)return;const k=Math.min(w/im.width,h/im.height),ww=im.width*k,hh=im.height*k;g.save();g.translate(x,y);if(flip)g.scale(1,-1);g.drawImage(im,-ww/2,-hh/2,ww,hh);g.restore()};
 const lineAt=(x,y,X,Y)=>{g.strokeStyle='#7d684d';g.lineWidth=2;g.setLineDash([6,5]);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();g.setLineDash([])};
 if(id==='P01'){g.save();g.translate(300,105);g.scale(1.52,1.52);g.translate(-490,-249);g.drawImage(scene,0,0);drawPond(g,{bad:!fixed,fix:fixed?1:0,less:true,swapped:false});g.restore()}
 if(id==='P07'){
  const normal=RabbitEars.cycle(0,false,true),delayed=RabbitEars.cycle(2.80,true);
  drawRabbitPose(g,normal,185,173,.228);drawRabbitPose(g,fixed?normal:delayed,415,173,.228);
  lineAt(100,175,500,175);mark('Нормальная поза',185,199);mark(fixed?'Уши успокоились':'Уши ещё движутся',415,199);
  if(!fixed){arrow(424,41,451,56);mark('Заяц уже стоит',415,23)}
 }
 if(id==='A01'){g.fillStyle='#987754';g.fillRect(100,164,400,5);for(let i=0;i<3;i++){let x=160+i*120,y=115-i*15;g.save();g.translate(x,y);g.rotate(-.4);PaintedArt.center(g,'leaf',0,0,37,30);g.restore();arrow(x,y+(fixed?14:-14),x,y+(fixed?43:-43))}mark(fixed?'Падают вниз':'Летят вверх',300,25)}
 if(id==='A07'){g.drawImage(images['garden-stream'],240,48,120,101);g.drawImage(images['garden-bridge'],105,88,390,57);img('fox',fixed?445:150,77,92,100);arrow(163,153,435,153);if(fixed){arrow(435,175,163,175);mark('Обычный путь в обе стороны',300,24)}else{g.strokeStyle='#58432b';g.lineWidth=3;g.setLineDash([6,5]);g.beginPath();g.moveTo(435,153);g.quadraticCurveTo(468,176,435,177);g.lineTo(163,177);g.quadraticCurveTo(130,177,163,153);g.stroke();g.setLineDash([]);arrow(194,177,163,177);mark('Возврат на исходный берег',300,24)}mark('Начало',145,201);mark('Другой берег',445,201)}
 if(id==='M01'){
  const pose=fixed?BearSeat.repair(1.4):BearSeat.hover(BearSeat.ENTRY,true);
  g.save();g.translate(235,108);g.scale(1.05,1.05);g.translate(-1490,-311);drawM01Bench(g,pose);drawM01Bear(g,pose,1,true,!fixed);g.restore();
  mark(fixed?'Опора на сиденье':'Зазор над сиденьем',453,87);
  mark(fixed?'Скамейка держит вес':'Медведь не может сесть',453,111)
 }
}
function zoomImage(im){
 const trigger=el('button',{type:'button',class:'zoom-trigger','aria-label':'Увеличить изображение: '+(im.alt||'иллюстрация к заданию')},el('img',{src:im.dataUrl,alt:im.alt}),el('span',{},'Увеличить изображение'));
 trigger.addEventListener('click',()=>{const image=el('img',{src:im.dataUrl,alt:im.alt,class:'zoomed'}),d=el('dialog',{class:'image-zoom','aria-label':'Увеличенное изображение'}),close=()=>{d.close();d.remove();trigger.focus({preventScroll:true})};d.append(btn('Закрыть изображение',close),image);document.body.append(d);d.showModal();d.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();close()});d.querySelector('button').focus()});
 return trigger;
}
function displayTask(id){
 const doc=dFor(id);if(!doc)return;if(part().closedEarly&&!doc.fixed){notice('Часть досрочно закрыта учителем.');return}if(doc.fixed){openPanel(R.names[id],'view',[el('span',{class:'badge'},'Исправлено'),p('Всё работает как надо.'),btn('Посмотреть в альбоме',showAlbum)]);return}
 if(busy||pending){notice('Ожидается сохранение предыдущего ответа.');return}
 if(!store.locked&&!memory){notice('Другая вкладка уже редактирует эту сессию.');return}
 if(id==='M01'&&!wa.m01Ready()){notice('Подожди: Медведь подходит к скамейке и пытается сесть.');return}
 if(R.isRetired(id)){wa.setMode('task')}else if(!wa.enterRepair(id))return;resetSearch();const t=assignment.bank.tasks.find(x=>x.id===doc.taskId);currentTask={doc,task:t,started:performance.now()};
 let nodes=[div('row',el('span',{class:'badge'},id),el('span',{class:'muted small'},R.isRetired(id)?'Архивное задание':'Ремонт объекта')),diagnostics(id)];
 if(id==='P01'&&!doc.attempts.length)nodes.push(p('Енот поставил табуреточку. Реши задание и нажми «Проверить и исправить». Escape или «Вернуться к прогулке» сохранит черновик.'))
 if(id==='P07')nodes.push(p('Заяц: «Я уже приземлился, а уши ещё прыгают!»'));
 if(id==='A07')nodes.push(p('Лис: «Я снова на этой стороне моста. Что за чудеса?»'));
 if(id==='D07')nodes.push(p('Тигрица: «Узор должен украшать игрушку, а не мой фартук!»'));
 if(id==='M01')nodes.push(p('Медведь: «Кажется, скамейка меня не замечает».'));
 nodes.push(div('card',mathText(t.prompt),...t.images.map(zoomImage)));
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
 pending=null;busy=false;wa.setDocs(part().closedEarly?part().docs.filter(d=>d.fixed):part().docs);hud();
 if(res.status==='wrong'){if(currentTask&&f?.isConnected){f.textContent=R.isRetired(op.bugId)?'Пока не получилось — попробуй ещё раз.':'Пока не получилось. Мир не изменился — попробуй ещё раз.';f.className='feedback wrong';$('submit')&&($('submit').disabled=false)}else{closePanel();notice('Неверная попытка сохранена. Можно продолжить.')}return}
 const animate=currentTask&&part().partId===op.partId;currentTask=null;if(panel.open)panel.close();modalType='';returnFocus=null;wa.exitRepair();if(animate&&!R.isRetired(op.bugId))wa.transition(idFrom(op));resetSearch();focusWorld();
 const id=idFrom(op),guide=Nav.guides[R.districtForBug(id).id];say(id==='M01'?'Медведь':guide.name,R.isRetired(id)?'Задание из старой версии выполнено. Результат сохранён.':id==='M01'?'Вот теперь скамейка меня держит! Спасибо.':Nav.finished[id]+' '+guide.thanks);Soundscape.update();if(part().docs.every(d=>d.fixed)){notice(R.completed(assignment)?'Все части завершены!':'Часть завершена!');const aid=assignment.assignmentId,pid=part().partId;setTimeout(()=>{if(wa.mode==='world'&&assignment?.assignmentId===aid&&part()?.partId===pid){if(R.completed(assignment)){say('Медведь','Все части завершены! Остался последний штрих.');notice('Все части завершены!')}else{say('Медведь','Эта часть готова! Можно отдохнуть или выбрать следующую.');notice('Часть завершена. Следующая часть — на карте.')}}},2800)}hud();
 }catch(e){busy=false;op.tries++;const code=storageCode(e);
  if(code==='REVISION'){try{const latest=await store.read();if(latest?.assignmentId===op.assignmentId&&await verifyProgress(latest)&&R.verifyPending(latest,op)){assignment=latest;sync()}}catch{}}
  f=f?.isConnected?f:body.appendChild(p('','pending-feedback'));
  f.textContent='Ответ принят, не сохранён. '+e.message;f.className='feedback wrong';f.append(div('row',btn('Повторить запись',()=>flushPending(f)),btn('Резервная копия',exportBackup)));
  if(op.tries>=3&&['QUOTA','TEMPORARY'].includes(code)&&store.locked&&navigator.locks&&!store.invalidated)f.append(btn('Продолжить без сохранения',()=>{if(confirm('Данные после этого могут быть потеряны. Скачайте резервную копию. Продолжить в памяти?')){memory=true;store.memory=true;store.mem=assignment;flushPending(f)}}));hud()
 }
}
function offerRecovered(){const f=p('','pending-feedback');openPanel('Восстановление ответа','menu',[p('В резервной копии есть принятый, но ещё не подтверждённый ответ. Проверьте и продолжите запись.'),p('Объект: '+R.names[pending.bugId]),p('Ответ: '+(Array.isArray(pending.value)?pending.value.join('; '):pending.value)),f,btn('Продолжить сохранение ответа',()=>flushPending(f),'primary'),btn('Резервная копия',exportBackup)])}
function idFrom(op){return op.bugId}
function askGuide(district=null){
 const current=R.districtAt(wa.player.x).id,guide=district?Nav.guides[district]:null,who=guide||{name:'Медведь',portrait:'bear',hello:'Я рядом! Давай поищем, кому нужна помощь.'};
 const reply=Nav.orient(part().docs,district||current,wa.player,R,part().closedEarly),node=div('dialogue-card',el('img',{src:images[who.portrait]?.src,alt:who.name}),div('dialogue-content',el('strong',{},who.name),p(who.hello),p(reply)));
 openPanel('Разговор с '+(guide?({P:'Зайцем',A:'Лисом',S:'Баюном',T:'Жирафом',D:'Тигрицей'}[district]):'Медведем'),'dialogue',[node,!guide&&R.finalState(assignment)==='finalPending'?btn('Посмотреть финал',()=>{closePanel();startFinale(true)},'primary',!(store.locked||memory)):null,btn('Продолжить прогулку',()=>{closePanel();focusWorld()},'primary')])
}
function interact(){
 const t=wa.target();if(!t||busy){notice('Подойди ближе к объекту или провожатому.');return}
 if(t.kind==='guide')askGuide(t.district);else if(t.kind==='bear')askGuide();else displayTask(t.id)
}
$('interact').onclick=interact;$('skip').onclick=()=>{wa.clearRepair();focusWorld()};
$('guideHint').onclick=()=>{if(!assignment||wa.mode!=='world')return;const guide=wa.nearest().find(t=>t.kind==='guide');askGuide(guide?.district||null)};
$('cycleTarget').onclick=()=>{wa.cycle();hud()};
window.addEventListener('keydown',e=>{
 if(wa.mode!=='world'||panel.open||!$('titleScreen').hidden)return;
 const node=e.target,control=node?.closest?.('button,a,input,select,textarea,summary,[contenteditable]');
 if(control)return;
 let k=e.key.length===1?e.key.toLowerCase():e.key;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d','Shift'].includes(k)){e.preventDefault();wa.keys.add(k)}
 if(k==='e'||k==='Enter'){e.preventDefault();if(!e.repeat)interact()}
 if(k==='Tab'&&!e.shiftKey&&document.activeElement===$('world')&&wa.cycle(false)){e.preventDefault();hud()}
});
window.addEventListener('keyup',e=>wa.keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
let joyPointer=null,joyRun=false,joyVector={x:0,y:0};
const stick=$('joystick');
function updateJoy(e){
 const r=stick.getBoundingClientRect(),radius=Math.max(1,r.width*.37),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,d=Math.hypot(dx,dy),q=Math.min(1,d/radius),x=d?dx/d*q:0,y=d?dy/d*q:0;
 stick.style.setProperty('--jx',x*radius+'px');stick.style.setProperty('--jy',y*radius+'px');
 joyVector=q<.15?{x:0,y:0}:{x,y};wa.setTouch(joyVector.x,joyVector.y,joyRun||q>=.9);
}
function stopJoy(){joyPointer=null;joyVector={x:0,y:0};stick.style.setProperty('--jx','0px');stick.style.setProperty('--jy','0px');wa.setTouch(0,0,false)}
stick.addEventListener('pointerdown',e=>{if(wa.mode!=='world'||joyPointer!==null)return;e.preventDefault();joyPointer=e.pointerId;stick.setPointerCapture(e.pointerId);focusWorld();updateJoy(e)});
stick.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)updateJoy(e)});
for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,e=>{if(e.pointerId===joyPointer)stopJoy()});
$('touchRun').onclick=()=>{joyRun=!joyRun;$('touchRun').setAttribute('aria-pressed',String(joyRun));wa.setTouch(joyVector.x,joyVector.y,joyRun);focusWorld()};
window.addEventListener('blur',()=>{wa.keys.clear();stopJoy()});
document.addEventListener('visibilitychange',()=>{searchLast=performance.now();stopJoy();Soundscape.update()});
function showObjects(){
 if(!assignment){notice('Сначала начните игру');return}
 const docs=part().docs,archive=docs.filter(d=>R.isRetired(d.bugId)),open=Nav.remaining(docs,part().closedEarly).filter(d=>!R.isRetired(d.bugId)),fixed=docs.filter(d=>d.fixed&&!R.isRetired(d.bugId));
 const areas=R.districts.map(d=>{
  const count=open.filter(o=>o.bugId!=='M01'&&R.districtForBug(o.bugId)?.id===d.id).length;
  return div('card object-row',div('',el('strong',{},d.name),p(count?'Осталось исправить: '+count:'Свободная прогулка')),btn('Идти',()=>{closePanel();if(!wa.navigateDistrict(d.id))notice('Подойди к свободной дорожке и попробуй снова.');focusWorld()},'',false,{'aria-label':'Идти: '+d.name}),btn('К провожатому',()=>{closePanel();if(!wa.navigateGuide(d.id))notice('Подойди к дорожке.');focusWorld()},'',false,{'aria-label':'К провожатому: '+Nav.guides[d.id].name}));
 });
 function row(d){return div('card object-row',div('',el('strong',{},R.names[d.bugId]),p((R.districtForBug(d.bugId)?.name||'Город')+' · '+(d.fixed?'исправлен':'нужна помощь'))),btn('Подойти',()=>{closePanel();if(!wa.navigate(d.bugId)&&confirm('Маршрут недоступен. Перейти к безопасному якорю?'))wa.snapFor(d.bugId);focusWorld()}),btn('Перейти',()=>{if(confirm('Перейти к безопасному якорю без ходьбы?')){closePanel();wa.snapFor(d.bugId);focusWorld();hud()}}))}
 const archiveNodes=archive.length?[el('h3',{},'Архивные задания'),p('В новых назначениях этих сцен нет. В старом сохранении учебные задания и результаты сохранены.','small muted'),...archive.map(d=>div('card object-row',div('',el('strong',{},R.names[d.bugId]),p(d.fixed?'Выполнено · результат сохранён':part().closedEarly?'Часть закрыта':'Осталось решить задание')),d.fixed?btn('В альбом',showAlbum):btn('Решить задание',()=>displayTask(d.bugId),'primary',part().closedEarly)))]:[];
 const own=open.filter(d=>d.bugId!=='M01'),bearDoc=open.find(d=>d.bugId==='M01'),blocks=R.districts.flatMap(area=>{const group=own.filter(d=>R.districtForBug(d.bugId)?.id===area.id);return group.length?[el('h4',{},area.name),...group.map(row)]:[]});
 openPanel('Карта и объекты','menu',[p('Пять районов соединены свободными дорожками. Можно гулять даже там, где нет заданий.'),el('h3',{},'Районы'),...areas,el('h3',{},'Оставшиеся неисправности'),...blocks,...(bearDoc?[el('h3',{},'Отдельное поручение Медведя'),row(bearDoc)]:[]),open.length?null:p('В этой части больше нет открытых ремонтов в городе.'),...archiveNodes,fixed.length?el('details',{},el('summary',{},'Исправленные объекты ('+fixed.length+')'),...fixed.map(row)):null,assignment.finalShown?btn('Домашняя площадка · +2 см',()=>{closePanel();if(!wa.navigateHome())notice('Подойди к дорожке.');focusWorld()}):null,el('h3',{},'Части назначения'),...assignment.parts.map((pt,i)=>btn('Часть '+(i+1)+' · '+pt.docs.filter(d=>d.fixed).length+'/'+pt.docs.length,async()=>{if(pending)return;try{await mutate(a=>a.partIndex=i);closePanel();launch()}catch(e){notice(e.message)}},i===assignment.partIndex?'primary':''))])
}
$('objects').onclick=showObjects;
// The committed state remains pending throughout playback. A reload or a
// failed transaction can therefore replay the same vignette safely.
function finaleSafe(){return assignment&&R.finalState(assignment)==='finalPending'&&!pending&&!busy&&!currentTask&&!panel.open&&wa.mode==='world'&&!document.hidden&&!wa.walking&&!wa.repair&&(store.locked||memory)}
function finaleTick(){
 if(!finaleSafe()||finalAutoFailed===assignment.assignmentId){finalIdleSince=0;return}
 const now=performance.now();if(!finalIdleSince)finalIdleSince=now;
 if(now-finalIdleSince>=2100)startFinale(false)
}
function startFinale(explicit=false){
 if(!assignment||R.finalState(assignment)!=='finalPending'||pending||busy||currentTask||!(store.locked||memory))return;
 if(wa.repair||wa.walking){notice('Остановись и дождись окончания ремонта (или пропусти его).');return}
 if(panel.open||wa.mode!=='world')return;
 if(!explicit&&!finaleSafe())return;
 const token={assignmentId:assignment.assignmentId,failed:false,committing:false};finalPlaying=token;
 const host=div('finale-stage'),speech=p('Медведь: Мы исправили всё! Все части завершены.','finale-speech'),status=p('','feedback');
 openPanel('Всё на своих местах','finale',[host,speech,status,btn(wa.reduced?'Завершить':'Пропустить финал',()=>commitFinale(),'primary',false,{id:'finalSkip'}),p('После финала прогулка останется доступной.','small muted')]);
 token.status=status;token.skip=$('finalSkip');
 Finale.play(host,speech,()=>{if(finalPlaying===token&&!token.failed&&!wa.reduced)commitFinale()})
}
async function commitFinale(){
 const token=finalPlaying;if(!token||token.committing||assignment?.assignmentId!==token.assignmentId||modalType!=='finale')return;
 token.committing=true;busy=true;token.skip.disabled=true;token.status.textContent='Сохраняем финал…';
 let attempted=null,used=[];
 try{
  await serialize(async()=>{
   if(assignment?.assignmentId!==token.assignmentId)throw Error('Назначение изменилось.');
   if(assignment.finalShown)return;
   const old=assignment,next={...structuredClone({...old,bank:undefined}),bank:old.bank};
   if(!R.finishFinale(next))throw Error('Финал ещё недоступен.');
   used=applyTime(next);next.revision=old.revision+1;attempted=next;
   assignment=await store.write(next,old.revision);consumeTime(used);used=[];hud()
  });
  finalPlaying=null;finalIdleSince=0;busy=false;modalType='menu';closePanel();
  say('Енот','Теперь всё оптимально. Можно просто гулять!');notice('Все части завершены. Финал сохранён в альбоме.');hud();
 }catch(e){
  // If a write did in fact commit before an error was delivered, recover
  // the existing transaction rather than applying a second offset.
  try{const saved=await store.read(token.assignmentId);if(saved?.finalShown&&await verifyProgress(saved)){if(attempted&&saved.revision===attempted.revision&&saved.parts.every((pt,i)=>pt.activeSeconds===attempted.parts[i].activeSeconds))consumeTime(used);assignment=saved;finalPlaying=null;busy=false;modalType='menu';closePanel();say('Енот','Теперь всё оптимально.');hud();return}}catch{}
  token.failed=true;token.committing=false;busy=false;finalAutoFailed=token.assignmentId;
  token.status.textContent='Финал не сохранён. Можно повторить запись или закрыть и посмотреть снова у Медведя. '+e.message;token.status.className='feedback wrong';token.skip.disabled=false;token.skip.textContent='Повторить запись финала';hud()
 }
}
$('finalRequest').onclick=()=>startFinale(true);
function replayFinale(){const host=div('finale-stage'),speech=p('','finale-speech');openPanel('Всё на своих местах · повтор','album',[host,speech,p('Запись финала не меняется. Табуреточка остаётся на прежнем месте.'),btn('Назад',showAlbum)]);if(assignment.finalRecipe?.controllerVersion===1)Finale.play(host,speech);else speech.textContent='Енот: Теперь всё оптимально. Отметка +2 см.'}
function showAlbum(){
 if(!assignment)return;const nodes=assignment.parts.flatMap((pt,i)=>[el('h3',{},'Часть '+(i+1)+' · '+partLabels[R.statusOf(pt)]),...pt.docs.filter(d=>d.fixed).map(d=>{
 const r=d.recipe,params=r.params||R.repairParams(d.bugId),supported=r.controllerVersion===1;
 return div('card',el('span',{class:'badge'},'Часть '+(i+1)+' · '+d.bugId),el('strong',{},R.names[d.bugId]),p('Исправлено. Рецепт ремонта сохранён.'),
 el('details',{},el('summary',{},'Рецепт · версия '+r.controllerVersion),p('Вариант: '+r.variant),p('Район: '+params.districtId+' · якорь: '+params.anchorId),params.target?p('Цель: '+params.target.x+', '+params.target.y):null,params.benchId?p('Скамейка: '+params.benchId):null,p('Снимок банка: '+r.bankHash,'small muted')),
 btn(R.isRetired(d.bugId)?'Посмотреть запись':'Посмотреть статичную диагностику',()=>openPanel(R.names[d.bugId],'album',[diagnostics(d.bugId,true),R.isRetired(d.bugId)?null:p('После ремонта объект работает нормально. Просмотр не меняет прогресс.'),btn('Назад',showAlbum)])),
 R.isRetired(d.bugId)?p('Архив: сцена удалена из мира, повтор недоступен.','small muted'):btn('Повторить ремонт',()=>{const preview=div('card');openPanel(R.names[d.bugId]+' · повтор','album',[preview,p('Повтор не меняет попытки и прогресс.'),btn('Назад',showAlbum)]);if(!supported)preview.append(p('Эта версия контроллера недоступна.'),diagnostics(d.bugId,true));else if(d.bugId==='S07'||R.sceneNames[d.bugId]){P1Scenes.preview(d.bugId,preview,true)}else Finale.repair(d.bugId,preview) }))}),pt.docs.some(d=>d.fixed)?null:p('В этой части ещё нет исправлений.','muted')]);
 if(assignment.finalShown)nodes.push(el('h3',{},'Большой финал'),div('card',el('strong',{},'Всё на своих местах'),p('Домашняя площадка: +2 см. Рецепт финала · версия '+assignment.finalRecipe.controllerVersion),el('details',{},el('summary',{},'Параметры финала'),p('Якорь: '+assignment.finalRecipe.anchorId+' · ось: '+assignment.finalRecipe.params.axis+' · 0 → 0,02 м')),btn('Повторить финал',replayFinale)));
 openPanel('Альбом ремонтов','album',nodes)
}
$('album').onclick=showAlbum;
function reportObject(a=assignment){return Reports.object(a)}
async function currentReport(){await flushClock();return reportObject()}
async function exportCurrentReport(){try{download('raccoon-report.json',await currentReport())}catch(e){alert('Не удалось сохранить время: '+e.message)}}
function backupObject(a,op=null){return {kind:'progress',schemaVersion:1,assignmentId:a.assignmentId,bankHash:a.bankHash,revision:a.revision,assignment:a,pending:op?structuredClone(op):null}}
function exportBackup(){if(assignment)download('raccoon-progress.json',backupObject(assignment,pending))}
function packageObject(a){return {kind:'assignment',schemaVersion:1,assignmentId:a.assignmentId,bankHash:a.bankHash,snapshotHash:a.snapshotKey,bank:a.bank,L:a.L,algorithm:a.algorithm,isDemo:a.isDemo,nickname:a.nickname||'',parts:a.parts.map(pt=>({partId:pt.partId,mapping:pt.docs.map(d=>({taskId:d.taskId,bugId:d.bugId}))}))}}
async function closePartEarly(){if(!assignment||assignment.isDemo||pending||R.statusOf(part())==='completed'||part().closedEarly)return;if(!confirm('Досрочно закрыть эту часть? Нерешённые задания не считаются исправленными, большой финал не запускается.'))return;await mutate(a=>{a.parts[a.partIndex].closedEarly=true});showSettings()}
async function takeover(){if(!assignment||pending||currentTask)return;if(!confirm('Перехватить право записи этого назначения? Предыдущая вкладка потеряет право записи; её неподтверждённый ответ нужно предварительно экспортировать.'))return;await openAssignment(assignment.assignmentId,true)}
function showHowTo(){
 openPanel('Как играть','help',[p('Гуляй по дорожкам стрелками или WASD. Shift — бег. На сенсорном экране отклоняй джойстик: чем дальше от центра, тем быстрее движение.'),p('Подойди к объекту. E или Enter — действие, Tab на игровой сцене — следующая цель; Shift+Tab выходит к кнопкам. На экране можно выбрать «Другая цель».'),p('В задании Енот ставит табуреточку. Ответ отправляется только кнопкой «Проверить и исправить». Escape сохраняет черновик и возвращает к прогулке.'),el('h3',{},'Пример: утка и отражение'),diagnostics('P01',false),diagnostics('P01',true),p('Это демонстрация без задания и без начисления прогресса. Ориентир провожатого не влияет на учебные подсказки.'),btn('Вернуться',closePanel,'primary')])
}
function showSettings(){
 const prefCheck=(k,label)=>el('label',{class:'answer-option'},el('input',{type:'checkbox',checked:Prefs.get(k),onchange:e=>Prefs.set(k,e.target.checked)}),label);
 const volume=(k,label)=>{const out=el('output',{},Prefs.get(k)+'%'),input=el('input',{type:'range',min:0,max:100,step:5,value:Prefs.get(k),'aria-label':label,oninput:e=>{Prefs.set(k,+e.target.value);out.textContent=Prefs.get(k)+'%'}});return div('stack',div('settings-row',el('label',{},label),out),input)};
 const scale=el('select',{'aria-label':'Масштаб интерфейса',onchange:e=>Prefs.set('scale',+e.target.value)},...[100,115,130].map(v=>el('option',{value:String(v),selected:Prefs.get('scale')===v},v+'%')));
 openPanel('Настройки','menu',[div('setting-section',el('h3',{},'Звук'),prefCheck('music','Фоновая музыка'),volume('musicVolume','Громкость музыки'),prefCheck('effects','Звуки окружения и оркестра'),volume('effectsVolume','Громкость эффектов')),div('setting-section',el('h3',{},'Доступность'),prefCheck('reduced','Уменьшить движение'),prefCheck('glow','Ориентир и контур после 45 секунд поиска'),prefCheck('accessList','Кнопка доступного списка целей'),div('settings-row',el('label',{},'Масштаб интерфейса'),scale)),btn('Как играть',showHowTo),p('Прогресс хранится только в этом браузере. Для переноса выгрузите резервную копию.'),btn('Кабинет учителя',()=>showCatalog().catch(e=>alert(e.message))),btn('Загрузить банк учителя',teacher),btn('Экспорт банка',()=>assignment&&download('raccoon-bank.json',assignment.bank),'',!assignment),btn('Резервная копия прогресса',exportBackup,'',!assignment),pending?btn('Повторить запись принятого ответа',()=>flushPending(body.querySelector('.pending-feedback')||body.appendChild(p('','pending-feedback')))):null,btn('Сводный отчёт',async()=>{try{showImportedReport(await currentReport(),showSettings)}catch(e){alert(e.message)}},'',!assignment),btn('Отчёт учителю (JSON)',exportCurrentReport,'',!assignment),btn('Экспорт назначения',()=>download('raccoon-assignment.json',packageObject(assignment)),'',!assignment),assignment&&!assignment.isDemo?btn('Учитель: досрочно закрыть часть',()=>closePartEarly().catch(e=>alert(e.message)),'',!store.locked||part().closedEarly||R.statusOf(part())==='completed'||!!pending):null,assignment&&!store.locked&&!memory?btn('Перехватить право записи',()=>takeover().catch(e=>alert(e.message))):null,btn('Главное меню',()=>{closePanel();toHome()})])}
$('settings').onclick=showSettings;
async function decodeImages(preview){
 const seen=new Map();let totalPixels=0,totalRefs=0;
 for(const t of preview.bank.tasks){try{
  if(totalRefs+t.images.length>400)throw Error('Банк содержит больше 400 ссылок на изображения.');
  const newImages=new Map();let pixels=0;
  for(const im of t.images){if(seen.has(im.dataUrl)||newImages.has(im.dataUrl))continue;if(seen.size+newImages.size>=160)throw Error('Банк содержит больше 160 отдельных изображений.');
   const image=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('Изображение повреждено'));i.src=im.dataUrl});
   const n=image.naturalWidth*image.naturalHeight;if(!n||n>12000000)throw Error('Изображение больше 12 млн пикселей.');
   pixels+=n;if(totalPixels+pixels>60000000)throw Error('Банк превышает 60 млн декодируемых пикселей.');
   newImages.set(im.dataUrl,n)
  }
  for(const [k,n] of newImages)seen.set(k,n);totalPixels+=pixels;totalRefs+=t.images.length;
 }catch(e){preview.rejected.push({id:t.id,index:'—',reason:e.message});t._reject=true}}
 preview.bank.tasks=preview.bank.tasks.filter(t=>!t._reject);preview.bank.settings.count=preview.bank.tasks.length;return preview
}
async function parseImport(f){
 const ext=f.name.split('.').pop().toLowerCase(),parse=async()=>{const txt=(await f.text()).replace(/^\uFEFF/,'');const obj=ext==='csv'?csvBank(txt):ext==='tsv'?bankFromTable(txt,'\t'):JSON.parse(txt);return {obj,preview:['progress','assignment','report'].includes(obj.kind)?null:R.preview(obj)}};
 if(f.size<512*1024||typeof Worker==='undefined')return parse();
 try{
  return await new Promise((resolve,reject)=>{let url=typeof IMPORT_WORKER_SOURCE==='string'?URL.createObjectURL(new Blob([IMPORT_WORKER_SOURCE],{type:'text/javascript'})):'import-worker.js',w;try{w=new Worker(url)}catch(e){if(url.startsWith('blob:'))URL.revokeObjectURL(url);reject(e);return}const close=()=>{clearTimeout(timer);w.terminate();if(url.startsWith('blob:'))URL.revokeObjectURL(url)};const timer=setTimeout(()=>{close();reject(Error('Проверка файла превысила лимит времени.'))},60000);w.onmessage=e=>{close();if(e.data.error)reject(new Error(e.data.error));else resolve(e.data)};w.onerror=()=>{close();reject(new Error('Worker недоступен.'))};w.postMessage({file:f,ext})})
 }catch(e){if(e.message!=='Worker недоступен.')throw e;return parse()}
}
function teacher(){if(loading||starting||currentTask||pending)return;const file=el('input',{type:'file',accept:'.json,.csv,.tsv',id:'bankFile'}),feedback=p('','feedback');file.addEventListener('change',async()=>{const f=file.files[0];if(!f)return;feedback.textContent='Проверяем файл…';try{if(f.size>64*1024*1024)throw Error('Файл больше 64 МиБ.');if(!/\.json$/i.test(f.name)&&f.size>20*1024*1024)throw Error('Банк больше 20 МиБ.');const {obj:b,preview}=await parseImport(f);if(b.kind==='progress'){await importBackup(b);return}if(b.kind==='assignment'){await importPackage(b);return}if(b.kind==='report'){showImportedReport(b);return}if(f.size>20*1024*1024)throw Error('Банк больше 20 МиБ.');previewData=await decodeImages(preview||R.preview(b));showPreview(previewData)}catch(e){feedback.textContent='Импорт отменён: '+e.message}});openPanel('Банк учителя','teacher',[p('JSON v1, CSV или TSV из редактора «Овечки», пакет назначения, резерв или отчёт.'),el('label',{class:'field'},'Выбрать файл',file),feedback,btn('Галерея анимаций',()=>sceneGallery()),btn('Скачать пример банка',()=>download('raccoon-demo-bank.json',demoBank)),btn('Скачать банк для проверки 34 сцен',()=>download('raccoon-34-test-bank.json',testBank)),el('a',{href:'../sheep-deadline/',target:'_blank',rel:'noopener'},'Подготовить задания в редакторе «Овечки»'),p('Доступно 34 ремонта. Новые назначения не включают две удалённые сцены; старые раскладки и результаты сохранены.','warning'),btn('Кабинет учителя',()=>showCatalog().catch(e=>alert(e.message)))])}
$('teacher').onclick=teacher;
function reportCSV(report){const blob=new Blob([Reports.csv(report)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a',{href:url,download:'raccoon-report.csv'});a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function showImportedReport(b,back=teacher){
 const validID=x=>typeof x==='string'&&x.length>0&&x.length<=256,attempt=x=>x&&validID(x.attemptId)&&['correct','wrong'].includes(x.result)&&(typeof x.value==='string'||Array.isArray(x.value)&&x.value.every(v=>typeof v==='string'))&&Number.isFinite(x.time);
 if(b.schemaVersion!==1||!validID(b.assignmentId)||!/^([a-f0-9]{64})$/.test(b.bankHash)||typeof b.isDemo!=='boolean'||!Array.isArray(b.parts)||!b.parts.length||b.parts.length>100||b.parts.some(pt=>!validID(pt.partId)||!Number.isInteger(pt.total)||!Number.isInteger(pt.fixed)||pt.total<1||pt.total>36||pt.fixed<0||pt.fixed>pt.total||!Number.isFinite(pt.activeSeconds)||pt.activeSeconds<0||pt.status!==undefined&&!Object.hasOwn(partLabels,pt.status)||!Array.isArray(pt.results)||pt.results.length!==pt.total||pt.results.filter(r=>r?.fixed===true).length!==pt.fixed||pt.results.some(r=>!r||!validID(r.taskId)||!R.ORDER.includes(r.bugId)||typeof r.fixed!=='boolean'||!Array.isArray(r.attempts)||r.attempts.some(a=>!attempt(a))||!Array.isArray(r.hints)||r.hints.some(i=>!Number.isInteger(i)||i<0)||r.usedHints!==undefined&&(!Array.isArray(r.usedHints)||r.usedHints.length!==r.hints.length||r.usedHints.some(h=>!h||!Number.isInteger(h.index)||!r.hints.includes(h.index)||typeof h.text!=='string'))||r.fixed!==r.attempts.some(a=>a.result==='correct'))))throw Error('Некорректный отчёт.');
 const ss=Reports.summary(b.parts);
 openPanel('Отчёт учителю','report',[p((b.isDemo?'ДЕМО · ':'Учебное · ')+(b.nickname||b.assignmentId)),div('card',el('strong',{},'Всего исправлено: '+ss.fixed+' из '+ss.total),p('Завершено частей: '+ss.completed+' из '+ss.parts+' · досрочно закрыто: '+ss.closedEarly),p('Валидных попыток: '+ss.attempts+' · с первой попытки: '+ss.firstCorrect+' · учебных подсказок: '+ss.hints),p('Активное время: '+Math.round(ss.activeSeconds)+' с'),p(ss.completed===ss.parts?'Назначение завершено. '+(b.summary?.finalState==='finalShown'?'Большой финал сохранён.':''):'Назначение не завершено.')),div('row report-controls',btn('Скачать JSON',()=>download('raccoon-report.json',b)),btn('Скачать CSV',()=>reportCSV(b)),btn('Печать',()=>{body.querySelectorAll('details').forEach(d=>d.open=true);window.print()}),btn('Назад',back)),...b.parts.map((pt,i)=>div('card',el('strong',{},'Часть '+(i+1)+' · '+pt.fixed+'/'+pt.total),p(partLabels[pt.status]||'Сохранено'),p('Активное время: '+Math.round(pt.activeSeconds)+' с'),...pt.results.map(r=>el('details',{},el('summary',{},r.taskId+' · '+(r.fixed?'Исправлено':'Не исправлено')+' · попыток: '+r.attempts.length),p('Первая попытка: '+(r.attempts[0]?.result==='correct'?'верно':r.attempts.length?'неверно':'нет')),p('Подсказок: '+r.hints.length),...(Array.isArray(r.usedHints)?r.usedHints.filter(h=>h&&typeof h.text==='string').map(h=>p('Подсказка '+(h.index+1)+': '+h.text,'small')):[]),...r.attempts.map((a,j)=>p((j+1)+'. '+(Array.isArray(a.value)?a.value.join('; '):a.value)+' · '+(a.result==='correct'?'верно':'неверно'),'small'))))))])

}
function showPreview(pr){
 const l=el('input',{type:'number',id:'partSize',min:1,max:R.ACTIVE_LIMIT,value:12}),nickname=el('input',{id:'nickname',maxlength:80,placeholder:'Необязательно'}),splitInfo=p(''),accept=el('input',{type:'checkbox',checked:!pr.rejected.length,id:'acceptPartial'}),permission=()=>{if(pr.rejected.length&&!accept.checked)throw Error('Подтвердите частичный импорт.')};
 const editor=sceneEditor(pr.bank,l,()=>update());
 const go=btn('Запустить назначение',async()=>{try{permission();await start(editor.bank(),Number(l.value),false,R.SCENARIO,nickname.value)}catch(e){alert(e.message)}},'primary');
 const exportNorm=btn('Экспорт пакета со сценарием',async()=>{try{
  permission();const bank=editor.bank(),a=R.createAssignment(bank,Number(l.value),false,R.SCENARIO);
  a.nickname=nickname.value.trim().slice(0,80);a.bankHash=await R.hash(bank);a.snapshotKey=(await packSnapshot(bank)).key;
  download('raccoon-scenario.json',packageObject(a))
 }catch(e){alert(e.message)}});
 const update=()=>{
  go.disabled=exportNorm.disabled=true;
  const v=Number(l.value);
  if(!Number.isInteger(v)||v<1||v>R.ACTIVE_LIMIT){splitInfo.textContent='Размер от 1 до 34.';editor.node.hidden=true;return}
  const sizes=R.split(pr.bank.tasks.length,v);
  splitInfo.textContent='Части: '+(sizes.join(' + ')||'нет')+(Math.max(...sizes)>15?' · Рекомендуется не более 15 задач в части.':'');
  editor.node.hidden=!sizes.length;
  if(sizes.length){editor.resize(sizes);go.disabled=exportNorm.disabled=!editor.ready()}
 };
 l.addEventListener('input',update);update();openPanel('Предпросмотр импорта','teacher',[p(pr.bank.title),div('row',el('span',{class:'badge'},'Принято '+pr.bank.tasks.length),el('span',{class:'warning'},'Отклонено '+pr.rejected.length)),...pr.rejected.map(r=>p(r.index+' · '+r.reason,'warning')),...pr.warnings.map(x=>p(x,'warning')),el('details',{},el('summary',{},'Все принятые задания'),...pr.bank.tasks.map(t=>p(t.id+' · '+TYPES[t.type]+' · '+t.prompt.slice(0,200),'small'))),el('label',{class:'field'},'Псевдоним / название',nickname),el('label',{class:'field'},'Максимум задач в части (1–34)',l),splitInfo,editor.node,pr.rejected.length?el('label',{class:'answer-option'},accept,'Подтверждаю частичный импорт'):null,go,exportNorm,btn('Назад',teacher)])
}
async function replaceAssignment(a,recovered=null){
 if(!await verifyProgress(a))throw Error('Некорректный снимок прогресса');
 const imageCheck=await decodeImages(R.preview(a.bank));if(imageCheck.rejected.length)throw Error('Снимок содержит недопустимое изображение');
 if(!playable(a))throw Error('В пакете есть цели ещё не построенных районов. Сохраните пакет до завершения P1.');
 let old=null;
 try{old=await store.read(a.assignmentId,true)}catch(e){
  if(storageCode(e)!=='CORRUPT')throw e;
  if(!confirm('Сохранение с таким ID повреждено. Восстановить резерв как отдельное назначение, сохранив повреждённую запись без изменений?'))return false;
  a=structuredClone(a);a.assignmentId=crypto.randomUUID();
  for(const pt of a.parts)for(const d of pt.docs)if(d.recipe)d.recipe.assignmentId=a.assignmentId;
  if(a.finalRecipe)a.finalRecipe.assignmentId=a.assignmentId;
  if(recovered){recovered={...recovered,assignmentId:a.assignmentId};if(!R.verifyPending(a,recovered))throw Error('Неверный восстановленный ответ.')}
  if(!await verifyProgress(a))throw Error('Не удалось создать независимую копию резерва.');
 }
 if(old&&(old.bankHash!==a.bankHash||old.algorithm!==a.algorithm||old.L!==a.L||JSON.stringify(old.parts.map(pt=>pt.partId))!==JSON.stringify(a.parts.map(pt=>pt.partId))))throw Error('ID уже связан с другим неизменяемым назначением.');
 if(old&&old.revision>a.revision)throw Error('В браузере уже есть более новая revision.');
 if(old&&!confirm('Восстановить резерв поверх этого же назначения? Другие назначения не изменятся.'))return false;
 await installAssignment(a,old?.revision);closePanel();launch();if(recovered){pending=recovered;offerRecovered();hud()}return true;
}
async function verifyProgress(a){try{return R.verifySnapshot(a)&&typeof a.bankHash==='string'&&await R.hash(a.bank)===a.bankHash&&(!a.snapshotKey||(await packSnapshot(a.bank)).key===a.snapshotKey)}catch{return false}}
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
 if(!playable(a))throw Error('Нормативное назначение содержит ещё недоступные цели.');
 let existing=null,corrupt=false;
 try{existing=await store.read(a.assignmentId,true)}catch(e){if(storageCode(e)!=='CORRUPT')throw e;corrupt=true}
 if(existing||corrupt){if(!confirm(corrupt?'Сохранение с этим ID повреждено. Создать отдельное назначение без прогресса, оставив исходную запись?':'Назначение с этим ID уже существует. Создать независимую копию без прогресса?'))return;a.assignmentId=crypto.randomUUID();for(const pt of a.parts)pt.partId=crypto.randomUUID()}
 if(b.snapshotHash!==undefined&&(await packSnapshot(a.bank)).key!==b.snapshotHash)throw Error('Не совпадает хэш снимка.');
 a.nickname=typeof b.nickname==='string'?b.nickname.slice(0,80):'';await replaceAssignment(a);
}
setInterval(sampleClock,200);
setInterval(async()=>{
 if(loading||!assignment||pending||busy||tickSaving||!store.locked&&!memory)return;
 const pt=part(),p={x:wa.player.x,y:wa.player.y},world=wa.mode==='world'&&!document.hidden&&R.free(p.x,p.y)&&wa.prop.state!=='autonomy';
 const stool={state:wa.prop.state==='ground'?'ground':'carried',x:wa.prop.x,y:wa.prop.y};
 const changed=world&&(!lastSavedPos||R.dist(lastSavedPos,p)>5||lastStoolState!==wa.prop.state);
 const timed=Array.from(timeBuckets.values()).some(b=>b.assignmentId===assignment.assignmentId&&b.seconds>=.85);
 if(!changed&&!timed)return;
 tickSaving=true;
 try{await mutate(a=>{if(changed){const target=a.parts.find(x=>x.partId===pt.partId);if(target){target.position=p;target.stool=stool}}});if(changed&&part().partId===pt.partId){lastSavedPos=p;lastStoolState=stool.state}}catch(e){notice(e.message)}finally{tickSaving=false}
},1000);
setInterval(()=>{if(!loading){hud();searchTick();Soundscape.update();finaleTick()}},200);
document.addEventListener('visibilitychange',()=>{clockKey=null;clockLast=performance.now();if(document.hidden){if(currentTask)saveDraftNow();if(!pending&&!busy)flushClock().catch(e=>notice(e.message))}});
async function init(){
 setLaunchControls();launchStatus('Загружаем игру и проверяем сохранения…');
 try{
  applyPrefs();await wa.load();launchStatus('Открываем хранилище прогресса…');
  let restored=null;
  try{
   restored=await store.open();
   $('saveStatus').textContent=store.locked?'Хранилище готово':'Другая вкладка · чтение';
  }catch(e){
   $('saveStatus').textContent='Хранилище недоступно';
   if(!store.db&&storageCode(e)==='UNAVAILABLE'&&confirm('Хранилище недоступно. Запустить режим без сохранения?')){store.memory=true;memory=true;store.mem=null;$('saveStatus').textContent='Режим без сохранения: вы можете выгрузить резерв вручную.'}else throw e
  }
  assignment=restored;
  if(assignment){$('resume').hidden=false;await updateRoleButtons()}
  loading=false;setLaunchControls();idleLaunchStatus();
 }catch(e){
  loading=true;assignment=null;setLaunchControls();$('resume').hidden=true;$('resumeOther').hidden=true;
  const message='Ошибка запуска: '+e.message;
  $('saveStatus').textContent=message;
  launchStatus(message+(storageCode(e)==='BLOCKED'?' Закройте другие вкладки игры и обновите страницу.':' Обновите игру и попробуйте снова.'),true);
  $('retryStartup').hidden=false;await store.releaseCurrent().catch(()=>{});
 }
}
init();
