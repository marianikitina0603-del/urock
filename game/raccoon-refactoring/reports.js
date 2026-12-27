/* Export-only report builders. The bank snapshot and attempts remain immutable. */
(function(g){
 'use strict';
 function summary(parts){const rs=parts.flatMap(p=>p.results);return {parts:parts.length,completed:parts.filter(p=>p.status==='completed').length,closedEarly:parts.filter(p=>p.status==='closed').length,total:rs.length,fixed:rs.filter(r=>r.fixed).length,attempts:rs.reduce((n,r)=>n+r.attempts.length,0),firstCorrect:rs.filter(r=>r.attempts[0]?.result==='correct').length,hints:rs.reduce((n,r)=>n+r.hints.length,0),activeSeconds:parts.reduce((n,p)=>n+p.activeSeconds,0)}}
 function object(a){const R=g.Refactor,tasks=new Map(a.bank.tasks.map(t=>[t.id,t]));const parts=a.parts.map(pt=>({partId:pt.partId,status:R.statusOf(pt),total:pt.docs.length,fixed:pt.docs.filter(d=>d.fixed).length,activeSeconds:pt.activeSeconds,results:pt.docs.map(d=>({taskId:d.taskId,taskType:tasks.get(d.taskId)?.type,bugId:d.bugId,fixed:d.fixed,first:d.attempts[0]||null,attempts:d.attempts,hints:d.hints,usedHints:d.hints.map(index=>({index,text:tasks.get(d.taskId)?.hints[index]??''}))}))}));return {kind:'report',schemaVersion:1,assignmentId:a.assignmentId,bankHash:a.bankHash,isDemo:a.isDemo,nickname:a.nickname||'',summary:{...summary(parts),assignmentCompleted:R.completed(a),finalState:R.finalState(a),homeOffset:a.homeOffset},parts}}
 const NUMERIC=Symbol('typed decimal');
 function csvCell(v){if(v&&typeof v==='object'&&v[NUMERIC]!==undefined)return v[NUMERIC];if(typeof v==='number'&&Number.isFinite(v))return String(v);let x=String(v??'');if(/^\s*[=+\-@\t\r]/.test(x))x="'"+x;return '"'+x.replaceAll('"','""')+'"'}
 function answer(r,at){const v=at.value;if(r.taskType==='number'&&typeof v==='string'){const n=decimal(v);if(n!==null)return {[NUMERIC]:n}}return Array.isArray(v)?v.join('; '):v}

 function csv(report){
  const labels={'not-started':'Не начата','in-progress':'В процессе','completed':'Завершена','closed':'Закрыта досрочно'},s=summary(report.parts);
  const rows=[['Назначение','Псевдоним','Роль','Часть','Статус','Задание','Баг','Исправлено','Активное время части (с)','Номер попытки','Ответ','Результат','Подсказки','Первая попытка','Тексты подсказок','Всего заданий','Всего исправлено','Всего попыток','Активное время всего (с)']];
  report.parts.forEach((pt,i)=>pt.results.forEach(r=>{const prefix=[report.assignmentId,report.nickname||'',report.isDemo?'DEMO':'Учебное',i+1,labels[pt.status]||'Сохранено',r.taskId,r.bugId,r.fixed?'Да':'Нет',Math.round(pt.activeSeconds*1000)/1000],suffix=[r.hints.length,r.attempts[0]?.result||'',(r.usedHints||[]).map(h=>(h.index+1)+'. '+h.text).join('\n'),s.total,s.fixed,s.attempts,Math.round(s.activeSeconds*1000)/1000];if(!r.attempts.length)rows.push([...prefix,'','','',...suffix]);else r.attempts.forEach((at,j)=>rows.push([...prefix,j+1,answer(r,at),at.result,...suffix]))}));
  return '\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')
 }
 g.Reports={summary,object,csv,csvCell,answer};
})(globalThis);
