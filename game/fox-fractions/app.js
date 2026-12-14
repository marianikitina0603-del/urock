'use strict'
const $=s=>document.querySelector(s),body=document.body,article=$('article'),nav=$('nav'),saveKey='urock.fox-fractions.save.v1'
const roman=['I','II','III','IV','V','VI'],ch=id=>roman.indexOf(id.slice(0,-2))
const names=['Письмо с медовым пятном','Между страницами — листья','Незаконченный подарок','Тёплое воспоминание','День, которого нет в календаре','Письмо для лисёнка']
const letters=['Я хотел собрать друзей за чаем. Записал, сколько мёда было и сколько ушло, но страницу заляпал.','Я собирала гербарий. Хотела оставить место для самых красивых листьев, но перепутала записи о долях страниц.','Мне нужен был крепкий шкаф. Я измерял доски, делал чертежи и старался не потерять ни одной детали.','В тот год вечерами было холодно. Я вязал шарф и всё считал, сколько пряжи осталось.','На трёх записках разный почерк. «Ленты на окна», «Мёд к чаю», «Доски для полок»… А в углу каждой записки одно и то же размытое число. Что это был за день?','«Лисёнку. Открыть за чашкой чая». Из конверта выпал листок с упражнениями. Почерк совсем школьный. Как давно мы вместе сидели за одной партой!']
const endings=['Хорошо, что мёда хватило на всех. Только одна баночка почему-то осталась на пне.','Самый красивый лист я положила не в альбом, а в одну особенную книгу.','На чертеже — ромб с золотой каймой. Лисёнок подбежал к шкафу. «Подожди… Я знаю этот узор!»','На спинке кресла висел красный шарф с кремовыми зигзагами. Лисёнок тронул мягкую шерсть. «Вот откуда он!»','Ленты, угощение, полки… Друзья готовились к одному празднику. «Это же день открытия моей библиотеки…»','Когда ты мечтал о своей библиотеке, мы решили помочь. Каждый приготовил маленькую часть подарка. Мы хотели собрать все наши воспоминания в одной книге, но так и не дописали её. Последняя страница — твоя.']
const closing='Сегодня я наконец узнал историю своей библиотеки. Оказывается, она построена не только из дерева, бумаги и чернил. Она построена из маленьких частей большой дружбы.'
const prologue=['Дождь стучал по стеклу. Разбирая старые книги, Лисёнок нашёл толстый зелёный том.','Из него выглянули письма, сухие листья и обрывки рукописей. Кое-где чернила расплылись от сырости.','«Если ты нашёл эту книгу, значит, пришло время закончить истории, которые мы когда-то оставили незавершёнными. Не торопись. У тебя впереди целый дождливый вечер».','«Какие знакомые почерки… Попробуем восстановить записи?»']
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const math=e=>esc(e).replace(/(\d+)\/(\d+)/g,'<span class="fr" aria-label="$1 из $2"><span>$1</span><span>$2</span></span>')
const B=(id,label,p=false,off=false)=>'<button data-act="'+id+'" '+(off?'disabled':'')+' class="'+(p?'primary':'')+'">'+label+'</button>',row=(...a)=>'<div class="row">'+a.join('')+'</div>',tag=v=>'<div class="tag">'+v+'</div>',note=v=>'<div class="note">'+v+'</div>',title=v=>'<h2>'+v+'</h2>'
const fresh=()=>({schemaVersion:1,bankVersion:1,sessionId:Date.now(),seed:Date.now()>>>0,route:[...ids],mode:'Полный',extra:0,pos:0,phase:'cover',drafts:{},work:{},attempts:[],first:null,flags:[],active:Array(8).fill(0),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,sound:false,text:false,auto:false,viewed:false})
let state=fresh(),overlay='',message='',locked=false,broken=false,turnEnd=0,turnAction='',intro=0,autoAt=0,prev=0,artAt=0
const current=()=>state.route[state.pos],unit=()=>ch(current()||'VI05'),rec=id=>state.work[id]??={h:0,steps:[],tries:[],round:0},draft=k=>state.drafts[k]||'',isExam=id=>exam.includes(id),focusKey=()=>state.fix||current(),rid=()=>focusKey()+(state.extraTask?'_'+state.extraTask.round:''),task=()=>solve(state.extraTask?.e||bank[focusKey()])
function validate(x){
 const fail=()=>{throw Error('Файл несовместим или повреждён')}
 if(!x||x.schemaVersion!==1||x.bankVersion!==1||!Array.isArray(x.route)||!x.route.length||x.route.some((v,i)=>!ids.includes(v)||i&&ids.indexOf(v)<=ids.indexOf(x.route[i-1]))||x.route.some(isExam)&&!exam.every(v=>x.route.includes(v))||!Number.isInteger(x.pos)||x.pos<0||x.pos>x.route.length||!['cover','intro','map','letter','task','exam','review','end','film','done'].includes(x.phase)||x.pos==x.route.length&&x.phase!='done'||!Number.isInteger(x.extra)||x.extra<0||x.extra>10)fail()
 if(!Array.isArray(x.active)||x.active.length!=8||x.active.some(v=>!Number.isFinite(v)||v<0)||!Array.isArray(x.flags)||x.flags.some(v=>!roman[v])||!Array.isArray(x.attempts)||Object.values(x.drafts).some(v=>typeof v!='string'||v.length>4000)||typeof x.mode!='string'||!Number.isInteger(x.seed))fail()
 for(let [k,r] of Object.entries(x.work)){
 if(!/^([IV]+[0-9]{2})(_[0-9]+)?$/.test(k)||!ids.includes(k.split('_')[0])||!Array.isArray(r.steps)||!Array.isArray(r.tries)||!Number.isInteger(r.h)||r.h<0||r.h>4||!Number.isInteger(r.round)||r.round<0||r.steps.some(a=>!Array.isArray(a)||a.some(n=>!Number.isSafeInteger(n)||n<0)))fail()
 if(r.example)solve(r.example.e)
 if(r.sample&&(!r.sample.e||solve(r.sample.e).key!==r.sample.key))fail()
 if(r.model!==undefined&&![0,1,2,3].includes(r.model))fail()
 if(r.method!==undefined&&![1,2].includes(r.method))fail()
 if(r.plan!==undefined&&![0,1,2].includes(r.plan))fail()
 }
 if(x.attempts.some(a=>!a||typeof a.k!='string'||a.step!==undefined&&typeof a.step!='string'||!['correct','invalid','wrong','skipped','equivalent_noncanonical'].includes(a.status)))fail()
 if(!['sound','reduced','auto','text','viewed'].every(k=>typeof x[k]=='boolean')||!Number.isInteger(x.sessionId)||typeof x.drafts!='object'||Array.isArray(x.drafts)||!x.work||Array.isArray(x.work))fail()
 if(x.first&&exam.some(id=>!x.work[id]))fail()
 if(['exam','review','film'].includes(x.phase)&&!isExam(x.route[x.pos]))fail()
 if(x.phase=='task'&&isExam(x.route[x.pos])&&!x.fix)fail()
 if(x.fix&&!isExam(x.fix)||['review'].includes(x.phase)&&!x.first||x.phase=='exam'&&x.first)fail()
 if(x.first)for(let id of exam){let a=x.first[id];if(!a||typeof a.v!='string'||(a.v?grade(a.v,solve(bank[id])):'skipped')!==a.status)fail()}
 for(let a of x.attempts){
 if(!a||!ids.includes(a.id)||typeof a.v!='string'||!Number.isFinite(a.h)||!Number.isFinite(a.ms))fail()
 if(!a.step&&a.status!='skipped'&&grade(a.v,solve(x.work[a.k]?.example?.e||bank[a.id]))!==a.status)fail()
 }
 if(x.extraTask&&!x.work[(x.fix||x.route[x.pos])+'_'+x.extraTask.round])fail()
 for(let e of [...Object.values(x.work).map(r=>r.example),x.extraTask].filter(Boolean)){
 if(typeof e.e!='string'||e.e.length>400||solve(e.e).key!==e.key||!isFinite(e.round))fail()}
 return x
}
function warn(s){$('#warn').textContent=s}
try{let v=localStorage.getItem(saveKey);if(v){state=validate(JSON.parse(v));overlay='home'}}catch{broken=true;warn('Не удалось прочитать сохранение. Можно импортировать копию или начать заново.')}
function save(){if(broken)return;try{state.savedAt=Date.now();localStorage.setItem(saveKey,JSON.stringify(state))}catch{warn('Нет доступа к сохранению. Игра продолжится в памяти. Скачайте JSON в отчёте.')}}
function download(name,data){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function field(k,label,type='tel'){
 return '<input type="'+type+'" '+(type=='tel'?'inputmode="numeric" maxlength="7"':'maxlength="32"')+' aria-label="'+label+'" data-key="'+k+'" value="'+esc(draft(k))+'">'}
function answer(id,unit){
 return '<div class="answer">'+(state.text?field(id+'t',id+' ответ','text'):field(id+'w',id+' целая часть')+'<span class="fr">'+field(id+'a',id+' числитель')+field(id+'b',id+' знаменатель')+'</span>')+' '+unit+'</div>'}
function read(id){
 if(state.text)return draft(id+'t').trim()
 let [w,a,b]=['w','a','b'].map(s=>draft(id+s).trim())
 if([w,a,b].some(x=>x&&!/^\d{1,6}$/.test(x)))return '?'
 return a||b?(w?w+' ':'')+a+'/'+b:w}
function switchInput(){
 for(let id of new Set([...exam,rid()])){
 let v=read(id),p=parse(v)
 if(!state.text)state.drafts[id+'t']=v
 else for(let [i,k] of ['w','a','b'].entries())state.drafts[id+k]=p?String([p.w||(!p.a&&!v.includes('/')?'0':''),v.includes('/')?p.a:'',v.includes('/')?p.b:''][i]):''
 }state.text=!state.text}
const rules=()=>'<small>Сократи дробь и выдели целую часть, если она есть. '+(state.text?'Запись с клавиатуры — 2 1/3.':'Ненужные поля оставь пустыми.')+'</small>'
const scratch=id=>'<details><summary>Черновик</summary><textarea maxlength="4000" aria-label="Черновик" data-key="'+id+'notes">'+esc(draft(id+'notes'))+'</textarea></details>'
const formatError='Проверь запись. Подойдут целое, дробь или смешанное число с правильной дробной частью. До шести цифр в поле, знаменатель больше нуля.'
function steps(t,r,id){
 let {x,y,z,s,D,word,mid}=t,L=[],add=(label,...v)=>L.push({label,v})
 if(word){
 if(z){
 if(!r.plan)return []
 add(r.plan==1?'Осталось после окна, м':'Потрачено на окно и дверь, м',fmt(r.plan==1?mid:calc(y,z)))}
 else add('Во второй день, '+t.unit,fmt(mid))
 return L}
 if(id=='I01'){add('Какой знаменатель останется?',x.b);add('Сложи числители',x.a+y.a);return L}
 let improper=r.method==2
 if(improper)add('Числители неправильных дробей при исходных знаменателях',x.w*x.b+x.a,y.w*y.b+y.a)
 let di=L.length;add('Общий знаменатель',D)
 L[di].multiple=true
 D=r.steps[di]?.[0]||D
 let l=D/x.b,h=D/y.b,a=x.a*l,b=y.a*h
 if(id=='II03'&&!r.full)return L
 add('Дополнительные множители слева и справа',l,h)
 if(improper){a+=x.w*D;b+=y.w*D}
 add('Новые числители при знаменателе '+D,a,b)
 if(!improper&&(x.w||y.w)){
 if(s<0){
 add('Нужно занять единицу? Введи 1 (да) или 0 (нет)',+(a<b))
 if(a<b){a+=D;add('После обмена единицы — целая часть и числитель слева',x.w-1,a)}
 add('Осталось целых',x.w-y.w-+(x.a*l<b))
 }else add('Сумма целых частей до переноса',x.w+y.w)}
 add('Числитель результата до сокращения, знаменатель '+D,a+s*b)
 if(a+s*b>=D)add('Сколько целых выделишь из дроби?',Math.floor((a+s*b)/D))
 return L
}
function breakdown(t,method){
 let {x,y,z,s,mid,key,D,word}=t,a=x.a*D/x.b,b=y.a*D/y.b,op=s==1?' + ':' − '
 if(word)return math((z?'После первого расхода осталось ':'Во второй день получилось ')+fmt(mid)+'. Затем '+(z?fmt(mid)+' − '+fmt(z):fmt(x)+' + '+fmt(mid))+' = '+key+' '+t.unit+'.')
 let w=x.w+s*y.w,help=''
 if(method==2){a+=x.w*D;b+=y.w*D;w=0}
 else if(s<0&&a<b){help='Меняем одну целую на '+D+'/'+D+'. Вместе получаем '+(a+D)+'/'+D+'. ';w--;a+=D}
 return math('Знаменатель '+D+'. Множители '+D/x.b+' и '+D/y.b+'. '+help+'Доли дают '+a+'/'+D+op+b+'/'+D+' = '+(a+s*b)+'/'+D+'. '+(w?'Добавим целых '+w+'. ':'')+'Итог — '+key+'.')
}
function model(t,r){
 let {D,x,y,s,out}=t,a=x.a*D/x.b,b=y.a*D/y.b,p=r.model||0,borrow=s<0&&a<b
 if(D>30)return note('В одной целой '+D+' долей. Сравни '+a+' и '+b+' долей.')
 let w=x.w,n=a
 if(p==2){w--;n+=D}
 if(p==3){w=Math.floor(out.n/out.d);n=out.n*D/out.d-w*D}
 let bar=(n,split=true)=>'<div class="strip" style="--n:'+n/D*100+'%">'+(split?'<i></i>'.repeat(D):'')+'</div>'
 return note((p==3?'Остаток':p==2?'После обмена':'Было')+' · '+w+' цел. и '+math(n+'/'+D)+Array.from({length:w},(_,i)=>bar(D,p==1&&i==w-1)).join('')+'Доли'+(n>=D?bar(D):'')+bar(n%D)+(p<3?'<small>'+(s==1?'Прибавляем ':'Вычитаем ')+y.w+' цел. и '+math(b+'/'+D)+'</small>':'')+B('model',['Разделить целое','Присоединить доли','Вычесть','Повторить'][p==0&&!borrow?2:p]))
}
function support(t,r,id){
 let out='',h=r.h
 if(h>=1)out+=note(t.word?(t.z?'Учти оба расхода.':'Сравни дни. Что требуется найти за два дня?'):t.s<0?'Проверь, хватает ли долей. Одну целую можно обменять на доли.':'Сложи доли одинакового размера. Проверь, получилась ли целая.')
 if(h>=2)out+=t.word?note(t.z?'Было → два расхода → остаток':'Первый день → второй день → сумма'):t.s<0&&t.x.w?model(t,r):note('Сколько долей каждого размера составляют одно и то же целое? Найди общее кратное '+t.x.b+' и '+t.y.b+'.')
 if(h>=4)out+=note('Другой пример · '+math(r.sample.e)+'<p>'+breakdown(solve(r.sample.e),r.method)+'</p>После разбора будет новая задача.')
 return out
}
function diagnose(t,v){
 let {x,y,z,mid,word,s}=t,p=fmt(parse(v)),ideas=[]
 if(word&&p==fmt(mid))ideas.push(z?'Проверь второй расход.':'Возможно, это только второй день. Перечитай вопрос.')
 if(word&&!z&&x.n*y.d>=y.n*x.d&&p==fmt(calc(x,calc(x,y,-s))))ideas.push('Сравни слова «больше» и «меньше» с выбранным действием.')
 if(s==1&&!word&&p==fmt(rat(x.a+y.a,x.b+y.b)))ideas.push('Возможно, сложены знаменатели. Размер одинаковых долей не меняется.')
 if(s<0&&!word&&x.w>=y.w&&x.a*y.b<y.a*x.b&&p==fmt(rat((x.w-y.w)*x.b*y.b+y.a*x.b-x.a*y.b,x.b*y.b)))ideas.push('Проверь порядок вычитания и необходимость занять единицу.')
 return ideas.length==1?ideas[0]:'Проверь ход вычислений.'}
function problem(){
 let id=focusKey(),k=rid(),r=rec(k),t=task(),j=ch(id),guided=r.guided||r.h>=3,first=!state.extraTask
 let left=tag((first?'Запись '+id:'Дополнительная · '+esc(state.extraTask.label))+'　/　'+(state.pos+1)+' из '+state.route.length)+'<div class="'+(t.word?'':'formula')+'">'+math(t.e)+'</div>'+scratch(k)
 let right=''
 if(r.done){
 right=title(r.explained?'Разбор':'Страница готова')+(r.explained?breakdown(t,r.method):'<div class="formula">'+math(t.key)+' '+t.unit+'</div>')+row(B('turn','Перелистнуть →',true))
 }else{
 if(!guided&&first&&['I01','II01','II02','II03','III01','III02','IV01','IV03','V01'].includes(id)){r.guided=true;r.built=true;guided=true}
 if(guided&&[2,3].includes(j))left+=row(B('method1',(r.method!=2?'✓ ':'')+'По частям'),B('method2',(r.method==2?'✓ ':'')+'Неправильные дроби'))
 let needs=guided&&t.z&&!r.plan
 if(needs)right+='Что вычислим сначала?'+row(B('plan1','Сколько осталось после окна'),B('plan2','Сколько ушло на окно и дверь'),B('badplan','Сколько ленты было вместе с расходами'))
 let list=guided?steps(t,r,id):[],step=list[r.steps.length]
 for(let i=0;i<r.steps.length&&i<list.length;i++)left+='<small>✓ '+list[i].label+' · '+(typeof list[i].v[0]=='string'?math(fmt(rat(...r.steps[i]))):r.steps[i].map(esc).join(', '))+'</small>'
 if(r.steps.length||r.plan)left+=row(B('restart','Изменить шаги'))
 if(step)right+='<p>'+step.label+'</p>'+row(...step.v.map((v,i)=>field(k+'s'+r.steps.length+i,step.label+' '+(i+1),typeof v=='string'?'text':'tel')))+B('step','Проверить шаг',true)
 else if(!needs)right+='<b>Ответ</b>'+answer(k,t.unit)+rules()+row(B('check','Проверить',true),B('input',state.text?'Дробь в столбик':'Ввести строкой'))
 if(j==3&&first&&r.h<2)left+=row(B('visual','Показать полоски'))
 if(r.h||!isExam(id))right+=support(t,r,id)
 right+=row(r.h<4?B('hint','Подсказка '+(r.h+1)+'/4'):'',!guided?B('guide',t.word?'Составить план':'По шагам'):'',B('explain','Разобрать ответ'))
 }
 return title(names[j])+'<div class="split"><div>'+left+'</div><div>'+right+'</div></div>'
}
function log(id,v,status,more={}){
 let k=state.extraTask?rid():id,r=rec(k),p=parse(v)
 let a={id,k,v,norm:p?fmt(p):null,status,h:r.h,built:!!r.built,ms:state.active[ch(id)],...more}
 state.attempts.push(a);r.tries.push(a);return a}
function checkStep(){
 let k=rid(),r=rec(k),t=task(),l=r.steps.length,st=steps(t,r,focusKey())[l]
 if(!st)return
 let vals=st.v.map((_,i)=>draft(k+'s'+l+i).trim())
 let invalid=vals.some((v,i)=>typeof st.v[i]=='string'?!parse(v):!/^\d{1,8}$/.test(v))
 let ok=!invalid&&vals.every((v,i)=>typeof st.v[i]=='string'?fmt(parse(v))==st.v[i]:st.multiple?+v>0&&+v<=999999&&+v%t.D==0:+v==st.v[i])
 log(focusKey(),vals.join(', '),invalid?'invalid':ok?'correct':'wrong',{step:st.label})
 if(ok){r.steps.push(vals.map((v,i)=>typeof st.v[i]=='string'?parse(v).n:+v));if(typeof st.v[0]=='string')r.steps[l]=[parse(vals[0]).n,parse(vals[0]).d];message='Верно. Продолжай.';pose('yes')}
 else{pose('think');message=invalid?'Проверь формат поля. Для дроби в строке используй знак /.':st.multiple?'Нужно положительное общее кратное обоих знаменателей до 999999.':st.label.startsWith('Доп')?'Раздели общий знаменатель на каждый исходный по порядку.':st.label.startsWith('Новые')?'Умножь каждый числитель на его дополнительный множитель.':'Проверь шаг «'+st.label+'».'}
}
function finish(explain=false){
 let r=rec(rid()),base=rec(focusKey())
 r.done=true;r.explained=explain;pose('yes');sound(524)
 if(!explain&&!r.h&&!r.built){if(state.extraTask&&!state.extraTask.fallback&&!r.tries.some(a=>a.status=='wrong'))base.transfer=true;else if(!state.extraTask)r.independent=true}
 if(state.auto&&!explain&&!state.fix)autoAt=t+1.6
}
function check(){
 let k=rid(),id=focusKey(),r=rec(k),v=read(k),q=task(),g=grade(v,q)
 if(r.done)return
 let why=g=='wrong'&&(!isExam(id)||r.h)?diagnose(q,v):''
 log(id,v,g,{why})
 if(g=='correct')finish()
 else if(g=='wrong'&&state.extraTask&&isExam(id)){r.h=4;finish(true);message='Проверим решение. На следующей странице будут другие числа.'}
 else{pose('think');message=g=='invalid'?formatError:g=='wrong'?'Пока не совпало. '+why:'Значение верное. Сократи дробь или выдели целую часть.'}
}
function submit(){
 let first={},empty=[]
 for(let id of exam){
 let v=read(id),g=v?grade(v,solve(bank[id])):'skipped'
 if(g=='invalid'){message=id+' · '+formatError;return}
 if(!v)empty.push(id)
 first[id]={v,status:g}}
 if(empty.length&&!confirm('Без ответа — '+empty.join(', ')+'. Сдать с пропусками?'))return
 state.first=first
 for(let id of exam){let a=first[id];log(id,a.v,a.status,{first:true});if(good(a.status))rec(id).independent=true;if(a.status=='correct')rec(id).done=true}
 state.phase='review'
}
const countFirst=()=>exam.filter(id=>good(state.first?.[id]?.status)).length
const confirmed=id=>state.work[id]?.independent||state.work[id]?.transfer
const summary=()=>'<p>Верные значения с первой сдачи — '+countFirst()+'/5. Оформлено верно — '+exam.filter(id=>state.first?.[id].status=='correct').length+'/5. Самостоятельно подтверждено типов — '+exam.filter(confirmed).length+'/5.</p>'
function review(){
 return title('Самостоятельная работа')+summary()+exam.map(id=>{
 let a=state.first[id],r=rec(id)
 return '<section>'+id+' · '+(esc(a.v)||'Пропуск')+' · '+({correct:'Верно',wrong:'Проверь вычисления',equivalent_noncanonical:'Верное значение, уточни форму',skipped:'Без ответа'}[a.status])+(r.transfer?' · Аналог решён':r.done&&!r.explained&&a.status!='correct'?' · Исправлено':r.explained?' · Разобрано':'')+(!r.done?row(B('fix'+id,'Вернуться к задаче')):!confirmed(id)?row(B('more'+id,'Новый аналог')):'')+'</section>'}).join('')+row(B('end','Открыть последнее письмо →',true))}
function assign(id){
 let b=rec(id),round=++b.round,used=[...Object.values(bank),...Object.values(state.work).flatMap(r=>[r.example?.e,r.sample?.e]).filter(Boolean)]
 let label=reserve(id),e=bank[label],fixed=round==1&&id!='V03'&&!Object.values(state.work).some(r=>r.example?.e==e||r.sample?.e==e)
 let a={...(fixed?{e,key:solve(e).key}:generate(id,++state.seed,used)),round,label:fixed?label:'№ '+round}
 if(a.fallback)a.label+=' · повтор резерва'
 state.extraTask=a;rec(rid()).example=a
}
function next(){
 let id=focusKey(),b=rec(id),r=rec(rid())
 if((state.extraTask&&state.fix&&(r.explained||r.h))||(!state.extraTask&&(r.h>=4||r.explained||state.fix&&r.h&&!b.independent))||b.round<state.extra){assign(id);return}
 delete state.extraTask
 if(state.fix){delete state.fix;state.phase='review';return}
 if(ch(state.route[state.pos+1]||'X00')!=unit()){endChapter();return}
 state.pos++;state.phase='task'
}
function endChapter(){
 let j=unit();if(!state.flags.includes(j))state.flags.push(j)
 state.phase='end';chapterArt=j;pose(state.reduced?'art':j==2?'shelf':j==3?'scarf':'paste');artAt=t+(j==2?5:2.4)
}
function advance(){
 if(unit()==5){state.phase='film';film=0;beat=-1;pose('film');return}
 state.pos++;state.phase=current()?'map':'done';pose('idle')
}
function flip(action){
 locked=true;turnAction=action;autoAt=0;turnEnd=t+(state.reduced?.12:1.32);pose('turn');nav.innerHTML='';article.innerHTML=title('Перелистываем…')+B('skipturn','Пропустить');save()
}
function finishFlip(){if(!locked)return;locked=false;pose('idle');if(turnAction=='next')next();else if(turnAction=='advance')advance();else state.phase=unit()==5?'exam':'task';render();article.focus({preventScroll:true});window.scrollTo(0,0)}
function settings(){
 return title('Учителю')+'<p>Новый маршрут. Самостоятельная работа всегда включает все пять заданий.</p>'+row('<select id="mode" aria-label="Маршрут">'+['Полный','Короткий','Коррекционный','Свой'].map(m=>'<option>'+m+'</option>').join('')+'</select>','Дополнительных задач на запись I–V <input id="extra" aria-label="Дополнительных задач" type="number" min="0" max="10" value="0">')+roman.map((n,j)=>'<section><label><input type="checkbox" checked data-group="'+j+'"> '+n+' · '+names[j]+'</label><br>'+ids.filter(id=>ch(id)==j&&j<5).map(id=>'<label><input type="checkbox" data-id="'+id+'" checked>'+id+'</label> ').join('')+'</section>').join('')+row(B('new','Начать заново',true),B('resume','Назад'),B('report','Отчёт'),B('reset','Сбросить'),B('archive','Прошлая попытка'))+row(B('motion',state.reduced?'Включить движение':'Уменьшить движение'),B('auto',state.auto?'Листать вручную':'Автоперелистывание'))+'<details><summary>Ключи для учителя</summary>'+Object.entries(bank).map(([id,e])=>'<p>'+id+' · '+math(e)+' = '+math(solve(e).key)+'</p>').join('')+'</details><details><summary>Импорт сохранения JSON</summary><input type="file" id="import" accept=".json" style="width:100%"></details>'
}
const prettyTime=v=>Math.floor(v/60000)+' мин '+Math.floor(v/1000)%60+' с'
function report(){
 let core=state.route.filter(id=>!isExam(id)),all=state.attempts
 let result=title('Отчёт занятия')+tag(esc(state.mode)+' · '+state.route.length+' заданий')+'<p>Главы I–V. Решено '+core.filter(id=>state.work[id]?.done&&!state.work[id].explained).length+' из '+core.length+', разобрано '+core.filter(id=>state.work[id]?.explained).length+'. Дополнительных задач открыто '+Object.values(state.work).filter(r=>r.example).length+'.</p>'
 if(state.first)result+=summary()+exam.map(id=>{
 let r=rec(id),a=state.first[id]
 return '<section><b>'+id+' · '+(r.transfer?'Перенос подтверждён':good(a.status)?'Самостоятельно с первой сдачи':r.independent?'Самостоятельно после исправления':r.explained?'Разобрано':r.done?'С помощью':a.v?'Не подтверждено':'Пропуск')+'</b><br>Первая сдача — '+(esc(a.v)||'—')+', '+(a.status=='correct'?'верно':good(a.status)?'уточнить форму':'не зачтено')+'. Помощь H'+r.h+'. '+all.filter(x=>x.id==id&&!x.first).map(describe).join(' ')+'</section>'}).join('')
 else result+='<p>Самостоятельная работа не сдана.</p>'
 result+='<h3>Наблюдения по шагам</h3>'+['Общий знаменатель','Дополнительные множители','Сколько целых','Нужно занять','Осталось после','Потрачено на','Во второй день'].map(l=>{let a=all.filter(x=>x.step?.startsWith(l));return '<small>'+l+' · '+(a.length?a.filter(x=>x.status=='correct').length+' верных из '+a.length:'не проверялось отдельно')+'</small>'}).join('')
 result+='<h3>Время работы</h3><p>Задачи — '+prettyTime(state.active.slice(0,6).reduce((a,b)=>a+b,0))+'. Паузы и скрытые вкладки исключены. Ориентир полного занятия — 60 минут.</p>'+state.active.map((v,i)=>([...roman,'Пролог','Фильм'][i])+' — '+prettyTime(v)).join(' · ')+'<p>Фильм '+(state.viewed?'просмотрен':'не просмотрен полностью')+'.</p>'
 result+='<h3>Практика и рекомендации</h3>'+core.map(id=>{let a=all.filter(x=>x.id==id);return '<section>'+id+' · '+(state.work[id]?.explained?'Разбор':state.work[id]?.done?'Готово':'Не завершено')+' '+a.map(describe).join(' ')+'</section>'}).join('')
 return result+row(B('print','Печать'),B('json','JSON'),B('csv','CSV'),B('resume','Вернуться',true))
}
function describe(x){return '<small>'+esc(x.k)+' · '+esc(x.step||'Ответ')+' '+esc(x.v)+' · '+({invalid:'формат',correct:'верно',wrong:'ошибка',equivalent_noncanonical:'уточнить форму',skipped:'пропуск'}[x.status])+' · H'+x.h+(x.built?' · с шагами':'')+(x.status=='wrong'?' '+esc(x.why||'')+' Повторить '+reserve(x.id):'')+'</small>'}
function render(){
 let p=overlay||state.phase,j=unit(),home=p=='home'||p=='cover',html=''
 body.className=home?'cover':p=='film'?'cinema':''
 paused=p=='pause'||p=='film'&&!!state.frozen
 nav.innerHTML=B('sound',state.sound?'Звук вкл.':'Звук выкл.')+(p=='film'||locked?'':B('teacher','Учителю')+(home?'':B('album','Письма')+B('pause','Пауза')))
 if(home){pose('idle');html=tag('Лисёнок　 /　 Лесная серия')+'<h1>Письма<br><i>забытых</i><br>историй</h1><blockquote>Шесть писем, одна старая книга<br>и целый дождливый вечер.</blockquote>'+row(B(state.phase=='cover'?'start':'resume',state.phase=='cover'?'Открыть книгу →':'Продолжить →',true),B('teacher','Выбрать маршрут'))+'<small>5–6 классы　·　Сложение и вычитание дробей</small>'}
 else if(p=='teacher')html=settings()
 else if(p=='report')html=report()
 else if(p=='pause'){pose('tea');html=title('Перерыв на чай')+row(B('resume','Продолжить',true),B('report','Отчёт'),B('json','Сохранить JSON'))}
 else if(p=='intro')html=tag('Пролог')+title('Дождливый вечер')+'<blockquote id="prose">'+(state.reduced?prologue.join(' '):prologue[0])+'</blockquote>'+B('map','К письмам →',true)
 else if(p=='map'||p=='album'){
 html=tag('Восстановлено писем · '+state.flags.length+' из 6')+title('Письма друзей')+'<div class="mail">'+names.map((n,i)=>{
 let done=state.flags.includes(i),open=i==j&&state.phase=='map'
 return B(done?'read'+i:'open','<b>'+roman[i]+'</b> '+n+(done?' ✓':open?' →':' · закрыто'),open,!open&&!done)}).join('')+'</div>'+(!overlay?'':row(B('resume','Назад')))}
 else if(p=='letter'){html=tag('Глава '+roman[j])+title(names[j])+'<blockquote>«'+letters[j]+'»</blockquote>'+(j==0?'<p>Заполни поля дроби и нажми «Проверить». Если понадобится, попроси подсказку.</p>':'')+B('begin',j==5?'Открыть вложенный лист':'Прочесть записи →',true)}
 else if(p=='task')html=problem()
 else if(p=='exam')html=tag('VI · Вложенный лист')+title('Самостоятельная работа')+rules()+row(B('input',state.text?'Дроби в столбик':'Ввести строкой'))+exam.map((id,i)=>'<section><b>'+['1а','1б','2а','2б','3'][i]+'. </b>'+math(bank[id])+answer(id,solve(bank[id]).unit)+'</section>').join('')+scratch('vi')+B('submit','Сдать самостоятельную работу',true)
 else if(p=='review')html=review()
 else if(p=='end'||p.startsWith('read')){
 if(p!='end'){j=Number(p.slice(4));chapterArt=j;pose('art')}
 html=tag('Восстановлено · '+roman[j])+title(names[j])+(overlay?'<p>'+letters[j]+'</p>':'')+'<blockquote>'+endings[j]+'</blockquote>'+(j==5?'<p>'+closing+'</p>':'')+(overlay?row(B('album','Все письма'),B('resume','Назад')):B('advance',j==5?'История одной библиотеки →':'К следующей странице →',true))}
 else if(p=='film'){
 pose('film');html=tag('Финал　 /　 80 секунд')+title('История одной библиотеки')+(state.reduced?captions.map(a=>'<p>'+a[1]+'</p>').join('')+B('skip','К итогам',true):'<blockquote id="caption">'+captions.filter(a=>a[0]<=film).at(-1)[1]+'</blockquote><progress max="80" value="'+film+'"></progress>'+row(B('freeze',state.frozen?'Продолжить':'Пауза'),B('skip','Пропустить'),B('again','Сначала')))}
 else if(p=='done'){pose('tea');html=tag('Эпилог')+title(state.flags.length==6?'Книга восстановлена':'Маршрут завершён')+(state.first?summary():'')+row(B('album','Читать письма'),state.first?B('again','Смотреть фильм'):'',B('report','Отчёт',true),state.first?B('review','Исправления'):'')}
 article.innerHTML=html+'<div role="status" aria-live="polite" id="msg"></div>'
 if(message){$('#msg').innerHTML=note(esc(message));let panel=article.querySelector('.split>div:last-child');if(panel)panel.prepend($('#msg'))}
 if(audio)audioStart()
 draw();save()
}
function start(route,mode,extra){
 if((state.phase!='cover'||broken)&&!confirm('Начать новую попытку? Текущая заменит предыдущую в архиве этого браузера.'))return
 if(state.phase!='cover'&&!broken){try{localStorage.setItem(saveKey+'.previous',JSON.stringify(state))}catch{download('fox-previous.json',JSON.stringify(state))}}
 let {reduced,sound,auto,text}=state
 state={...fresh(),reduced,sound,auto,text,route,mode,extra,phase:'intro'};broken=false;warn('');overlay='';intro=0;pose('letter')
}
function action(a){
 if(locked){if(a=='skipturn')finishFlip();return}
 let p=state.phase,id=focusKey(),k=rid(),r=state.work[k]
 message=''
 if(a=='sound'){state.sound=!state.sound;audioStart();sound();nav.querySelector('button').textContent=state.sound?'Звук вкл.':'Звук выкл.';save();return}
 if(a=='motion'||a=='auto'){let key=a=='auto'?'auto':'reduced';state[key]=!state[key];document.querySelector('[data-act="'+a+'"]').textContent=a=='auto'?(state.auto?'Листать вручную':'Автоперелистывание'):(state.reduced?'Включить движение':'Уменьшить движение');save();draw();return}
 if(['teacher','report','pause','album'].includes(a)||a.startsWith('read')){overlay=a;autoAt=0}
 else if(a=='resume'){overlay='';pose(p=='end'?'art':'idle');if(p=='end')chapterArt=unit()}
 else if(a=='start')start([...ids],'Полный',0)
 else if(a=='new'){
 let route=ids.filter(i=>isExam(i)?$('[data-group="5"]').checked:$('[data-id="'+i+'"]').checked)
 if(!route.length){alert('Отметьте хотя бы одно задание.');return}
 start(route,$('#mode').value,Math.max(0,Math.min(10,Math.floor(+$('#extra').value))))}
 else if(a=='archive'){try{let past=validate(JSON.parse(localStorage.getItem(saveKey+'.previous')));download('fox-previous.json',JSON.stringify(past))}catch{alert('Нет сохранённой прошлой попытки.')}} 
 else if(a=='reset'){if(confirm('Стереть текущий прогресс и архив?')){try{localStorage.removeItem(saveKey+'.previous')}catch{}state=fresh();broken=false;overlay='';warn('')}}
 else if(a=='map'){state.phase='map';pose('idle')}
 else if(a=='open'){overlay='';state.phase='letter';chapterArt=unit();pose('letter');sound(350)}
 else if(a=='begin')return flip('begin')
 else if(a=='step')checkStep()
 else if(a=='input'){let keys=p=='exam'?exam:[k];if(keys.some(i=>read(i)&&!parse(read(i))))message=formatError;else switchInput()}
 else if(a=='check')check()
 else if(a=='turn'&&r.done)return flip('next')
 else if(a=='hint'||a=='visual'||a=='guide'){
 r.h=Math.max(r.h,a=='visual'?2:a=='guide'?3:r.h+1);pose('hint')
 if(r.h==4)r.sample=generate(id,++state.seed,[...Object.values(bank),task().e,...Object.values(state.work).flatMap(o=>[o.example?.e,o.sample?.e]).filter(Boolean)])
 }
 else if(a=='explain'){r.h=4;finish(true)}
 else if(a=='model'){r.model=((r.model||0)+1)%4;let q=task();if(q.x.a*q.y.b>=q.y.a*q.x.b)r.model=r.model==1?3:0}
 else if(a=='restart'||a.startsWith('method')){r.steps=[];r.plan=0;if(a!='restart')r.method=+a.at(-1);for(let key of Object.keys(state.drafts))if(key.startsWith(k+'s'))delete state.drafts[key];message='Зависимые шаги очищены.'}
 else if(a=='badplan'){message='Расходы уже входят в исходную длину.';log(id,'3','wrong',{step:'План'})}
 else if(a.startsWith('plan')){r.plan=+a.at(-1);log(id,String(r.plan),'correct',{step:'План'})}
 else if(a=='submit'&&!state.first)submit()
 else if(a.startsWith('fix')||a.startsWith('more')){state.fix=a.slice(a.startsWith('fix')?3:4);state.phase='task';if(a.startsWith('more'))assign(state.fix)}
 else if(a=='end')endChapter()
 else if(a=='advance')return flip('advance')
 else if(a=='freeze')state.frozen=!state.frozen
 else if(a=='skip'){state.phase='done';state.frozen=false}
 else if(a=='again'){state.phase='film';film=0;beat=-1;state.frozen=false}
 else if(a=='review'){state.phase='review';state.pos=state.route.indexOf(exam[0])}
 else if(a=='print')return window.print()
 else if(a=='json')return download('fox.json',JSON.stringify(state))
 else if(a=='csv')return download('fox.csv','\ufeffID,Задача,Ввод,Статус,Помощь,Время главы (мс),Шаг\n'+state.attempts.map(x=>[x.id,x.k,x.v,x.status,x.h,x.ms,x.step].map(v=>'"'+String(v??'').replace(/^[\s=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\n'))
 render()
 if(!overlay&&state.phase=='task'&&article.querySelector('input'))article.querySelector('input').focus({preventScroll:true})
 else article.focus({preventScroll:true})
 if(a!='step'&&a!='check'&&a!='model')window.scrollTo(0,0);else if(innerWidth<650)article.querySelector('.split>div:last-child')?.scrollIntoView({block:'start'})
}
let lastAction='',lastWhen=0
document.onclick=e=>{let b=e.target.closest('button');if(!b||b.disabled)return
 let a=b.dataset.act,now=performance.now()
 if(a==lastAction&&now-lastWhen<300&&['check','step','hint','turn','advance','submit'].includes(a))return
 lastAction=a;lastWhen=now;action(a)}
document.oninput=e=>{let k=e.target.dataset.key;if(k){state.drafts[k]=e.target.value;save()}}
document.onkeydown=e=>{if(e.key=='Enter'&&e.target.dataset.key&&e.target.tagName=='INPUT'&&!e.repeat){let b=article.querySelector('[data-act=step],[data-act=check]');if(b)b.click()}}
document.onchange=async e=>{
 let n=e.target
 if(n.id=='import'){try{let x=validate(JSON.parse(await n.files[0].text()));if(confirm('Заменить текущую попытку импортированной?')){state=x;broken=false;warn('');overlay='home';render()}}catch{alert('Файл несовместим или повреждён. Текущая игра сохранена.')}return}
 if(n.id=='mode'){
 let mode=n.value,chosen=mode=='Короткий'?short:mode=='Коррекционный'?ids.filter(id=>state.attempts.some(a=>a.id==id&&(a.h||a.status=='wrong'))):ids
 if(!chosen.length)chosen=short
 $('#extra').value=mode=='Коррекционный'?1:0
 for(let b of document.querySelectorAll('[data-id]'))b.checked=chosen.includes(b.dataset.id)
 for(let b of document.querySelectorAll('[data-group]'))b.checked=chosen.some(id=>ch(id)==b.dataset.group)
 }else if(n.dataset.group||n.dataset.id){$('#mode').value='Свой'
 if(n.dataset.group)for(let b of document.querySelectorAll('[data-id]')){if(ch(b.dataset.id)==n.dataset.group)b.checked=n.checked}
 else{let j=ch(n.dataset.id);$('[data-group="'+j+'"]').checked=[...document.querySelectorAll('[data-id]')].some(b=>ch(b.dataset.id)==j&&b.checked)}}
}
document.onvisibilitychange=()=>{prev=0;save();if(audio)audioStart()}
window.onpagehide=save
bg.onload=()=>draw()
bg.onerror=()=>warn('Фон недоступен. Задания и персонажи работают.')
function loop(now){
 requestAnimationFrame(loop)
 if(document.hidden||paused){prev=now;return}
 if(prev&&now-prev<32)return
 let dt=prev?Math.min(.25,(now-prev)/1000):0;prev=now;t+=dt
 if(locked&&t>=turnEnd){finishFlip();return}
 if(!overlay&&!locked){
 let p=state.phase
 if(['task','exam','review'].includes(p))state.active[unit()]+=dt*1000
 if(p=='intro'&&!state.reduced){
 intro+=dt;state.active[6]+=dt*1000
 let text=prologue[intro<7?0:intro<15?1:intro<29?2:3]
 if($('#prose').textContent!=text)$('#prose').textContent=text
 if(intro>35)action('map')}
 if(p=='film'&&!state.reduced){
 film+=dt;state.active[7]+=dt*1000
 if(film>=80){state.viewed=true;action('skip');return}
 $('progress').value=film;let s=captions.filter(a=>a[0]<=film).at(-1)[1]
 if($('#caption').textContent!=s)$('#caption').textContent=s}
 if(p=='end'&&t>=artAt&&scene!='art')pose('art')
 if(p=='task'&&autoAt&&t>=autoAt&&rec(rid()).done)flip('next')
 }
 if(!state.reduced){if(['yes','hint','think'].includes(scene)&&t-since>2)pose('idle');draw();score()}
}
render();requestAnimationFrame(loop)
