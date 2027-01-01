import {TYPES,emptyBank,newTask,validateBank,bankFromTable,check} from './task-engine.js';
import {el,div,p,h,btn,field,input,textarea,select,download,upload} from './ui.js';
import {freshSession,currentTask,taskResult,result,ensureDraft,submitAnswer,verdictOK,completePoint,leaveGate,advanceStory,storyBeatIndex,nextVisibleBeat,validateSave} from './core.mjs';
import {safeRectangle} from './layout.mjs';
import {openDB,readRecord,writeRecord,sessionTransaction,deleteSession} from './storage.mjs';
// SCENES, INV, ART and imgURL are generated from the exact scenario and accepted art.
const $=id=>document.getElementById(id),root=$('main'),nav=$('nav'),modal=$('modal'),status=$('status');
let layoutObserver=null,layoutStory=null;
let timeCategory='active',pendingNote=null,busyDone=Promise.resolve(),unlockBusy=null,switching=false;const pendingVerdicts={};
let db=null,bank=emptyBank(),s=null,revision=0,owner=crypto.randomUUID(),owned=false,memory=false,screen='home',busy=false,paused=false,deferred=false,edit=null,editIndex=0,editFrom='home',notice='',last=performance.now(),pendingDraft=null,draftTimer=null,unsaved=null,scale=1,savedIds=[],recoveryId=null;
const cardList=INV.cards,verdictList=INV.verdicts;
const clueLabel=e=>'Улика '+Number(e.id.slice(1))+' · '+e.title;
const clueName=id=>cardList.find(e=>e.id===id)?.title||'Улика';
const answerStatus={correct:'верно',wrong:'неверно',format:'ошибка формата',manual:'ручная проверка'};
const say=(t)=>{status.textContent=t||'';status.hidden=!t};
const clearDrafts=()=>{clearTimeout(draftTimer);pendingDraft=null;pendingNote=null;for(const k of Object.keys(pendingVerdicts))delete pendingVerdicts[k];unsaved=null};
const clone=x=>structuredClone(x);
const safe=fn=>async(...args)=>{try{await fn(...args)}catch(e){say(e.message||String(e));}};
function phaseTime(){return paused?'paused':document.hidden?'hidden':'active'}
function accrue(next){const now=performance.now(),dt=Math.max(0,(now-last)/1000);last=now;if(screen==='game'&&s&&!['credits','album','done'].includes(s.phase)){next.times[timeCategory]+=dt;const t=currentTask(next);if(t&&timeCategory==='active'&&!deferred)taskResult(next,t.id).seconds+=dt;}timeCategory=phaseTime();}
function flushPending(next){if(pendingDraft&&next.draft.id===pendingDraft.id){if('value'in pendingDraft)next.draft.value=pendingDraft.value;if('selected'in pendingDraft)next.draft.selected=[...pendingDraft.selected];next.draft.feedback=''}pendingDraft=null;clearTimeout(draftTimer);if(pendingNote!==null){next.note=pendingNote;pendingNote=null}for(const [id,d] of Object.entries(pendingVerdicts)){next.verdictDrafts[id]=d;delete pendingVerdicts[id]}}
function beginBusy(){busy=true;busyDone=new Promise(resolve=>unlockBusy=resolve)}
function endBusy(){busy=false;unlockBusy?.();unlockBusy=null}
async function mutate(fn,redraw=true){
 const expectedId=s?.id;
 // Background autosaves must never swallow the player's next click.
 while(busy)await busyDone;
 if(unsaved?.id===s?.id&&unsaved){say('Изменения не сохранены. В настройках можно повторить сохранение или экспортировать сессию.');return false}
 if(!s||s.id!==expectedId||(!owned&&!memory)){say('Сессия доступна только для чтения. Примите управление в меню.');return false}
 beginBusy();const next=clone(s);accrue(next);flushPending(next);
 try{fn(next);validateSave(next,SCENES,cardList,verdictList);if(!memory){const rec=await sessionTransaction(db,next.id,owner,revision,'save',next);revision=rec.rev;}s=next;unsaved=null;notice='';say(memory?'Без автосохранения — экспортируйте сессию.':'');return true}
 catch(e){unsaved=next;if(/Владелец или версия изменились|Другая вкладка/.test(e.message))owned=false;say('Не удалось сохранить изменение: '+e.message+' · Доступен экспорт восстановления.');notice=e.message;return false}
 finally{endBusy();if(redraw)render()}
}
function saveDraft(update){pendingDraft={id:currentTask(s)?.id,...pendingDraft,...update};clearTimeout(draftTimer);draftTimer=setTimeout(()=>{if(pendingDraft)mutate(()=>{},false)},280)}
async function flush(){while(busy)await busyDone;if(unsaved)return false;if(s&&(owned||memory)&&(pendingDraft||pendingNote!==null||Object.keys(pendingVerdicts).length||screen==='game'&&!['credits','album','done'].includes(s.phase)))return await mutate(()=>{},false);return !unsaved}
function closeModal(){if(modal.open)modal.close();modal.replaceChildren()}
function openModal(title,...children){
 // Native DOM replaceChildren converts null/undefined/false into visible text.
 // Omit absent conditional controls and wrap consecutive action buttons.
 const content=[],actions=[];
 const flushActions=()=>{if(actions.length){content.push(div('row modal-actions',...actions));actions.length=0}};
 for(const child of children.flat(Infinity)){
  if(child==null||child===false)continue;
  if(child instanceof Node&&child.tagName==='BUTTON')actions.push(child);
  else{flushActions();content.push(child)}
 }
 flushActions();
 modal.replaceChildren(h(2,title),...content);modal.firstChild.id='modal-title';if(!modal.open)modal.showModal();
}
function goHome(){closeModal();paused=false;deferred=false;screen='home';last=performance.now();render()}
async function startSession(preview,alias){
 if(switching)return;
 let b=clone(bank);if(preview)b.settings.count=0;else if(!b.settings.count){say('Назначьте от 1 до 100 заданий в редакторе банка.');return;}
 const next=freshSession(b,preview,alias);
 if(!db&&!confirm('Хранилище недоступно. Начать без автосохранения? Обязательно экспортируйте сессию.'))return;
 switching=true;try{await flush();if(unsaved&&!confirm('Есть несохранённые изменения. Перейти к новой сессии без них?'))return;while(busy)await busyDone;beginBusy();
  if(s&&owned&&db){await sessionTransaction(db,s.id,owner,revision,'release');owned=false;}
  if(db){let rec=await sessionTransaction(db,next.id,owner,0,'new',next);revision=rec.rev;owned=true;memory=false;savedIds=await readRecord(db,'sessions')||[];}else{memory=true;owned=false;}
  clearDrafts();s=next;paused=false;deferred=false;screen='game';notice='';say(memory?'Без автосохранения — экспортируйте сессию.':'');timeCategory=phaseTime();last=performance.now();closeModal();
 }catch(e){say(e.message)}finally{endBusy();switching=false;render()}
}
async function resumeSession(id,takeover=false){
 if(!db||switching)return;switching=true;
 try{await flush();if(unsaved&&!confirm('Есть несохранённые изменения. Открыть другое сохранение без них?'))return;while(busy)await busyDone;beginBusy();const r=await readRecord(db,'session:'+id);if(!r)throw Error('Сессия не найдена.');validateSave(r.state,SCENES,cardList,verdictList);
 if(owned&&s&&s.id!==id){await sessionTransaction(db,s.id,owner,revision,'release');owned=false}
 let resumed=r,claimed=false;
 if(r.owner&&r.owner!==owner&&!takeover){notice='Сессия открыта в другой вкладке. Здесь доступен только просмотр.'}
 else{resumed=await sessionTransaction(db,id,owner,r.rev,takeover?'takeover':'claim');claimed=true;notice=''}
 clearDrafts();s=resumed.state;revision=resumed.rev;owned=claimed;memory=false;
 screen='game';paused=false;deferred=false;say(notice||'');timeCategory=phaseTime();last=performance.now();closeModal();
 }catch(e){say(e.message)}finally{endBusy();switching=false;render();if(screen==='game'&&currentTask(s)&&owned)showTask()}
}
function exportBank(b=bank){validateBank(b);download('bulochki-bank.json',JSON.stringify(b,null,2))}
function exportSession(){if(!s)return;const x=clone(unsaved?.id===s.id?unsaved:s);if(pendingDraft&&x.draft.id===pendingDraft.id){if('value'in pendingDraft)x.draft.value=pendingDraft.value;if('selected'in pendingDraft)x.draft.selected=pendingDraft.selected}
 if(pendingNote!==null)x.note=pendingNote;for(const [id,d] of Object.entries(pendingVerdicts))x.verdictDrafts[id]=clone(d);
 download('bulochki-session.json',JSON.stringify({format:'urock-bulochki',state:x},null,2))}
async function importSession(){
 if(switching)return;
 switching=true;let importLocked=false;
 try{
  const f=await upload('.json,application/json');if(!f)return;
  if(f.size>40*1024*1024)throw Error('Слишком большой файл сессии.');
  const data=JSON.parse(await f.text());if(data.format!=='urock-bulochki')throw Error('Не файл сессии булочек.');
  const next=validateSave(data.state,SCENES,cardList,verdictList);next.id=crypto.randomUUID();
  if(!db&&!confirm('Начать без автосохранения?'))return;
  await flush();if(unsaved&&!confirm('Есть несохранённые изменения. Импортировать сессию без них?'))return;while(busy)await busyDone;beginBusy();importLocked=true;
  if(db){if(owned&&s){await sessionTransaction(db,s.id,owner,revision,'release');owned=false;}
   const r=await sessionTransaction(db,next.id,owner,0,'new',next);revision=r.rev;owned=true;memory=false;savedIds=await readRecord(db,'sessions')||[];
  }else{memory=true;owned=false}
  clearDrafts();s=next;screen='game';paused=false;deferred=false;notice='';say(memory?'Без автосохранения — экспортируйте сессию.':'');timeCategory=phaseTime();last=performance.now();closeModal();
  endBusy();importLocked=false;render();if(currentTask(s))showTask();
 }finally{if(importLocked)endBusy();switching=false}
}
function img(id,alt,attrs={}){return el('img',{src:imgURL(id),alt:alt||ART[id]?.description||'Иллюстрация',decoding:'async',...attrs,onerror:e=>{const x=div('image-missing','Не удалось загрузить иллюстрацию: '+(alt||''));e.target.replaceWith(x)}})}
function renderTop(){if(screen==='game'&&s&&['credits','album','done'].includes(s.phase)&&(owned||memory)&&!unsaved){nav.replaceChildren();return}nav.replaceChildren(...[
 btn('Главная',safe(async()=>{if(screen==='editor'&&!confirm('Выйти без сохранения изменений банка?'))return;await flush();goHome()})),
 screen==='game'&&s?btn('Улики '+s.opened.length+'/9',()=>showFolder()):null,
 screen==='game'&&s?btn('Диалоги',()=>showHistory()):null,
 screen==='game'&&s?btn('Задания '+s.assignment.selected.filter(id=>result(s,id)?.solved).length+'/'+s.assignment.selected.length,()=>{if(currentTask(s)){deferred=false;showTask()}else openModal('Математика',p(s.assignment.preview?'В учительском просмотре математические задания отключены.':'Следующая проверка откроется по ходу сюжета.'),btn('Закрыть',closeModal))}):null,
 screen==='game'&&s&&(!['credits','album','done'].includes(s.phase)||unsaved)?btn('Настройки',()=>showMenu()):null].filter(Boolean));
}
function sessionName(state){return state.assignment.preview?'Учительский просмотр':state.alias||'Ученик'}
async function removeSavedSession(id,record,refresh){
 if(!db||switching||screen!=='home')return;
 if(!confirm('Удалить сохранение «'+sessionName(record.state)+'»? Прогресс этой сессии будет удалён без возможности восстановления. Банк заданий и другие сессии останутся.'))return;
 switching=true;
 try{
  while(busy)await busyDone;
  beginBusy();
  savedIds=await deleteSession(db,id,owner,record.rev);
  if(s?.id===id){
   clearDrafts();
   s=null;owned=false;memory=false;revision=0;notice='';paused=false;deferred=false;
  }
  say('Сессия удалена.');
 }catch(e){say(e.message||String(e))}
 finally{endBusy();switching=false;await refresh()}
}
function savedSessionList(){
 const list=div('saved-sessions');
 let generation=0;
 const refresh=async()=>{
  if(!db||!list.isConnected)return;
  const g=++generation;
  try{
   const ids=await readRecord(db,'sessions')||[];
   const records=await Promise.all(ids.slice().reverse().map(async id=>[id,await readRecord(db,'session:'+id)]));
   if(g!==generation||!list.isConnected)return;
   savedIds=ids;const rows=[];
   for(const [id,rec] of records){
    if(!rec?.state)continue;
    const state=rec.state,locked=!!rec.owner&&rec.owner!==owner,name=sessionName(state);
    const date=new Date(state.createdAt).toLocaleString('ru-RU');
    const info=div('saved-session-info',el('strong',{},name),
     p((state.phase==='done'?'Завершено':state.phase==='album'?'Фотоальбом':state.phase==='credits'?'Финал':'Сцена '+state.scene+' из 13')+' · '+date,'muted small'),
     locked?p('Открыта в другой вкладке. Можно открыть и принять управление.','muted small'):null);
    const actions=div('saved-session-actions',btn('Продолжить',safe(()=>resumeSession(id))),
     btn('Удалить',safe(()=>removeSavedSession(id,rec,refresh)),'delete-session',locked,
      {'aria-label':'Удалить сохранение: '+name,title:locked?'Сначала примите управление сессией в текущей вкладке.':'Удалить только это сохранение'}));
    rows.push(el('div',{class:'saved-session','data-session-id':id},info,actions));
   }
   list.replaceChildren(...(rows.length?[h(3,'Сохранённые сессии'),div('saved-session-rows',...rows)]:[]));
  }catch(e){if(list.isConnected)say('Не удалось загрузить список сессий: '+e.message)}
 };
 return {list,refresh};
}
function home(){
 let alias='';const saved=savedSessionList();
 root.append(div('home',div('homecopy',p('ТУШЁВКА · UROCK','eyebrow'),h(1,'В джазе только булочки'),h(2,'Никто не совершенен'),p('В Тушёвке исчезают фамильные сервизы, а дамский клуб обещает невероятную прибыль. Расследование начинается за чашкой кофе.','lead'),p('Банк: '+bank.title+' · '+bank.tasks.length+' заданий, назначено '+bank.settings.count,'muted'),field('Псевдоним ученика (необязательно)',input('',v=>alias=v,{maxlength:40,autocomplete:'off'})),div('row',btn('Начать расследование',safe(()=>startSession(false,alias)),'primary',bank.settings.count===0),btn('Учительский просмотр без задач',safe(()=>startSession(true,'')),'secondary')),div('row',btn('Редактор банка',()=>openEditor('home')),btn('Импорт сессии',safe(importSession))),saved.list),div('cover',img('S01a','Аукционный зал',{'fetchpriority':'high'}))));
 saved.refresh();
}
function render(){layoutObserver?.disconnect();layoutObserver=null;layoutStory=null;document.body.classList.toggle('game-screen',screen==='game'&&s&&!['credits','album','done'].includes(s.phase));document.body.classList.toggle('story-screen',screen==='game'&&s?.phase==='story'&&(owned||memory));renderTop();root.replaceChildren();if(screen==='home')home();else if(screen==='editor')renderEditor();else if(screen==='report')renderReport();else if(screen==='game')game();if(notice)say(notice);layoutStory?.()}
function speakerName(who){if(!who)return '';if(s.scene>=2&&s.scene<=12){if(who.startsWith('Валериан'))return who.replace('Валериан','Валерия (Валериан)');if(who.startsWith('Семён'))return who.replace('Семён','Серафима (Семён)')}return who}
function storyCard(beat){
 const type=beat.thought?'thought':beat.who?'dialogue':'narrator';
 let label;
 if(type==='dialogue'){
  const [name,...detail]=speakerName(beat.who).split(',');
  label=div('speaker-badge',el('strong',{class:'speaker-name'},name.trim()),detail.length?el('span',{class:'speaker-detail'},detail.join(',').trim()):null);
 }else{
  const owner={'Рыжевский':'Рыжевского','Валериан':'Валериана'}[beat.who];
  label=el('strong',{class:'reflection-label'},type==='thought'?(owner?'Мысли '+owner:'Мысли · '+speakerName(beat.who)):'Рассказчик');
 }
 return {type,node:div('speech-card',label,el('div',{class:'line','aria-live':'polite'},(beat.displayText??beat.text)))};
}
function stage(){
 const sc=SCENES[s.scene-1],shown=storyBeatIndex(s,SCENES),beat=sc.beats[shown],following=nextVisibleBeat(s,SCENES),next=sc.beats[following];
 const visibleCount=sc.beats.filter(b=>!b.skip).length,visiblePosition=sc.beats.slice(0,shown+1).filter(b=>!b.skip).length;
 const chapter=s.scene,step=s.beat;let advancing=false;
 const card=storyCard(beat),node=card.node;
 const eligible=()=>s.phase==='story'&&(owned||memory);
 const canAdvance=()=>eligible()&&!paused&&!modal.open;
 const action=s.scene===13&&following<0?'Титры':following<0?'Продолжить':'Следующая реплика';
 const enable=(yes)=>{
  node.setAttribute('aria-disabled',String(!yes));
  node.setAttribute('tabindex',yes?'0':'-1');
 };
 node.setAttribute('role','button');
 node.setAttribute('aria-description',action);
 node.setAttribute('aria-keyshortcuts','Enter Space');
 enable(eligible());
 node.addEventListener('click',safe(async e=>{
  if(advancing||s.scene!==chapter||s.beat!==step||!canAdvance()||e.detail>1)return;
  // Reading/scrolling/selecting a line must not accidentally skip it.
  if(e.detail>0&&window.getSelection?.()?.type==='Range')return;
  advancing=true;enable(false);
  try{if(await mutate(n=>advanceStory(n,SCENES,cardList))){deferred=false;if(s.phase==='task')showTask();else if(['note','early','late'].includes(s.phase))root.querySelector('.gate')?.scrollIntoView({block:'start'});}}
  finally{advancing=false;if(node.isConnected)enable(eligible());}
 }));
 // Start in the guaranteed non-overlapping layout. Only promote an actually
 // fitting bubble to the frame's reviewed safe region on a desktop-sized stage.
 const picture=div('art-picture',img(beat.frame,ART[beat.frame]?.description,{'fetchpriority':'high'}));
 if(beat.frame==='S03a')picture.append(div('stool-label','Не трогать: сидели лучшие дамы Тушёвки'));
 const speech=div('speech '+card.type,node);
 const art=div('art-stage docked',picture,speech);
 layoutStory=()=>{
  if(!art.getBoundingClientRect||!speech.getBoundingClientRect||!art.style||!window.matchMedia)return;
  art.classList.toggle('docked',true);
  art.classList.toggle('overlay',false);
  if(!window.matchMedia('(min-width:851px) and (min-height:500px)').matches)return;
  const bounds=art.getBoundingClientRect();
  const region=safeRectangle(beat.frame,bounds.width,bounds.height,215*scale);
  if(!region)return;
  art.style.setProperty('--safe-left',region.left+'px');
  art.style.setProperty('--safe-top',region.top+'px');
  art.style.setProperty('--safe-width',region.width+'px');
  art.classList.toggle('docked',false);
  art.classList.toggle('overlay',true);
  // Measure the real card including wrapped speaker label. Never clip a line
  // or push a card outside the annotated rectangle.
  const actual=speech.getBoundingClientRect(),cardBox=node.getBoundingClientRect();
  const badge=card.type==='dialogue'?node.querySelector('.speaker-badge')?.getBoundingClientRect():null;
  const contentTop=Math.min(actual.top,cardBox.top,badge?.top??Infinity);
  const contentBottom=Math.max(actual.bottom,cardBox.bottom,badge?.bottom??-Infinity);
  const height=contentBottom-contentTop;
  const innerLeft=Math.min(actual.left,cardBox.left,badge?.left??Infinity);
  const innerRight=Math.max(actual.right,cardBox.right,badge?.right??-Infinity);
  if(height>region.height||innerLeft<bounds.left+region.left-.5||innerRight>bounds.left+region.left+region.width+.5){
   art.classList.toggle('overlay',false);art.classList.toggle('docked',true);return;
  }
  art.style.setProperty('--safe-top',(region.top+(region.height-height)/2+(actual.top-contentTop))+'px');
 };
 // The observed element has a fixed desktop reading height: moving the bubble
 // between the image and the reserved band does not resize it.
 if(typeof ResizeObserver==='function'){
  layoutObserver=new ResizeObserver(()=>layoutStory?.());layoutObserver.observe(art);
 }
 if(next&&next.frame!==beat.frame){const pre=new Image();pre.src=imgURL(next.frame)}
 return el('section',{class:'story','aria-label':'Сцена '+s.scene+' из 13. '+sc.title+'. '+sc.location+'. Реплика '+visiblePosition+' из '+visibleCount},art);
}
function game(){
 const final=['credits','album','done'].includes(s.phase);
 if(!owned&&!memory){
  if(!final)root.append(stage());
  root.append(div('notice',h(2,final?'Продолжение сохранённого расследования':'Просмотр без записи'),p('Сессия открыта в другой вкладке. Чтобы продолжить, примите управление.'),btn('Принять управление',safe(async()=>{if(confirm('Переключить управление на эту вкладку? Несохранённые изменения предыдущей вкладки нужно экспортировать отдельно.'))await resumeSession(s.id,true)}),'primary')));return
 }
 if(final){postGame();return}
 root.append(stage());
 if(s.phase==='task'){root.append(div('gate',h(2,'Математический антракт'),p('Назначенные задания нужно завершить до следующей сцены.'),btn('Вернуться к заданию',()=>{deferred=false;showTask()},'primary')));}
 if(s.phase==='early'||s.phase==='late')root.append(verdictPanel());
 if(s.phase==='note')root.append(div('gate',h(2,'Заметка в папку'),p('Что тебя насторожило? Не вводите личные данные.'),textarea(pendingNote??s.note,v=>{pendingNote=v;clearTimeout(draftTimer);draftTimer=setTimeout(()=>mutate(()=>{},false),280)},{rows:4,maxlength:1500}),div('row',btn('Продолжить',safe(()=>mutate(n=>leaveGate(n,verdictList))),'primary'))));
 // The card itself is noninteractive at mandatory gates.
}
function showHistory(chapter=s.scene){const sc=SCENES[chapter-1],beats=sc.beats.slice(0,chapter===s.scene?storyBeatIndex(s,SCENES)+1:sc.beats.length).filter(x=>!x.skip);const entries=beats.map(x=>p((x.who?x.who+': ':'')+(x.displayText??x.text)));openModal('История диалогов',field('Открытая сцена',select(String(chapter),Object.fromEntries(SCENES.slice(0,s.scene).map(c=>[String(c.id),c.id+'. '+c.title])),v=>showHistory(Number(v)))),div('evidence-layout',img(beats.at(-1).frame,ART[beats.at(-1).frame].description),div('history',...entries)),btn('Закрыть',closeModal))}
function mathText(text){const node=div('math-text');const re=/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/g;for(const part of String(text).split(re)){if(!part)continue;const display=part.startsWith('$$')||part.startsWith('\\[');if((part.startsWith('$')||part.startsWith('\\(')||part.startsWith('\\['))&&globalThis.katex){const cut=part.startsWith('$$')||part.startsWith('\\')?2:1,span=el('span',{class:display?'math-display':''});try{katex.render(part.slice(cut,-cut),span,{output:'mathml',displayMode:display,trust:false,throwOnError:true,strict:'ignore'});node.append(span)}catch{node.append(document.createTextNode(part))}}else node.append(document.createTextNode(part))}return node}
function showTask(){
 if(!s||s.phase!=='task'||paused||(!owned&&!memory))return;
 const t=currentTask(s);if(!t){mutate(n=>completePoint(n,cardList));return}
 const d=s.draft.id===t.id?s.draft:{id:t.id,value:'',selected:[],hintCount:0,feedback:''};let value=pendingDraft?.value??d.value,chosen=pendingDraft?.selected??d.selected;
 const control=['singleChoice','multipleChoice'].includes(t.type)?div('options',...t.options.map(o=>el('label',{class:'choice'},el('input',{type:t.type==='singleChoice'?'radio':'checkbox',name:'answer',checked:chosen.includes(o.id),onchange:e=>{chosen=t.type==='singleChoice'?[o.id]:e.target.checked?[...chosen,o.id]:chosen.filter(id=>id!==o.id);saveDraft({selected:chosen})}}),mathText(o.text)))):field(t.type==='manual'?'Решение (необязательно)':t.type==='sequence'||t.type==='unorderedNumbers'?'Ответы через точку с запятой':'Ответ',input(value,v=>{value=v;saveDraft({value})},{autocomplete:'off',onkeydown:e=>{if(e.key==='Enter'&&t.type!=='manual'){e.preventDefault();submit(false)}}}));
 let submitting=false,hinting=false;
 const submit=safe(async manual=>{if(submitting||hinting)return;submitting=true;try{if(manual&&!confirm('Преподаватель подтверждает решение?'))return;const answer=['singleChoice','multipleChoice'].includes(t.type)?chosen:value;const ok=await mutate(n=>{const r=submitAnswer(n,t.id,answer,manual);if(r==='correct'&&!currentTask(n))completePoint(n,cardList)},false);if(ok){closeModal();render();if(s.phase==='task')showTask()}}finally{submitting=false}});
 const hints=t.hints.slice(0,d.hintCount);
 openModal('Математический антракт №'+s.scene,div('math-layout',div('fox',img('R'+String(s.scene).padStart(2,'0'),'Эмоция Рыжевского'),p('Рыжевский','muted small')),div('task-body',p(SCENES[s.scene-1].point,'muted'),p('Задание '+(s.assignment.selected.indexOf(t.id)+1)+' из '+s.assignment.selected.length,'eyebrow'),mathText(t.prompt),...t.images.map(im=>el('img',{src:im.dataUrl,alt:im.alt,class:'task-image'})),control,...hints.map(x=>div('hint',mathText(x))),p(d.feedback||'','feedback'),div('row',t.type==='manual'?btn('Подтвердить преподавателем',()=>submit(true),'primary'):btn('Проверить',()=>submit(false),'primary'),d.hintCount<t.hints.length?btn('Подсказка',safe(async()=>{if(hinting||submitting)return;hinting=true;try{if(await mutate(n=>{const dr=ensureDraft(n);if(dr?.id!==t.id||n.draft.hintCount>=t.hints.length)return;taskResult(n,t.id).hints.push(n.draft.hintCount+1);n.draft.hintCount++},false))showTask()}finally{hinting=false}})):null,btn('Отложить',safe(async()=>{await flush();deferred=true;closeModal();render()})),s.opened.length?btn('Улики',safe(async()=>{await flush();showFolder()})):null))));
}
function showFolder(){
 if(!s)return;
 const list=cardList.filter(e=>s.opened.includes(e.id));
 const links=list.map(e=>btn(clueLabel(e),()=>showEvidence(e)));
 openModal('Папка расследования · '+list.length+'/9',links.length?div('clue-grid',...links):p('Пока нет улик. Они будут появляться по ходу расследования.'),s.phase==='task'?btn('К заданию',()=>{closeModal();deferred=false;showTask()},'primary'):null,btn('Закрыть',closeModal))
}
function showEvidence(e){
 if(!s.opened.includes(e.id))return;
 const details=div('evidence-text',h(3,e.title),p(e.text));
 if(e.id==='E06')details.append(div('table-wrap',el('table',{},el('thead',{},el('tr',{},['День','Операция','Приход','Расход','Остаток'].map(x=>el('th',{},x)))),el('tbody',{},INV.table.map(r=>el('tr',{},r.map(c=>el('td',{},c))))))),p('Чек Л-03: дорожное манто, получатель Барыш, сумма 450. Снятие 500 — назначение не подтверждено.'));
 openModal(clueLabel(e),div('evidence-layout',img(e.id,ART[e.id].description),details),btn('Назад к папке',showFolder,'primary'))
}
function verdictPanel(){
 const early=s.phase==='early',vs=early?verdictList.slice(0,4):verdictList;
 const panel=div('gate',h(2,early?'Самостоятельная версия':'Итоговая версия'),p(early?'Выберите выводы и подтверждающие материалы до публичного разоблачения.':'Дополните расследование сведениями о судьбе денег.'),s.assignment.preview?p('Учительский просмотр: выводы можно пропустить.','muted'):null);
 for(const v of vs){
  const prior=s.verdicts[v.id],draft=pendingVerdicts[v.id]||s.verdictDrafts[v.id]||prior;let option=draft?.option??-1,evidence=new Set(draft?.evidence||[]);const saveChoice=()=>{pendingVerdicts[v.id]={option,evidence:[...evidence]};clearTimeout(draftTimer);draftTimer=setTimeout(()=>mutate(()=>{},false),280)};
  const feedback=p(prior?(verdictOK(s,v)?'Обосновано':prior.feedback||'Нужно уточнить'):'','feedback');
  const radio=div('options',...v.options.map((o,i)=>el('label',{class:'choice'},el('input',{type:'radio',name:v.id,checked:option===i,onchange:()=>{option=i;saveChoice()}}),o.text)));
  const ev=div('evidence-options',...cardList.filter(e=>s.opened.includes(e.id)).map(e=>el('label',{class:'choice'},el('input',{type:'checkbox',checked:evidence.has(e.id),onchange:x=>{x.target.checked?evidence.add(e.id):evidence.delete(e.id);saveChoice()}}),clueLabel(e),btn('Осмотреть',()=>showEvidence(e)))));
  panel.append(div('verdict',h(3,v.question),radio,h(4,'Подтверждающие материалы'),ev,feedback,div('row',btn('Проверить вывод',safe(async()=>{if(option<0){feedback.textContent='Выберите вариант.';return;}await mutate(n=>{const r={option,evidence:[...evidence]};n.verdicts[v.id]=r;r.feedback=verdictOK(n,v)?'Обосновано':v.options[option]?.correct?'Проверь, все ли части вывода подтверждены.':v.options[option]?.feedback;},true)}),'primary'),btn('Сюжетная подсказка',safe(async()=>{if(await mutate(n=>n.storyHints++,false))feedback.textContent=v.hint})))))
 }
 panel.append(btn('Продолжить',safe(async()=>{if(!s.assignment.preview&&!vs.every(v=>verdictOK(s,v))){say('Обоснуйте все обязательные выводы.');return}await mutate(n=>leaveGate(n,verdictList));}),'primary'))
 return panel
}
function showMenu(){paused=true;flush();openModal('Меню',notice?p(notice,'feedback'):null,btn('Продолжить',safe(async()=>{await flush();paused=false;timeCategory=phaseTime();last=performance.now();closeModal();if(currentTask(s)&&!deferred)showTask()}),'primary'),btn('Педагогический отчёт',()=>{closeModal();screen='report';render()}),btn('Редактор банка',()=>{closeModal();openEditor('game')}),btn('Экспорт сессии',exportSession),unsaved&&owned&&db?btn('Повторить сохранение',safe(async()=>{validateSave(unsaved,SCENES,cardList,verdictList);const r=await sessionTransaction(db,s.id,owner,revision,'save',unsaved);s=r.state;revision=r.rev;unsaved=null;notice='';say('Сохранено');closeModal();paused=false;render()})):null,btn('Импорт сессии',safe(importSession)),btn('Размер текста',()=>{scale=scale===1?1.2:scale===1.2?1.5:1;document.documentElement.style.setProperty('--scale',scale);layoutStory?.()}),btn('Словарик',()=>openModal('Словарик',p('Маржинальность — доля выбранного вида прибыли в выручке. Амортизация — распределение стоимости актива по сроку использования. Ликвидность — возможность быстро обменять актив на деньги. Вклад и выплата — разные операции.'),btn('Назад',showMenu))),unsaved&&!owned?btn('Продолжить без автосохранения',()=>{if(confirm('Продолжить только в памяти? Экспортируйте резервную копию перед выходом.')){s=unsaved;unsaved=null;memory=true;notice='Только в памяти. Экспортируйте сессию.';closeModal();paused=false;render()}}):null,!owned&&!memory?btn('Принять управление',safe(async()=>{if(confirm('Переключить управление на эту вкладку?'))await resumeSession(s.id,true)})):null,btn('На главную',safe(async()=>{await flush();goHome()})))}
function postGame(){
 if(s.phase==='credits'){root.append(div('credits',h(1,'В джазе только булочки'),p('Никто не совершенен'),p('UROCK · Тушёвка'),btn('Фотографии Алисы',safe(()=>mutate(n=>{n.phase='album';n.album=0})),'primary')));return}
 if(s.phase==='album'){const f=INV.photos[s.album];root.append(div('album',img('P'+String(s.album+1).padStart(2,'0'),f.description),h(2,f.title),p(f.description,'caption'),div('row',btn('Назад',safe(()=>mutate(n=>n.album--)), '',s.album===0),btn(s.album===7?'Завершить':'Следующая фотография',safe(()=>mutate(n=>{if(n.album===7)n.phase='done';else n.album++})),'primary'))));return}
 root.append(div('credits',h(1,'Конец'),btn('Отчёт преподавателя',()=>{screen='report';render()},'primary'),btn('На главную',goHome)))
}
function leaveEditor(){screen=editFrom;if(screen==='game'){paused=false;timeCategory=phaseTime();last=performance.now()}render();if(screen==='game'&&currentTask(s)&&!deferred)showTask()}
function openEditor(from){editFrom=from;edit=clone(bank);editIndex=0;screen='editor';render()}
function renderEditor(){
 const b=edit,t=b.tasks[editIndex];let probe='';
 const error=p('','feedback');function problem(e){error.textContent=e.message||String(e);}
 const toolbar=div('row',btn('Добавить задачу',()=>{if(b.tasks.length>=100){problem('Максимум 100');return}b.tasks.push(newTask());b.settings.count=b.tasks.length;editIndex=b.tasks.length-1;render()},'primary'),btn('Импорт JSON/CSV/TSV',safe(async()=>{const f=await upload('.json,.csv,.tsv');if(!f)return;if(f.size>20*1024*1024)throw Error('Больше 20 МБ');try{const txt=await f.text();const next=/\.json$/i.test(f.name)?validateBank(JSON.parse(txt)):bankFromTable(txt,/\.tsv$/i.test(f.name)?'\t':',');if(b.tasks.length&&!confirm('Заменить банк в редакторе?'))return;edit=next;editIndex=0;render()}catch(e){problem(e)}})),btn('Массовая вставка TSV',()=>{let raw='';openModal('Массовая вставка',p('По одной задаче: условие [Tab] ответ [Tab] тип.'),textarea('',v=>raw=v,{rows:8}),btn('Вставить',safe(()=>{const next=bankFromTable(raw,'\t');if(b.tasks.length&&!confirm('Заменить банк в редакторе?'))return;edit=next;editIndex=0;closeModal();render()}),'primary'),btn('Отмена',closeModal))}),btn('Экспорт JSON',safe(()=>exportBank(b))));
 let form=div('editor-form',p('Добавьте задачи или импортируйте банк преподавателя. Сюжет не зависит от темы.'));
 if(t){
  const ansHelp=['singleChoice','multipleChoice'].includes(t.type)?'Правильные ID вариантов через ;':'Допустимые ответы через ;. Для последовательности и набора — отдельные значения.';
  const move=by=>{const i=editIndex+by;[b.tasks[editIndex],b.tasks[i]]=[b.tasks[i],b.tasks[editIndex]];editIndex=i;render()};
  form=div('editor-form',div('row',h(2,'Задание '+(editIndex+1)),btn('↑',()=>move(-1),'',editIndex===0),btn('↓',()=>move(1),'',editIndex===b.tasks.length-1),btn('Копия',()=>{if(b.tasks.length>=100)return;const x=clone(t);x.id=crypto.randomUUID();b.tasks.splice(++editIndex,0,x);b.settings.count=b.tasks.length;render()}),btn('Удалить',()=>{if(!confirm('Удалить задачу из банка?'))return;b.tasks.splice(editIndex,1);editIndex=Math.max(0,editIndex-1);b.settings.count=Math.min(b.settings.count,b.tasks.length);render()})),
  field('Тема',input(t.topic||'',v=>t.topic=v)),field('Условие',textarea(t.prompt,v=>t.prompt=v,{rows:4})),field('Тип проверки',select(t.type,TYPES,v=>{t.type=v;if(v.includes('Choice')&&(!t.options||!t.options.length))t.options=[{id:'A',text:''},{id:'B',text:''}];render()})),
  ['singleChoice','multipleChoice'].includes(t.type)?field('Варианты (ID | текст, по строке)',textarea((t.options||[]).map(o=>o.id+' | '+o.text).join('\n'),v=>t.options=v.split('\n').filter(Boolean).map(x=>{const [id,...txt]=x.split('|');return {id:id.trim(),text:txt.join('|').trim()}}))):null,
  t.type!=='manual'?field('Правильный ответ',textarea(t.answers.join('; '),v=>t.answers=v.split(';').map(x=>x.trim())),ansHelp):null,
  t.type==='text'?el('label',{class:'choice'},el('input',{type:'checkbox',checked:!!t.caseSensitive,onchange:e=>t.caseSensitive=e.target.checked}),'Учитывать регистр'):null,
  field('Подсказки (до 3, по одной на строку)',textarea(t.hints.join('\n'),v=>t.hints=v.split('\n').filter(Boolean))),
  h(3,'Изображения'),...t.images.map((im,i)=>div('row',el('img',{src:im.dataUrl,alt:im.alt,class:'editor-image'}),field('Описание',input(im.alt,v=>im.alt=v)),btn('Удалить',()=>{t.images.splice(i,1);render()}))),
  div('row',btn('Добавить изображение',safe(async()=>{const f=await upload('image/png,image/jpeg,image/webp');if(!f)return;await addEditorImage(f,t);render()})),btn('Предпросмотр',()=>openModal('Предпросмотр',mathText(t.prompt),...t.images.map(im=>el('img',{src:im.dataUrl,alt:im.alt,class:'task-image'})),...(t.options||[]).map(o=>mathText(o.id+' · '+o.text)),btn('Закрыть',closeModal)))),
  field('Пробный ответ (для вариантов ID через ;)',input('',v=>probe=v)),btn('Проверить пробный ответ',()=>{try{validateBank(b);const v=t.type.includes('Choice')?probe.split(';').map(x=>x.trim()).filter(Boolean):probe;error.textContent='Результат: '+answerStatus[check(t,v)]}catch(e){problem(e)}}));
 }
 root.append(div('editor',div('row',h(1,'Банк преподавателя'),btn('Назад',()=>{if(confirm('Выйти без сохранения изменений банка?')){leaveEditor()}})),p('Изменения банка действуют только для новых прохождений.','muted'),div('settings-row',field('Название банка',input(b.title,v=>b.title=v)),field('Количество заданий',input(String(b.settings.count),v=>b.settings.count=Number(v),{type:'number',min:0,max:b.tasks.length})),el('label',{class:'choice'},el('input',{type:'checkbox',checked:b.settings.shuffle,onchange:e=>b.settings.shuffle=e.target.checked}),'Перемешать один раз')),toolbar,div('editor-grid',div('task-list',...b.tasks.map((x,i)=>btn((i+1)+'. '+(x.prompt.slice(0,55)||'Новое задание'),()=>{editIndex=i;render()},i===editIndex?'selected':''))),form),error,btn('Сохранить банк',safe(async()=>{try{validateBank(b);if(db)await writeRecord(db,'bank',b);else if(!confirm('Банк останется только в памяти этой страницы. Сохранить?'))return;bank=clone(b);leaveEditor();say(db?'Банк сохранён.':'Банк хранится только до закрытия страницы.')}catch(e){problem(e)}}),'primary')));
}
async function addEditorImage(f,t){if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>2*1024*1024)throw Error('PNG/JPEG/WebP до 2 МБ');const dataUrl=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(f)});t.images.push({dataUrl,alt:'Рисунок к заданию'})}
document.addEventListener('paste',safe(async e=>{if(screen!=='editor'||!edit?.tasks[editIndex])return;const im=[...e.clipboardData.items].find(x=>x.kind==='file'&&x.type.startsWith('image/'));if(im){e.preventDefault();await addEditorImage(im.getAsFile(),edit.tasks[editIndex]);render()}}));
function csvCell(x){const t=String(x??'');return '"'+(/^[\s]*[=+\-@]/.test(t)?"'"+t:t).replaceAll('"','""')+'"'}
function renderReport(){
 if(!s){goHome();return}
 const a=s.assignment;
 const rows=a.selected.map((id,i)=>{const t=a.bank.tasks.find(x=>x.id===id),r=result(s,id);return [i+1,t.prompt,r?.solved?(r.manual?'Подтверждено':'Решено'):'Не завершено',r?.attempts?.length||0,r?.hints?.length||0,Math.round(r?.seconds||0),(r?.attempts||[]).map(x=>String(x.value)+' ('+(answerStatus[x.status]||'—')+')').join(' | ')]});
 const n=rows.filter(x=>['Решено','Подтверждено'].includes(x[2])).length,headers=['№','Задание','Статус','Попытки','Подсказки','Секунды','Ответы'];const v=verdictList.filter(x=>verdictOK(s,x)).length;
 const versionRows=verdictList.map(v=>{const early=s.early?.verdicts?.[v.id],late=s.verdicts[v.id];return [v.question,early?v.options[early.option]?.text+' ('+early.evidence.map(clueName).join(', ')+')':'—',late?v.options[late.option]?.text+' ('+late.evidence.map(clueName).join(', ')+')':'—']});
 const stats=[['Решено',n+'/'+rows.length],['Улики',s.opened.length+'/9'],['Выводы',v+'/5'],['Ранняя версия',s.early?s.early.correct+'/4':'не зафиксирована'],['Сюжетные подсказки',s.storyHints],['Учебное время (мин)',Math.round(s.times.active/60)],['Пауза (мин)',Math.round(s.times.paused/60)],['Скрытая вкладка (мин)',Math.round(s.times.hidden/60)]];
 root.append(div('report',h(1,'Педагогический отчёт'),p(a.preview?'Учительский просмотр, не ученический результат':s.alias||'Ученик'),p('Банк: '+a.bank.title),div('stats',...stats.map(([k,x])=>div('stat',el('strong',{},x),p(k,'muted')))),s.note?p('Промежуточная заметка: '+s.note):null,p('Время — оценка открытого этапа, не точное измерение умственной работы.','muted'),div('table-wrap',el('table',{},el('thead',{},el('tr',{},headers.map(x=>el('th',{},x)))),el('tbody',{},rows.map(r=>el('tr',{},r.map(c=>el('td',{},c))))))),h(2,'Версии расследования'),div('table-wrap',el('table',{},el('thead',{},el('tr',{},['Вопрос','Ранняя версия','Итоговая версия'].map(x=>el('th',{},x)))),el('tbody',{},versionRows.map(r=>el('tr',{},r.map(c=>el('td',{},c))))))),div('row',btn('CSV',()=>download('bulochki-report.csv','\uFEFF'+[headers,...rows,[],...stats,[],['Вопрос','Ранняя версия','Итоговая версия'],...versionRows].map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv')),btn('Печать / PDF',()=>print()),btn('Экспорт сессии',exportSession),btn('Вернуться',()=>{screen='game';paused=false;timeCategory=phaseTime();last=performance.now();render();if(currentTask(s)&&!deferred)showTask()}))))
}
modal.addEventListener('cancel',e=>{e.preventDefault();const task=!!currentTask(s||{});if(task)deferred=true;flush();closeModal();paused=false;timeCategory=phaseTime();last=performance.now();if(task)render()});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){if(screen==='game'&&s?.phase==='story'&&!modal.open&&!['INPUT','TEXTAREA','BUTTON','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();root.querySelector('.speech-card')?.click()}}});
setInterval(()=>{if(screen==='game'&&s&&(owned||memory)&&!busy&&!['credits','album','done'].includes(s.phase))flush()},10000);
document.addEventListener('visibilitychange',()=>{flush();last=performance.now()});
window.addEventListener('resize',()=>layoutStory?.());
window.addEventListener('pagehide',()=>{if(s&&owned&&db&&!unsaved){const n=clone(s);accrue(n);flushPending(n);sessionTransaction(db,n.id,owner,revision,'save',n).then(x=>sessionTransaction(db,n.id,owner,x.rev,'release')).catch(()=>{});}});
async function init(){
 try{db=await openDB();const oldBank=await readRecord(db,'bank');if(oldBank)bank=validateBank(oldBank);savedIds=await readRecord(db,'sessions')||[]}
 catch(e){db=null;say('Не удалось открыть хранилище сохранений. При необходимости используйте экспорт сессии.')}
 render();
}
init();
