'use strict';
const greetings=[
 ['Мишка','Здесь написано, что два в какой-то степени равно восьми. А степень где?','Вот для этого и нужен логарифм.'],
 ['Мишка','А логарифм единицы по основанию один существует?','Проверим все три условия вместе.'],
 ['Мишка','Горы как будто перевернули!','А две наши функции меняют местами вход и выход. Посмотрим.'],
 ['Песец','Две тропы — два характера функции. Выбирай основание, а не направление наугад.','Песец покажет нам оба графика.'],
 ['Снежный Барс','Добро пожаловать! Вот последний свиток. Научимся собирать и разделять логарифмы.','Раскроем свиток и проверим каждое правило на примере.']
];
const letters=['','Не забудь поесть. И проверить ОДЗ!','','В горах холодно. Надень шарф и не перепутай знак!',''];
const invitations='Дорогой Мишка! Приглашаю тебя в мою горную обитель. Дорога неблизкая, но очень красивая. По пути тебе встретятся пять свитков, посвящённых искусству поиска неизвестной степени. Захвати тёплую одежду. Чай и угощение уже ждут тебя. Твой друг, Снежный Барс.';
const farewells=['Теперь мы умеем искать показатель степени. Пойдём дальше.','Все три печати на месте. Врата открыты!','Если действия взаимно обратны, можно вернуться к исходному числу.','На вершине ветрено. Песец оставил тебе тёплый шарф.','Барс дарит тебе сборник. А чай как раз заварился!'];
const times=['45–60 мин','20–30 мин · обзор','в своём темпе','60–80 мин'];
let bookIndex=0,bookPage=0,routeChoice=S.route,selection=routePlans[routeChoice].slice(),help=routeChoice===2;
const ridge='<svg class="ridge" viewBox="0 0 174 38" aria-hidden="true"><circle cx="103" cy="14" r="11" fill="#df943c"/><path d="M1 34H33L57 13L69 23L88 2L109 26L126 16L142 34H173" fill="#fff1cd" stroke="#286052" stroke-width="2.5"/><path d="M37 34L57 14L52 26L58 23L62 30L88 3L79 22L89 16L94 26L98 21L111 30L126 17L120 31L127 28L139 34Z" fill="#286052"/></svg>';
function homePanel(){
 return '<section class="paper cover">'+ridge+label('Алгебра &nbsp; · &nbsp; 10 класс')+
 '<h1><span>Мишка</span>Путь к вершинам<br>логарифмов</h1><p class="subtitle">Чтобы покорить вершину, нужно найти правильную степень.</p>'+
 (active()?label(routes[S.route]+' · '+totalDone()+' из '+S.plan.length)+actions(primary('continue',S.finished?'К открытке':'Продолжить →')+B('new','Новый путь')):
 actions(primary('choose','Выбрать маршрут →')))+'</section>'
}
function routePanel(){
 return '<div class="routes">'+routes.map((r,j)=>'<button data-action="route:'+j+'" aria-pressed="'+(routeChoice===j)+'"><b>'+r+'</b><span>'+routePlans[j].length+' '+'заданий'+' · '+times[j]+'</span></button>').join('')+'</div>'+
 '<p>'+['Первое знакомство может занять два занятия. Продолжить можно с места остановки.','Краткое знакомство. Часть навыков останется непроверенной.','Кот сразу задаст наводящий вопрос. Это будет отмечено в отчёте. Время не ограничено.','По одному дополнительному заданию в каждой локации.'][routeChoice]+'</p>'+
 actions(primary('start','Начать путешествие')+B('custom','Настроить задания'))
}
function prologue(){
 return '<section class="paper story prologue"><div class="storyText">'+label('Пролог · дома у Мишки')+'<h2>'+item(6)+'Письмо с гор</h2><p>Мишка только вернулся с моря, а Пандочка уже принесла ему письмо.</p><blockquote>'+invitations+'</blockquote>'+
 '<p><b>Пандочка.</b> Я положила тебе яблочко. А Кот поможет со свитками.</p><p><b>Мишка.</b> А ты дорогу знаешь?</p><p><b>Кот.</b> Дорогу найдём. Главное, чтобы ты основание с аргументом не перепутал.</p></div>'+actions(primary('depart','В путь →'))+'</section>'
}
function roadPanel(){
 const g=S.location,[who,q,ans]=greetings[g];
 return '<section class="paper roadnote">'+label('Этап '+romans[g]+' из V · '+itemsFor(g).length+' '+(itemsFor(g).length===1?'задание':itemsFor(g).length<5?'задания':'заданий'))+'<h2>'+places[g]+'</h2><p><b>'+who+'.</b> '+q+'</p><p><b>Кот.</b> '+ans+'</p></section>'+
 '<div class="walk row">'+B('left','←','','aria-label="Идти влево"')+primary('walk',item(5)+'К свитку')+B('right','→','','aria-label="Идти вправо"')+'</div>'
}
function letter(i){return letters[i]?'<div class="letter">'+img('panda','avatar')+'<div><b>Письмо Пандочки</b><br>'+letters[i]+'</div></div>':''}
function rewardPanel(){
 const g=S.location;
 return '<section class="paper story center">'+label('Этап '+romans[g]+' · пройден')+item(g,'rewardArt')+'<h2>'+rewards[g]+'</h2><p>'+farewells[g]+'</p>'+letter(g)+actions(primary('depart',S.cursor===S.plan.length?'К открытке →':'Дальше →'))+'</section>'
}
function epilogue(){
 const full=routePlans[0].every(id=>S.records[id]?.solved&&!S.records[id]?.reviewed)&&S.plan.every(id=>!S.records[id]?.skipped);
 return '<section class="paper story">'+label('Маршрут завершён')+'<h2>Открытка Пандочке</h2><blockquote>Дошёл. '+(full?'Логарифмы понял. ':'Ещё есть что повторить дома. ')+'Яблочко съел. Кот утверждает, что теперь я образованный медведь.</blockquote><p><b>Кот.</b> Теперь у тебя не только карта, но и знания.</p>'+infoFinal()+actions(primary('report','Итоги')+B('bag','Свитки')+B('pause','В начало'))+'</section>'
}
function render(){
 const scene=view(),home=scene==='home';
 document.body.dataset.view=scene;
 if(view()==='practice'&&S.help&&!S.extra){
  const r=record(idNow());
  if(!r.hints&&!r.solved){r.hints=1;r.support=true;save()}
 }
 if(scene==='road')art('bg'+Math.min(4,S.location+1));document.body.classList.toggle('still',S.prefs.reduce);
 $('nav').innerHTML=(!home?B('map',item(1)+'Карта')+B('bag',item(5)+'Рюкзак'):'')+B('teacher','Учителю')+B('prefs','Настройки')+
 (!home&&!S.finished?B('pause','Пауза'):'');
 if(scene==='scroll')drawBook(S.location,S.scrollSection,false);
 else{
  const panels={home:homePanel,prologue,road:roadPanel,practice:taskPanel,final:taskPanel,reward:rewardPanel,epilogue,
   finalIntro:()=>'<section class="paper story">'+label('Обитель Снежного Барса')+'<h2>Итоговая проверка</h2><p>Перед чаепитием попробуй решить задания самостоятельно. Их осталось '+itemsFor(5).length+'.</p><p>Если понадобится свиток или подсказка, Кот поможет и отметит это в итогах. Награда останется с тобой.</p>'+actions(primary('final','Начать проверку →'))+'</section>'};
  ui.innerHTML=panels[scene]();ui.tabIndex=-1;ui.focus({preventScroll:true})
 }
}
function popup(title,body,wide=false){
 held=0;modal.className=wide?'wide':'';
 modal.innerHTML='<section class="paper pop">'+B('close','×','close','aria-label="Закрыть"')+'<h2 id="modalHeading">'+title+'</h2>'+body+'</section>';
 if(!modal.open)modal.showModal();
 modal.querySelector('.close').focus({preventScroll:true})
}
function openBook(i){
 review(i);bookPage=0;bookIndex=i;held=0;
 modal.className='wide';
 drawBook(i,0,true);if(!modal.open)modal.showModal()
}
function run(){
 modal.close();stopWalk();
 S=fresh(S.prefs);S.route=routeChoice;S.help=help;S.plan=selection.slice();S.scene='prologue';if(storageOk)warn('');save();render()
}
function change(scene){modal.close();stopWalk();S.scene=scene;save();render()}
function depart(){
 const next=bank[S.plan[S.cursor]];
 if(!next){S.finished=true;S.location=4;change('epilogue');return}
 S.position=0;S.location=Math.min(next.group,4);
 if(next.group===5)change('finalIntro');
 else change('road')
}
function onArrival(){
 if(S.scene!=='road')return;
 S.scrollSection=0;if(!S.scrollSeen.includes(S.location))S.scrollSeen.push(S.location);
 change('scroll')
}
function advance(skipped=false){
 const r=record(idNow()),g=current().group;
 if(skipped&&!r.solved)r.skipped=true;
 if(S.extra)S.extra=null;
 if(S.retry){S.retry=null;modal.close();stopWalk();save();render();return}
 S.cursor++;
 const next=bank[S.plan[S.cursor]];
 if(next?.group===g){
  change(g===5?'final':'practice');return
 }
 if(g===4&&next?.group===5){depart();return}
 const loc=Math.min(g,4);
 if(!S.rewards.includes(loc))S.rewards.push(loc);
 S.location=loc;change('reward')
}
function verify(){
 const id=idNow(),r=record(id);
 if(r.solved)return;
 const result=check(current(),r.draft),feed=$('#feedback');
 if(result.format){
  r.formats.push(result.index);
  feed.textContent='Проверь поле «'+mathPlain(current().fields[result.index].label)+'». Заполни все ответы. Для числа подойдёт целое, десятичная или обыкновенная дробь с ненулевым знаменателем.';
 }else{
  const fields=current().fields.map((f,i)=>{
   const key='f'+i,d={};for(const k in r.draft)if(k.startsWith(key))d['f0'+k.slice(2)]=r.draft[k];
   return check({fields:[f]},d).correct===true
  });
  r.attempts.push({correct:result.correct,fields,errors:result.errors,support:!!marked(r)});
  if(result.correct){r.solved=true;r.skipped=false;save();react(4);render();return}
  feed.textContent='Проверь поле «'+mathPlain(current().fields[result.index].label)+'». '+codes[result.errors[0]];
  react(2)
 }
 save();feed.scrollIntoView({block:'nearest'})
}
function teacherPlan(){
 const groupsList=topics.map((s,g)=>{
  const all=routePlans[3].filter(id=>bank[id].group===g);
  return '<details class="plans"><summary>'+s+' · '+all.filter(id=>selection.includes(id)).length+' из '+all.length+'</summary>'+
  '<div class="row">'+B('all:'+g,'Выбрать все')+B('none:'+g,'Снять все')+'</div>'+
  all.map(id=>tick('sel'+id,selection.includes(id),id+' · '+bank[id].skill)).join('')+'</details>'
 }).join('');
 popup('Настроить занятие','<div class="row">'+routes.map((n,j)=>B('template:'+j,n,'','aria-pressed="'+(routeChoice===j)+'"')).join('')+'</div><p>Раскройте тему для выбора заданий. Этапы без заданий будут пропущены.</p>'+groupsList+
 tick('help',help,'Открывать первую подсказку на тренировке')+actions(primary('start','Начать · '+selection.length)+B('choose','Маршруты'))+'<p id="planError" role="status"></p>',true)
}
function teacher(){
 if(!active()){teacherPlan();return}
 const skip=['practice','final'].includes(view())&&!record(idNow()).solved;
 const skipped=S.plan.filter(id=>S.records[id]?.skipped&&!S.records[id]?.solved);
 popup('Учителю','<p>'+routes[S.route]+' · '+totalDone()+' из '+S.plan.length+'. Это меню доступно всем на этом устройстве.</p>'+
  actions(primary('report','Итоги')+(skip?B('skip',S.retry?'Вернуться к маршруту':'Пропустить задание'):'')+
  (S.paused?B('continue','Продолжить'):B('pause','Завершить занятие и сохранить')))+
  (skipped.length&&!S.retry&&!S.extra?'<h3>Вернуться к пропущенным</h3>'+skipped.map(id=>B('retry:'+id,id+' · '+bank[id].skill)).join(' '):'')+
  '<hr>'+actions(B('new','Новый маршрут')+B('reset','Сбросить прогресс','danger')))
}
function mapView(){
 const stages=places.map((p,g)=>{
  const ids=itemsFor(g),got=S.rewards.includes(g),seen=S.scrollSeen.includes(g),skip=ids.filter(id=>S.records[id]?.skipped);
  const state=!ids.length?'Вне маршрута':got?'Этап пройден':S.location===g&&S.scene!=='prologue'?'Сейчас здесь':'Впереди';
  return '<div class="stop '+(S.location===g?'here':'')+'">'+item(g,'avatar')+'<div><b>'+romans[g]+'. '+p+'</b><br>'+state+' · '+ids.filter(id=>S.records[id]?.solved).length+'/'+ids.length+(skip.length?' · пропущено '+skip.length:'')+
  '<br><small>'+(seen?'Свиток открыт':'Свиток закрыт')+'</small></div>'+(seen?B('book:'+g,'Читать'):'')+'</div>'
 }).join('');
 popup('Карта пути',stages+'<p>Итоговая проверка · '+itemsFor(5).filter(id=>S.records[id]?.solved).length+' из '+itemsFor(5).length+'</p>')
}
function bag(){
 popup('Рюкзак','<h3>Свитки Кота</h3>'+collection()+'<h3>Находки</h3><div class="row">'+[8,...S.rewards].map(i=>'<div class="treasure">'+item(i,'avatar')+(rewards[i]||'Яблоко')+'</div>').join('')+'</div><h3>Письма</h3><details><summary>Приглашение Снежного Барса</summary><p>'+invitations+'</p></details>'+S.rewards.map(letter).join(''))
}
function collection(){
 return (view()==='final'?'<p>Чтение во время проверки будет отмечено в отчёте.</p>':'')+(S.scrollSeen.map(i=>B('book:'+i,item(5)+romans[i]+'. '+scrollNames[i],'collection')).join('')||'<p>Здесь появятся свитки, открытые в пути.</p>')
}
function showReport(){
 popup('Итоги занятия','<p>Отчёт хранится на этом устройстве. Имена не нужны.</p><textarea id="report" aria-label="Текст отчёта" readonly>'+esc(report())+'</textarea><p id="copied" role="status"></p>'+actions(primary('copy','Копировать')+B('json','Скачать JSON')),true)
}
function routeSet(i){routeChoice=i;selection=routePlans[i].slice();help=i===2}
function planRefresh(){
 let p=modal.querySelector('.pop'),top=p.scrollTop;
 const expanded=[...p.querySelectorAll('details')].map(e=>e.open);
 teacherPlan();p=modal.querySelector('.pop');
 p.querySelectorAll('details').forEach((e,i)=>e.open=!!expanded[i]);p.scrollTop=top
}
modal.addEventListener('change',e=>{
 const k=e.target.name,val=e.target.checked;
 if(k.startsWith('sel')){
  selection=routePlans[3].filter(id=>modal.querySelector('[name="sel'+id+'"]').checked);
  const d=e.target.closest('details'),sum=d.querySelector('summary');
  sum.textContent=sum.textContent.replace(/\d+ из/,d.querySelectorAll('input:checked').length+' из');
  modal.querySelector('[data-action=start]').textContent='Начать · '+selection.length
 }
 if(k==='help')help=val;
 if(k==='reduce'||k==='sound'){S.prefs[k]=val;if(k==='sound')toggleAudio();document.body.classList.toggle('still',S.prefs.reduce);save()}
});
let lastClick=0;
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 if(b.dataset.lab){refreshLab(b);return}
 if(!b.dataset.action)return;
 const [a,k,z]=b.dataset.action.split(':'),i=Number(k);
 if(e.detail>1&&performance.now()-lastClick<400&&!['left','right'].includes(a))return;
 lastClick=performance.now();
 switch(a){
 case 'close':modal.close();break;
 case 'teacher':teacher();break;
 case 'prefs':popup('Настройки',tick('sound',S.prefs.sound,'Шаги, ветер и звуки ответов')+tick('reduce',S.prefs.reduce,'Без анимации')+'<p>На тропе нажимай стрелки или клавиши A и D. Можно сразу выбрать «К свитку». В заданиях Enter проверяет введённое число.</p><p>'+(storageOk?'Прогресс сохраняется в этом браузере.':'Сохранение недоступно.')+'</p>');break;
 case 'map':mapView();break;
 case 'bag':bag();break;
 case 'report':showReport();break;
 case 'copy':{
  const box=$('#report'),out=$('#copied');box.select();
  out.textContent='Текст выделен. Если браузер не разрешит копирование, нажмите Ctrl+C.';
  try{await navigator.clipboard.writeText(box.value);out.textContent='Текст скопирован.'}
  catch{out.textContent='Текст выделен. Используйте команду «Копировать» или Ctrl+C.'}
  break
 }
 case 'json':{
  const link=document.createElement('a');link.download='bear-logarithms.json';
  link.href=URL.createObjectURL(new Blob([JSON.stringify({report:report(),route:routes[S.route],plan:S.plan,scrolls:S.scrollSeen,visits:S.reviewVisits,records:Object.fromEntries(Object.entries(S.records).map(([id,{draft,...r}])=>[id,r]))},null,2)],{type:'application/json'}));
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);break
 }
 case 'reset':popup('Сбросить прогресс?','<p>Будут удалены только результаты и настройки этой игры на этом устройстве.</p>'+actions(B('close','Отмена')+B('resetYes','Сбросить','danger')));break;
 case 'resetYes':
  try{localStorage.removeItem(storageKey);storageOk=true;warn('')}catch{warn('Не удалось очистить хранилище браузера.')}
  stopWalk();S=fresh();toggleAudio();routeSet(0);modal.close();render();break;
 case 'new':routeSet(S.route);popup('Выбрать маршрут',routePanel());break;
 case 'template':routeSet(i);teacherPlan();break;
 case 'route':routeSet(i);popup('Выбрать маршрут',routePanel());modal.querySelector('[data-action="route:'+i+'"]').focus();break;
 case 'choose':popup('Выбрать маршрут',routePanel());break;
 case 'custom':teacherPlan();break;
 case 'all':case 'none':
  selection=routePlans[3].filter(id=>bank[id].group===i?a==='all':selection.includes(id));planRefresh();break;
 case 'start':
  if(!selection.length){$('#planError').textContent='Выберите хотя бы одно задание.';return}
  if(active())popup('Начать заново?','<p>Новый путь заменит текущее сохранение и отчёт.</p>'+actions(B('close','Отмена')+primary('startYes','Начать заново')));
  else run();break;
 case 'startYes':run();break;
 case 'continue':modal.close();S.paused=false;save();render();break;
 case 'pause':modal.close();S.paused=true;stopWalk();save();render();break;
 case 'depart':depart();break;
 case 'walk':if(view()==='road'){goTo(1,onArrival);b.disabled=true}break;
 case 'left':walkBy(-1);break;
 case 'right':walkBy(1);break;
 case 'nextPage':case 'prevPage':{
  const delta=a==='nextPage'?1:-1;
  if(modal.open){bookPage=Math.min(3,Math.max(0,bookPage+delta));drawBook(bookIndex,bookPage,true)}
  else{S.scrollSection=Math.min(3,Math.max(0,S.scrollSection+delta));save();drawBook(S.location,S.scrollSection,false)}
  break
 }
 case 'practice':change('practice');break;
 case 'final':change('final');break;
 case 'read':if(view()==='final')popup('Выбери свиток',collection());else openBook(current().group);break;
 case 'book':openBook(i);break;
 case 'type':{
  const el=lastInput?.isConnected?lastInput:ui.querySelector('.num');
  if(el){el.focus();if(el.value.length<24){el.setRangeText(k==='slash'?'/':k,el.selectionStart,el.selectionEnd,'end');el.dispatchEvent(new Event('input',{bubbles:true}))}}break
 }
 case 'mode':record(idNow()).draft[k+'mode']=z;save();render();ui.querySelector('[aria-pressed=true]')?.focus();break;
 case 'hint':{
  const r=record(idNow());if(r.solved||r.hints>=3)break;
  r.hints++;r.support=true;if(r.hints===3)r.reviewed=true;react(2);save();render();
  $('#hint').scrollIntoView({block:'nearest'});break
 }
 case 'analog':S.extra='R'+original();save();render();break;
 case 'leaveExample':advance(!!S.extra&&!record(idNow()).reviewed);break;
 case 'next':if(record(idNow()).solved)advance();break;
 case 'skip':advance(true);break;
 case 'retry':modal.close();stopWalk();S.retry=k;save();render();break;
 }
});
document.addEventListener('keydown',e=>{
 if(modal.open||view()!=='road'||e.ctrlKey||e.altKey||e.metaKey)return;
 const d={ArrowLeft:-1,ArrowRight:1,KeyA:-1,KeyD:1}[e.code];
 if(d&&!afterWalk){e.preventDefault();if(!e.repeat){walkBy(d);held=d}}
});
document.addEventListener('keyup',e=>{
 if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){
  if(held&&walking&&!afterWalk&&Math.abs(goal-S.position)>.22)goal=Math.max(0,Math.min(1,S.position+.05*held));
  held=0
 }
});
window.addEventListener('blur',()=>held=0);
window.addEventListener('pagehide',()=>{if(view()==='road'&&walking)save()});
render();requestAnimationFrame(drawScene);
