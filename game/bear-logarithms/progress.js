'use strict';
const storageKey='bear.logs.v1.journey';
const defaults=()=>({reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,sound:false});
const fresh=(prefs=defaults())=>({schemaVersion:1,route:0,plan:[],cursor:0,location:0,scene:'home',paused:false,scrollSeen:[],scrollSection:0,labs:[{},{},{},{},{}],rewards:[],records:{},reviewVisits:[],finished:false,seed:1,prefs,help:false,position:0,speech:0,readingInvite:false,retry:null,extra:null});
const scenes=['home','prologue','road','scroll','practice','reward','finalIntro','final','epilogue'];
let storageOk=true;
function warn(msg){document.querySelector('#warning').textContent=msg}
function restore(){
 try{
  const raw=localStorage.getItem(storageKey);
  if(!raw)return fresh();
  const s=JSON.parse(raw);
  if(!s||s.schemaVersion!==1||!scenes.includes(s.scene)||!Array.isArray(s.plan)||!s.plan.every(id=>routePlans[3].includes(id))||
    new Set(s.plan).size!==s.plan.length||!Number.isInteger(s.cursor)||s.cursor<0||s.cursor>s.plan.length||
    !Number.isInteger(s.location)||s.location<0||s.location>4||!s.prefs||!s.records||!Array.isArray(s.scrollSeen)||
    !Number.isInteger(s.route)||s.route<0||s.route>3||!s.scrollSeen.every(i=>Number.isInteger(i)&&i>=0&&i<5)||
    !Array.isArray(s.rewards)||!s.rewards.every(i=>Number.isInteger(i)&&i>=0&&i<5)||!Array.isArray(s.reviewVisits)||s.labs?.length!==5||!s.labs.every(o=>o&&typeof o==='object')||
    !Number.isInteger(s.scrollSection)||s.scrollSection<0||s.scrollSection>3||!Number.isFinite(s.position)||
    Object.entries(s.records).some(([id,r])=>!bank[id]||!r||!r.draft||typeof r.draft!=='object'||!Array.isArray(r.attempts)||r.attempts.some(a=>!a||!Array.isArray(a.fields)||!Array.isArray(a.errors))||!Array.isArray(r.formats)||
    !Number.isInteger(r.hints)||r.hints<0||r.hints>3)||s.retry&&!s.plan.includes(s.retry)||s.extra&&s.extra!=='R'+(s.retry||s.plan[s.cursor])||
    ['road','practice','scroll','final','finalIntro'].includes(s.scene)&&!s.plan[s.cursor])throw Error('state');
  // Earlier saves have no dialogue cursor. Keep anyone already walking on the path.
  const limit=s.scene==='prologue'?3:1;
  if(!Number.isInteger(s.speech)||s.speech<0||s.speech>limit)s.speech=s.scene==='road'&&s.position>0?1:0;
  s.readingInvite=s.scene==='prologue'&&s.speech===0&&s.readingInvite===true;
  s.prefs.sound=false;
  return s
 }catch(e){
  if(e.name==='SecurityError'){storageOk=false;warn('Хранилище недоступно. Прогресс останется только до закрытия страницы.')}
  else warn('Сохранение повреждено. Новый маршрут заменит его.');
  return fresh()
 }
}
let S=restore();
function save(){
 if(!storageOk)return;
 try{localStorage.setItem(storageKey,JSON.stringify(S))}
 catch{storageOk=false;warn('Сохранение недоступно. Не закрывай страницу до конца занятия.')}
}
const active=()=>S.plan.length>0;
const view=()=>S.paused?'home':S.retry?bank[S.retry].group===5?'final':'practice':S.scene;
const original=()=>S.retry||S.plan[S.cursor];
const idNow=()=>S.extra||original();
const current=()=>bank[idNow()];
const record=id=>S.records[id]??={draft:{},attempts:[],formats:[],hints:0,solved:false,support:false,skipped:false,reviewed:false};
const itemsFor=g=>S.plan.filter(id=>bank[id].group===g);
const totalDone=()=>S.plan.filter(id=>S.records[id]?.solved).length;
const marked=r=>r?.support||r?.hints>0;
function status(r){
 if(r?.reviewed)return 'Разобрано с помощью';
 if(r?.skipped)return 'Пропущено';
 if(!r?.solved)return r?.attempts.length?'Пока не решено':'Не проверено';
 if(marked(r))return 'С подсказкой или свитком';
 return r.attempts.length===1?'С первого раза самостоятельно':'Исправлено самостоятельно'
}
function review(i){
 S.reviewVisits.push({scroll:i,task:['practice','final'].includes(view())?idNow():null});
 if(['practice','final'].includes(view())&&!record(idNow()).solved)record(idNow()).support=true;
 save()
}
function report(){
 const entries=routePlans[3].filter(id=>id[0]!=='X'||S.plan.includes(id)).flatMap(id=>[id,...(S.records['R'+id]?['R'+id]:[])]);
 const errors={},lines=[],needs=new Set(),missing=[];
 let formats=0,mistakes=0;
 const planName=routes[S.route]+(S.plan.join()===routePlans[S.route].join()?'':' · свой выбор');
 lines.push('Мишка. Путь к вершинам логарифмов',planName+' · '+(S.finished?'Маршрут завершён':'Занятие продолжается'),
 'Верных ответов в плане '+totalDone()+' из '+S.plan.length+'. Аналоги учитываются отдельно.',
 'Открытые свитки — '+(S.scrollSeen.map(i=>romans[i]).join(', ')||'пока нет')+'. Повторных обращений — '+S.reviewVisits.length+'.');
 for(let g=0;g<6;g++){
  lines.push('\n'+topics[g].toUpperCase());
  for(const id of entries.filter(id=>bank[id].group===g)){
   const r=S.records[id],t=bank[id],inPlan=S.plan.includes(id),extra=id.startsWith('R');
   const wrong=(r?.attempts||[]).filter(a=>!a.correct);
   formats+=r?.formats.length||0;
   mistakes+=wrong.length;
   for(const a of wrong)for(const e of a.errors)errors[e]=(errors[e]||0)+1;
   let line=(extra?'  Аналог '+id.slice(1):id)+' · '+t.skill+' — '+status(r);
   if(!extra&&!inPlan)line+=' (вне маршрута)';
   if(r){
    line+=' · ошибок '+wrong.length+' · формат '+r.formats.length;
    if(r.hints)line+=' · подсказок '+r.hints;
    if(r.support)line+=' · с опорой';
    if(r.skipped&&r.reviewed)line+=' · пропущено';
    if(g===5&&r.attempts.length>0&&t.fields.length>1){
     const last=r.attempts.at(-1);
     line+='\n  '+t.fields.map((f,j)=>mathPlain(f.label)+' — '+(last.fields[j]?'верно':'проверить')).join(', ')
    }
   }
   if(!extra){
    if(!r?.attempts.length&&!r?.reviewed)missing.push(id+' '+t.skill.toLowerCase());
    if(!r?.solved||marked(r)||wrong.length)needs.add(t.skill.toLowerCase())
   }
   lines.push(line)
  }
 }
 lines.push('\nОшибочных попыток — '+mistakes+'. Ошибок формата — '+formats+'.');
 for(const [k,n] of Object.entries(errors))lines.push(k+' × '+n+' · '+codes[k]);
 lines.push('Без проверки — '+(missing.join(', ')||'нет')+'.');
 lines.push(needs.size?'На следующем занятии стоит разобрать или повторить следующие навыки — '+[...needs].join(', ')+'.':'На следующем занятии предложите новые примеры без опоры на свитки.');
 return lines.join('\n')
}
function mathPlain(s){return s.replace(/L\{([^}]+)\}/g,'log_($1) ').replace(/\^\[([^\]]+)\]/g,'^($1)')}
function infoFinal(){
 const off=routePlans[0].filter(id=>!S.records[id]?.solved&&!S.records[id]?.reviewed);
 return '<p>Верных ответов в маршруте — '+totalDone()+' из '+S.plan.length+'.</p>'+(off.length?'<p>Осталось проверить · '+[...new Set(off.map(id=>bank[id].skill.toLowerCase()))].join(', ')+'.</p>':'')+
 (finals.some(id=>marked(S.records[id]))?'<p>В итоговой проверке использовалась помощь.</p>':'')
}
