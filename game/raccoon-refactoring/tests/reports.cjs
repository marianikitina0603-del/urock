const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
for(const f of ['bank-donor.js','model.js','reports.js'])vm.runInThisContext(fs.readFileSync(__dirname+'/../'+f,'utf8'));
const R=globalThis.Refactor,Rep=globalThis.Reports;
const task=(id,type='number',answers=['-2'],options=[])=>({id,type,prompt:'Задача '+id,answers,options,hints:['Первый шаг','Второй шаг','Третий шаг'],images:[]});
const bank=tasks=>({schemaVersion:1,title:'report-test',tasks,settings:{count:tasks.length,shuffle:false,frequency:'normal'}});
function make(n=4,L=2,algorithm=R.NORMATIVE_ALGORITHM){
 let a=R.createAssignment(bank(Array.from({length:n},(_,i)=>task('task-'+i))),L,false,algorithm);
 a.bankHash='a'.repeat(64);a.nickname='=1+1';return a;
}
function solve(a,i,j,value='-2',time=1000){const p=a.parts[i],d=p.docs[j];return R.applyAttempt(a,p.partId,d.taskId,value,crypto.randomUUID(),time).next}
function sample(){
 let a=make();a.parts[0].activeSeconds=12.25;a.parts[0].docs[0].hints=[0,2];
 a=solve(a,0,0,'0');a=solve(a,0,0);a=solve(a,0,1);a=solve(a,1,1,'0');a.parts[1].closedEarly=true;
 return Rep.object(a);
}
const result=b=>b.parts[0].results[0];
test('report round trip, local object unchanged, repeats of same bug in different parts allowed, external only CSV source',()=>{
 const b=sample(),s=JSON.stringify(b);const {report,legacyStatus}=Rep.imported(b);
 assert.equal(JSON.stringify(b),s);assert(!legacyStatus);assert.equal(report.origin,'external-file');assert.deepEqual(report.summary,b.summary);assert.deepEqual(report.parts,b.parts);
 assert.equal(b.parts[0].results[0].bugId,b.parts[1].results[0].bugId);
 assert(!Rep.csv(b).includes('Источник отчёта'));assert(Rep.csv(report).includes('Источник отчёта'));assert(Rep.csv(report).includes(Rep.EXTERNAL));assert.deepEqual(Rep.imported(report).report,report);
});
test('all statuses, hint-only, draft-only in-progress, completion/final pending and shown',()=>{
 let a=make(5,1);a=solve(a,0,0);a.parts[1].docs[0].draft='черновик';a.parts[2].docs[0].hints=[0];a.parts[3].closedEarly=true;
 const {report}=Rep.imported(Rep.object(a));assert.deepEqual(report.parts.map(p=>p.status),['completed','in-progress','in-progress','closed','not-started']);
 a=make(2,1);a=solve(a,0,0);a=solve(a,1,0);assert.equal(Rep.imported(Rep.object(a)).report.summary.finalState,'finalPending');
 assert(R.finishFinale(a));assert.equal(Rep.imported(Rep.object(a)).report.summary.homeOffset,.02);
});
test('historical P0 report without status, summary, nickname, type or usedHints; earlier P1 partial summary',()=>{
 const b=sample();
 delete b.summary;delete b.nickname;
 for(const p of b.parts){delete p.status;for(const r of p.results){delete r.taskType;delete r.usedHints}}
 const {report,legacyStatus}=Rep.imported(b);assert(legacyStatus);assert.equal(report.parts[0].status,'completed');assert.equal(report.parts[1].status,undefined);assert.equal(report.summary.completed,1);assert.equal(report.summary.closedEarly,0);
 assert.equal(report.summary.finalState,undefined);assert(Rep.imported(report).legacyStatus);
 const p1=sample();p1.summary={parts:2,completed:1,closedEarly:1,activeSeconds:12.25};assert.equal(Rep.imported(p1).report.summary.attempts,4);
});
test('all six real answer types, legacy archived scenes, maximum 100 tasks and 36 in a part',()=>{
 const opts=[{id:'A',text:'a'},{id:'B',text:'b'},{id:'C',text:'c'}];
 const entries=[[task('a'),' -2 '],[task('b','text',['x<a']),'x<a'],[task('c','unorderedNumbers',['-2','3']),'3;−2'],[task('d','sequence',['a','b']),'a;b'],[task('e','singleChoice',['B'],opts),['B']],[task('f','multipleChoice',['A','C'],opts),['C','A']]];
 const bn=bank(entries.map(([t])=>t));let a=R.createAssignment(bn,6);a.bankHash='b'.repeat(64);
 for(const [i,[t,v]] of entries.entries())a=solve(a,0,i,v);
 assert.equal(Rep.imported(Rep.object(a)).report.summary.fixed,6);
 for(const L of [1,34,36]){
  a=make(100,L);
  for(const p of a.parts)for(const d of p.docs)if(R.RETIRED_IDS.includes(d.bugId))a=R.applyAttempt(a,p.partId,d.taskId,'-2',crypto.randomUUID()).next;
  // for-of holds old immutable references but IDs are preserved
  assert(R.verifySnapshot(a));assert.equal(Rep.imported(Rep.object(a)).report.summary.total,100);
 }
});
const cases=[
 ['schema',b=>b.schemaVersion=2,'версии 1'],
 ['hash type',b=>b.bankHash=['a'.repeat(64)],'хэш'],
 ['nickname object',b=>b.nickname={},'псевдоним'],
 ['duplicate part',b=>b.parts[1].partId=b.parts[0].partId,'повтор ID части'],
 ['duplicate task across parts',b=>b.parts[1].results[0].taskId=result(b).taskId,'повтор ID задания'],
 ['duplicate scene inside part',b=>b.parts[0].results[1].bugId=result(b).bugId,'повтор сцены'],
 ['unknown scene',b=>result(b).bugId='Q99','сцена'],
 ['unknown type',b=>result(b).taskType='manual','тип задания'],
 ['fixed total',b=>b.parts[0].fixed=1,'число исправлений'],
 ['fixed flag',b=>result(b).fixed=false,'признак исправления'],
 ['correct followed by wrong',b=>result(b).attempts.push({...result(b).attempts[0],attemptId:'new',operationId:'new-op'}),'после правильного'],
 ['correct followed by correct',b=>result(b).attempts.push({...result(b).attempts[1],attemptId:'new',operationId:'new-op'}),'после правильного'],
 ['duplicate attempts',b=>b.parts[0].results[1].attempts[0].attemptId=result(b).attempts[0].attemptId,'повтор ID попытки'],
 ['duplicate ops',b=>b.parts[0].results[1].attempts[0].operationId=result(b).attempts[0].operationId,'повтор ID операции'],
 ['negative time',b=>result(b).attempts[0].time=-5,'неверная попытка'],
 ['format result',b=>result(b).attempts[0].result='format','неверная попытка'],
 ['invalid numerical value',b=>result(b).attempts[0].value='=1+1','числовой ответ'],
 ['forged first',b=>result(b).first={...result(b).first,result:'correct'},'первая попытка'],
 ['duplicate hints',b=>result(b).hints=[0,0],'номера подсказок'],
 ['hint out of bounds',b=>result(b).hints=[0,4],'номера подсказок'],
 ['hint text mismatch',b=>result(b).usedHints[1].index=0,'номер'],
 ['unknown status',b=>b.parts[0].status='passed','неизвестный статус'],
 ['completed but not fixed',b=>b.parts[1].status='completed','завершения'],
 ['closed but fixed',b=>b.parts[0].status='closed','завершения'],
 ['not started but attempts',b=>b.parts[1].status='not-started','активность'],
 ['demo with early closure',b=>b.isDemo=true,'демо'],
 ['incorrect summary attempts',b=>b.summary.attempts=0,'поле attempts'],
 ['incorrect summary time',b=>b.summary.activeSeconds=22,'поле activeSeconds'],
 ['incorrect summary first',b=>b.summary.firstCorrect=99,'поле firstCorrect'],
 ['incorrect summary fixed',b=>b.summary.fixed=99,'поле fixed'],
 ['incorrect assignment complete',b=>b.summary.assignmentCompleted=true,'завершения назначения'],
 ['impossible finale',b=>b.summary.finalState='finalShown','финал'],
 ['impossible offset',b=>b.summary.homeOffset=.02,'смещение'],
 ['summary not object',b=>b.summary=[],'сводка']
];
for(const [name,edit,needle] of cases)test('reject '+name,()=>{const b=sample();edit(b);assert.throws(()=>Rep.imported(b),new RegExp(needle))});
test('total task limit across parts, not just per part',()=>{
 const b=Rep.object(make(100,1));const dup=structuredClone(b.parts[0]);dup.partId='extra';dup.results[0].taskId='extra';b.parts[1].results.push(dup.results[0]);b.parts[1].results[1].bugId='P07';b.parts[1].total=2;assert.throws(()=>Rep.imported(b),/больше 100 заданий/);
});
test('origin cannot be spoofed; unknown fields stripped; formula prefixes in external text still escaped',()=>{
 const b=sample();b.origin='local';b.untrusted={data:'fake'};const r=result(b);r.taskType='text';r.attempts[0].value='=HYPERLINK("x")';r.first=structuredClone(r.attempts[0]);r.taskId='  @x';r.usedHints[0].text='  +text';const {report}=Rep.imported(b);
 assert.equal(report.origin,'external-file');assert(!Object.hasOwn(report,'untrusted'));const csv=Rep.csv(report);assert(csv.includes('"\'  @x"'));assert(csv.includes('"\'=HYPERLINK(""x"")"'));assert(csv.includes(Rep.EXTERNAL));
});
