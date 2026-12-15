'use strict';
// A single active slot. Archives are never searched or automatically restored.
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const between=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
const distinct=(a,test)=>Array.isArray(a)&&a.every(test)&&new Set(a).size===a.length;
const flags=(o,names)=>names.every(k=>typeof o[k]==='boolean');
const numericDraft=x=>typeof x==='string'&&x.length<=24;
const legacyId=id=>id==='E4'||id==='RE4';
function validField(f,suffix,v){
 if(f.kind==='domain'){
  if(/^[lruv]Inf$/.test(suffix))return typeof v==='boolean';
  if(/^[lruv]C$/.test(suffix))return v===''||v==='1';
  if(suffix==='mode')return v==='one'||v==='two';
  return /^(?:[lruv]|ex)$/.test(suffix)&&numericDraft(v)
 }
 if(suffix)return false;
 if(f.kind==='choice')return f.options.includes(v);
 if(f.kind==='many')return distinct(v,n=>between(n,f.options.length-1));
 return numericDraft(v)
}
function validRecord(id,r){
 const old=legacyId(id),fields=old?[num(0),num(0)]:bank[id]?.fields;
 if(!fields||!object(r)||!object(r.draft)||!flags(r,['solved','support','skipped','reviewed'])||
  !between(r.hints,3)||!Array.isArray(r.formats)||!r.formats.every(i=>between(i,fields.length-1))||
  !Array.isArray(r.attempts)||r.solved&&r.skipped)return false;
 if(!Object.entries(r.draft).every(([k,v])=>/^f\d/.test(k)&&fields[k[1]]&&validField(fields[k[1]],k.slice(2),v)))return false;
 if(!r.attempts.every(a=>object(a)&&flags(a,['correct','support'])&&
   (old&&a.fields==null||Array.isArray(a.fields)&&(old?a.fields.length<=2:a.fields.length===fields.length)&&
    a.fields.every(f=>typeof f==='boolean'||old&&f===null)&&(old||a.correct===a.fields.every(Boolean)))&&
   Array.isArray(a.errors)&&a.errors.every(k=>typeof k==='string'&&Object.hasOwn(codes,k))))return false;
 if(old)return true;
 if('carried' in r&&(!id.match(/^R?E4[ab]$/)||r.carried!==true||
   rational(r.draft[id.endsWith('b')?'f1':'f0'])!==String(fields.at(-1).key)))return false;
 if('unverified' in r&&typeof r.unverified!=='boolean')return false;
 return !r.solved||!!(check(bank[id],r.draft).correct&&(r.attempts.at(-1)?.correct||r.carried&&id.endsWith('a')))
}
function validLab(d,i){
 const domain=[
  {a:'2 3 4 1/2',k:'-3 -2 -1 0 1 2 3',role:'0 1 2'},
  {a:'−2 0 1/2 1 2 3',b:'−4 0 1 4 1/4',L:'0 1',M:'0 1',R:'0 1'},
  {a:'2 3 1/2',k:'-2 -1 0 1 2'},
  {a:'2 3 1/2 1/3',x:'1/9 1/4 1/2 1 2 4 9',y:'1/9 1/4 1/2 1 2 4 9'},
  {rule:'0 1 2 3 4',op:'0 1 2 3 4',eq:'0 1 2 3'}
 ][i];
 domain.trial=i===3?'0 1':'0 1 2';
 return object(d)&&Object.entries(d).every(([k,v])=>Object.hasOwn(domain,k)&&domain[k].split(' ').includes(v))
}
function requireState(ok){if(!ok)throw Error('Несовместимое сохранение')}
function migrate(s){
 // Preserve original attempts once. An old score alone does not establish either field.
 const oldIndex=s.plan.indexOf('E4');
 requireState(distinct(s.plan,id=>id==='E4'||routePlans[3].includes(id)&&!id.startsWith('E4'))&&between(s.cursor,s.plan.length));
 const oldCurrent=s.plan[s.cursor],oldRetry=s.retry;
 s.legacyE4={};
 if(oldIndex!==-1){
  s.plan.splice(oldIndex,1,'E4a','E4b');
  if(s.cursor>oldIndex)s.cursor++;
  for(const id of ['E4','RE4']){
   const r=s.records[id];
   if(!r)continue;
   if(object(r)&&r.draft==null)r.draft={};
   requireState(validRecord(id,r));
   s.legacyE4[id]=r;delete s.records[id];
   for(const [j,suffix] of ['a','b'].entries()){
    const k=id+suffix,part=emptyRecord(),v=r.draft['f'+j];
    const confirmed=r.attempts.at(-1)?.fields?.[j]===true&&rational(v)===String(bank[k].fields.at(-1).key);
    part.support=!!marked(r);part.skipped=r.skipped;
    if(confirmed){
     part.draft['f'+j]=v;part.carried=true;
     if(!j){part.solved=true;part.skipped=false}
    }else{
     part.unverified=true;
     if(v!=null)part.draft['f'+j]=v
    }
    s.records[k]=part
   }
  }
  if(s.cursor>oldIndex){
   for(const k of ['E4a','E4b']){
    const r=s.records[k]??=emptyRecord();
    if(!r.solved){r.skipped=true;r.unverified=true}
   }
  }
  if(oldCurrent==='E4'&&s.records.E4a?.solved)s.cursor++;
  if(oldRetry==='E4')s.retry=s.records.E4a?.solved?'E4b':'E4a';
  if(s.extra==='RE4'){
   requireState((oldRetry||oldCurrent)==='E4');
   s.extra='R'+(s.retry||s.plan[s.cursor])
  }
 }
 s.schemaVersion=2;s.eventId=null;s.autoWalk=false;s.earlyEnd=false;s.resuming=false;s.powerSeen=false;
 s.speech??=s.scene==='road'&&s.position>0?1:0;
 s.readingInvite??=false;
 return s
}
function decode(raw){
 let s=JSON.parse(raw);
 requireState(object(s)&&[1,2].includes(s.schemaVersion)&&Array.isArray(s.plan)&&object(s.records));
 const migrated=s.schemaVersion===1;
 if(migrated)s=migrate(s);
 const stage=i=>between(i,4),inPlan=id=>typeof id==='string'&&s.plan.includes(id.replace(/^R/,''));
 requireState(scenes.includes(s.scene)&&between(s.route,3)&&between(s.cursor,s.plan.length)&&stage(s.location)&&
  distinct(s.plan,id=>routePlans[3].includes(id))&&(s.scene==='home')===!s.plan.length&&
  object(s.prefs)&&flags(s.prefs,['reduce','sound'])&&flags(s,['paused','help','finished','readingInvite','autoWalk','earlyEnd','powerSeen','resuming'])&&
  (s.scene==='epilogue')===s.finished&&(!s.earlyEnd||s.finished)&&
  between(s.scrollSection,3)&&between(s.speech,s.scene==='prologue'?3:1)&&
  (!s.readingInvite||s.scene==='prologue'&&!s.speech)&&Number.isFinite(s.position)&&s.position>=0&&s.position<=1&&
  (!s.autoWalk||s.scene==='road'&&s.speech===1)&&Number.isSafeInteger(s.seed)&&
  (migrated||typeof s.eventId==='string'&&s.eventId.length>0&&s.eventId.length<120)&&
  distinct(s.scrollSeen,stage)&&distinct(s.rewards,stage)&&Array.isArray(s.labs)&&s.labs.length===5&&s.labs.every(validLab)&&
  object(s.legacyE4)&&Object.entries(s.legacyE4).every(([id,r])=>legacyId(id)&&s.plan.includes('E4a')&&s.plan.includes('E4b')&&validRecord(id,r))&&
  Object.entries(s.records).every(([id,r])=>inPlan(id)&&validRecord(id,r))&&
  Array.isArray(s.reviewVisits)&&s.reviewVisits.every(v=>object(v)&&s.scrollSeen.includes(v.scroll)&&
   (v.task===null||inPlan(v.task)||legacyId(v.task)&&s.plan.includes('E4a')))&&
  (s.retry===null||s.plan.includes(s.retry))&&(s.extra===null||s.extra==='R'+(s.retry||s.plan[s.cursor])&&inPlan(s.extra)));
 const g=bank[s.plan[s.cursor]]?.group;
 if(['road','scroll','practice'].includes(s.scene))requireState(g===s.location);
 if(['finalIntro','final'].includes(s.scene))requireState(g===5);
 if(['scroll','practice'].includes(s.scene))requireState(s.scrollSeen.includes(g));
 const groupsInPlan=new Set(s.plan.map(id=>bank[id].group));
 requireState(s.scrollSeen.every(i=>groupsInPlan.has(i))&&
  s.rewards.every(i=>s.scrollSeen.includes(i)||i===4&&groupsInPlan.has(5)));
 if(s.scene==='reward')requireState(s.rewards.includes(s.location));
 if(s.retry)requireState(bank[s.retry].group===5||s.scrollSeen.includes(bank[s.retry].group));
 if(s.extra)requireState(s.retry||['practice','final'].includes(s.scene));
 s.prefs.sound=false;
 return {state:s,migrated}
}

let storageOk=true,issue=null,isTransitioning=false,dirty=false,serial=0;
function warn(msg){document.querySelector('#warning').textContent=msg}
function memoryMode(){
 storageOk=false;
 warn('Без сохранения · при обновлении прогресс исчезнет.')
}
function restore(){
 let raw;
 try{raw=localStorage.getItem(storageKey)}
 catch{memoryMode();return fresh()}
 if(raw===null)return fresh();
 try{
  const {state,migrated}=decode(raw);
  dirty=migrated;
  return state
 }catch{
  const backup=storageKey+'.corrupted.'+Date.now();
  issue={type:'read',raw,backup:false};
  try{localStorage.setItem(backup,raw);issue.backup=true}catch{}
  return fresh()
 }
}
let S=restore();
function save(){
 dirty=true;
 if(!isTransitioning)flush()
}
function flush(){
 if(!dirty||issue)return;
 dirty=false;
 S.eventId=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+(++serial)+'-'+Math.random().toString(36).slice(2);
 if(!storageOk)return;
 try{localStorage.setItem(storageKey,JSON.stringify(S))}
 catch{issue={type:'write'};storageDialog()}
}
// All mutations inside one UI action share a single committed event.
function transition(fn){
 if(isTransitioning||issue)return;
 isTransitioning=true;
 try{fn();flush()}
 finally{isTransitioning=false}
}

function storageDialog(reset=false){
 const box=document.querySelector('#storageIssue'),read=issue.type==='read';
 const title=reset?'Сбросить сохранение?':read?'Не удалось открыть сохранение':'Не удалось сохранить изменения';
 const text=reset?'Будут удалены результаты этой игры в этом браузере.':
  read?'Данные повреждены или записаны другой версией. Исходник оставлен на месте. '+(issue.backup?'Создана резервная копия.':'Записать резервную копию не удалось.'):
  'Последние изменения есть только на этой странице. Освободи место и повтори запись или продолжи без сохранения.';
 box.innerHTML='<section class="paper pop"><h2 id="storageTitle">'+title+'</h2><p>'+text+'</p>'+
  actions(reset?B('cancelReset','Отмена')+B('discard','Сбросить','danger'):
   primary('retryStorage',read?'Повторить чтение':'Повторить запись')+B('memory','Играть без сохранения')+
   (read?B('downloadRaw','Скачать исходник')+B('confirmReset','Сбросить…','danger'):''))+'</section>';
 if(!box.open)box.showModal();
 box.querySelector('button').focus()
}
function mountStorage(){
 const box=document.querySelector('#storageIssue');
 box.oncancel=e=>{e.preventDefault();storageDialog()};
 box.onclick=e=>{
  const action=e.target.closest('button')?.dataset.action;
  if(!action||!issue)return;
  e.stopPropagation();
  if(action==='confirmReset'||action==='cancelReset'){storageDialog(action==='confirmReset');return}
  if(action==='downloadRaw'){
   const a=document.createElement('a');a.download='bear-logarithms-backup.json';
   a.href=URL.createObjectURL(new Blob([issue.raw],{type:'application/json'}));a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),2000);return
  }
  if(action==='memory'){issue=null;memoryMode();box.close();return}
  if(issue.type==='write'){
   try{localStorage.setItem(storageKey,JSON.stringify(S));issue=null;box.close()}
   catch{box.querySelector('p').textContent='Запись снова не удалась. Прогресс пока только на этой странице.'}
   return
  }
  try{
   if(action==='discard'){localStorage.removeItem(storageKey);S=fresh()}
   else{
    const raw=localStorage.getItem(storageKey);
    const recovered=decode(raw);S=recovered.state;dirty=recovered.migrated
   }
  }catch{box.querySelector('p').textContent='Восстановить данные пока не удалось. Исходник сохранён.';return}
  issue=null;box.close();routeSet(S.route);transition(render)
 };
 if(issue)storageDialog()
}
