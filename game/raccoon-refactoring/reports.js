/* Read-only report builders and external-file consistency validation. */
(function(g){
 'use strict';
 function summary(parts){const rs=parts.flatMap(p=>p.results);return {parts:parts.length,completed:parts.filter(p=>p.status==='completed').length,closedEarly:parts.filter(p=>p.status==='closed').length,total:rs.length,fixed:rs.filter(r=>r.fixed).length,attempts:rs.reduce((n,r)=>n+r.attempts.length,0),firstCorrect:rs.filter(r=>r.attempts[0]?.result==='correct').length,hints:rs.reduce((n,r)=>n+r.hints.length,0),activeSeconds:parts.reduce((n,p)=>n+p.activeSeconds,0)}}
 function object(a){const R=g.Refactor,tasks=new Map(a.bank.tasks.map(t=>[t.id,t]));const parts=a.parts.map(pt=>({partId:pt.partId,status:R.statusOf(pt),total:pt.docs.length,fixed:pt.docs.filter(d=>d.fixed).length,activeSeconds:pt.activeSeconds,results:pt.docs.map(d=>({taskId:d.taskId,taskType:tasks.get(d.taskId)?.type,bugId:d.bugId,fixed:d.fixed,first:d.attempts[0]||null,attempts:d.attempts,hints:d.hints,usedHints:d.hints.map(index=>({index,text:tasks.get(d.taskId)?.hints[index]??''}))}))}));return {kind:'report',schemaVersion:1,assignmentId:a.assignmentId,bankHash:a.bankHash,isDemo:a.isDemo,nickname:a.nickname||'',summary:{...summary(parts),assignmentCompleted:R.completed(a),finalState:R.finalState(a),homeOffset:a.homeOffset},parts}}
 // External reports are not signed and contain no answer key. Validate only
 // facts that can be cross-checked from the file; never treat it as progress.
 const EXTERNAL='Внешний файл (не проверен)';
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const id=x=>typeof x==='string'&&x.length>0&&x.length<=256;
 const taskId=x=>typeof x==='string'&&x.length>0&&!['__proto__','constructor','prototype'].includes(x);
 const nonnegative=x=>Number.isFinite(x)&&x>=0;
 const types=['number','text','unorderedNumbers','sequence','singleChoice','multipleChoice'];
 const statuses=['not-started','in-progress','completed','closed'];
 const ensure=(ok,where,why)=>{if(!ok)throw Error('Некорректный отчёт: '+where+' — '+why+'.')};
 function imported(b){
  const root='файл';
  ensure(record(b)&&b.kind==='report'&&b.schemaVersion===1,root,'нужен отчёт версии 1');
  ensure(id(b.assignmentId)&&typeof b.bankHash==='string'&&/^[a-f0-9]{64}$/.test(b.bankHash)&&typeof b.isDemo==='boolean',root,'неверные ID, хэш или роль');
  ensure(b.nickname===undefined||typeof b.nickname==='string'&&b.nickname.length<=80,root,'неверный псевдоним');
  ensure(Array.isArray(b.parts)&&b.parts.length>=1&&b.parts.length<=100,root,'ожидается от 1 до 100 частей');
  const partsSeen=new Set(),tasksSeen=new Set(),attemptsSeen=new Set(),opsSeen=new Set();
  function unique(set,key,where,kind){
   ensure(!set.has(key),where,'повтор '+kind);set.add(key);
  }
  function attempt(a,where,type){
   ensure(record(a)&&id(a.attemptId)&&['correct','wrong'].includes(a.result)&&nonnegative(a.time),where,'неверная попытка');
   ensure(a.operationId===undefined||id(a.operationId)&&a.operationId!==a.attemptId,where,'неверный ID операции');
   const v=a.value,choice=type==='singleChoice'||type==='multipleChoice';
   ensure(typeof v==='string'||Array.isArray(v)&&v.length>0&&v.every(x=>typeof x==='string')&&new Set(v).size===v.length&&(type===undefined||choice),where,'неверный формат ответа');
   if(type==='number')ensure(decimal(v)!==null,where,'числовой ответ не является числом');
   if(type==='text')ensure(v.trim().length>0,where,'пустой текстовый ответ');
   if(type==='sequence'||type==='unorderedNumbers'){
    const values=list(v);
    ensure(values.length>0,where,'пустой список ответов');
    if(type==='unorderedNumbers'){
     const ns=values.map(decimal);
     ensure(ns.every(x=>x!==null)&&new Set(ns).size===ns.length,where,'неверный набор чисел');
    }
   }
   if(type==='singleChoice'&&a.result==='correct'&&Array.isArray(v))ensure(v.length===1,where,'верный ответ с несколькими вариантами');
   if(choice)ensure(Array.isArray(v)?v.every(x=>x.length>0):v.length>0,where,'пустой ID варианта');
   return {attemptId:a.attemptId,...(a.operationId===undefined?{}:{operationId:a.operationId}),time:a.time,value:Array.isArray(v)?[...v]:v,result:a.result};
  }
  let legacyStatus=false;
  const parts=b.parts.map((pt,i)=>{
   const where='часть '+(i+1),bugsSeen=new Set();
   ensure(record(pt)&&id(pt.partId),where,'неверный ID части');
   unique(partsSeen,pt.partId,where,'ID части');
   ensure(Number.isInteger(pt.total)&&pt.total>=1&&pt.total<=36&&Number.isInteger(pt.fixed)&&pt.fixed>=0&&pt.fixed<=pt.total&&nonnegative(pt.activeSeconds),where,'неверные счётчики или активное время');
   ensure(Array.isArray(pt.results)&&pt.results.length===pt.total,where,'число результатов не совпадает с количеством заданий');
   const results=pt.results.map((r,j)=>{
    const at=where+', задание '+(j+1);
    ensure(record(r)&&taskId(r.taskId)&&g.Refactor.ORDER.includes(r.bugId)&&typeof r.fixed==='boolean',at,'неверные ID задания, сцена или признак исправления');
    ensure(r.taskType===undefined||types.includes(r.taskType),at,'неизвестный тип задания');
    unique(tasksSeen,r.taskId,at,'ID задания');
    ensure(tasksSeen.size<=100,at,'в назначении больше 100 заданий');
    unique(bugsSeen,r.bugId,at,'сцены внутри части');
    ensure(Array.isArray(r.attempts),at,'нет списка попыток');
    let fixed=false;
    const attempts=r.attempts.map((a,k)=>{
     const pos=at+', попытка '+(k+1);
     ensure(!fixed,pos,'попытка после правильного ответа');
     const entry=attempt(a,pos,r.taskType);
     unique(attemptsSeen,entry.attemptId,pos,'ID попытки');
     unique(opsSeen,entry.operationId??entry.attemptId,pos,'ID операции');
     fixed=entry.result==='correct';return entry;
    });
    ensure(r.fixed===fixed,at,'признак исправления не совпадает с попытками');
    const first=attempts[0]??null;
    if(r.first!==undefined){
     const recorded=r.first===null?null:attempt(r.first,at+', первая попытка',r.taskType);
     ensure(g.Refactor.canonical(recorded)===g.Refactor.canonical(first),at,'первая попытка не совпадает с журналом');
    }
    ensure(Array.isArray(r.hints)&&r.hints.length<=3&&new Set(r.hints).size===r.hints.length&&r.hints.every(h=>Number.isInteger(h)&&h>=0&&h<3),at,'неверные или повторяющиеся номера подсказок');
    let usedHints;
    if(r.usedHints!==undefined){
     ensure(Array.isArray(r.usedHints)&&r.usedHints.length===r.hints.length,at,'число текстов подсказок не совпадает');
     usedHints=r.usedHints.map((h,k)=>{
      ensure(record(h)&&h.index===r.hints[k]&&typeof h.text==='string'&&h.text.length<=12000,at,'текст подсказки не соответствует её номеру');
      return {index:h.index,text:h.text};
     });
    }
    return {taskId:r.taskId,...(r.taskType===undefined?{}:{taskType:r.taskType}),bugId:r.bugId,fixed,first,attempts,hints:[...r.hints],...(usedHints===undefined?{}:{usedHints})};
   });
   ensure(results.filter(r=>r.fixed).length===pt.fixed,where,'число исправлений не совпадает с результатами');
   const all=pt.fixed===pt.total,hasActivity=pt.activeSeconds>0||results.some(r=>r.attempts.length||r.hints.length);
   let status=pt.status;
   if(status===undefined){legacyStatus=true;if(all)status='completed'}
   else{
    ensure(statuses.includes(status),where,'неизвестный статус части');
    ensure((status==='completed')===all,where,'статус завершения противоречит результатам');
    ensure(status!=='not-started'||!hasActivity,where,'не начатая часть содержит активность');
    ensure(status!=='closed'||!b.isDemo,where,'демо не закрывается досрочно');
   }
   return {partId:pt.partId,...(status===undefined?{}:{status}),total:pt.total,fixed:pt.fixed,activeSeconds:pt.activeSeconds,results};
  });
  const ss=summary(parts),completed=ss.completed===ss.parts;
  ensure(Number.isFinite(ss.activeSeconds),root,'суммарное активное время выходит за допустимые пределы');
  const normalized={...ss,assignmentCompleted:completed};
  if(b.summary!==undefined){
   ensure(record(b.summary),'сводка','ожидается объект');
   for(const [key,value] of Object.entries(ss))if(Object.hasOwn(b.summary,key)){
    const actual=b.summary[key];
    // Tolerate only floating-point roundoff, not rounded/fabricated counts.
    ensure(key==='activeSeconds'?nonnegative(actual)&&Math.abs(actual-value)<=8*Number.EPSILON*Math.max(1,value):actual===value,'сводка','поле '+key+' не совпадает с результатами');
   }
   if(Object.hasOwn(b.summary,'assignmentCompleted'))ensure(b.summary.assignmentCompleted===completed,'сводка','неверный признак завершения назначения');
   if(Object.hasOwn(b.summary,'finalState')){
    const state=b.summary.finalState;
    ensure(completed?['finalPending','finalShown'].includes(state):state==='incomplete','сводка','финал противоречит завершению назначения');
    normalized.finalState=state;
   }
   if(Object.hasOwn(b.summary,'homeOffset')){
    const offset=b.summary.homeOffset;
    ensure(normalized.finalState===undefined?offset===0||completed&&offset===.02:offset===(normalized.finalState==='finalShown'?.02:0),'сводка','смещение табуреточки противоречит финалу');
    normalized.homeOffset=offset;
   }
  }
  // Whitelist canonical fields, leaving absent legacy fields absent. Never
  // trust a source marker supplied by the file itself.
  return {report:{kind:'report',schemaVersion:1,assignmentId:b.assignmentId,bankHash:b.bankHash,isDemo:b.isDemo,nickname:b.nickname??'',origin:'external-file',summary:normalized,parts},legacyStatus};
 }
 const NUMERIC=Symbol('typed decimal');
 function csvCell(v){if(v&&typeof v==='object'&&v[NUMERIC]!==undefined)return v[NUMERIC];if(typeof v==='number'&&Number.isFinite(v))return String(v);let x=String(v??'');if(/^\s*[=+\-@\t\r]/.test(x))x="'"+x;return '"'+x.replaceAll('"','""')+'"'}
 function answer(r,at){const v=at.value;if(r.taskType==='number'&&typeof v==='string'){const n=decimal(v);if(n!==null)return {[NUMERIC]:n}}return Array.isArray(v)?v.join('; '):v}

 function csv(report){
  const labels={'not-started':'Не начата','in-progress':'В процессе','completed':'Завершена','closed':'Закрыта досрочно'},s=summary(report.parts);
  const rows=[['Назначение','Псевдоним','Роль','Часть','Статус','Задание','Баг','Исправлено','Активное время части (с)','Номер попытки','Ответ','Результат','Подсказки','Первая попытка','Тексты подсказок','Всего заданий','Всего исправлено','Всего попыток','Активное время всего (с)']];
  report.parts.forEach((pt,i)=>pt.results.forEach(r=>{const prefix=[report.assignmentId,report.nickname||'',report.isDemo?'DEMO':'Учебное',i+1,labels[pt.status]||'Сохранено',r.taskId,r.bugId,r.fixed?'Да':'Нет',Math.round(pt.activeSeconds*1000)/1000],suffix=[r.hints.length,r.attempts[0]?.result||'',(r.usedHints||[]).map(h=>(h.index+1)+'. '+h.text).join('\n'),s.total,s.fixed,s.attempts,Math.round(s.activeSeconds*1000)/1000];if(!r.attempts.length)rows.push([...prefix,'','','',...suffix]);else r.attempts.forEach((at,j)=>rows.push([...prefix,j+1,answer(r,at),at.result,...suffix]))}));
  if(report.origin==='external-file'){rows[0].push('Источник отчёта');for(const row of rows.slice(1))row.push(EXTERNAL)}
  return '\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')
 }
 g.Reports={summary,object,imported,EXTERNAL,csv,csvCell,answer};
})(globalThis);
