// Run from the game directory: node tests/keys.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const src=['math','tasks','graphs'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n');
const {bank,check,rational,rationalPair,routePlans,power,chart}=vm.runInNewContext(src+'\n;({bank,check,rational,rationalPair,routePlans,power,chart})');
// Independent inputs, including deliberately unreduced rational numbers.
// #n is the 1-based position of a response. Arrays in B1 are 0-based indexes.
const keys={
 A1:[3,81,4],A2:[5],A3:['−3'],A4:['2/4'],
 B1:[[3,0]],B2:[{l:3,rInf:true}],B3:[{l:0,rInf:true,ex:1}],B4:[{l:2,r:8,ex:3}],
 C1:[13],C2:[-3],C3:[14],C4:['Нет',2,4],
 D1:['(0, +∞)','ℝ','Убывает'],D2:['<','>'],D3:['Отрицательный','Положительный'],D4:['Б','(1, 0)','x = 0'],
 E1:[0,1],E2:[32,5],E3:[9,2],E4a:[6],E4b:['(L{2}8) / (L{2}4)','1,5'],E5:['Нет','#2','#2'],
 F1:[-3],F2:[{l:-1,r:5,ex:0},11],F3:['>','Отрицательный'],F4:[5,'3/2'],
 X1:['-0.5'],X2:[{l:-2,r:3,ex:2}],X3:[25],X4:['Да',-1,-2],X5:['Да',3,'Нет','#1'],
 RA1:[2,64,6],RA2:[3],RA3:[-4],RA4:['0.5'],
 RB1:[[1,4]],RB2:[{l:-4,rInf:true}],RB3:[{l:-1,rInf:true,ex:0}],RB4:[{l:4,r:11,ex:5}],
 RC1:[19],RC2:[-5],RC3:[24],RC4:['Нет',3,125],
 RD1:['(0, +∞)','ℝ','Возрастает'],RD2:['>','<'],RD3:['Положительный','Отрицательный'],RD4:['А','(1, 0)','x = 0'],
 RE1:[1,0],RE2:[27,3],RE3:[8,3],RE4a:[8],RE4b:['(L{3}9) / (L{3}27)','2/3'],RE5:['Нет','#2','#2'],
 RF1:[-2],RF2:[{l:-3,r:6,ex:-2},17],RF3:['<','Отрицательный'],RF4:[4,'2/3'],
 RX1:['-1/2'],RX2:[{l:-1,r:6,ex:5}],RX3:[64],RX4:['Нет',-2,-1],RX5:['Да',3,'Нет','#1']
};
const inputs={};
assert.equal(Object.keys(bank).length,62);
assert.equal(routePlans.map(p=>p.length).join(), '26,11,26,31');
for(const [id,answers] of Object.entries(keys)){
 const task=bank[id],draft=inputs[id]={};
 assert.equal(answers.length,task.fields.length,id);
 const F=task.fields;
 answers.forEach((v,i)=>{
  const k='f'+i;
  if(F[i].kind==='domain'){
   for(const [suffix,x] of Object.entries(v))draft[k+suffix]=x===true?true:String(x)
  }else draft[k]=Array.isArray(v)?v:String(v).startsWith('#')?F[i].options[+v[1]-1]:String(v)
 });
 assert.ok(check(task,draft).correct,id);
 assert.ok(!check(task,{}).correct,id);
 F.forEach((f,i)=>{
  let k='f'+i,bad={...draft};
  if(f.kind==='domain'){
   bad[k+'lC']='1';
   if(answers[i].ex!=null){
    const two={...draft,f0mode:'two',f0r:draft.f0ex,f0u:draft.f0ex,f0v:draft.f0r,f0rInf:false,f0vInf:draft.f0rInf};
    assert.ok(check(task,two).correct,id);
    assert.ok(!check(task,{...two,f0uC:'1'}).correct,id);
    assert.ok(!check(task,{...draft,f0ex:''}).correct,id);
    assert.ok(!check(task,{...draft,f0ex:'99'}).correct,id)
   }
  }else if(f.kind==='many'){
   assert.ok(!check(task,{f0:[draft.f0[0]]}).correct);
   bad[k]=[...draft[k],id==='B1'?1:0]
  }else bad[k]=f.kind==='choice'?f.options.find(o=>o!==draft[k]):'987';
  assert.ok(!check(task,bad).correct,id+' field '+i)
 })
}
for(const s of ['','-','NaN','Infinity','1/0','0/0','0x2','1e2','--2','1 2','<script>','alert(1)','3'.repeat(25)])assert.equal(rational(s),null,s);
for(const s of ['0.5','0,50',' 1/2 ','−2/-4','2/4'])assert.equal(rational(s),'1/2');
assert.equal(rationalPair('-0/7').join(), '0,1');
assert.equal(rationalPair('−6/4').join(), '-3,2');
for(const s of [' 3/2 ','6/4','1,5'])assert.equal(rational(s),'3/2');
assert.equal(check(bank.E4a,{f0:'-6'}).errors.join(),'power_rule');
for(const d of [{...inputs.E4b,f1:'-1,5'},{...inputs.E4b,f0:bank.E4b.fields[0].options[0]}])
 assert.equal(check(bank.E4b,d).errors.join(),'change_base');
for(let mask=0;mask<64;mask++){
 const selected=Array.from({length:6},(_,i)=>i).filter(i=>mask&(1<<i)).reverse();
 const res=check(bank.B1,{f0:selected});
 assert.equal(res.correct,mask===9);
 assert.equal(res.errors.includes('selection_missing'),(mask&9)!==9);
 assert.equal(res.errors.includes('selection_extra'),!!(mask&~9))
}
assert.equal(check(bank.B1,{f0:[0,3,0]}).correct,true);
assert.equal(Object.keys(keys).length,Object.keys(bank).length);
for(const id of routePlans[3]){
 const signature=t=>[t.title,t.expr,JSON.stringify(t.fields)].join();
 assert.ok(!routePlans[3].some(other=>signature(bank[other])===signature(bank['R'+id])),id)
}
assert.equal(check(bank.A4,{f0:'0.50000000000000001'}).correct,false);
assert.equal(power('1/2',-3),'8');assert.equal(power('3',-2),'1/9');
for(const a of ['2','3','1/2','1/3'])for(const kind of ['mirror','log','mini','miniExp'])assert.ok(!/NaN|Infinity/.test(chart(a,kind)));
if(process.argv.includes('--inputs'))console.log(JSON.stringify(inputs));
else console.log('62 valid solutions, all individual fields challenged, exact rationals, domains, routes and SVG passed.');
