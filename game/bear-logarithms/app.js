'use strict';
const greetings=[
 ['Мишка','Здесь написано, что два в какой-то степени равно восьми. А степень где?','Вот для этого и нужен логарифм.'],
 ['Мишка','А логарифм единицы по основанию один существует?','Проверим все три условия вместе.'],
 ['Мишка','Горы как будто перевернули!','А две наши функции меняют местами вход и выход. Посмотрим.'],
 ['Песец','Две тропы — два характера функции. Выбирай основание, а не направление наугад.','Песец покажет нам оба графика.'],
 ['Снежный Барс','Добро пожаловать! Вот последний свиток. Научимся собирать и разделять логарифмы.','Раскроем свиток и проверим каждое правило на примере.']
];
const letters=['','Не забудь поесть. И проверить ОДЗ!','','В горах холодно. Надень шарф и не перепутай знак!',''];
const homeTalk=[
 ['Пандочка','Я положила тебе яблочко. А Кот поможет со свитками.'],
 ['Мишка','А ты дорогу знаешь?'],
 ['Кот GitHub','Дорогу найдём. Главное, чтобы ты основание с аргументом не перепутал.']
];
const invitations=['Приглашаю тебя в мою горную обитель. Дорога неблизкая, но очень красивая.',
 'По пути тебе встретятся пять свитков, посвящённых искусству поиска неизвестной степени.',
 'Захвати тёплую одежду. Чай и угощение уже ждут тебя.'];
const farewells=['Теперь мы умеем искать показатель степени. Пойдём дальше.','Все три печати на месте. Врата открыты!','Если действия взаимно обратны, можно вернуться к исходному числу.','На вершине ветрено. Песец оставил тебе тёплый шарф.','Барс дарит тебе сборник. А чай как раз заварился!'];
const times=['45–60 мин','20–30 мин · обзор','в своём темпе','60–80 мин'];
let bookIndex=0,bookPage=0,routeChoice=S.route,selection=routePlans[routeChoice].slice(),help=routeChoice===2;
const ridge='<svg class="ridge" viewBox="0 0 174 38" aria-hidden="true"><circle cx="103" cy="14" r="11" fill="#df943c"/><path d="M1 34H33L57 13L69 23L88 2L109 26L126 16L142 34H173" fill="#fff1cd" stroke="#286052" stroke-width="2.5"/><path d="M37 34L57 14L52 26L58 23L62 30L88 3L79 22L89 16L94 26L98 21L111 30L126 17L120 31L127 28L139 34Z" fill="#286052"/></svg>';
function homePanel(){
 return '<section class="paper cover">'+ridge+label('Алгебра &nbsp; · &nbsp; 10 класс')+
 '<h1><span>Мишка</span>Путь к вершинам<br>логарифмов</h1><p class="subtitle">Чтобы покорить вершину, нужно найти правильную степень.</p>'+
 (active()?label(routes[S.route]+' · '+totalDone()+' из '+S.plan.length+' · '+completion())+actions(primary('continue',S.finished?'К итогам':'Продолжить →')+B('new','Новый путь')):
 actions(primary('choose','Выбрать маршрут →')))+'</section>'
}
function routePanel(){
 return '<div class="routes">'+routes.map((r,j)=>'<button type="button" data-action="route:'+j+'" aria-pressed="'+(routeChoice===j)+'"><b>'+r+'</b><span>'+routePlans[j].length+' '+'заданий'+' · '+times[j]+'</span></button>').join('')+'</div>'+
 '<p>'+['Первое знакомство может занять два занятия. Продолжить можно с места остановки.','Краткое знакомство. Часть навыков останется непроверенной.','Кот сразу задаст наводящий вопрос. Это будет отмечено в отчёте. Время не ограничено.','По одному дополнительному заданию в каждой локации.'][routeChoice]+'</p>'+
 actions(primary('start','Начать путешествие')+B('custom','Настроить задания'))
}
function mailButton(i){
 const name=i?'Письмо Пандочки · '+(i===1?'у врат':'на перевале'):'Приглашение Снежного Барса';
 return B('mail:'+i,item(6,'littleSeal')+'<span>'+name+'</span>','collection mailLink','aria-haspopup="dialog"')
}
function letter(i){return letters[i]?mailButton(i):''}
function stampSheet(opening=false){
 const parts=opening?'<span class="liner"></span><span class="flap">'+item(6,'outside')+'<span class="inside"></span></span><span class="slip"></span>'+item(6,'mailFace')+'<span class="pocket"></span>':item(6,'outside');
 return '<span class="packet" aria-hidden="true">'+parts+'</span>'
}
let mailSource='',returnScroll=0,returnLetter=0;
function openMail(i,source){
 if(i!==0&&!letters[i])return;
 mailSource=source;
 if(source==='start'&&!S.readingInvite){S.readingInvite=true;save()}
 if(source==='bag'){returnScroll=modal.querySelector('.pop').scrollTop;returnLetter=i}
 const body=i?[letters[i]]:invitations;
 const signer=i?'Пандочка':'Снежный Барс';
 modal.className='mail';
 modal.innerHTML='<div class="unseal">'+stampSheet(true)+'</div><article class="note">'+
  B('fold','×','close','aria-label="Закрыть письмо"')+
  '<div class="ink">'+ridge+'<h2 id="modalHeading">Дорогой Мишка!</h2>'+
  body.map(t=>'<p>'+t+'</p>').join('')+
  '<div class="signed">'+(i?'Твоя ':'Твой друг, ')+signer+'</div></div>'+
  actions(primary('fold',source==='start'?'К разговору →':source==='bag'?'В рюкзак':'Закрыть письмо'))+'</article>';
 if(!modal.open)modal.showModal();
 modal.querySelector('.primary').focus({preventScroll:true});
 protectMotion(modal,'.note');
 tone(420,.09);tone(570,.1,.11)
}
function closeMail(){
 const from=mailSource;mailSource='';
 if(from==='bag'){
  bag();modal.querySelector('.pop').scrollTop=returnScroll;
  modal.querySelector('[data-action="mail:'+returnLetter+'"]')?.focus({preventScroll:true});
  return
 }
 modal.close();
 if(from==='start'){
  S.readingInvite=false;S.speech=1;save();render()
 }
}
modal.addEventListener('cancel',e=>{
 if(modal.classList.contains('mail')){e.preventDefault();transition(closeMail)}
});
function speechCard(who,text,action){
 const badge={'Пандочка':'panda','Мишка':'bear','Кот':'cat','Кот GitHub':'cat','Снежный Барс':'leopard','Песец':'fox'}[who];
 return '<div class="speech '+badge+'" data-speaker="'+badge+'" aria-live="polite" aria-atomic="true">'+
   B('speak:'+action,'<span class="speaker">'+who+'</span><span class="words">'+text+'</span>','bubble','aria-label="'+who+'. '+text+'"')+
   '<svg class="tail" viewBox="0 0 42 32" aria-hidden="true"><path d="M1 1 Q10 19 36 29 Q26 16 32 1" stroke-width="2.4" stroke-linejoin="round"/></svg></div>'
}
function switchLine(delta){
 const intro=view()==='prologue';
 if((!intro&&view()!=='road')||modal.open||walking)return;
 if(intro&&S.speech===1&&delta<0){openMail(0,'scene');return}
 S.speech=Math.max(0,Math.min(intro?homeTalk.length:1,S.speech+delta));
 save();render()
}
function prologue(){
 if(!S.speech){
  return '<section class="postStart">'+
   '<div class="sceneSign"><h2>Письмо с гор</h2><p>Мишка только вернулся с моря, а Пандочка уже принесла ему письмо.</p></div>'+
   B('unseal',stampSheet(),'sealed','aria-label="Распечатать конверт" aria-haspopup="dialog"')+
   '<div class="row talkButtons">'+primary('readInvite','Открыть письмо')+'</div></section>'
 }
 const [name,line]=homeTalk[S.speech-1],last=S.speech===homeTalk.length;
 return speechCard(name,line,last?'depart':'reply')+
  '<div class="row talkButtons">'+(S.speech===1?B('previous',item(6)+'Письмо'):B('previous','← Назад'))+
  (last?primary('depart','В путь →'):primary('reply','Дальше →'))+'</div>'
}
function roadPanel(){
 const g=S.location,[who,q,ans]=greetings[g],count=itemsFor(g).filter(id=>!S.records[id]?.solved).length;
 return '<div class="sceneSign">'+label('Этап '+romans[g]+' из V · '+count+' '+(count===1?'задание':count<5?'задания':'заданий'))+'<h2>'+places[g]+'</h2></div>'+
  (S.speech?speechCard('Кот',ans,'walk'):speechCard(who,q,'reply'))+
  (S.speech?'<div class="walk row">'+B('left','←','','aria-label="Идти влево"')+primary('walk',item(5)+'К свитку')+B('right','→','','aria-label="Идти вправо"')+'</div>':
   '<div class="row talkButtons">'+primary('reply','Ответ Кота →')+'</div>')
}

function rewardPanel(){
 const g=S.location;
 return '<section class="paper story center">'+label('Этап '+romans[g]+' · пройден')+item(g,'rewardArt')+'<h2>'+rewards[g]+'</h2><p>'+farewells[g]+'</p>'+letter(g)+actions(primary('depart',S.cursor===S.plan.length?'К открытке →':'Дальше →'))+'</section>'
}
function teaArt(){
 // Decorative light and steam use the same coordinates as the uncut illustration.
 const wisps=[[550,527],[875,425],[1180,448],[1230,716]].map(([x,y],j)=>
  '<g transform="translate('+x+' '+y+')"><path class="steam" style="animation-delay:-'+j*1.3+'s" d="M0 0 C-28 -29 30 -38 3 -68 Q-15 -85 6 -104"/></g>').join('');
 const lights=[[78,727,124],[1200,154,83],[1454,31,96]].map(([x,y,r],j)=>
  '<circle class="glow" cx="'+x+'" cy="'+y+'" r="'+r+'" style="animation-delay:-'+j*1.2+'s"/>').join('');
 return '<figure class="teaScene"><img src="assets/final-tea.webp" alt="Мишка в голубом шарфе, Кот GitHub, Песец и Снежный Барс пьют чай в горах на закате." width="1714" height="918">'+
  '<svg viewBox="0 0 1714 918" aria-hidden="true"><defs><radialGradient id="warmLight"><stop stop-color="#fff5a0"/><stop offset="1" stop-color="#ff9700" stop-opacity="0"/></radialGradient></defs>'+lights+wisps+'</svg></figure>'
}
function epilogue(){
 const remaining=pending().length;
 const greeting=S.earlyEnd?'Сегодня сделал привал. Кот оставил закладку в сборнике. Вернусь к заданиям, которые ещё предстоит проверить.':
  'Дошёл. '+(remaining?'Ещё есть что повторить дома. ':'Со всеми заданиями справился. ')+'Яблочко съел. Кот утверждает, что теперь я образованный медведь.';
 return '<section class="teaCard paper">'+teaArt()+'<div class="teaMessage">'+
  '<div class="postcard"><h2>Открытка Пандочке</h2><blockquote>'+greeting+'</blockquote></div>'+
  '<div class="teaResults">'+label(completion())+infoFinal().replace('Верных ответов в маршруте — ','Верно ').replace('Часть заданий выполнена с помощью.','Использована помощь.')+'</div></div>'+
  actions(primary('report','Итоги')+(remaining?B('resumeMissing','Продолжить · '+remaining):'')+B('bag','Свитки')+B('pause','В начало'))+'</section>'
}
ui.addEventListener('error',event=>{
 if(event.target.matches?.('.teaScene img'))event.target.closest('figure').hidden=true
},true);
function resumeMissing(){
 const left=pending();
 if(!S.finished||!left.length)return;
 const done=S.plan.filter(id=>!left.includes(id));
 S.plan=[...done,...left];S.cursor=done.length;
 if(S.route===1)S.route=S.help?2:0;
 S.finished=S.earlyEnd=S.paused=false;S.resuming=true;
 S.retry=S.extra=null;
 depart()
}
function finishEarly(){
 S.finished=S.earlyEnd=true;
 S.paused=S.readingInvite=false;S.speech=0;S.retry=S.extra=null;
 change('epilogue')
}
// Limit the lock to the animated controls. Navigation and recovery stay available.
async function protectMotion(root,selector,delay=0){
 if(S.prefs.reduce)return;
 const el=root.querySelector(selector);if(!el)return;
 const controls=[...root.querySelectorAll('button:not(:disabled)')];
 const focus=document.activeElement,animations=el.getAnimations();
 if(!delay&&!animations.length)return;
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 controls.forEach(b=>b.disabled=true);
 try{
  await Promise.race([delay?wait(delay):Promise.allSettled(animations.map(a=>a.finished)),wait(1550)])
 }finally{
  controls.forEach(b=>b.disabled=false);
  if(root===modal&&modal.open&&!issue&&focus.isConnected&&controls.includes(focus))focus.focus({preventScroll:true})
 }
}
function needsPower(){
 return view()==='practice'&&original()==='C3'&&!S.powerSeen&&!record(idNow()).solved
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
 if(needsPower()){
  ui.innerHTML='<section class="paper lesson book">'+label('Свиток III · перед заданием C3')+
   '<div class="reading" tabindex="0">'+lab(2,1,S.labs[2])+'</div>'+actions(primary('powerReady','К заданию'))+'</section>';
  ui.querySelector('.reading').focus()
 }
 else if(scene==='scroll')drawBook(S.location,S.scrollSection,false);
 else{
  const panels={home:homePanel,prologue,road:roadPanel,practice:taskPanel,final:taskPanel,reward:rewardPanel,epilogue,
   finalIntro:()=>'<section class="paper story">'+label('Обитель Снежного Барса')+'<h2>Итоговая проверка</h2><p>Перед чаепитием попробуй решить задания самостоятельно. Их осталось '+itemsFor(5).filter(id=>!S.records[id]?.solved).length+'.</p><p>Если понадобится свиток или подсказка, Кот поможет и отметит это в итогах. Награда останется с тобой.</p>'+actions(primary('final','Начать проверку →'))+'</section>'};
  ui.innerHTML=panels[scene]();ui.tabIndex=-1;ui.focus({preventScroll:true});
  if(scene==='epilogue')ui.scrollTop=0;
  if(scene==='prologue'&&S.readingInvite)openMail(0,'start');
  if(scene==='road'&&S.autoWalk)resumeWalk();
  else if(scene==='prologue'||scene==='road')protectMotion(ui,'.speech');
  else if(scene==='practice'||scene==='final')protectMotion(ui,'.success',Math.max(0,until-performance.now()));
  painted=-1000
 }
}
function popup(title,body,wide=false){
 held=0;modal.className=wide?'wide':'';
 modal.innerHTML='<section class="paper pop">'+B('close','×','close','aria-label="Закрыть"')+'<h2 id="modalHeading">'+title+'</h2>'+body+'</section>';
 if(!modal.open)modal.showModal();
 modal.querySelector('.close').focus({preventScroll:true})
}
function openBook(i){
 if(!S.scrollSeen.includes(i))return;
 review(i);bookPage=0;bookIndex=i;held=0;
 modal.className='wide';
 drawBook(i,0,true);if(!modal.open)modal.showModal()
}
function run(){
 modal.close();stopWalk();
 S=fresh(S.prefs);S.route=routeChoice;S.help=help;S.plan=selection.slice();S.scene='prologue';if(storageOk)warn('');save();render()
}
function change(scene){modal.close();stopWalk();S.autoWalk=false;S.scene=scene;save();render()}
function depart(){
 const next=bank[S.plan[S.cursor]];
 if(!next){S.finished=true;S.location=4;change('epilogue');return}
 S.speech=0;S.position=0;S.facing=1;S.location=Math.min(next.group,4);
 if(next.group===5)change('finalIntro');
 else if(S.resuming&&S.scrollSeen.includes(next.group))change('practice');
 else change('road')
}
function onArrival(){
 if(view()!=='road'||issue||modal.open)return;
 transition(()=>{
  S.position=1;S.scrollSection=0;
  if(!S.scrollSeen.includes(S.location))S.scrollSeen.push(S.location);
  change('scroll')
 })
}
function advance(skipped=false){
 const r=record(idNow()),g=current().group;
 if(skipped&&!r.solved)r.skipped=true;
 if(S.extra)S.extra=null;
 if(S.retry){S.retry=null;modal.close();stopWalk();save();render();return}
 S.cursor++;
 while(S.records[S.plan[S.cursor]]?.solved)S.cursor++;
 const next=bank[S.plan[S.cursor]];
 if(next?.group===g){
  change(g===5?'final':'practice');return
 }
 if(g===4&&next?.group===5){depart();return}
 const loc=Math.min(g,4);
 if(S.rewards.includes(loc)){depart();return}
 S.rewards.push(loc);
 S.location=loc;change('reward')
}
let lastAnswer='',submittedAt=-Infinity;
function verify(){
 if(!['practice','final'].includes(view())||modal.open||needsPower())return;
 const id=idNow(),r=record(id),fingerprint=id+JSON.stringify(r.draft);
 if(fingerprint===lastAnswer&&performance.now()-submittedAt<450)return;
 lastAnswer=fingerprint;submittedAt=performance.now();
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
  feed.textContent='Проверь поле «'+mathPlain(current().fields[result.index].label)+'». '+result.errors.map(k=>codes[k]).join(' ');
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
 const skip=['practice','final'].includes(view())&&!needsPower()&&!record(idNow()).solved;
 const skipped=S.plan.filter(id=>S.records[id]?.skipped&&!S.records[id]?.solved);
 popup('Учителю',label(completion())+'<p>'+routes[S.route]+' · '+totalDone()+' из '+S.plan.length+'. Это меню доступно всем на этом устройстве.</p>'+
  actions(primary('report','Итоги')+(skip?B('skip',S.retry?'Вернуться к маршруту':'Пропустить задание'):'')+
  (S.paused?B('continue','Продолжить'):B('pause','Пауза'))+
  (!S.finished?B('finish','Завершить занятие'):pending().length&&!S.retry?B('resumeMissing','Продолжить · '+pending().length):''))+
  (S.records.E4b?.carried&&!S.records.E4b.solved?'<p>Число из E4 перенесено. В E4b осталось выбрать преобразование.</p>':'')+
  (skipped.length&&!S.retry&&!S.extra?'<h3>Вернуться к пропущенным</h3>'+skipped.map(id=>B('retry:'+id,id+' · '+bank[id].skill)).join(' '):'')+
  '<hr>'+actions(B('new','Новый маршрут')+B('reset','Сбросить прогресс','danger')))
}
function mapView(){
 const stages=places.map((p,g)=>{
  const ids=itemsFor(g),got=S.rewards.includes(g),seen=S.scrollSeen.includes(g),skip=ids.filter(id=>S.records[id]?.skipped);
  const here=S.location===g&&!S.finished&&S.scene!=='prologue'&&S.scene!=='reward';
  const state=!ids.length?'Вне маршрута':here?'Сейчас здесь':got?'Награда получена':'Впереди';
  return '<div class="stop '+(S.location===g?'here':'')+'">'+item(g,'avatar')+'<div><b>'+romans[g]+'. '+p+'</b><br>'+state+' · '+ids.filter(id=>S.records[id]?.solved).length+'/'+ids.length+(skip.length?' · пропущено '+skip.length:'')+
  '<br><small>'+(seen?'Свиток открыт':'Свиток закрыт')+'</small></div>'+(seen?B('book:'+g,'Читать'):'')+'</div>'
 }).join('');
 popup('Карта пути',stages+'<p>Итоговая проверка · '+itemsFor(5).filter(id=>S.records[id]?.solved).length+' из '+itemsFor(5).length+'</p>')
}
function bag(){
 popup('Рюкзак','<h3>Свитки Кота</h3>'+collection()+'<h3>Находки</h3><div class="row">'+[8,...S.rewards].map(i=>'<div class="treasure">'+item(i,'avatar')+(rewards[i]||'Яблоко')+'</div>').join('')+'</div><h3>Письма</h3>'+mailButton(0)+S.rewards.map(letter).join(''))
}
function collection(){
 return (view()==='final'?'<p>Чтение во время проверки будет отмечено в отчёте.</p>':'')+(S.scrollSeen.map(i=>B('book:'+i,item(5)+romans[i]+'. '+scrollNames[i],'collection')).join('')||'<p>Здесь появятся свитки, открытые в пути.</p>')
}
function showReport(){
 popup('Итоги занятия','<p>Результаты видны только здесь. Имена не нужны.</p><textarea id="report" aria-label="Текст отчёта" readonly>'+esc(report())+'</textarea><p id="copied" role="status"></p>'+actions(primary('copy','Копировать')+B('json','Скачать JSON')),true)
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
document.addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(!button||!button.isConnected||button.disabled||issue)return;
 if(modal.open&&!modal.contains(button))return;
 if(e.detail>1&&performance.now()-lastClick<400&&!['left','right'].includes(button.dataset.action)){
  e.preventDefault();return
 }
 if(button.type==='submit'&&button.form){lastClick=performance.now();return}
 transition(()=>commandClick(e))
});
function commandClick(e){
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 if(b.dataset.lab){refreshLab(b);return}
 if(!b.dataset.action)return;
 const [command,k,z]=b.dataset.action.split(':'),i=Number(k);
 const a=command==='speak'?k:command;
 lastClick=performance.now();
 switch(a){
 case 'close':modal.close();break;
 case 'readInvite':case 'unseal':openMail(0,'start');break;
 case 'mail':openMail(i,modal.open?'bag':'scene');break;
 case 'fold':closeMail();break;
 case 'reply':switchLine(1);break;
 case 'previous':switchLine(-1);break;
 case 'teacher':teacher();break;
 case 'prefs':popup('Настройки',tick('sound',S.prefs.sound,'Шаги, ветер и звуки ответов')+tick('reduce',S.prefs.reduce,'Без анимации')+'<p>На тропе нажимай стрелки или клавиши A и D. Можно сразу выбрать «К свитку». В заданиях Enter проверяет введённое число.</p><p>'+(storageOk?'Прогресс сохраняется в этом браузере.':'Сохранение недоступно.')+'</p>');break;
 case 'map':mapView();break;
 case 'bag':bag();break;
 case 'report':showReport();break;
 case 'copy':{
  const box=$('#report'),out=$('#copied');box.select();
  out.textContent='Текст выделен. Если браузер не разрешит копирование, нажмите Ctrl+C.';
  navigator.clipboard?.writeText(box.value).then(()=>out.textContent='Текст скопирован.').catch(()=>{});
  break
 }
 case 'json':{
  const link=document.createElement('a');link.download='bear-logarithms.json';
  link.href=URL.createObjectURL(new Blob([JSON.stringify({status:completion(),pending:pending(),assisted:assisted(),archive:Object.fromEntries(Object.entries(S.legacyE4).map(([id,{draft,...r}])=>[id,r])),report:report(),route:routes[S.route],plan:S.plan,scrolls:S.scrollSeen,visits:S.reviewVisits,records:Object.fromEntries(Object.entries(S.records).map(([id,{draft,...r}])=>[id,r]))},null,2)],{type:'application/json'}));
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);break
 }
 case 'reset':popup('Сбросить прогресс?','<p>Будут удалены только результаты и настройки этой игры на этом устройстве.</p>'+actions(B('close','Отмена')+B('resetYes','Сбросить','danger')));break;
 case 'resetYes':
  if(storageOk)try{localStorage.removeItem(storageKey);warn('')}catch{warn('Не удалось удалить сохранение.');break}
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
 case 'finish':popup('Завершить занятие?', '<p>В итогах будут видны все непроверенные задания. Продолжить их можно и после завершения.</p>'+actions(B('close','Отмена')+primary('finishYes','Завершить')));break;
 case 'finishYes':finishEarly();break;
 case 'resumeMissing':resumeMissing();break;
 case 'pause':modal.close();S.paused=true;stopWalk();save();render();break;
 case 'depart':if(view()==='reward'||view()==='prologue'&&S.speech===3)depart();break;
 case 'walk':if(view()==='road'&&S.speech===1&&!S.autoWalk){S.autoWalk=true;save();resumeWalk()}break;
 case 'left':walkBy(-1);break;
 case 'right':walkBy(1);break;
 case 'nextPage':case 'prevPage':{
  const delta=a==='nextPage'?1:-1;
  if(modal.open){bookPage=Math.min(3,Math.max(0,bookPage+delta));drawBook(bookIndex,bookPage,true)}
  else if(view()==='scroll'){if(S.location===2&&S.scrollSection===1&&delta>0)S.powerSeen=true;S.scrollSection=Math.min(3,Math.max(0,S.scrollSection+delta));save();drawBook(S.location,S.scrollSection,false)}
  break
 }
 case 'powerReady':if(needsPower()){S.powerSeen=true;save();render()}break;
 case 'practice':if(view()==='scroll'&&S.scrollSection===3&&S.scrollSeen.includes(S.location))change('practice');break;
 case 'final':if(view()==='finalIntro')change('final');break;
 case 'read':if(view()==='final')popup('Выбери свиток',collection());else openBook(current().group);break;
 case 'book':openBook(i);break;
 case 'type':{
  const el=lastInput?.isConnected?lastInput:ui.querySelector('.num');
  if(el&&!el.disabled){el.focus();if(el.value.length<24){el.setRangeText(k==='slash'?'/':k,el.selectionStart,el.selectionEnd,'end');el.dispatchEvent(new Event('input',{bubbles:true}))}}break
 }
 case 'mode':record(idNow()).draft[k+'mode']=z;save();render();ui.querySelector('[aria-pressed=true]')?.focus();break;
 case 'hint':{
  const r=record(idNow());if(r.solved||r.hints>=3)break;
  r.hints++;r.support=true;if(r.hints===3)r.reviewed=true;react(2);save();render();
  $('#hint').scrollIntoView({block:'nearest'});break
 }
 case 'analog':if(S.extra||!record(idNow()).reviewed||S.records['R'+original()]?.solved)break;S.extra='R'+original();save();render();break;
 case 'leaveExample':advance(!!S.extra&&!record(idNow()).reviewed);break;
 case 'next':if(record(idNow()).solved)advance();break;
 case 'skip':advance(true);break;
 case 'retry':
  if(S.retry||S.extra||!S.plan.includes(k)||!S.records[k]?.skipped||S.records[k].solved)break;
  modal.close();stopWalk();S.paused=false;S.retry=k;save();render();break;
 }
}
document.addEventListener('keydown',e=>{
 if(e.repeat&&(e.key==='Enter'||e.key===' ')&&e.target.matches('button,#answer input')){e.preventDefault();return}
 if(issue||modal.open||e.ctrlKey||e.altKey||e.metaKey)return;
 const scene=view(),bare=e.target===ui||e.target===document.body;
 if(scene==='prologue'||scene==='road'&&S.speech===0){
  if(e.repeat)return;
  if(scene==='prologue'&&e.key==='ArrowLeft'&&S.speech>0){e.preventDefault();ui.querySelector('[data-action=previous]')?.click()}
  if(e.key==='ArrowRight'||bare&&(e.key==='Enter'||e.key===' ')){
   e.preventDefault();
   const action=ui.querySelector('[data-action="unseal"],[data-action="reply"],[data-action="depart"]');
   action?.click()
  }
  return
 }
 if(scene!=='road')return;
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
mountStorage();
if(issue)render();else transition(render);
requestAnimationFrame(drawScene);
