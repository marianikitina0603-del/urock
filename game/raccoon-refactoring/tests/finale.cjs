const {test}=require('node:test'),assert=require('node:assert/strict');
for(const f of ['bank-donor.js','model.js','reports.js'])require('node:vm').runInThisContext(require('node:fs').readFileSync(require('node:path').join(__dirname,'..',f),'utf8'));
const R=globalThis.Refactor,Rep=globalThis.Reports;
const bank={schemaVersion:1,title:'finale',settings:{count:3,shuffle:false,frequency:'normal'},tasks:Array.from({length:3},(_,i)=>({id:'id'+i,type:'number',prompt:'1-3',answers:['-2'],options:[],hints:['Сначала вычти'],images:[]}))};
const fixed=(a,i,n)=>R.applyAttempt(a,a.parts[i].partId,a.parts[i].docs[0].taskId,'-2','op'+n).next;
test('out-of-order completion, atomic recipe and immutable offset, legacy pending migration',async()=>{
 let a=R.createAssignment(bank,1);a.bankHash=await R.hash(bank);
 assert.equal(R.finalState(a),'incomplete');assert(!R.finishFinale(a));a=fixed(a,2,2);a=fixed(a,0,0);assert(!R.completed(a));assert(!R.finishFinale(a));
 a=fixed(a,1,1);assert.equal(a.finalState,'finalPending');assert.equal(a.homeOffset,0);assert(R.verifySnapshot(a));const old=structuredClone(a);delete old.finalState;delete old.finalRecipe;assert(R.verifySnapshot(old));assert.equal(R.finalState(old),'finalPending');
 assert(R.finishFinale(a));assert.equal(a.finalState,'finalShown');assert.equal(a.homeOffset,.02);assert(R.verifySnapshot(a));const json=JSON.stringify(a);assert(!R.finishFinale(a));assert.equal(JSON.stringify(a),json);assert.equal(R.homeAnchor.x,405);assert(R.free(R.homeAnchor.x,R.homeAnchor.y,25));
 for(const edit of [x=>x.homeOffset=.04,x=>x.finalRecipe.assignmentId='other',x=>x.finalState='finalPlaying',x=>x.finalShown=false,x=>x.parts[0].closedEarly=true]){const bad=structuredClone(a);edit(bad);assert(!R.verifySnapshot(bad))}
 const future=structuredClone(a);future.finalRecipe.controllerVersion=2;future.parts[0].docs[0].recipe.controllerVersion=2;assert(R.verifySnapshot(future));
});
test('early closure never starts finale; valid-only attempts, first result, used hints, typed CSV and injection protection',async()=>{
 let a=R.createAssignment(bank,1);a.bankHash=await R.hash(bank);a.nickname='  =2+2';a.parts[2].closedEarly=true;
 const {partId,docs}=a.parts[0];a.parts[0].docs[0].hints=[0];a.parts[0].activeSeconds=12.5;
 const bad=R.applyAttempt(a,partId,docs[0].taskId,'abc','format');assert.equal(bad.status,'format');assert.equal(bad.next,a);
 a=R.applyAttempt(a,partId,docs[0].taskId,'0','wrong').next;a=fixed(a,0,0);a=fixed(a,1,1);
 assert.equal(R.finalState(a),'incomplete');assert(!R.finishFinale(a));assert(R.verifySnapshot(a));
 const report=Rep.object(a);assert.equal(report.summary.attempts,3);assert.equal(report.summary.firstCorrect,1);assert.equal(report.summary.hints,1);assert.equal(report.summary.activeSeconds,12.5);assert.equal(report.parts[0].results[0].first.result,'wrong');assert.equal(report.parts[0].results[0].usedHints[0].text,'Сначала вычти');
 const csv=Rep.csv(report);assert(csv.startsWith('\uFEFF'));assert(csv.includes(',"\'  =2+2",'));assert(csv.includes(',-2,"correct",'));
 for(const v of ['=HYPERLINK("x")',' +x','  -9','\tword',' \rword',' @x',' \tword'])assert(Rep.csvCell(v).startsWith('"\''),v);
 assert.equal(Rep.csvCell('a"b\n'),'"a""b\n"');assert.equal(Rep.csvCell(-2),'-2');
});
