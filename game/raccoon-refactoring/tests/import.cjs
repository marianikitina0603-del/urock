const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync(__dirname+'/../bank-donor.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../model.js','utf8'));
const R=globalThis.Refactor;
const task=(id,prompt='2+3',type='number',answers=['5'],extra={})=>({id,prompt,type,answers,options:[],hints:[],images:[],...extra});
const bank=(tasks,extra={})=>({schemaVersion:1,title:'Тест: x<a',tasks,settings:{count:tasks.length,shuffle:false,frequency:'normal'},...extra});
const json=b=>R.parseImportText(JSON.stringify(b),'json');
async function pkg(algorithm=R.SCENARIO){const b=bank([task('q1'),task('q2')]);if(algorithm===R.SCENARIO)b.scenePlan=[['T04','P01']];const a=R.createAssignment(b,2,false,algorithm);return {kind:'assignment',schemaVersion:1,assignmentId:a.assignmentId,algorithm,L:a.L,isDemo:false,nickname:'Тест',bank:b,bankHash:await R.hash(b),parts:a.parts.map(pt=>({partId:pt.partId,mapping:pt.docs.map(d=>({taskId:d.taskId,bugId:d.bugId}))}))}}
test('D-2: inequality strings in title, condition, hints, options and answers; no HTML false positive',()=>{
 const prompts=['x<a','b<a','2<a','a<a','y<b','x<a+1','x<a и x>b','\\(x<a\\)','x < a, a>0','a<div+1','x<img+2','x<а'];
 const ts=prompts.map((p,i)=>task('q'+i,p));ts.push(task('text','Запиши неравенство','text',['x<a'],{hints:['x<a']}),task('choice','Выбери','singleChoice',['yes'],{options:[{id:'yes',text:'x<a'},{id:'no',text:'x>b'}]}));
 const pr=json(bank(ts)).preview;assert.equal(pr.rejected.length,0);assert.deepEqual(pr.bank.tasks,ts);assert.equal(check(ts.at(-2),'x<a'),'correct');assert.equal(check(ts.at(-2),'x>a'),'wrong');assert.equal(check(ts.at(-1),['yes']),'correct');
});
test('D-2: actual dangerous tags and JS still rejected; original indices',()=>{
 const bad=['<script>alert(1)</script>','<IMG src=x onerror=alert(1)>','<a href="javascript:alert(1)">x</a>','<a href="https://example.com">x</a>','<svg onload=x>','</div>','<iframe src=x />','<style>','javascript : alert(1)'];
 const ts=[task('first','x<a'),...bad.map((p,i)=>task('b'+i,p)),task('last','x<b')];let pr=json(bank(ts)).preview;assert.deepEqual(pr.acceptedIndices,[1,11]);assert.deepEqual(pr.rejected.map(x=>x.index),[2,3,4,5,6,7,8,9,10]);assert(pr.rejected.every(x=>/HTML\/JS/.test(x.reason)));assert.throws(()=>json(bank([],{title:'<img src=x>'})),/HTML\/JS/);
 const dangerous=JSON.parse('{"__proto__":{"polluted":true}}');pr=json(bank([task('bad','1','number',['5'],dangerous),task('ok')])).preview;assert.equal(pr.rejected.length,1);assert.equal(pr.bank.tasks.length,1);assert.equal({}.polluted,undefined);
});
test('D-4: malformed root JSON and diagnostics localized; invalid top-level kinds rejected',()=>{
 for(const val of ['null','[]','"test"','5','true'])assert.throws(()=>R.parseImportText(val,'json'),/объект JSON/);
 for(const val of ['','{bad','{"a":}'])assert.throws(()=>R.parseImportText(val,'json'),/корректным JSON/);
 assert.throws(()=>json({kind:'damaged-progress'}),/диагностический резерв/);assert.throws(()=>json({...bank([]),kind:'unknown'}),/банк UROCK/);assert.throws(()=>R.parseImportText('', 'txt'),/JSON, CSV и TSV/);
});
test('CSV / TSV: physical line numbers across headers, blank and multiline fields; partial content errors',()=>{
 for(const sep of [',',';','\t']){let txt=['условие'+sep+'ответ'+sep+'тип','','"x<a\nи y<b"'+sep+'5'+sep+'number','неверный'+sep+'abc'+sep+'number','варианты'+sep+'A'+sep+'singleChoice','верный'+sep+'0'+sep+'number'].join('\r\n');const pr=R.parseImportText(txt,sep==='\t'?'tsv':'csv').preview;assert.equal(pr.sourceKind,'row');assert.deepEqual(pr.acceptedIndices,[3,7]);assert.deepEqual(pr.rejected.map(x=>x.index),[5,6]);assert.match(pr.rejected[1].reason,/используйте JSON/);assert.equal(pr.bank.tasks[0].prompt,'x<a\nи y<b');assert.equal(check(pr.bank.tasks[1],'0'),'correct');}
 assert.throws(()=>R.parseImportText('условие;ответ\n"broken','csv'),/кавычки/i);
});
test('R-2: package shape and mapping are validated before use; no native TypeError',async()=>{
 const b=await pkg();for(const [mut,re] of [
 [x=>x.assignmentId=null,/ID назначения/],[x=>x.assignmentId='x'.repeat(257),/ID назначения/],[x=>x.nickname=7,/псевдоним/],[x=>x.nickname='x'.repeat(81),/псевдоним/],[x=>x.bankHash='bad',/хэш/],[x=>x.snapshotHash=null,/хэш/],[x=>x.L='2',/размер/],[x=>x.isDemo=null,/роль/],[x=>x.parts=null,/список частей/],[x=>x.parts[0]=null,/Часть 1/],[x=>x.parts[0].partId=[],/ID/],[x=>x.parts[0].mapping=null,/привязок/],[x=>x.parts[0].mapping[0]=null,/привязка 1/],[x=>x.parts[0].mapping[0].taskId=4,/ID задания/],[x=>x.parts[0].mapping[0].bugId='Z99',/ID задания/],[x=>x.parts[0].mapping[0].bugId='P02',/раскладка/],[x=>x.parts.push(structuredClone(x.parts[0])),/повторяется ID/],[x=>x.bank=null,/банк UROCK/],[x=>x.bank.scenePlan=null,/число частей/]]){const x=structuredClone(b);mut(x);assert.throws(()=>R.validatePackage(x),re,mut.toString())}
 assert.equal(R.validatePackage(b).parts[0].docs[0].bugId,'T04');assert.deepEqual(R.validatePackage(b).bank,b.bank);
});
test('package compatibility: archived 36-algorithm, old role selection, hash unchanged, all six answer types',async()=>{
 const b=await pkg(R.NORMATIVE_ALGORITHM);delete b.isDemo;delete b.nickname;const a=R.validatePackage(b,true);assert(a.isDemo);assert.equal(a.bankHash,await R.hash(b.bank));assert(R.verifySnapshot(a));
 const options=[{id:'A',text:'a'},{id:'B',text:'b'},{id:'C',text:'c'}];for(const [t,right,wrong] of [[task('n','n','number',['-2.5']),'−02,50','-2.4'],[task('t','t','text',['x<a']),'x<a','x>a'],[task('u','u','unorderedNumbers',['-2','3']),'3;−2','3;2'],[task('s','s','sequence',['a','b']),'a;b','b;a'],[task('c','c','singleChoice',['B'],{options}),['B'],['A']],[task('m','m','multipleChoice',['A','C'],{options}),['C','A'],['B']]]){assert.equal(check(t,right),'correct');assert.equal(check(t,wrong),'wrong')}
});
