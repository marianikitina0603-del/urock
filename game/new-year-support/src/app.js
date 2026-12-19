import {cases,endings,cast,chapters,clues,wishes} from '../data/story.js';
import {employeePortraits,clientPortraits,aliases,caseIllustrations,choiceIllustrations,eastIllustration,endingIllustrations} from '../data/visuals.js?v=avatars-2';
import {TYPES,emptyBank,newTask,validateBank,bankFromTable,check} from './task-engine.js';
import {createSession,validateSession,chapter,joined,activeTask,completeCase,advanceChat,finish,clone} from './state.js';
import {read,write} from './storage.js';
import {el,div,p,h,btn,field,input,textarea,select,download,upload} from './ui.js';
const $=id=>document.getElementById(id),main=$('main'),top=$('top'),modal=$('modal');
let bank=emptyBank(),sessions=Object.create(null),s=null,screen='home',returnScreen='home',tab='cases',selectedCase=null,mobile='case',editing=0,editBank,editError='',teacherError='',timer=null,storageChain=Promise.resolve(),paused=false,chatSpeed=1000,viewImage=null,lastTick=Date.now(),scrollState={};
let newBankDraft=null;
const safe=(fn)=>async(...args)=>{try{await fn(...args)}catch(e){alert(e.message||String(e))}};
function warn(message){$('warning').hidden=false;$('warning').textContent=message}
function persist(){
 const b=clone(bank),ss=clone(sessions);storageChain=storageChain.catch(()=>{}).then(async()=>{await write('bank',b);await write('sessions',ss);await write('active',s?.id||null)}).catch(()=>warn('Не удалось сохранить данные. Выгрузите сессию или банк через меню.'));
}
function save(){if(s)sessions[s.id]=s;persist()}
const artPath='assets/visuals/';
function avatar(name){
 const canonical=cast[name],staff=employeePortraits[name],client=clientPortraits[aliases[name]||name],portrait=staff||client;
 const fallback=()=>document.createTextNode(name==='Система 2.0'?'2.0':name.slice(0,2).toUpperCase());
 const result=div('avatar'+(portrait?' portrait-avatar '+(staff?'staff-portrait':'client-portrait'):''));
 if(!portrait&&!canonical){result.append(fallback());return result}
 const img=el('img',{src:portrait?artPath+portrait:'assets/'+canonical[0]+'.webp',alt:'',loading:'lazy',decoding:'async'});
 img.addEventListener('error',()=>{if(canonical&&portrait&&result.classList.contains('portrait-avatar')){result.classList.remove('portrait-avatar','staff-portrait');img.src='assets/'+canonical[0]+'.webp'}else img.replaceWith(fallback())});
 result.append(img);return result
}
function artwork(art){if(!art)return null;return el('figure',{class:'story-art'},el('img',{src:artPath+art.src,alt:art.alt,loading:'lazy',decoding:'async',onerror:e=>e.target.closest('figure')?.remove()}),art.caption?el('figcaption',{},art.caption):null)}
function chatMessage(name,text,operator=false){if(name==='Система'&&!operator)return p(text,'system');return div('message '+(operator?'operator':''),operator?null:avatar(name),div('bubble',el('strong',{},name),text))}
function modalOpen(title,...children){modal.replaceChildren(h(2,title),...children);modal.firstChild.id='modal-title';modal.className='stack';if(!modal.open)modal.showModal()}
function modalClose(){if(modal.open)modal.close();viewImage=null}
modal.addEventListener('cancel',e=>{e.preventDefault();if(viewImage){viewImage=null;showTask();}else if(paused){resume()}else if(!isTask())modalClose()});
function isTask(){return screen==='game'&&s&&!s.pending.length&&!!activeTask(s)}
function renderTop(){
 const a=div('topgroup',el('a',{class:'brand',href:'../index.html'},'← UROCK'),el('span',{class:'brand-title'},'Северная линия · 31 декабря'));
 const b=div('topgroup');
 if(s&&['game','final'].includes(screen)){let c=chapters[chapter(s)];b.append(div('clock',s.pos===20?'00:00':c[0]),div('progress',el('span',{},'Обработано '+s.pos+'/20'),el('progress',{value:s.pos,max:20,'aria-label':'Обработано обращений'})),btn('Меню',pause))}
 else b.append(btn('Главная',()=>{screen='home';render()}));
 top.replaceChildren(a,b)
}
function render(){
 clearTimeout(timer);document.body.dataset.screen=screen;const prior=$('team-scroll');if(prior)scrollState={top:prior.scrollTop,bottom:prior.scrollHeight-prior.clientHeight-prior.scrollTop<45};renderTop();main.replaceChildren();
 if(screen==='home')home();
 if(screen==='game')game();
 if(screen==='final')finalPage();
 if(screen==='editor')editor();
 if(screen==='report')report();
 if(screen==='game'&&!paused){if(s.pending.length){timer=setTimeout(()=>{if(screen!=='game'||paused)return;nextChat()},chatSpeed)}else if(isTask())showTask()}
}
function start(b){validateBank(b);if(s&&s.pos<20&&!confirm('Начать новую смену? Текущая сессия останется в списке сохранений.'))return;s=createSession(b);sessions[s.id]=s;paused=false;selectedCase=null;tab='cases';mobile='case';screen='game';save();modalClose();render()}
function home(){
 const list=Object.values(sessions).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 const visual=div('landing-visual',el('img',{src:'assets/bear.webp',alt:'Мишка, начальник смены'}),div('stamp','31 ДЕКАБРЯ · СЕВЕРНАЯ ЛИНИЯ'));
 const secondary=div('landing-secondary'+(bank.settings.count?' three':''),
   btn('Редактор заданий преподавателя',()=>openEditor('home')),
   bank.settings.count?btn('Свободная игра без математики',()=>start(emptyBank())):null,
   btn('Загрузить сохранение',importSession));
 let saved=null;
 if(list.length){
  const picker=el('select',{'aria-label':'Выберите сохранённую смену'},...list.map(x=>el('option',{value:x.id},(x.pos===20?'Завершена':'Продолжить')+' · '+x.pos+'/20 · '+new Date(x.createdAt).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}))));
  const open=()=>{const x=sessions[picker.value];if(!x)return;s=x;paused=false;tab='cases';selectedCase=null;mobile='case';screen=x.pos===20?'final':'game';save();render()};
  saved=div('saved-sessions',h(3,'Сохранённые смены'),div('saved-session-line',picker,btn('Открыть',open)));
 }
 const copy=div('landing-copy',p('Математическое приключение · 5–11 классы','eyebrow'),h(1,'Служба поддержки Нового года'),p('Ошибка 404. Завтра не найдено.','landing-tagline'),p('Олени летают не туда, часы живут своей жизнью, а 1 января пропало. Помогите коллегам восстановить Новый год.','muted landing-description'),div('landing-actions',btn('Начать смену'+(bank.settings.count?' · задания: '+bank.settings.count:' без заданий'),()=>start(bank),'primary'),secondary),saved);
 main.append(div('page landing',copy,visual))
}
function nextChat(all=false){if(!s?.pending.length)return;const chat=$('team-scroll'),atBottom=!chat||chat.scrollHeight-chat.scrollTop-chat.clientHeight<45;if(all)while(advanceChat(s)){}else advanceChat(s);save();render();const pane=$('team-scroll');if(pane&&atBottom)pane.scrollTop=pane.scrollHeight}
function nav(name,label){return btn(label,()=>{tab=name;mobile='case';if(name==='cases')selectedCase=null;render()},'',false,{'aria-pressed':tab===name})}
function paneHead(title,sub,extra){return div('pane-head',div('',h(2,title),sub?p(sub):null),extra)}
function game(){
 const ch=chapters[chapter(s)],pending=s.pending.length;
 const activeId=selectedCase??cases[Math.min(s.pos,19)].id;
 const left=el('section',{class:'pane '+(mobile==='queue'?'mobile-active':''),'aria-label':'Навигация'},paneHead('Обращения',ch[1]),div('navlist',nav('cases','Обращения'),nav('mail','Почта'),nav('knowledge','База знаний'),nav('systems','Состояние систем'),nav('archive','Архив ('+s.clues.length+'/3)'),s.pos>=8?nav('east','Восточный филиал'):null),el('div',{class:'queue'},cases.slice(0,ch[2]).map((c,i)=>{
 const done=i<s.pos,available=i===s.pos;
 return btn('',()=>{tab='cases';selectedCase=c.id;mobile='case';render()},'queue-item',!(done||available),{'aria-pressed':tab==='cases'&&activeId===c.id,'aria-label':c.id+' '+c.client+' '+(done?'закрыто':available?'текущая':'в очереди')})
 })));
 const side=left.querySelector('.queue');
 for(const [i,n] of [...side.children].entries()){const c=cases[i];n.append(div('queue-id',c.id),...(clientPortraits[c.client]?[avatar(c.client)]:[]),div('',el('strong',{},c.client),p(i<s.pos?'Закрыто':i===s.pos?'Открыто':'В очереди','muted')))}

 const center=el('section',{class:'pane '+(mobile==='case'?'mobile-active':''),'aria-label':'Рабочая область'});
 const body=div('scroll casebody');
 if(tab==='cases'){
  let c=cases.find(x=>x.id===activeId),old=s.history.find(x=>x.id===c.id);if(!old&&c!==cases[s.pos])c=cases[Math.min(s.pos,19)];
  center.append(paneHead('Заявка №'+c.id,c.client,el('span',{class:'chip '+(old?'':'alert')},old?'Закрыта':'В работе')));
  body.append(p('Входящее обращение','case-no'),chatMessage(c.client,c.prompt));
  const scene=artwork(caseIllustrations[c.id]);if(scene)body.append(scene);
  if(old){body.append(chatMessage('Оператор',old.action,true),chatMessage(c.client,old.reply),...(choiceIllustrations[s.caseChoices[c.id]]?[artwork(choiceIllustrations[s.caseChoices[c.id]])]:[]),btn('К текущей заявке',()=>{selectedCase=null;render()},'primary'))}
  else if(pending){body.append(div('note',p('Дождитесь сообщения коллег или прочитайте их сразу.','muted')),btn('Прочитать все сообщения',()=>nextChat(true)))}
  else if(activeTask(s)){body.append(div('note','Сначала требуется подтверждение допуска.'),btn('Открыть проверку',showTask,'primary'))}
  else if(c.id==='20'){body.append(h(2,'Выберите решение'),p('Любое из решений приведёт к своему финалу. Правильного или неправильного ответа здесь нет.','muted'),div('ending-grid',endings.map((e,i)=>btn(e.label,()=>chooseEnding(i),'primary'))))}
  else{body.append(h(3,'Выберите действие оператора'),div('actions',c.actions.map(a=>btn(a.label,()=>{if(completeCase(s,a.id)){selectedCase=c.id;save();render()}},''))))}
 } else if(tab==='mail'){
  center.append(paneHead('Почта','Служебные сообщения'));
  body.append(div('doc',h(3,'Добро пожаловать!'),p('От: Мишка'),p('Ваша задача — обработать все 20 обращений. Решения по сюжету свободны. Учебные проверки обязательны, если их назначил преподаватель.')),s.pos>=8?div('doc',h(3,'Журнал активации №2.0'),p(clues[0][1])):null,s.pos>=13?div('doc',h(3,'Срочно: календарный переход'),p(clues[2][1])):null)
 }else if(tab==='knowledge'){
  center.append(paneHead('База знаний','Регламенты и инструкции'));
  body.append(div('doc',h(3,'Регламент оператора'),p('Выберите действие для текущего обращения. Ответ клиента сохраняется в истории. Можно обратиться к коллеге, нажав на его портрет.')),div('doc',h(3,'Учебный допуск'),p('При появлении проверки сюжет останавливается. Решите задачу и продолжайте. Часы не отсчитывают реальное время.')),div('doc',h(3,'Инструкция от Овечки'),p(s.pos===20?'Документы приняты.':'Будет готова завтра.')))
 }else if(tab==='systems'){
  center.append(paneHead('Состояние систем','Сводка мониторинга'));
  body.append(div('doc',h(3,'Календарь'),p(s.pos>=13?'Переход на 1 января заблокирован.':'Проверка календаря…')),div('doc',h(3,'Обращения'),p('Обработано '+s.pos+' из 20'),el('progress',{max:20,value:s.pos})),div('doc',h(3,'Учебный модуль'),p('Выполнено '+s.plan.filter(x=>s.results[x.id]?.solved).length+'/'+s.plan.length)),s.pos>=17?div('note','Служебные режимы доступны в финальном обращении.'):null)
 }else if(tab==='archive'){
  center.append(paneHead('Архив','Улики и обработанные заявки'));
  if(!s.clues.length)body.append(p('Улики ещё не найдены. Продолжайте смену.','muted'));
  for(const i of s.clues)body.append(div('doc',h(3,'Улика '+(i+1)+' · '+clues[i][0]),p(clues[i][1])));
  if(s.clues.includes(1))body.append(h(3,'Реестр пожеланий'),...wishes.map(w=>div('doc',h(3,w[0]),p(w[1]),p(w[2],'muted'))));
  body.append(h(3,'Закрытые обращения'),...s.history.map(x=>div('doc',h(3,x.id+' · '+x.client),p(x.action),p(x.reply,'muted'))))
 }else{
  center.append(paneHead('Восточный филиал','Межфилиальная связь',el('span',{class:'chip alert'},'Март × 2')));
  body.append(...(eastIllustration?[artwork(eastIllustration)]:[]),div('doc',h(3,'Песец'),p('Коллеги, наш календарь тоже сломан. Сопоставьте журналы.')),div('row',btn('Консультация Барса',()=>consult('Снежный барс')),btn('Консультация Песца',()=>consult('Песец'))),s.clues.includes(1)?div('doc',h(3,'Совпадение журналов'),...wishes.map(w=>p(w[0]+' · '+w[1]+' → '+w[2]))):null)
 }
 center.append(body);
 const roster=Object.keys(cast).slice(0,joined(s));
 const teamScroll=el('div',{class:'scroll',id:'team-scroll',role:'log','aria-label':'История чата'},...s.team.map(x=>chatMessage(...x)),pending?p('Поступает сообщение…','system'):null);
 const team=el('section',{class:'pane '+(mobile==='team'?'mobile-active':''),'aria-label':'Чат сотрудников'},paneHead('Дожить до полуночи',roster.length+' сотрудников'),div('roster',roster.map(name=>el('button',{type:'button',title:name,'aria-label':'Спросить: '+name,onclick:()=>consult(name)},avatar(name)))),teamScroll,div('teamfoot',pending?btn('Следующая реплика · '+pending,()=>nextChat()):p('Коллеги на связи','muted')));
 const navMobile=div('mobile-nav',...Object.entries({queue:'Заявки',case:'Рабочий стол',team:'Чат'+(pending?' · '+pending:'')}).map(([k,t])=>btn(t,()=>{mobile=k;render()},'',false,{'aria-pressed':mobile===k})));
 main.append(navMobile,div('workspace',left,center,team));teamScroll.scrollTop=scrollState.bottom===false?scrollState.top:teamScroll.scrollHeight;
}
function consult(name){if(!Object.keys(cast).slice(0,joined(s)).includes(name))return;s.team.push([name,cast[name][2]]);save();render()}
function chooseEnding(i){if(finish(s,i)){screen='final';save();render()}}
function finalPage(){
 const e=endings[s.viewEnding],notes={latin:'Аркадий поздравляет коллег на латыни.',tree_down:'Геннадий отчитался о демонтаже ёлки.',salad_share:'Весь подъезд Зинаиды с салатом.',future_album:'Фотограф подготовил альбом возможного будущего.',reverse_show:'Аркадий теперь отвечает за задний ход.',snow_show:'Праздничная витрина со снегом вверх сохранена.',mandarin_share:'Филиалы получили запас мандаринов.',bonus_chime:'Семья Петровых запомнит бонусный удар курантов.'};
 const n=s.plan.filter(x=>s.results[x.id]?.solved).length;
 main.append(div('page final',p('00:00 · Календарь восстановлен','eyebrow'),h(1,'Почётный спасатель Нового года'),h(2,e.label),endingIllustrations[s.viewEnding]?el('img',{class:'ending-art',src:artPath+endingIllustrations[s.viewEnding].src,alt:endingIllustrations[s.viewEnding].alt,decoding:'async',onerror:ev=>{ev.target.src='assets/bear.webp';ev.target.classList.remove('ending-art')}}):el('img',{src:'assets/bear.webp',alt:'Мишка'}),p(e.description),...s.flags.filter(f=>notes[f]).map(f=>p(notes[f],'muted')),div('stats',div('',el('strong',{},20),'Обращений'),div('',el('strong',{},n+'/'+s.plan.length),'Заданий'),div('',el('strong',{},s.clues.length),'Улик')),p('Допущен к самостоятельной работе с новогодними чудесами.\nПодпись: Соня 🐾'),h(3,'Посмотреть другой финал'),div('ending-grid',endings.map((x,i)=>btn(x.label,()=>{finish(s,i);save();render()},'',false,{'aria-pressed':i===s.viewEnding}))),div('row',btn('Отчёт преподавателя',()=>openReport('final')),btn('На главную',()=>{screen='home';render()},'primary'))))
}
function mathText(text){
 const node=div('task-text');const re=/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/g;
 for(const part of String(text).split(re)){
  if(!part)continue;
  const display=part.startsWith('$$')||part.startsWith('\\[');
  if((part.startsWith('$')||part.startsWith('\\(')||part.startsWith('\\['))&&globalThis.katex){
   const cut=part.startsWith('$$')||part.startsWith('\\')?2:1,span=el('span',{class:display?'math-display':''});
   try{globalThis.katex.render(part.slice(cut,-cut),span,{output:'mathml',displayMode:display,trust:false,throwOnError:true,strict:'ignore'});node.append(span)}catch{node.append(document.createTextNode(part))}
  }else node.append(document.createTextNode(part));
 }return node
}
function resultFor(t){return s.results[t.id]??=( {attempts:[],hints:[],seconds:0,solved:false,manual:false} )}
function showTask(){
 if(!isTask()||paused)return;
 const t=activeTask(s),r=resultFor(t);
 const title=['Внеплановая аттестация','Проверка допуска','Подтверждение полномочий'][s.plan.findIndex(x=>x.id===t.id)%3];
 let control;
 if(['singleChoice','multipleChoice'].includes(t.type)){
  control=div('task-options',t.options.map(o=>el('label',{},el('input',{type:t.type==='singleChoice'?'radio':'checkbox',name:'answer-option',checked:s.selected.includes(o.id),onchange:e=>{s.selected=t.type==='singleChoice'?[o.id]:e.target.checked?[...s.selected,o.id]:s.selected.filter(x=>x!==o.id);s.feedback='';save()}}),o.text)))
 }else control=field(t.type==='manual'?'Решение (необязательно)':t.type==='unorderedNumbers'||t.type==='sequence'?'Ответы через точку с запятой':'Ответ',input(s.draft,v=>{s.draft=v;s.feedback='';save()},{autocomplete:'off',onkeydown:e=>{if(e.key==='Enter'&&t.type!=='manual')submitTask()}}));
 const reaction=['Мишка молча ставит кружку на стол.','Енот смотрит на клавиатуру.','Овечка обещает инструкцию завтра.','Пандочка открывает блокнот.'][s.plan.findIndex(x=>x.id===t.id)%4];
 modalOpen(title,p('Сюжет приостановлен. '+reaction,'muted'),p('Задание '+(s.plan.findIndex(x=>x.id===t.id)+1)+' из '+s.plan.length,'eyebrow'),mathText(t.prompt),
 ...t.images.map(im=>btn('',()=>{viewImage=im;modalOpen('Изображение к заданию',el('img',{src:im.dataUrl,alt:im.alt}),btn('Назад к заданию',()=>{viewImage=null;showTask()}))},'task-image-button')).map((n,i)=>{n.append(el('img',{src:t.images[i].dataUrl,alt:t.images[i].alt,class:'task-img'}));n.setAttribute('aria-label','Увеличить изображение '+(i+1));return n}),
 control,div('stack',...t.hints.slice(0,s.hintCount).map(x=>div('note',x))),el('p',{class:'feedback',role:'status'},s.feedback||''),div('row',t.type==='manual'?btn('Подтвердить преподавателем',()=>{if(confirm('Преподаватель подтверждает решение?'))submitTask(true)},'primary'):btn('Проверить',()=>submitTask(),'primary'),s.hintCount<t.hints.length?btn('Подсказка',()=>{r.hints.push(s.hintCount+1);s.hintCount++;save();showTask()}):null,btn('Пауза',pause)));
}
function submitTask(manual=false){
 if(!isTask()||paused)return;const t=activeTask(s),r=resultFor(t),value=['singleChoice','multipleChoice'].includes(t.type)?[...s.selected]:s.draft;
 const status=manual&&t.type==='manual'?'correct':check(t,value);if(status==='manual')return;
 r.attempts.push({value,status,at:new Date().toISOString()});if(status==='correct'){r.solved=true;r.manual=manual;s.draft='';s.selected=[];s.hintCount=0;s.feedback='';modalClose();save();if(activeTask(s))s.team.push(['Пандочка','Допуск получен. Следующая проверка.']);save();render()}else{s.feedback=status==='format'?'Проверьте формат ответа.':'Пока неверно. Попробуйте ещё раз.';save();showTask()}
}
function pause(){if(screen!=='game'&&screen!=='final')return;paused=true;clearTimeout(timer);modalOpen('Смена на паузе',btn('Продолжить',resume,'primary'),btn('Педагогический отчёт',()=>{modalClose();openReport(screen)}),btn('Редактор банка',()=>{modalClose();openEditor(screen)}),btn('Экспорт сессии',()=>download('new-year-support-session.json',JSON.stringify(s,null,2))),btn('Импорт сессии',importSession),field('Скорость сообщений',select(String(chatSpeed),{'500':'Быстро','1000':'Обычно','1800':'Медленно'},v=>{chatSpeed=Number(v)})),btn('На главную (сохранить)',()=>{save();paused=false;screen='home';modalClose();render()}),btn('Удалить эту сессию',()=>{if(confirm('Удалить только текущую сохранённую смену?')){delete sessions[s.id];s=null;persist();paused=false;screen='home';modalClose();render()}},'danger'))}
function resume(){paused=false;modalClose();render()}
async function importSession(){const f=await upload('.json,application/json');if(!f)return;try{const x=validateSession(JSON.parse(await f.text()));if(sessions[x.id]&&!confirm('Заменить сохранение с таким ID?'))return;s=x;sessions[x.id]=x;tab='cases';selectedCase=null;paused=false;screen=x.pos===20?'final':'game';modalClose();save();render()}catch(e){alert('Сессия не загружена: '+e.message)}}
setInterval(()=>{let now=Date.now(),delta=Math.min(2,(now-lastTick)/1000);lastTick=now;if(document.visibilityState==='visible'&&isTask()&&!paused&&!viewImage&&modal.open){resultFor(activeTask(s)).seconds+=delta;if(Math.floor(now/1000)%5===0)save()}},1000);
document.addEventListener('visibilitychange',()=>{if(s)save()});
function openEditor(from){returnScreen=from;screen='editor';editBank=clone(bank);editing=0;editError='';render()}
function leaveEditor(){if(returnScreen==='game'||returnScreen==='final'){screen=returnScreen;pauseAfterRender()}else{screen='home';render()}}
function pauseAfterRender(){paused=true;render();pause()}
function editor(){
 const b=editBank,t=b.tasks[editing];
 const err=el('p',{role:'alert',class:'feedback'},editError);
 const setError=e=>{editError=e;err.textContent=e};
 const topSettings=div('doc',h(2,'Банк преподавателя'),field('Название',input(b.title,v=>b.title=v)),div('row',div('',field('Обязательных заданий',input(String(b.settings.count),v=>b.settings.count=Number(v),{type:'number',min:0,max:b.tasks.length}))),field('Частота проверок',select(b.settings.frequency,{rare:'Редкая',normal:'Обычная',often:'Частая'},v=>b.settings.frequency=v)),el('label',{class:'row'},el('input',{type:'checkbox',checked:b.settings.shuffle,onchange:e=>b.settings.shuffle=e.target.checked}),'Перемешать')));
 const toolbar=div('row',btn('Добавить задачу',()=>{if(b.tasks.length>=100){setError('Максимум 100 заданий.');return}b.tasks.push(newTask());b.settings.count=b.tasks.length;editing=b.tasks.length-1;render()},'primary'),btn('Массовая вставка TSV',()=>{let value='';modalOpen('Массовая вставка',p('По одной задаче в строке: условие [Tab] ответ [Tab] тип. Тип по умолчанию number. Несколько ответов разделяйте точкой с запятой.'),textarea('',v=>value=v,{rows:8}),btn('Вставить',()=>{try{editBank=bankFromTable(value,'\t');editing=0;modalClose();render()}catch(e){alert(e.message)}},'primary'),btn('Отмена',modalClose))}),btn('Импорт JSON / CSV',async()=>{const f=await upload('.json,.csv,.tsv,application/json,text/csv');if(!f)return;try{const txt=await f.text();const next=/\.json$/i.test(f.name)?validateBank(JSON.parse(txt)):bankFromTable(txt,/\.tsv$/i.test(f.name)?'\t':',');if(b.tasks.length&&!confirm('Заменить текущий банк в редакторе?'))return;editBank=next;editing=0;render()}catch(e){setError('Импорт отменён: '+e.message)}}),btn('Экспорт JSON',()=>{try{validateBank(b);download('new-year-support-bank.json',JSON.stringify(b,null,2));setError('')}catch(e){setError(e.message)}}));
 const entries=div('task-list',...b.tasks.map((x,i)=>btn((i+1)+'. '+(x.prompt.slice(0,55)||'Новое задание'),()=>{editing=i;editError='';render()},'',false,{'aria-pressed':i===editing})));
 let form=div('doc',p('Добавьте задачи, которые ученик будет решать во время сюжета.','muted'));
 if(t){
  const ansHelp=['singleChoice','multipleChoice'].includes(t.type)?'Введите ID правильных вариантов (например, A; C).':'Для набора и последовательности — значения через ;. Для текста — допустимые варианты через ;.';
  form=div('doc',div('row split',h(2,'Задание '+(editing+1)),div('row',btn('↑',()=>move(-1),'',editing===0,{'aria-label':'Передвинуть вверх'}),btn('↓',()=>move(1),'',editing===b.tasks.length-1,{'aria-label':'Передвинуть вниз'}),btn('Копия',()=>{if(b.tasks.length>=100){setError('Максимум 100 заданий.');return}let x=clone(t);x.id=crypto.randomUUID();b.tasks.splice(editing+1,0,x);b.settings.count=b.tasks.length;editing++;render()}),btn('Удалить',()=>{if(confirm('Удалить задачу?')){b.tasks.splice(editing,1);editing=Math.max(0,editing-1);b.settings.count=Math.min(b.settings.count,b.tasks.length);render()}},'danger'))),field('Тема',input(t.topic||'',v=>t.topic=v)),field('Условие',textarea(t.prompt,v=>t.prompt=v,{rows:4}),'Обычный текст или исходная запись LaTeX.'),field('Тип проверки',select(t.type,TYPES,v=>{t.type=v;if(v.includes('Choice')&&!t.options.length)t.options=[{id:'A',text:''},{id:'B',text:''}];render()})),
  ['singleChoice','multipleChoice'].includes(t.type)?field('Варианты (ID | текст, по строке)',textarea(t.options.map(o=>o.id+' | '+o.text).join('\n'),v=>t.options=v.split('\n').filter(Boolean).map(x=>{const [id,...txt]=x.split('|');return {id:id.trim(),text:txt.join('|').trim()}}))):null,
  t.type!=='manual'?field('Правильный ответ',textarea(t.answers.join('; '),v=>t.answers=v.split(';').map(x=>x.trim())),ansHelp):null,
  t.type==='text'?el('label',{class:'row'},el('input',{type:'checkbox',checked:!!t.caseSensitive,onchange:e=>t.caseSensitive=e.target.checked}),'Учитывать регистр'):null,
  field('Подсказки (до 3, по одной на строку)',textarea(t.hints.join('\n'),v=>t.hints=v.split('\n').filter(Boolean))),
  h(3,'Изображения'),...t.images.map((im,i)=>div('row',el('img',{src:im.dataUrl,alt:im.alt,class:'task-img',style:'max-height:100px'}),field('Описание',input(im.alt,v=>im.alt=v)),btn('Удалить',()=>{t.images.splice(i,1);render()},'danger'))),
  div('row',btn('Добавить файл',async()=>{const f=await upload('image/png,image/jpeg,image/webp');if(f)await addImage(f,t,setError)}),btn('Предпросмотр',()=>{modalOpen('Предпросмотр задания',mathText(t.prompt),...t.images.map(im=>el('img',{src:im.dataUrl,alt:im.alt,class:'task-img'})),...t.options.map(o=>p(o.id+' · '+o.text)),btn('Закрыть',modalClose))})),p('Можно вставить рисунок из буфера обмена (Ctrl+V).','muted'));
 }
 function move(by){let i=editing+by;[b.tasks[editing],b.tasks[i]]=[b.tasks[i],b.tasks[editing]];editing=i;render()}
 main.append(div('page editor',div('row split',h(1,'Редактор заданий'),btn('Назад',()=>{if(confirm('Выйти из редактора без сохранения изменений?'))leaveEditor()})),p('Сюжет не зависит от темы заданий. Изменения банка применяются только в новой смене.','muted'),topSettings,toolbar,div('editor-grid',entries,form),err,div('row',btn('Сохранить банк',()=>{try{validateBank(b);bank=clone(b);persist();leaveEditor()}catch(e){setError(e.message)}},'primary'),btn('Сохранить и начать новую смену',()=>{try{validateBank(b);bank=clone(b);persist();start(bank)}catch(e){setError(e.message)}}))));
}
async function addImage(f,t,setError){if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>2*1024*1024){setError('Допустим PNG, JPEG, WebP до 2 МБ.');return}const dataUrl=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(f)});t.images.push({dataUrl,alt:'Рисунок к заданию'});render()}
document.addEventListener('paste',async e=>{if(screen!=='editor'||!editBank.tasks[editing])return;const im=[...e.clipboardData.items].find(x=>x.kind==='file'&&x.type.startsWith('image/'));if(im){e.preventDefault();await addImage(im.getAsFile(),editBank.tasks[editing],msg=>{editError=msg;render()})}});
function openReport(from){returnScreen=from;screen='report';paused=true;render()}
function makeRows(){return s.plan.map(({id})=>{const t=s.bank.tasks.find(x=>x.id===id),r=s.results[id]||{attempts:[],hints:[],seconds:0};return [id,t.topic||'',t.prompt,r.solved?(r.manual?'Подтверждено':'Решено'):'Не завершено',r.attempts.filter(a=>a.status==='wrong').length,r.attempts.filter(a=>a.status==='format').length,r.hints.length,r.solved&&!r.manual&&r.attempts.length===1?'Да':'Нет',Math.round(r.seconds||0),r.attempts.map(a=>String(a.value)+' ('+a.status+')').join(' | ')]})}
const reportHeaders=['ID','Тема','Условие','Статус','Ошибки','Формат','Подсказки','С первой попытки','Секунды','Ответы'];
function csvCell(x){const t=String(x);return '"'+(/^[=+\-@]/.test(t)?"'"+t:t).replaceAll('"','""')+'"'}
function report(){if(!s){screen='home';render();return}const rows=makeRows(),solved=rows.filter(x=>['Решено','Подтверждено'].includes(x[3])).length,first=rows.filter(x=>x[7]==='Да').length,hints=rows.filter(x=>x[6]>0).length;
 main.append(div('page editor',div('row split',h(1,'Отчёт преподавателя'),btn('Вернуться',()=>{screen=returnScreen;pauseAfterRender()})),p('Банк: '+s.bank.title+' · Смена: '+new Date(s.createdAt).toLocaleString('ru-RU')),div('stats',div('',el('strong',{},solved+'/'+rows.length),'Решено'),div('',el('strong',{},first),'С первой попытки'),div('',el('strong',{},hints),'С подсказками'),div('',el('strong',{},rows.length-solved),'Не завершено')),p('Обработано '+s.pos+'/20. Первый финал: '+(s.ending==null?'ещё не выбран':endings[s.ending].label)),div('report-table',el('table',{},el('thead',{},el('tr',{},reportHeaders.map(x=>el('th',{},x)))),el('tbody',{},rows.map(r=>el('tr',{},r.map(x=>el('td',{},x))))))),div('row no-print',btn('CSV',()=>download('new-year-support-report.csv','\uFEFF'+[reportHeaders,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv')),btn('Печать / PDF',()=>print()),btn('Экспорт сессии',()=>download('new-year-support-session.json',JSON.stringify(s,null,2))))));
}
async function init(){try{const b=await read('bank');if(b)bank=validateBank(b);const saved=await read('sessions');if(saved&&typeof saved==='object'){for(const data of Object.values(saved)){try{const x=validateSession(data);sessions[x.id]=x}catch{warn('Одно сохранение повреждено и не загружено.')}}}const id=await read('active');s=sessions[id]||null}catch(e){warn('Локальное хранилище недоступно. Экспортируйте результаты вручную.')}render()}
init();
