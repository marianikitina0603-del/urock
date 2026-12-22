const main=$('main'),modal=$('modal'),row=(...a)=>div('row',...a),card=(...a)=>div('doc',...a),primary=(t,f)=>btn(t,f,'primary'),muted=t=>p(t,'muted'),label=t=>p(t,'label'),date=n=>new Date(n).toLocaleString('ru-RU'),json=(name,x)=>download(name+'.json',JSON.stringify(x)),room=()=>$('room').content.cloneNode(true)
let screen='home',editing=0,editBank,editError='',bank=emptyBank(),currentVersion='',s=null,db,dirty=0,failure=false,clock=0,draftTimer
const sessions=new Map(),banks=new Map(),comments=new WeakMap()
let pref={calm:matchMedia('(prefers-reduced-motion: reduce)').matches,sound:false,cat:true,volume:.45,fast:false,days:0,pin:''}
const active=()=>banks.get(s.version)
function warning(){failure=true;$('warning').hidden=false;$('warning').textContent='Не удалось записать данные в браузер. Продолжайте в этой вкладке и экспортируйте сохранение перед выходом.'}
function commit(ops,after){
 if(!db){warning();return}
 dirty++
 let tx
 try{
 tx=db.transaction([...new Set(ops.map(o=>o[0]))],'readwrite')
 tx.oncomplete=()=>{dirty--;after?.()};tx.onabort=()=>{dirty--;warning()}
 for(const [table,id,val] of ops){let store=tx.objectStore(table);if(val===undefined)store.delete(id);else store.put(val,id)}
 }catch(e){if(tx){try{tx.abort()}catch{}}else dirty--;warning()}
}
function save(){clearTimeout(draftTimer);draftTimer=0;if(!s)return;storyState(s);s.updated=Date.now();commit([['sessions',s.id,s]])}
function settings(){commit([['config','pref',pref]])}
function persist(){
 currentVersion=uid();banks.set(currentVersion,bank)
 commit([['banks',currentVersion,bank],['config','current',currentVersion]],cleanup)
}
function cleanup(){
 if(failure)return
 const used=new Set([currentVersion,...[...sessions.values()].map(x=>x.version)])
 const ops=[]
 for(const id of banks.keys())if(!used.has(id)){banks.delete(id);ops.push(['banks',id])}
 if(ops.length)commit(ops)
}
function remove(list){
 if(!list.length)return
 commit(list.map(x=>['sessions',x.id]),cleanup)
 for(const x of list){sessions.delete(x.id);if(s===x)s=null}
}
function expire(){if(pref.days)remove([...sessions.values()].filter(x=>x.ended&&Date.now()-x.ended>86400000*pref.days))}
async function init(){
 try{
 db=await new Promise((ok,no)=>{const r=indexedDB.open(gameId,1);r.onupgradeneeded=()=>['sessions','banks','config'].forEach(n=>r.result.createObjectStore(n));r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=no})
 const read=n=>new Promise((ok,no)=>{const m=new Map(),r=db.transaction(n).objectStore(n).openCursor();r.onerror=no;r.onsuccess=()=>{const c=r.result;if(!c)return ok(m);m.set(c.key,c.value);c.continue()}})
 const [bs,ss,c]=await Promise.all(['banks','sessions','config'].map(read))
 bs.forEach((v,k)=>banks.set(k,v));ss.forEach((v,k)=>sessions.set(k,v))
 currentVersion=c.get('current')||'';bank=banks.get(currentVersion)||bank;Object.assign(pref,c.get('pref'))
 if([...sessions.values()].some(x=>!banks.has(x.version))){
  for(const [id,x] of sessions)if(!banks.has(x.version))sessions.delete(id)
  $('warning').hidden=false;$('warning').textContent='Некоторые сессии недоступны. Отсутствует их банк заданий. Можно импортировать сохранение.'
 }
 expire()
 }catch{warning()}
 render()
}
window.addEventListener('pageshow',()=>{if(s)tick()})
function tick(){
 if(clock&&s?.docs[s.current])s.docs[s.current].ms+=Math.max(0,Date.now()-clock)
 clock=!document.hidden&&screen==='game'&&s?.docs[s.current]&&!modal.open?Date.now():0
}
function flush(){tick();clock=0;if(s&&screen==='game'&&!s.ended)save()}
window.addEventListener('beforeunload',e=>{if(failure||dirty||draftTimer){e.preventDefault();e.returnValue=''}})
window.addEventListener('pagehide',()=>{stopCatAudio();flush()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopCatAudio();flush();stop();if(s?.ended&&screen==='game'&&!playing)finishPose();audioCtx?.suspend()}else{tick();nextScene=Date.now()+15000;nextSolo=Date.now()+22000}})
setInterval(()=>{if(clock){tick();save()}},10000)
function modalClose(){modal.close()}
function modalOpen(title,...children){stopCatAudio();stop();tick();clock=0;modal.replaceChildren(div('split',h(2,title),btn('Закрыть ×',modalClose)),...children);modal.showModal()}
modal.onclose=()=>{stopCatAudio();tick();if(s?.ended&&screen==='game'&&!playing)finishPose()}
function enter(name){stopCatAudio();flush();stop();modalClose();screen=name;render();window.scrollTo(0,0)}
function home(){flush();s=null;enter('home')}
function guard(fn){return ()=>{if(!pref.pin||prompt('PIN преподавателя')===pref.pin)fn()}}
function openEditor(){editBank=clone(bank);editing=0;editError='';enter('editor')}
function leaveEditor(){home()}
function demoBank(){
 const b=emptyBank();b.title='Демо · Дела лесной редакции'
 b.tasks=[
 ['number','Тигрица потратила 2,75 м ленты на альбом и 1,6 м на рамки. Сколько метров осталось от 6 м?',['1,65'],['Сначала сложи длины двух отрезков.','Вычти сумму из 6.'],'Десятичные дроби'],
 ['singleChoice','Какую долю папок проверил Енот, если из 12 папок он проверил 9?',['B'],['Сократи дробь $\\frac{9}{12}$.'],'Дроби',['$\\frac{1}{3}$','$\\frac{3}{4}$','$\\frac{2}{3}$']],
 ['multipleChoice','Отметь все числа, которые делятся на 3.',['A','C'],['Проверь сумму цифр каждого числа.'],'Делимость',['123','101','315','421']],
 ['text','Как называется отрезок, соединяющий центр окружности с точкой на ней?',['радиус'],['Он вдвое короче диаметра.'],'Геометрия'],
 ['sequence','Расположи числа 0,7, 0,12 и 0,09 по возрастанию. Сохрани запись чисел.',['0,09','0,12','0,7'],['Запиши 0,7 как 0,70 и сравни количество сотых.'],'Сравнение'],
 ['unorderedNumbers','Найди оба корня. $$x^2=\\frac{36}{4}$$',['-3','3'],['$\\sqrt{\\frac{36}{4}}=3$. Вспомни про два знака.'],'Уравнения'],
 ['manual','Нарисуй в тетради два разных прямоугольника периметра 20 см. Подпиши стороны и сравни площади.',[],['Сумма длин соседних сторон равна 10 см.'],'Площади']
 ].map(([type,prompt,answers,hints,topic,opts=[]])=>({...newTask(),type,prompt,answers,hints,topic,options:opts.map((text,i)=>({text,id:'ABCD'[i]}))}))
 b.settings={count:7,shuffle:false,frequency:'normal'};return b
}
function start(b,demo=false){
 if(!b.settings.count)return modalOpen('Пока нет обязательных заданий',p('Укажите количество заданий в редакторе или попробуйте демо.'),row(btn('Редактор',guard(openEditor)),btn('Демо',()=>start(demoBank(),true)),btn('Свободный кабинет',free)))
 flush()
 let ver=demo?'demo1':currentVersion
 if(demo&&banks.has(ver))b=banks.get(ver)
 const x=create(b,ver,demo);banks.set(ver,b);sessions.set(x.id,x)
 commit([['banks',ver,b],['sessions',x.id,x]]);resume(x)
}
function resume(x){stopCatAudio();flush();s=x;storyState(s);screen='game';sceneIndex=[0,1,2,3,4,5,6].find(i=>!s.events.some(e=>e.key==='scene'+i))??0;played={};modalClose();render();scrollTo(0,0)}
function free(){flush();s=null;enter('free')}
function toggle(){pref.calm=!pref.calm;settings();stop();if(s?.ended&&screen==='game')finishPose();navigation()}
function navigation(){
 $('nav').replaceChildren(...(screen==='game'?[btn('Пауза',()=>modalOpen('Пауза',p('Время открытого задания остановлено.'),primary('Продолжить',modalClose))),btn('Учителю',guard(()=>enter('teacher')))]:[]),btn(pref.calm?'Включить движения':'Без движения',toggle),btn('Настройки',options))
 if(screen==='home'&&location.protocol.startsWith('http')&&location.pathname.includes('/game/sheep-deadline/'))$('nav').prepend(el('a',{class:'catalog-link',href:'../'},'← Все игры'))
}
function checkbox(t,k){return el('label',{class:'option'},el('input',{type:'checkbox',checked:pref[k],onchange:e=>{pref[k]=e.target.checked;settings();unlock();syncCatAudio()}}),t)}
function options(){
 const source='https://bruniafx.ru/noise/spokoynyy-zvuk-zasypayuschey-murlykayuschey-koshki'
 const meowSource='https://bruniafx.ru/noise/zvuk-myaukanya-domashney-koshki'
 const link=(href,text)=>el('a',{href,target:'_blank',rel:'noopener noreferrer'},text)
 modalOpen('Настройки',
  checkbox('Включить звук','sound'),checkbox('Звуки Сони','cat'),
  field('Громкость',el('input',{type:'range',min:0,max:1,step:.05,value:pref.volume,oninput:e=>{pref.volume=+e.target.value;settings();syncCatAudio()}})),
  row(btn('Послушать мурчание',purr,'',false,{id:'try-purr'}),btn('Послушать «мяу»',meow,'',false,{id:'try-meow'}),el('span',{id:'cat-note',role:'status'})),
  el('p',{class:'muted'},link(source,'Мурчание'),' и ',link(meowSource,'мяуканье'),' Сони — обработанные фрагменты из сборника «Bruni AFX Base: Животные». Дистрибьютор — ',link('https://bruniafx.ru/','Bruni AFX'),'. Лицензия записей и фрагментов — ',link('https://creativecommons.org/licenses/by-sa/4.0/deed.ru','CC BY-SA'),'.'),
  checkbox('Больше фоновых сценок','fast'),
  btn('Изменить PIN учителя',guard(()=>{let pin=prompt('Новый PIN или пустая строка для отключения. Защищает только от случайного открытия.');if(pin!==null){pref.pin=pin;settings()}})),
  muted('Ответы и PIN хранятся на устройстве. Игра не предназначена для защищённого экзамена.'))
 syncCatAudio()
}
function render(){
 stop();navigation();main.replaceChildren()
 if(screen==='home'){
 const recent=[...sessions.values()].filter(x=>!x.ended).sort((a,b)=>b.updated-a.updated)[0]
 main.append(div('landing',div('',label('Лесная редакция　 /　 Овечка'),h(1,'Дедлайн был вчера'),p('На двери записка «СДАТЬ ВЧЕРА». Помоги Овечке разобрать папки и выяснить в чате редакции, что имел в виду Мишка.'),div('stack',primary(bank.settings.count?'Начать занятие →':'Попробовать демо →',()=>bank.settings.count?start(bank):start(demoBank(),true)),recent&&btn('Продолжить · '+banks.get(recent.version).title,()=>resume(recent)),btn('Редактор заданий',guard(openEditor)),btn('Свободный кабинет',free)),row(btn('Сохранения · '+sessions.size,guard(()=>enter('storage'))),btn('Импорт сессии',guard(importSave)),bank.settings.count?btn('Демо',()=>start(demoBank(),true)):btn('Новая сессия',()=>start(bank))),muted(bank.settings.count?bank.title+' · '+bank.settings.count+' заданий':'В демо 7 заданий. Последнее проверяет учитель. Свой банк можно загрузить в редакторе.')),div('',room(),muted('Погладьте Соню пальцем или мышью с зажатой кнопкой — она замурчит. Просто нажмите на неё — услышите недовольное «мяу».'))))
 }else if(screen==='editor')editor()
 else if(screen==='free')main.append(div('free',div('split',h(2,'После работы'),btn('Погладить Соню',()=>pet())),room(),row(...names.slice(0,7).map((n,i)=>btn(n,()=>{if(pref.calm)return say('Включите движения в верхнем меню.');stop();play(i,true)}))),muted('Пробный показ сценок. Результаты и фотографии не сохраняются.')))
 else if(screen==='game')game()
 else if(screen==='teacher')teacher()
 else if(screen==='report')report()
 else storage()
 if($('cat'))mount()
 tick()
}
$('home').onclick=()=>{if(screen!=='editor'||confirm('Выйти из редактора без сохранения?'))home()}
document.addEventListener('click',e=>{if(e.target.matches('.task-img')){let img=$('zoom').querySelector('img');img.src=e.target.src;img.alt=e.target.alt;$('zoom').showModal()}})
function showTask(t){return [mathText(t.prompt),...t.images.map(im=>el('img',{src:im.dataUrl,alt:im.alt,class:'task-img',tabindex:0,onkeydown:e=>{if(e.key==='Enter')e.target.click()}}))]}
function game(){
 const b=active(),a=s.docs,d=a[s.current],num=(...states)=>a.filter(x=>states.includes(x.state)).length
 const left=div('workroom',room(),storyPreview(),div('counts',...[['В работе','todo'],['Проверка','wait','manual'],['Доработка','redo'],['Архив','done']].map(([title,...states])=>div('',title,el('b',{},num(...states))))),row(btn('Погладить Соню',()=>pet()),btn('Фотоальбом',album),btn('Все папки',listDocs)))
 const panel=el('section',{class:'doc'},label((s.demo?'Демо　·　':'')+'Принято '+num('done')+' из '+a.length),el('progress',{value:num('done'),max:a.length}))
 main.append(div('work',left,panel))
 if(s.ended){panel.append(h(2,'Все папки в архиве!'),p('Овечка наконец-то пьёт чай.'),el('div',{id:'issue'},edition()||primary('Выбрать первую полосу',()=>openChat(true))),row(primary('Посмотреть отчёт',guard(()=>enter('report'))),btn('Повторить финал',()=>{if(playing){stop();finishPose()}else playEnd()},'',false,{id:'final-action'}),btn('Альбом Жирафа',album),btn('В меню',home)));return}
 if(!d){panel.append(h(2,'Слово учителю'),p('Все доступные документы отправлены. Осталось проверить работу вручную.'),primary('Панель учителя',guard(()=>enter('teacher'))));return}
 const t=task(b,d),manual=t.type==='manual',choice=t.type.endsWith('Choice'),err=el('p',{role:'alert',class:'feedback'})
  panel.prepend(btn('Чат редакции',()=>openChat(),'mobile-chat'));panel.append(h(2,'Папка № '+(s.current+1)),muted([t.topic,TYPES[t.type],d.state==='redo'?'На доработке':'В работе'].filter(Boolean).join(' · ')))
 if(d.state==='redo')panel.append(p(last(d).comment||'Посмотри на решение ещё раз. Можно исправить ответ.','feedback'))
 panel.append(...showTask(t))
 function draft(v){lastInput=Date.now();d.draft=v;err.textContent='';clearTimeout(draftTimer);draftTimer=setTimeout(save,330)}
 function send(){
  tick()
  if(!submit(s,b)){err.textContent=choice?'Выбери вариант ответа.':t.type==='unorderedNumbers'?'Введи разные числа через точку с запятой. Попытка не засчитана.':'Проверь формат ответа. Попытка не засчитана.';return}
  clock=0;save();render();sound(330);if(scrollY>main.offsetTop)scrollTo(0,0)
  if(s.ended){playEnd();return}
  say(editorialNote(d,a))
 }
 if(choice)t.options.forEach(o=>panel.append(el('label',{class:'option'},el('input',{type:t.type==='singleChoice'?'radio':'checkbox',name:'ans',checked:Array.isArray(d.draft)&&d.draft.includes(o.id),onchange:e=>draft(t.type==='singleChoice'?[o.id]:e.target.checked?[...d.draft,o.id]:d.draft.filter(k=>k!==o.id))}),mathText(o.text))))
 else panel.append(field(manual?'Комментарий к решению (необязательно)':'Ответ',manual?textarea(d.draft,draft):input(d.draft,draft,{autocomplete:'off',onkeydown:e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat)send()}}),['sequence','unorderedNumbers'].includes(t.type)?'Разделяй значения точкой с запятой (;)':t.type==='number'?'Целое число или десятичная дробь':''))
 panel.append(err,row(primary(manual?'Решение в тетради готово':'На проверку →',send),btn('Сменить папку',listDocs)))
 t.hints.forEach((hint,i)=>panel.append(el('details',{ontoggle:e=>{if(e.target.open&&!d.hints.includes(i)){d.hints.push(i);save();refreshChat()}}},el('summary',{},'Подсказка '+(i+1)+(d.hints.includes(i)?' · просмотрена':'')),mathText(hint))))
 panel.append(muted(manual?'Покажи решение учителю. Он сможет принять его или вернуть с комментарием.':batch(b)===1||a.length===1?'Енот проверит ответ сразу.':'Енот проверяет по '+batch(b)+' шт. В конце проверит и неполную стопку.'))
}
function listDocs(){modalOpen('Все папки',div('stack',...s.docs.map((d,i)=>btn((i+1)+' · '+(i===s.current&&d.state==='todo'?'В работе':statusNames[d.state])+' · '+task(active(),d).prompt.slice(0,44),()=>{
 if(!available(d))return modalOpen('Папка № '+(i+1),...showTask(task(active(),d)),p(statusNames[d.state]),mathText(answerText(task(active(),d),last(d).value)))
 flush();s.current=i;modalClose();save();render();scrollTo(0,0)
}))))}
const verdict={pending:'Ожидает проверки',correct:'Верно',wrong:'Ошибка',approved:'Принято учителем',returned:'Возвращено учителем'}
function history(d){
 return d.attempts.map((a,i)=>div('attempt',mathText((i+1)+'. '+answerText(task(active(),d),a.value)),p(verdict[a.result]+(a.comment?' · '+a.comment:''),'muted')))
}
function teacher(){
 const panel=div('page',label(s.demo?'Демонстрационная сессия':'Панель учителя'),h(1,active().title),row(primary('К заданию',()=>enter('game')),btn('Проверить очередь',()=>{settle(s,active(),true);done()},'',!s.docs.some(d=>d.state==='wait')),btn('История и отчёт',()=>enter('report')),btn('Редактор',openEditor),btn('Хранилище',()=>enter('storage')),btn('Завершить урок',()=>{if(confirm('Проверить очередь и открыть отчёт? Если остались непринятые папки, занятие можно будет продолжить.')){settle(s,active(),true);save();enter('report')}})),h(2,'Ручная проверка'))
 function done(){save();if(!s.ended)return render();enter('game');playEnd();}
 const manual=s.docs.filter(d=>d.state==='manual')
 if(!manual.length)panel.append(muted('Нет работ, ожидающих решения учителя.'))
 manual.forEach(d=>{
  let comment=comments.get(d)||''
  function answer(ok){comments.delete(d);decide(s,active(),d,ok,comment);done()}
  panel.append(card(h(3,'Папка № '+(s.docs.indexOf(d)+1)),...showTask(task(active(),d)),...history(d),muted('Открыты подсказки № '+(d.hints.map(i=>i+1).join(', ')||'—')),field('Комментарий',textarea(comment,v=>{comment=v;comments.set(d,v)})),row(primary('Принять',()=>answer(true)),btn('Вернуть на доработку',()=>answer(false)))))
 })
 main.append(panel)
}
function pack(x){return {game:gameId,kind:'save',version:1,exported:Date.now(),bank:banks.get(x.version),session:x}}
function exportSave(x){if(!confirm('Сохранение включает условия, ключи ответов, работы и комментарии. Скачать файл?'))return false;json('sheep-save-'+x.created,pack(x));return true}
async function importSave(){
 const f=await upload('.json');if(!f)return
 try{
  if(f.size>64*1024*1024)throw Error('Сохранение превышает 64 МиБ.')
  const file=JSON.parse((await f.text()).replace(/^\uFEFF/,'')),x=verify(file)
  if(sessions.has(x.id)){
   const a=prompt('Такой ID уже есть. Введите 1 для создания копии или 2 для замены.','1')
   if(a==='1')x.id=uid();else if(a!=='2'||!confirm('Заменить существующую сессию?'))return
  }
  x.version=uid()
  const apply=()=>{banks.set(x.version,file.bank);sessions.set(x.id,x);s=null;cleanup();resume(x)}
  if(!db){warning();apply();return}
  const tx=db.transaction(['sessions','banks'],'readwrite')
  tx.objectStore('banks').put(file.bank,x.version);tx.objectStore('sessions').put(x,x.id)
  tx.oncomplete=apply;tx.onabort=()=>alert('Не удалось записать файл. Данные не изменены.')
 }catch(e){alert('Импорт отменён. '+e.message)}
}
function storage(){
 expire()
 const all=[...sessions.values()].sort((a,b)=>b.updated-a.updated),ended=all.filter(x=>x.ended),size=n=>(n/1048576).toFixed(2)+' МиБ',quota=muted('')
 navigator.storage?.estimate?.().then(r=>quota.textContent='Все приложения на этом адресе вместе занимают '+size(r.usage)+' из '+size(r.quota)+'.').catch(()=>{})
 function del(list){if(list.length&&confirm('Удалить сессии ('+list.length+') и связанные с ними неиспользуемые версии?')){remove(list);render()}}
 main.append(div('page',h(1,'Сохранения'),row(btn('В меню',home),btn('Импорт сессии',guard(importSave)),btn('Удалить завершённые',()=>del(ended),'danger',!ended.length),btn('Резервная копия',()=>{if(confirm('Архив содержит все задания, ответы и комментарии. Скачать?'))json('sheep-backup',{game:gameId,kind:'backup',version:1,exported:Date.now(),currentVersion,banks:[...banks],sessions:all})}),btn('Очистить лишние версии',()=>{cleanup();render()})),card(p('Версий банков — '+banks.size+' · Сессий — '+all.length+' · Завершено — '+ended.length),muted('Примерный объём игры без графики интерфейса — '+size(new Blob([JSON.stringify([[...banks],all])]).size)),quota,field('Удалять завершённые сессии',select(pref.days,{0:'Никогда',7:'Через 7 дней',30:'Через 30 дней',90:'Через 90 дней'},v=>{const n=ended.filter(x=>Date.now()-x.ended>v*86400000).length;if(!+v||confirm('Включить очистку? Сейчас будет удалено сессий — '+n)){pref.days=+v;settings()}render()}))),...all.map(x=>card(label((x.demo?'Демо · ':'')+(x.ended?'Завершено':'В процессе')),h(2,banks.get(x.version).title),p('Принято '+x.docs.filter(d=>d.state==='done').length+' из '+x.docs.length),muted('Создано '+date(x.created)+' · Изменено '+date(x.updated)),row(primary(x.ended?'Открыть':'Продолжить',()=>resume(x)),btn('Отчёт',()=>{s=x;enter('report')}),btn('Экспорт',()=>exportSave(x)),btn('Удалить',()=>del([x]),'danger'))))))
}
function csvCell(v){
 if(typeof v==='number')return String(v)
 const text=String(v??'')
 return '"'+(/^[\s\uFEFF]*[=+@-]/.test(text)?"'":'')+text.replaceAll('"','""')+'"'
}
function report(){
 const b=active(),stats=metrics(s),title=(s.demo?'Демо · ':'')+(s.ended?'Итоговый':'Промежуточный')+' отчёт'
 const records=s.docs.map((d,i)=>({...d,number:i+1,prompt:task(b,d).prompt,topic:task(b,d).topic,type:task(b,d).type,status:i===s.current&&d.state==='todo'?'В работе':statusNames[d.state],options:task(b,d).type.endsWith('Choice')?task(b,d).options:undefined}))
 const rows=[['Отчёт',title],['Банк',b.title],...Object.entries(stats),[],['№','Тема','Тип','Условие','Статус','Время открытого задания, с','Подсказки','Попытка','Ответ','Решение','Комментарий']]
 records.forEach(d=>(d.attempts.length?d.attempts:[null]).forEach((a,i)=>rows.push([d.number,d.topic,d.type,d.prompt,d.status,Math.round(d.ms/1000),d.hints.map(x=>x+1).join(', '),a?i+1:'',a?answerText(task(b,d),a.value):'',a?verdict[a.result]:'',a?.comment])))
 function erase(){if(confirm('Удалить прогресс этой сессии?')){remove([s]);home()}}
 main.append(div('page',label(title),h(1,b.title),row(btn('К сессии',()=>enter('game')),btn('Учителю',()=>enter('teacher')),btn('CSV',()=>download('sheep-report.csv','\uFEFF'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n'),'text/csv;charset=utf-8')),btn('JSON',()=>json('sheep-report',{kind:'report',version:1,game:gameId,title,bank:b.title,exported:Date.now(),stats,records})),btn('Печать',()=>window.print()),btn('Фотоальбом',album)),card(...Object.entries(stats).map(([k,v])=>div('split',k,el('b',{},v)))),row(primary('Сохранить и выйти',()=>{save();home()}),btn('Экспортировать и удалить',()=>{if(exportSave(s))modalOpen('Файл получен?',p('Убедитесь, что сохранение скачано.'),btn('Да, удалить сессию',()=>{modalClose();erase()}))}),btn('Удалить прогресс',erase,'danger')),...records.map(d=>card(h(3,'№ '+d.number+' · '+d.status),muted([d.topic,TYPES[d.type],Math.round(d.ms/1000)+' с'].filter(Boolean).join(' · ')),...showTask(task(b,d)),...(d.options||[]).map(o=>mathText(o.id+' · '+o.text)),...history(d),...d.hints.map(i=>mathText('Подсказка '+(i+1)+' · '+task(b,d).hints[i]))))))
}
init()
