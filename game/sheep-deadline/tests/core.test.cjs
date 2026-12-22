const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const api=Function(fs.readFileSync(path.join(__dirname,'../core.js'),'utf8')+';return {emptyBank,newTask,create,verify,metrics,available,submit,decide,settle,validateBank,gameId,bankFromTable,check,batch}')()
const {emptyBank,newTask,create,verify,metrics,available,submit,decide,settle,validateBank,gameId,bankFromTable,check,batch}=api
function bank(n,frequency='normal'){
 const b=emptyBank();b.settings={frequency,count:n,shuffle:false}
 b.tasks=Array.from({length:n},()=>({...newTask(),prompt:'2 + 2',answers:['4']}));return b
}
function restored(s,b){
 return verify(JSON.parse(JSON.stringify({kind:'save',game:gameId,version:1,session:s,bank:b})))
}
for(const n of [1,2,3,4,10,15,30,100])for(const frequency of ['often','normal','rare'])test(n+' · '+frequency,()=>{
 const b=bank(n,frequency);let s=create(b,'v')
 for(let i=0;i<n;i++){
  const d=s.docs[s.current];d.draft='0,4,0';a.equal(submit(s,b),false);a.equal(d.attempts.length,0)
  d.draft=i===n-1?'5':'04,00';a.ok(submit(s,b));s=restored(s,b)
  a.equal(s.docs.filter(d=>d.state==='wait').length,i===n-1?0:(i+1)%batch(b))
 }
 a.equal(s.docs.at(-1).state,'redo');const first=structuredClone(s.docs.at(-1).attempts[0])
 s.docs[s.current].draft='4';submit(s,b);settle(s,b,true);s=restored(s,b)
 a.ok(s.ended);a.equal(metrics(s)['Исправлено'],1);a.equal(metrics(s)['Правильно с первой попытки'],n-1)
 a.deepEqual(s.docs.at(-1).attempts[0],first);a.equal(submit(s,b),false)
})
test('Ручной возврат и последняя неполная партия',()=>{
 let b=bank(2);b.tasks[1].type='manual'
 let s=create(b,'v');s.docs[0].draft='4';submit(s,b);submit(s,b);s=restored(s,b)
 a.equal(s.docs[0].state,'done');a.equal(s.ended,0);let d=s.docs[1]
 decide(s,b,d,false,'Уточни');submit(s,b);decide(s,b,d,true);decide(s,b,d,false)
 a.ok(restored(s,b).ended);a.equal(metrics(s)['Возвращено преподавателем'],1);a.equal(metrics(s)['Математические ошибки'],0)
})
test('Импорт, проверка типов и круговой обмен с new-year-support',async()=>{
 const ref=await import('./reference.mjs'),b=bank(7)
 const data=[['number',['-4'],'−04,0'],['text',['А'],'а'],['sequence',['Б','А'],'б;а'],['unorderedNumbers',['2','3'],'3;2'],['singleChoice',['x'],['x']],['multipleChoice',['x','y'],['y','x']],['manual',[],'']]
 data.forEach(([type,answers,value],i)=>{
 const t=Object.assign(b.tasks[i],{type,answers,options:[{id:'x',text:'икс'},{id:'y',text:'игрек'}],hints:['Пример'],images:[{alt:'точка',dataUrl:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='}]})
 a.equal(check(t,value),type==='manual'?'manual':'correct')
 })
 const cycle=(fn,v)=>fn(JSON.parse(JSON.stringify(v)))
 a.deepEqual(cycle(validateBank,cycle(ref.validateBank,cycle(validateBank,cycle(ref.validateBank,b)))),b)
 b.tasks[1].caseSensitive=true;a.equal(check(b.tasks[1],'а'),'wrong')
 a.equal(bankFromTable('"2,5 + 2",4.5,number',',').tasks.length,1)
 a.equal(bankFromTable('Задача\t4','\t').tasks.length,1)
})
test('Повреждения, лимиты и выборка',()=>{
 const b=bank(10);b.settings.count=3;b.settings.shuffle=true;const s=create(b,'v')
 a.equal(restored(s,b).docs.length,3);s.docs[0].state='done';a.throws(()=>restored(s,b))
 for(const f of [v=>v.tasks[1].id=v.tasks[0].id,v=>v.tasks[0].type='other',v=>v.tasks[0].images=[{alt:'',dataUrl:'data:image/jpeg;base64,'+'A'.repeat(3000000)}],v=>v.tasks[0].prompt='x'.repeat(20971520)]){const v=bank(2);f(v);a.throws(()=>validateBank(v))}
 a.throws(()=>create(emptyBank(),'v'));a.throws(()=>validateBank(bank(101)))
})
const {csvBank,answerText}=Function(fs.readFileSync(path.join(__dirname,'../core.js'),'utf8')+';return {csvBank,answerText}')()
test('CSV из таблиц с десятичной запятой и кавычками',()=>{
 const b=csvBank('\uFEFFУсловие;Ответ;Тип\r\n"1,2+1,3";2,5;number\r\nКорни;"-5;5";unorderedNumbers')
 a.equal(check(b.tasks[0],'2.50'),'correct')
 a.equal(check(b.tasks[1],'5;−5'),'correct')
 a.equal(csvBank('prompt,answer,type\n"1,2+1","2,2",number').tasks[0].answers[0],'2,2')
})
test('Пустой импорт не затирает банк',()=>{
 for(const data of ['','Условие\tОтвет\tТип\n','  \n'])a.throws(()=>bankFromTable(data,'\t'))
})
test('Неверные поля банка отклоняются до запуска',()=>{
 for(const patch of [{topic:{}},{type:['number']},{caseSensitive:'false'},{options:[null]}]){
  const b=bank(1); Object.assign(b.tasks[0],patch); a.throws(()=>validateBank(b))
 }
})
test('История содержит и ID, и текст ответа',()=>{
 const t={options:[{id:'A',text:'123'},{id:'B',text:'315'}]}
 a.equal(answerText(t,['B','A']),'B · 315; A · 123')
 a.equal(answerText(t,'0'),'0')
})
test('Очередь и ручные решения в произвольном порядке',()=>{
 const b=bank(4,'rare'); b.tasks[1].type=b.tasks[3].type='manual'
 const s=create(b,'v')
 for(const d of s.docs){d.draft='4';submit(s,b)}
 a.equal(s.current,-1);a.equal(metrics(s)['Принято'],2)
 decide(s,b,s.docs[3],false,'Уточни единицы');decide(s,b,s.docs[1],true)
 a.equal(restored(s,b).current,3); submit(s,b);decide(s,b,s.docs[3],true)
 a.equal(metrics(restored(s,b))['Принято'],4)
})
