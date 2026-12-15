'use strict';
const storageKey='bear.logs.v1.journey';
const defaults=()=>({reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,sound:false});
const fresh=(prefs=defaults())=>({schemaVersion:2,eventId:null,autoWalk:false,powerSeen:false,resuming:false,earlyEnd:false,legacyE4:{},route:0,plan:[],cursor:0,location:0,scene:'home',paused:false,scrollSeen:[],scrollSection:0,labs:[{},{},{},{},{}],rewards:[],records:{},reviewVisits:[],finished:false,seed:1,prefs,help:false,position:0,speech:0,readingInvite:false,retry:null,extra:null});
const scenes=['home','prologue','road','scroll','practice','reward','finalIntro','final','epilogue'];
const emptyRecord=()=>({draft:{},attempts:[],formats:[],hints:0,solved:false,support:false,skipped:false,reviewed:false});
const record=id=>S.records[id]??=emptyRecord();
const active=()=>S.plan.length>0;
const view=()=>S.paused?'home':S.retry?bank[S.retry].group===5?'final':'practice':S.scene;
const original=()=>S.retry||S.plan[S.cursor];
const idNow=()=>S.extra||original();
const current=()=>bank[idNow()];
const itemsFor=g=>S.plan.filter(id=>bank[id].group===g);
const totalDone=()=>S.plan.filter(id=>S.records[id]?.solved).length;
const marked=r=>r?.support||r?.hints>0;
function pending(){
 const required=routePlans[3].filter(id=>id[0]!=='X'||S.route===3||S.plan.includes(id));
 return required.filter(id=>!S.records[id]?.solved)
}
const completion=()=>!S.finished?'В процессе':S.route===1||pending().length?'Завершено частично':'Завершено полностью';
const assisted=()=>Object.values(S.records).some(marked);
function status(r){
 if(r?.carried&&!r.solved)return 'Число перенесено, преобразование не подтверждено';
 if(r?.unverified&&!r.solved&&!r.attempts.length)return 'Не проверено после переноса';
 if(r?.reviewed)return r.solved?'Решено после разбора':'Разобрано с помощью';
 if(r?.skipped)return 'Пропущено';
 if(!r?.solved)return r?.attempts.length?'Пока не решено':'Не проверено';
 if(r.carried)return marked(r)?'Решено с помощью, число перенесено':'Решено, число перенесено';
 if(marked(r))return 'С подсказкой или свитком';
 return r.attempts.length===1?'С первого раза самостоятельно':'Исправлено самостоятельно'
}
function review(i){
 S.reviewVisits.push({scroll:i,task:['practice','final'].includes(view())?idNow():null});
 if(['practice','final'].includes(view())&&!record(idNow()).solved)record(idNow()).support=true;
 save()
}
function report(){
 const entries=routePlans[3].filter(id=>id[0]!=='X'||S.route===3||S.plan.includes(id)).flatMap(id=>[id,...(S.records['R'+id]?['R'+id]:[])]);
 const errors={},lines=[],needs=new Set(),missing=[];
 let formats=0,mistakes=0;
 const planName=routes[S.route]+(S.plan.join()===routePlans[S.route].join()?'':' · свой выбор');
 lines.push('Мишка. Путь к вершинам логарифмов',planName+' · '+completion(),
 'Помощь при решении — '+(assisted()?'использовалась.':'не использовалась.'),
 'Осталось подтвердить — '+(pending().map(id=>id+' '+bank[id].skill.toLowerCase()).join(', ')||'нет')+'.',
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
    if(!r?.solved&&!r?.attempts.length&&!r?.reviewed)missing.push(id+' '+t.skill.toLowerCase());
    if(!r?.solved||marked(r)||wrong.length)needs.add(t.skill.toLowerCase())
   }
   lines.push(line)
  }
 }
 for(const [id,r] of Object.entries(S.legacyE4)){
  lines.push('Архив '+id+' до разделения · попыток '+r.attempts.length+' · ошибок '+r.attempts.filter(a=>!a.correct).length+
    ' · подсказок '+r.hints+'. Архивные попытки учитываются отдельно.')
 }
 lines.push('\nОшибочных попыток — '+mistakes+'. Ошибок формата — '+formats+'.');
 for(const [k,n] of Object.entries(errors))lines.push(k+' × '+n+' · '+codes[k]);
 lines.push('Без проверки — '+(missing.join(', ')||'нет')+'.');
 lines.push(needs.size?'На следующем занятии стоит разобрать или повторить следующие навыки — '+[...needs].join(', ')+'.':'На следующем занятии предложите новые примеры без опоры на свитки.');
 return lines.join('\n')
}
function mathPlain(s){return s.replace(/L\{([^}]+)\}/g,'log_($1) ').replace(/\^\[([^\]]+)\]/g,'^($1)')}
function infoFinal(){
 const off=pending();
 return '<p>Верных ответов в маршруте — '+totalDone()+' из '+S.plan.length+'.</p>'+
  (assisted()?'<p>Часть заданий выполнена с помощью.</p>':'')+
  (off.length?'<details class="plans"><summary>Осталось проверить · '+off.length+'</summary><p>'+
    off.map(id=>id+' · '+bank[id].skill).join('<br>')+'</p></details>':'')
}
