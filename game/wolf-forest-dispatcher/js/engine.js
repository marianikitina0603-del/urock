(function(factory){const api=typeof module==='object'&&module.exports?factory(require('./data.js'),require('./math.js')):factory(WFD.data,WFD.math);if(typeof module==='object'&&module.exports)module.exports=api;else(globalThis.WFD||={}).engine=api})(function(D,M){
'use strict';
const KEY='urock.wolf-forest-dispatcher.v2', GAME='wolf-forest-dispatcher', MAX_TRANSITIONS=100000;
const copy=o=>JSON.parse(JSON.stringify(o)), same=(a,b)=>JSON.stringify(a)===JSON.stringify(b), keys=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>ks.includes(k));
const stateEnum=['not_started','exploring','assisted','independent'];
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function validateOrder(o){if(!Array.isArray(o))return 'Не хватает правила';if(o.includes('ELSE'))return 'ИНАЧЕ всегда в конце';if(o.some(x=>!M.rules.includes(x)))return 'Неизвестное правило';if(new Set(o).size!==o.length)return 'Правило повторяется';if(o.length!==5)return 'Не хватает правила';return null}
function sortRoute(n,o){M.int(n);const e=validateOrder(o);if(e)throw Error(e);return o.find(d=>n%d===0)??'ELSE'}
function priority(n){if(n%10===0)return 10;if(n%9===0)return 9;if(n%5===0)return 5;if(n%3===0)return 3;if(n%2===0)return 2;return 'ELSE'}
function strictOrder(o){return !validateOrder(o)&&Array.from({length:90},(_,i)=>i+1).every(n=>sortRoute(n,o)===priority(n))}
function manifestOK(o,p=D.manifest){return !validateOrder(o)&&p.every(([n,d])=>sortRoute(n,o)===d)}
function address(n){return D.addresses.find(a=>a.id===n)}
function validateProgram(program){let n=0;const ops={load:['op','amount'],seal:['op'],move:['op','target'],unload:['op'],return:['op'],repeat:['op','count','body'],while:['op','condition','body'],if:['op','condition','body','elseBody']};function operand(x,ts){return Number.isInteger(x)&&x>=0&&x<=9999||ts.includes(x)}
 function walk(p,d){if(!Array.isArray(p)||d>2)return false;return p.every(c=>{if(!c||!own(ops,c.op)||!keys(c,ops[c.op])||++n>16)return false;switch(c.op){case'load':return operand(c.amount,['d','q','r']);case'move':return c.target==='local:shelf'||!!address(c.target);case'repeat':return operand(c.count,['q'])&&Array.isArray(c.body)&&walk(c.body,d+1);case'while':return c.condition==='stockGE'&&Array.isArray(c.body)&&c.body.length>0&&walk(c.body,d+1);case'if':return ['stockGE','rPositive'].includes(c.condition)&&walk(c.body,d+1)&&(!own(c,'elseBody')||walk(c.elseBody,d+1));default:return true}})}
 return walk(program,0)}
const packProgram=[{op:'while',condition:'stockGE',body:[{op:'load',amount:'d'},{op:'seal'}]}];
const tripProgram=target=>[{op:'repeat',count:'q',body:[{op:'load',amount:'d'},{op:'move',target},{op:'unload'},{op:'return'}]},{op:'if',condition:'rPositive',body:[{op:'load',amount:'r'},{op:'move',target},{op:'unload'},{op:'return'}]}];
const labels={load:'Загрузить',seal:'Закрыть коробку',move:'Доехать',unload:'Выгрузить',return:'Вернуться домой',wait:'Один шаг времени',gate:'Погрузка при встрече'};
function initialRun(config){
 let {kind,sceneId='P',n=1,d=1,program=[],previous=0,received=0,periods=[],target=0,kits=null}=config;
 if(!['packing','delivery','sync','kitDelivery'].includes(kind))throw Error('Неизвестная проба');
 M.int(n,0);M.int(d);M.int(previous,0);M.int(received,0);
 if(!validateProgram(program))throw Error('Недопустимая программа');
 if(periods.some(p=>!Number.isInteger(p)||p<1||p>9999))throw Error('Период');
 if(kits&&(kits.a!==kits.count*kits.eachA||kits.b!==kits.count*kits.eachB))throw Error('Баланс комплектов');
 const home=sceneId==='P'?'local:desk':0;if(config.startNode!==undefined&&(!address(config.startNode)||sceneId==='P'))throw Error('Недопустимый исходный адрес');
 return {sceneId,runId:config.runId||sceneId+'-trial',kind,stock:n,boxSize:d,packed:previous,cargo:0,delivered:0,received,initialTotal:n+previous-received,nodeId:config.startNode??home,tick:0,pc:0,frames:[{path:[],index:0,remaining:1,loop:'root',startStock:n}],iteration:0,flags:{gate:false,coincidence:false},logCount:0,status:'paused',kit:kits?{...kits,stockA:0,stockB:0,packedA:kits.a,packedB:kits.b,cargoA:0,cargoB:0,deliveredA:0,deliveredB:0}:null};
}
function atPath(program,path){let arr=program;for(let i=0;i<path.length;i+=2){const c=arr[path[i]];if(!c)return null;arr=c[path[i+1]];if(!Array.isArray(arr))return null}return arr}
function compact(s){return {stock:s.stock,packed:s.packed,cargo:s.cargo,delivered:s.delivered,iteration:s.iteration}}
function balance(s){return s.stock+s.packed+s.cargo+s.delivered===s.initialTotal+s.received&&(!s.kit||(s.kit.stockA+s.kit.packedA+s.kit.cargoA+s.kit.deliveredA===s.kit.a&&s.kit.stockB+s.kit.packedB+s.kit.cargoB+s.kit.deliveredB===s.kit.b))}
function step(state,config){
 const s=copy(state), original=copy(state);if(['done','error'].includes(s.status))return {state:s,event:null,error:null};
 const home=s.sceneId==='P'?'local:desk':0;const {q,r}=M.divmod(config.n,s.boxSize);
 const resolve=x=>x==='d'?s.boxSize:x==='q'?q:x==='r'?r:x;
 const condition=x=>x==='stockGE'?s.stock>=s.boxSize:r>0;
 function fail(message){original.status='error';original.logCount++;return {state:original,event:{seq:original.logCount,op:'error',tick:original.tick,nodeId:original.nodeId,before:compact(original),after:compact(original),code:'Стоп: '+message},error:message}}
 function event(op,code){s.pc++;s.logCount++;s.status='paused';if(!balance(s))return fail('Количество предметов не сходится');return {state:s,event:{seq:s.logCount,op,tick:s.tick,nodeId:s.nodeId,before:compact(original),after:compact(s),code},error:null}}
 if(s.logCount>=MAX_TRANSITIONS)return fail('Слишком много шагов. Проверь правило повторения');
 if(config.kind==='sync'||config.kind==='kitDelivery'&&!s.flags.gate){
  if(config.kind==='kitDelivery'&&s.flags.coincidence){s.flags.gate=true;s.cargo=s.packed;s.packed=0;if(s.kit){s.kit.cargoA=s.kit.packedA;s.kit.cargoB=s.kit.packedB;s.kit.packedA=s.kit.packedB=0}return event('gate','Все наборы загружены в корзину')}
  s.tick++;const hit=config.periods.every(p=>s.tick%p===0);s.flags.coincidence=hit;const res=event('wait',hit?'Встреча на шаге '+s.tick:'Шаг времени '+s.tick);if(config.kind==='sync'&&hit)res.state.status='done';return res
 }
 let card=null,spin=0;
 while(!card){
  if(++spin>1000)return fail('Повторение не выполняет ни одной команды');
  const f=s.frames.at(-1);if(!f){s.status='done';return {state:s,event:null,error:null}}
  const p=atPath(config.program,f.path);if(!p)return fail('Неверный кадр');
  if(f.index>=p.length){
   if(f.loop==='root'){s.frames.pop();s.status='done';return {state:s,event:null,error:null}}
   if(f.loop==='repeat'){s.iteration++;f.remaining--;if(f.remaining>0){f.index=0;continue}}
   if(f.loop==='while'){if(s.stock>=f.startStock)return fail('После повторения запас не уменьшился');s.iteration++;if(condition('stockGE')){f.index=0;f.startStock=s.stock;continue}}
   s.frames.pop();continue
  }
  const i=f.index++,c=p[i];
  if(c.op==='repeat'||c.op==='while'||c.op==='if'){
   let branch='body',remaining=1;
   if(c.op==='repeat'){remaining=resolve(c.count);if(!remaining)continue}
   if(c.op==='while'&&!condition(c.condition))continue;
   if(c.op==='if'&&!condition(c.condition)){if(!c.elseBody)continue;branch='elseBody'}
   s.frames.push({path:[...f.path,i,branch],index:0,remaining,loop:c.op,startStock:s.stock});continue
  }
  card=c
 }
 const c=card;let code=labels[c.op];
 switch(c.op){
  case'load':{const k=resolve(c.amount);if(!Number.isInteger(k)||k<=0||s.cargo!==0||k>s.stock||k>s.boxSize)return fail('Не получается загрузить: проверь, сколько предметов осталось, свободна ли корзина и сколько в неё помещается');s.stock-=k;s.cargo=k;code+=' '+k;break}
  case'seal':if(s.kind!=='packing'||s.cargo!==s.boxSize)return fail('Закрывается только полная коробка');s.packed+=s.cargo;s.cargo=0;break;
  case'move':if(c.target==='local:shelf'?s.sceneId!=='P'||s.nodeId!==home:!address(c.target)||s.sceneId==='P'||s.nodeId!==0)return fail('У этого адреса нет доступного пути');s.nodeId=c.target;code+=': '+(address(c.target)?.name||'соседняя полка');break;
  case'unload':if(!['delivery','kitDelivery'].includes(s.kind)||s.nodeId===home||s.cargo===0)return fail('Выгружать можно только у получателя, если в корзине есть груз');s.delivered+=s.cargo;s.cargo=0;if(s.kit){s.kit.deliveredA+=s.kit.cargoA;s.kit.deliveredB+=s.kit.cargoB;s.kit.cargoA=s.kit.cargoB=0}break;
  case'return':if(s.cargo!==0||s.nodeId===home)return fail('Сначала выгрузи груз');s.nodeId=home;break;
  default:return fail('Неизвестная команда')
 }
 const result=event(c.op,code);
 // Settle completed frames without advancing any atomic transition; preserve iteration on last seal/return.
 while(s.frames.length){let f=s.frames.at(-1),p=atPath(config.program,f.path);if(f.index<p.length)break;
 if(f.loop==='root'){s.frames.pop();s.status='done';break}
 if(f.loop==='repeat'){s.iteration++;f.remaining--;if(f.remaining>0){f.index=0;break}}
 if(f.loop==='while'){if(s.stock>=f.startStock)return fail('После повторения запас не уменьшился');s.iteration++;if(condition('stockGE')){f.index=0;f.startStock=s.stock;break}}
 s.frames.pop()}
 result.event.after=compact(s);return result
}
function runAll(config,limit=MAX_TRANSITIONS){
 let state=initialRun(config),events=[],error=null;for(let i=0;i<=limit&&!['done','error'].includes(state.status);i++){const x=step(state,config);state=x.state;error=x.error||error;if(x.event)events.push(x.event);if(!x.event&&!x.error&&state.status!=='done')break}return {state,events,error}
}
function prefix(config,n){let state=initialRun(config),events=[],error=null;for(let i=0;i<n&&!['done','error'].includes(state.status);i++){const x=step(state,config);state=x.state;error=x.error||error;if(x.event)events.push(x.event);else break}if(state.status==='paused'){const final=step(state,config);if(!final.event&&final.state.status==='done')state=final.state}return {state,events,error}}
function logSummary(events){if(events.length<=120)return {visible:events,hidden:0,counts:{}};const counts={};events.slice(20,-20).forEach(e=>counts[e.op]=(counts[e.op]||0)+1);return {visible:[...events.slice(0,20),...events.slice(-20)],hidden:events.length-40,counts}}
function runConfig(id,v,a={},mode='main'){
 let p=v.params,k=v.kind,c={sceneId:id,runId:id+'-'+mode};
 if(id==='P')return {...c,kind:'delivery',n:1,d:1,program:[{op:'load',amount:1},{op:'move',target:'local:shelf'},{op:'unload'}]};
 if(k==='divmod'||k==='bug'||k==='debug'||k==='mixed'){
 let program=packProgram;
 if(k==='debug')program=[{op:'repeat',count:Number(a.repeats??p.wrong),body:[{op:'load',amount:'d'},{op:'seal'}]}];
 if(k==='bug'&&['fixed','q'].includes(a.rule))program=[{op:'repeat',count:a.rule==='q'?'q':12,body:[{op:'load',amount:'d'},{op:'seal'}]}];
 return {...c,kind:'packing',n:p.n,d:p.d,program}}
 if(k==='accum'){const {q,r}=M.divmod(p.n,p.d);return {...c,kind:'packing',n:r+p.more,d:p.d,previous:q*p.d,received:p.more,program:packProgram}}
 if(k==='trips')return {...c,kind:'delivery',n:p.n,d:p.d,program:tripProgram(6)}
 if(k==='route')return {...c,kind:'delivery',n:0,d:1,startNode:p.from,program:[{op:'return'},{op:'move',target:p.to}]};
 if(k==='sync')return {...c,kind:'sync',n:0,d:1,periods:p.periods,program:[]}
 if(k==='chain'){const count=M.gcd(p.a,p.b);return {...c,kind:'kitDelivery',n:0,d:count,previous:count,periods:p.periods,target:p.addr,program:[{op:'move',target:p.addr},{op:'unload'},{op:'return'}],kits:{a:p.a,b:p.b,count,eachA:p.a/count,eachB:p.b/count}}}
 return null
}
// Task descriptors: all keys are generated from the same pure math used by the models.
const field=(id,label,type,answer,options,extra={})=>({id,label,type,answer,options,...extra});
const options=(a)=>a.map(x=>typeof x==='object'?x:{value:x,label:String(x)});
const num=(id,label,k,min=0,max=9999)=>field(id,label,'number',k,null,{min,max});
const pick=(id,label,k,opts)=>field(id,label,'choice',k,options(opts));
const set=(id,label,k,opts)=>field(id,label,'set',k,options(opts));
const bits=(id,label,n)=>field(id,label,'bits',M.encode5(n));
const channels=Object.entries(D.channels).map(([v,l])=>({value:v==='ELSE'?v:Number(v),label:l+' ('+v+')'}));
const addresses=D.addresses.map(a=>({value:a.id,label:a.name})).concat([{value:-1,label:'Такого адреса пока нет'}]);
const rules=['lastEven','last05','last0','sum3','sum9'].map((value,i)=>({value,label:['Последняя цифра 0, 2, 4, 6, 8','Последняя цифра 0 или 5','Последняя цифра 0','Сумма цифр делится на 3','Сумма цифр делится на 9'][i]}));
const ruleChoices=[{value:'q',label:'ПОВТОРИТЬ q раз (q — число полных коробок)'},{value:'while',label:'ПОКА предметов хватает на полную коробку'},{value:'fixed',label:'ПОВТОРИТЬ 12 раз'}];
function spec(id,variant,track='short'){
 const task=D.byId[id],v=task[variant];if(!v)throw Error('Нет варианта');const p=v.params,k=v.kind;
 const f=[],add=(...args)=>f.push(...args);let facts='',instruction=v.question;if(id==='E2'&&variant==='main')instruction+=' Начни с другой пары множителей, чем в прошлом задании.';
 const arr=n=>Array.from({length:n},(_,i)=>i+1);
 const divfields=(n,d)=>{let {q,r}=M.divmod(n,d);add(num('q','Сколько полных коробок?',q),num('r','Сколько предметов останется?',r))};
 const kitfields=(a,b,first='яблок',second='пакетиков ягод')=>{let g=M.gcd(a,b);add(num('count','Сколько одинаковых наборов?',g,1),num('eachA','Сколько '+first+' в одном наборе?',a/g),num('eachB','Сколько '+second+' в одном наборе?',b/g))};
 const syncTime=ps=>ps.reduce((a,b)=>M.lcm(a,b),1);
 switch(k){
 case'divisors':facts='Запас: '+p.n+' яблок';add(set('selection','Сколько яблок в одной коробке?',M.divisors(p.n),arr(p.n)));break;
 case'multiples':facts='В одну коробку входит '+p.d+' предметов.';add(set('selection','Размеры запасов',p.ns.filter(n=>n%p.d===0),p.ns));break;
 case'firstMultiples':facts='Число: '+p.d;[1,2,3].forEach(i=>add(num('m'+i,i+'-е кратное',p.d*i,1)));break;
 case'divmod':facts='Печенье: '+p.n+' шт. В коробку входит '+p.d+'.';divfields(p.n,p.d);break;
 case'accum':{const a=M.divmod(p.n,p.d),b=M.divmod(a.r+p.more,p.d);facts='Было полных коробок: '+a.q+'. Осталось: '+a.r+' шт. печенья. Добавили: '+p.more+' шт. В одну коробку входит '+p.d+'.';add(num('q','Сколько новых полных коробок?',b.q),num('r','Сколько предметов останется теперь?',b.r),num('total','Сколько полных коробок всего?',a.q+b.q));break}
 case'trips':{const {q,r}=M.divmod(p.n,p.d);facts='Приглашений: '+p.n+'. В сумку входит '+p.d+'.';add(num('q','Поездок с полной сумкой',q),num('r','Приглашений в последней неполной поездке (0, если её нет)',r),num('total','Всего поездок',q+(r?1:0)));break}
 case'rules':M.rules.forEach(d=>add(pick('rule'+d,'Делимость на '+d,({2:'lastEven',3:'sum3',5:'last05',9:'sum9',10:'last0'})[d],rules)));break;
 case'marks':{let ns=p.ns;if(id==='C2'&&track==='short'){if(variant==='main')ns=ns.slice(0,4);else if(p.explain)ns=ns.slice(0,1)}
 ns.forEach(n=>add(set('n'+n,'Номер посылки '+n,M.marks(n),M.rules)));if(p.explain)add(pick('why','Как сумма цифр числа '+ns[0]+' помогает проверить делимость на 3 и на 9?',M.digitSum(ns[0])%9===0?'sum9':'sum3', [{value:'last',label:'Последняя цифра'},{value:'sum3',label:'Сумма цифр делится на 3, но не на 9'},{value:'sum9',label:'Сумма цифр делится и на 3, и на 9'},{value:'count',label:'Количество цифр'}]));break}
 case'order':{const pairs=p.pairs.concat(p.strict&&variant==='main'&&track==='full'?[[25,5],[14,2]]:[]);facts=p.strict?'Эта инструкция действует для всех посылок. Проверим номера от 1 до 90.':'Куда должны попасть посылки: '+pairs.map(([n,d])=>n+' → '+D.channels[d]).join('; ');add(field('order','Порядок ворот (сверху вниз)','order',p.strict?[10,9,5,3,2]:[10,9,3,5,2],null,{pairs,strict:p.strict}));pairs.forEach(([n,d])=>add(pick('route'+n,'Номер посылки '+n,d,channels)));if(p.strict)add(pick('priorityWhy','Почему здесь подходит только один порядок ворот?','instruction',[{value:'instruction',label:'Так требует новая инструкция станции; в старом списке были не все возможные случаи'},{value:'mathlaw',label:'Любая сортировка всегда должна работать только в этом порядке'},{value:'random',label:'Порядок ворот не имеет значения'}]));break}
 case'six':p.ns.forEach(n=>add(pick('n'+n,n+' делится на 6?',n%6===0?'yes':'no',[{value:'yes',label:'Да'},{value:'no',label:'Нет'}])));break;
 case'classify':p.ns.forEach(n=>add(pick('n'+n,'Число '+n,M.classify(n),[{value:'prime',label:'Простое'},{value:'composite',label:'Составное'},{value:'one',label:'Единица'}])));p.composite.forEach(n=>add(field('rect'+n,'Две стороны прямоугольника из '+n+' клеток','pair',M.splits(n)[0],null,{n})));p.prime.forEach(n=>add(set('test'+n,'Какие числа нужно проверить как меньшую сторону? Выбери a от 2, если a × a не больше '+n+'.',M.candidates(n),arr(Math.max(4,Math.floor(Math.sqrt(n))+2)).slice(1))));break;
 case'sieve':add(set('selection','Оставь простые',arr(p.n).filter(M.isPrime),arr(p.n)));break;
 case'tree':facts='Всего '+p.n+' семян';add(field('tree','Дерево множителей','tree',M.makeTree(p.n),null,{n:p.n}));break;
 case'kits':facts='Яблоки: '+p.a+'; пакетики ягод: '+p.b;kitfields(p.a,p.b);break;
 case'commonFactors':facts=p.a+' = '+M.factorize(p.a).join(' × ')+'; '+p.b+' = '+M.factorize(p.b).join(' × ');add(field('factors','Общие простые множители (добавляй повторно, если нужно)','factors',M.commonFactors(p.a,p.b),options([2,3,5,7,11,13,17,19])));add(num('gcd','НОД',M.gcd(p.a,p.b),1));break;
 case'sync':facts='Механизмы срабатывают через '+p.periods.join(' и ')+' шагов времени (тактов).';add(num('t','На каком шаге после 0 все механизмы впервые встретятся?',syncTime(p.periods),0,100000000));break;
 case'encode':facts='Адрес '+p.n+(address(p.n)?' — '+address(p.n).name:' — проверка кода (домика пока нет)');add(bits('bits','Включи фонари для адреса',p.n));if(track==='full'&&variant==='main')add(bits('bits31','Свободный адрес 31',31));break;
 case'decode':{const n=M.decodeBits(p.bits);facts='Сигнал: '+p.bits;add(num('n','Какое число показывает сигнал?',n,0,31),pick('addr','Куда отправится робот?',address(n)?n:-1,addresses));if(track==='full'&&variant==='main')add(num('freeN','Какое число показывает 11111?',31,0,31),pick('freeAddr','Доставка по 11111?',-1,addresses));break}
 case'route':facts='Робот сейчас здесь: '+address(p.from).name+'. Следующий адрес: '+p.to+' — '+address(p.to).name;add(bits('home','Код станции (домой)',0),bits('next','Код следующего адреса',p.to));if(variant==='main')add(pick('free','Есть ли домик с кодом 11111?', 'no',[{value:'yes',label:'Да'},{value:'no',label:'Нет, домика нет'}]));break;
 case'binaryDivision':facts='Число '+p.n;M.sequence(p.n).forEach(({q,r},i)=>{add(num('q'+i,'Шаг '+(i+1)+': частное',q,0,31),num('r'+i,'Шаг '+(i+1)+': остаток',r,0,1))});add(bits('bits','Код из пяти цифр',p.n));break;
 case'freeBits':p.ns.forEach(n=>add(bits('b'+n,'Код '+n,n)));add(num('max','Наибольшее значение',31,0,31));break;
 case'debug':facts='Яблок: '+p.n+'. В коробку входит '+p.d+'. Упаковку повторили '+p.wrong+' раз. Упаковали '+p.wrong*p.d+' яблок, осталось '+(p.n-p.wrong*p.d)+'.';add(num('repeats','Сколько раз нужно повторить упаковку?',M.divmod(p.n,p.d).q),field('rule','Правило для любого запаса','choice','q',options(ruleChoices),{accept:['q','while']}));if(track==='full'&&variant==='main'){add(num('q16','16 яблок по 8: сколько коробок?',2),num('r16','16 яблок по 8: сколько останется?',0),num('q3','3 яблока по 8: сколько коробок?',0),num('r3','3 яблока по 8: сколько останется?',3))}break;
 case'bug':facts='Запас: '+p.n+' предметов. В коробку входит '+p.d+'.';add(field('rule','Правило для любого запаса','choice','q',options(ruleChoices),{accept:['q','while']}));divfields(p.n,p.d);break;
 case'archive':{const d=M.decodeBits(p.bits),{q,r}=M.divmod(p.n,d);facts='Старая панель: '+p.bits+' · '+p.n+' яблок';add(num('d','Сколько яблок входит в одну группу?',d,1,15),num('q','Сколько полных групп?',q),num('r','Остаток',r),bits('bits','То же число на пяти фонарях',d),pick('meaning','Что означает остаток?','remainder',[{value:'remainder',label:'Предметы, которые остались после упаковки: полную группу из них уже не собрать'},{value:'lost',label:'Предметы, которые пропали'},{value:'boxes',label:'Количество полных групп'}]));if(track==='full'&&variant==='main')add(num('r99','99 яблок: остаток',99%d),num('r101','101 яблоко: остаток',101%d));break}
 case'chain':facts='Салфеток: '+p.a+'. Ложек: '+p.b+'. Механизмы срабатывают через '+p.periods.join(' и ')+' шагов времени. Адрес '+p.addr+' — '+address(p.addr).name;add(set('tools','Нужные инструменты',['gcd','lcm','code'],[{value:'gcd',label:'Сборщик наборов (НОД)'},{value:'lcm',label:'Поиск первой встречи (НОК)'},{value:'code',label:'Фонари для записи адреса'},{value:'sort',label:'Сортировщик'}]));kitfields(p.a,p.b,'салфеток','ложек');add(num('t','На каком шаге впервые встретятся механизмы?',syncTime(p.periods),0,9999),bits('bits','Код адреса доставки',p.addr));break;
 case'mixed':facts='Печенье: '+p.n+' шт. В коробку входит '+p.d+'.';divfields(p.n,p.d);p.pairs.forEach(([n,d])=>add(pick('route'+n,'Номер посылки '+n,d,channels)));break;
 }
 return {id,variant,v,k,p,fields:f,facts,instruction}
}
function defaultAnswers(s){return Object.fromEntries(s.fields.map(f=>[f.id,f.type==='order'?[2,3,5,9,10]:f.type==='tree'?{n:f.n}:f.type==='set'?(s.k==='sieve'?f.options.map(x=>x.value):null):f.type==='factors'?[]:f.type==='pair'?['','']:f.type==='bits'?null:f.type==='choice'?null:'']))}
function answerKey(s){return Object.fromEntries(s.fields.map(f=>[f.id,f.type==='number'?String(f.answer):copy(f.answer)]))}
function validateAnswers(s,a,previousTree=null){const errors=[];const details=[];for(const f of s.fields){let v=a[f.id],ok=false;
 try{switch(f.type){
 case'number':ok=M.parseDecimal(v,f.min,f.max)===f.answer;break;
 case'bits':ok=typeof v==='string'&&v.length===5&&M.decodeBits(v)===M.decodeBits(f.answer);break;
 case'set':ok=M.setEqual(v,f.answer);if(!ok)details.push(f.label+': проверь '+f.options.filter(o=>v?.includes(o.value)!==f.answer.includes(o.value)).map(o=>o.label).join(', '));break;
 case'factors':ok=Array.isArray(v)&&same([...v].sort((a,b)=>a-b),f.answer.slice().sort((a,b)=>a-b));break;
 case'choice':ok=f.accept?f.accept.includes(v):v===f.answer;break;
 case'order':ok=f.strict?strictOrder(v):manifestOK(v,f.pairs);if(!ok&&!validateOrder(v))details.push('Ворота: '+f.pairs.filter(([n,d])=>sortRoute(n,v)!==d).map(([n,d])=>n+' → '+D.channels[sortRoute(n,v)]+' вместо '+D.channels[d]).join('; '));break;
 case'tree':ok=M.validateFactorTree(v,f.n);if(ok&&s.id==='E2'&&s.variant==='main'&&previousTree)ok=!same(v,previousTree);break;
 case'pair':ok=Array.isArray(v)&&v.length===2&&M.parseDecimal(String(v[0]),2,9999)*M.parseDecimal(String(v[1]),2,9999)===f.n;break
 }}catch(e){ok=false}
 if(!ok)errors.push(f.label);
 }
 if(s.k==='order'&&Array.isArray(a.order)&&!validateOrder(a.order)){for(const [n] of s.p.pairs)if(a['route'+n]!==sortRoute(n,a.order)&&!errors.includes('Номер посылки '+n))errors.push('Выбранное место не совпало с порядком ворот: '+n)}
 return {ok:errors.length===0,errors,details}
}
function fresh(){return {schemaVersion:2,gameId:GAME,track:'short',currentScene:'P',tasksById:{},drafts:{},completedRoutes:{short:false,full:false},settings:{sound:false,volume:.5,reducedMotion:false},updatedAt:new Date().toISOString()}}
function record(s,id){return s.tasksById[id]??=( {status:'not_started',completed:false,attempts:0,maxHelp:0,firstPrediction:null,lastSolution:null,checks:{},usedVariantIds:[]})}
function draft(s,id){return s.drafts[id]??={variant:'main',answers:{},phase:'explore',help:0,runSteps:0,runConfig:null,check:null,commitId:null,storyIndex:0,research:1}}
function sceneComplete(s,id){return !!s.tasksById[id]?.completed}
const extraFull=['C2','C4','H1','H2','G1','G2'];
function trackDone(s,id,track=s.track){return sceneComplete(s,id)&&(track!=='full'||!extraFull.includes(id)||!!s.tasksById[id]?.checks?.[id+'.full']?.completed)}
function required(s){return D.order(s.track)}
function unlocked(s,id){if(id==='P'||id==='hub'||id==='book'||id==='settings')return true;if(!sceneComplete(s,'P'))return false;if(id==='Z')return required(s).every(x=>trackDone(s,x))||s.completedRoutes.short;const task=D.byId[id];if(!task)return false;if(trackDone(s,id))return true;if(task.type==='full'&&s.track!=='full')return false;if(task.type==='extra')return D.tasks.filter(t=>t.chapter===task.chapter&&t.type==='core').every(t=>sceneComplete(s,t.id));let r=required(s);return r.slice(0,r.indexOf(id)).every(x=>trackDone(s,x))}
function next(s,id){const r=['P',...required(s),'Z'];return r.slice(r.indexOf(id)+1).find(x=>x==='Z'||!trackDone(s,x))||'Z'}
function ownClean(x,depth=0){if(depth>32)throw Error('Слишком глубокие данные');if(x===null||typeof x==='boolean'||typeof x==='string'||typeof x==='number'){if(typeof x==='string'&&x.length>20000||typeof x==='number'&&!Number.isFinite(x))throw Error('Недопустимое значение');return}if(Array.isArray(x)){if(x.length>2000)throw Error('Слишком длинный массив');x.forEach(v=>ownClean(v,depth+1));return}if(typeof x!=='object')throw Error('Тип');for(const k of Object.keys(x)){if(['__proto__','constructor','prototype'].includes(k))throw Error('Вредоносный ключ');ownClean(x[k],depth+1)}}
function validAnswers(s,a){if(!keys(a,s.fields.map(f=>f.id)))return false;return Object.entries(a).every(([id,x])=>{const f=s.fields.find(f=>f.id===id);switch(f.type){case'number':return typeof x==='string'&&x.length<=12;case'bits':return x===null||typeof x==='string'&&/^[01]{5}$/.test(x);case'choice':return x===null||f.options.some(o=>o.value===x);case'set':return x===null||Array.isArray(x)&&new Set(x).size===x.length&&x.every(y=>f.options.some(o=>o.value===y));case'factors':return Array.isArray(x)&&x.length<=24&&x.every(y=>f.options.some(o=>o.value===y));case'order':return !validateOrder(x);case'pair':return Array.isArray(x)&&x.length===2&&x.every(y=>typeof y==='string'&&y.length<=8||Number.isInteger(y)&&y>0&&y<10000);case'tree':{function rec(t,n){return keys(t,['n','children'])&&t.n===n&&(!own(t,'children')||Array.isArray(t.children)&&t.children.length===2&&t.children[0]?.n>1&&t.children[1]?.n>1&&t.children[0].n*t.children[1].n===n&&t.children.every(c=>rec(c,c.n)))}return rec(x,f.n)}default:return false}})}
function validateSave(s){ownClean(s);if(!keys(s,Object.keys(fresh()))||Object.keys(fresh()).some(k=>!own(s,k))||s.schemaVersion!==2||s.gameId!==GAME||!['short','full'].includes(s.track)||!['P','Z','hub','book','settings',...D.tasks.map(t=>t.id)].includes(s.currentScene))throw Error('Это не сохранение этой игры v2');
 if(!keys(s.settings,['sound','volume','reducedMotion'])||typeof s.settings.sound!=='boolean'||typeof s.settings.reducedMotion!=='boolean'||typeof s.settings.volume!=='number'||s.settings.volume<0||s.settings.volume>1||!keys(s.completedRoutes,['short','full'])||typeof s.completedRoutes.short!=='boolean'||typeof s.completedRoutes.full!=='boolean'||typeof s.updatedAt!=='string'||!Number.isFinite(Date.parse(s.updatedAt)))throw Error('Параметры');
 if(!keys(s.tasksById,['P','Z',...D.tasks.map(t=>t.id)])||!keys(s.drafts,['P','Z',...D.tasks.map(t=>t.id)]))throw Error('Неизвестная сцена');
 const metric=r=>stateEnum.includes(r.status)&&typeof r.completed==='boolean'&&Number.isInteger(r.attempts)&&r.attempts>=0&&r.attempts<=1e6&&Number.isInteger(r.maxHelp)&&r.maxHelp>=0&&r.maxHelp<=3;
 for(const [id,r] of Object.entries(s.tasksById)){if(!keys(r,['status','completed','attempts','maxHelp','firstPrediction','lastSolution','checks','usedVariantIds'])||!metric(r)||!Array.isArray(r.usedVariantIds)||new Set(r.usedVariantIds).size!==r.usedVariantIds.length||r.usedVariantIds.some(x=>!['main','control','demo','reserve'].some(v=>x===id+'.'+v))||!keys(r.checks,[id+'.main',id+'.c1',id+'.c2',id+'.full',id+'.return',id+'.destination',id+'.kits',id+'.sync',id+'.address']))throw Error('Запись задания '+id);
 for(const ch of Object.values(r.checks))if(!keys(ch,['status','completed','attempts','maxHelp','variantId'])||!metric(ch)||typeof ch.variantId!=='string'||!r.usedVariantIds.includes(ch.variantId))throw Error('Контроль '+id);
 if(D.byId[id]&&r.completed&&(!r.checks[id+'.main']?.completed||D.byId[id].control&&!r.checks[id+'.c1']?.completed&&!r.checks[id+'.c2']?.completed))throw Error('Не хватает завершённой проверки '+id);if(D.byId[id]&&r.status==='independent'&&!Object.values(r.checks).some(c=>c.completed&&c.status==='independent'))throw Error('Нет самостоятельного контроля '+id);
 if(D.byId[id])for(const a of [r.firstPrediction,r.lastSolution])if(a!==null&&!['main','control','reserve','demo'].some(v=>D.byId[id][v]&&['short','full'].some(t=>validAnswers(spec(id,v,t),a))))throw Error('Ответ '+id)
 }
 for(const [id,d] of Object.entries(s.drafts)){if(!keys(d,['variant','answers','phase','help','runSteps','runConfig','check','commitId','storyIndex','research'])||!['main','control','demo','reserve'].includes(d.variant)||!['explore','running','result','done'].includes(d.phase)||!Number.isInteger(d.help)||d.help<0||d.help>3||!Number.isInteger(d.runSteps)||d.runSteps<0||d.runSteps>MAX_TRANSITIONS||!Number.isInteger(d.storyIndex)||d.storyIndex<0||d.storyIndex>8||!Number.isInteger(d.research)||d.research<0||d.research>9999||!(d.commitId===null||d.commitId===id+'-'+d.variant)||!(d.check===null||typeof d.check==='boolean'))throw Error('Черновик '+id);
 if(D.byId[id]&&(!D.byId[id][d.variant]||!['short','full'].some(t=>validAnswers(spec(id,d.variant,t),d.answers))))throw Error('Ответ черновика '+id);if(!D.byId[id]&&Object.keys(d.answers).length)throw Error('Лишние ответы');
 if(d.runConfig){const expected=runConfig(id,id==='P'?{kind:'',params:{}}:D.byId[id][d.variant],d.answers,d.variant);const bugTrial=id==='H1'&&d.variant==='main'?runConfig(id,D.byId[id].main,{repeats:11},'main'):null;if(!same(expected,d.runConfig)&&!same(bugTrial,d.runConfig))throw Error('Параметры прогона '+id);const r=prefix(d.runConfig,d.runSteps);if(r.events.length<d.runSteps||!balance(r.state))throw Error('Снимок прогона '+id)}
 }
 if(s.completedRoutes.short&&(!sceneComplete(s,'Z')||!D.order('short').every(x=>sceneComplete(s,x))))throw Error('Незавершённый короткий маршрут');if(s.completedRoutes.full&&(!sceneComplete(s,'Z')||!D.order('full').every(x=>trackDone(s,x,'full'))))throw Error('Незавершённый полный маршрут');
 return copy(s)
}
function importText(text){if(typeof text!=='string'||new TextEncoder().encode(text).length>2*1024*1024)throw Error('Файл больше 2 МБ');return validateSave(JSON.parse(text))}
return {KEY,GAME,copy,same,validateOrder,sortRoute,priority,strictOrder,manifestOK,address,validateProgram,initialRun,step,runAll,prefix,balance,logSummary,runConfig,packProgram,tripProgram,spec,defaultAnswers,answerKey,validateAnswers,validAnswers,fresh,record,draft,sceneComplete,trackDone,extraFull,required,unlocked,next,validateSave,importText,labels}
});
