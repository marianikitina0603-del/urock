// The session stores only stable story IDs. No question text or answer keys enter the chat.
const castInfo={
 О:['Овечка','sheep',1,56,1,286,'#735078'],
 М:['Мишка','bear',0,125,1,209,'#8e5126'],
 Е:['Енот','raccoon',1,55,14,282,'#28645a'],
 Т:['Тигрица','tiger',0,97,5,243,'#a13e25'],
 Ж:['Жираф','giraffe',0,69,0,248,'#62672b'],
 С:['Соня','cat',1,63,0,262,'#5d5279']
}
const chapters=[
 ['Записка на двери',[
  ['О','На двери записка почерком Мишки. «СДАТЬ ВЧЕРА».'],
  ['О','Я два раза проверила календарь. Вчера уже было.'],
  ['М','Овечка, а ты вчера чем занималась?'],
  ['О','Пыталась выяснить, куда делись все папки.'],
  ['Е','Я их нашёл. Соня как-то умудрилась лечь на все сразу.'],
  ['О','Поможешь мне с папками? Решай в тетради, сюда отправляй ответы. А я выясню, как мы умудрились опоздать ещё до начала работы.']
 ]],
 ['Дело о пропавшей строчке',[
  ['Ж','У меня есть утренний снимок двери. На нём записка длиннее.'],
  ['Т','А на нижнем краю что за серая бахрома?'],
  ['Ж','Секунду. Увеличу.'],
  ['Ж','Бахрома моргнула.']
 ]],
 ['Вещественное доказательство',[
  ['С','фффффффффффффффф'],
  ['Е','Соня, сойди с клавиатуры. Мне нужна буква «ф».'],
  ['О','У неё под лапой полоска бумаги! Тут написано «В ПЕЧАТЬ».'],
  ['Т','«Сдать вчера в печать». Мы ещё и в типографию опоздали?']
 ]],
 ['Две закорючки',[
  ['Т','Смотрите, что я нашла в корзине. Две крошечные ёлочки из золотой бумаги.'],
  ['Ж','На моём снимке они по обе стороны от слова ВЧЕРА.'],
  ['М','Я их полчаса вырезал. Потом кто-то унёс сначала правую, а следом левую.'],
  ['С','Мр-р.']
 ]],
 ['Пробный оттиск',[
  ['Е','Нашёл файл обложки. Называется «точно_последняя_вот_эта_7».'],
  ['Т','Седьмая? Закрой. У луны там усы.'],
  ['Ж','И в восьмой усы.'],
  ['Т','В восьмой это уже авторское решение. Открывай.']
 ]],
 ['Вот что имел в виду Мишка',[
  ['М','СДАТЬ «ВЧЕРА» В ПЕЧАТЬ. Вот так я написал.'],
  ['О','«Вчера» — это название нашей газеты?!'],
  ['М','Ну да. Там же всё, что случилось вчера. А что?'],
  ['Е','Предлагаю впредь кавычки рисовать. Клеем. Прямо на Мишке.'],
  ['О','Все папки приняты. Осталось выбрать, что поставить на первую полосу. А я заварю чай.']
 ]]
]
const replies={
 brief:[0,'Овечка, что делать с папками?',[
  ['О','Открывай любую доступную папку. Решение пиши в тетради. Если захочешь переключиться, выбери «Сменить папку». Черновик останется на месте.'],
  ['Е','Я проверяю стопками. В конце проверю всё, даже если в стопке останется один лист.']
 ]],
 deadline:[0,'Мишка, а можно сдать сегодня?',[
  ['М','Конечно. Я вообще-то зашёл спросить, кто будет чай.'],
  ['О','А зачем ты тогда так выразительно смотришь на часы?'],
  ['М','Настаиваю шиповник.']
 ]],
 photo:[1,'Жираф, почему ты снимал дверь?',[
  ['Ж','Фотографировал табличку «Тихо! Идёт работа».'],
  ['Ж','Под ней Енот спал с открытым ртом. Хотел повесить снимок рядом.'],
  ['Е','У тебя же кончилась плёнка.'],
  ['Ж','В прошлом веке.']
 ]],
 witness:[1,'Соня, ты что-нибудь видела?',[
  ['С','Мяу.'],
  ['О','Она согласна дать показания в обмен на коробку.'],
  ['М','Какую?'],
  ['О','Судя по тому, куда она лезет, из-под скрепок.']
 ]],
 glue:[2,'Как бумажка попала к Соне?',[
  ['Т','Я приклеила нижнюю строчку капелькой мёда. Клей засох.'],
  ['М','Это был мой мёд?'],
  ['Т','Теперь это улика. Не ешь.']
 ]],
 keyboard:[2,'Енот, зачем тебе столько букв «ф»?',[
  ['Е','Мне хватило бы одной. Пишу «фото принято».'],
  ['Ж','А я уже получил «ото принято». Минут пять думал, кто такой Ото.']
 ]],
 guess:[3,'Это же кавычки, да?',[
  ['Т','Точно! «Ёлочки» — так и называются эти кавычки.'],
  ['О','Тогда ВЧЕРА — название чего-то. Осталось узнать чего.']
 ]],
 evidence:[3,'Куда делась вторая кавычка?',[
  ['Ж','Соня принесла её в зубах и положила к первой.'],
  ['Т','Потом села между ними. Получилось «Соня».'],
  ['С','Мур.']
 ]],
 cover:[4,'Покажете луну с усами?',[
  ['Т','☾ ≋'],
  ['Ж','В оригинале у неё ещё два уха.'],
  ['Е','И привычка в три часа ночи сбрасывать звёзды с подоконника.']
 ]],
 copies:[4,'Енот, зачем столько версий?',[
  ['Е','Одна — для печати. Вторая — если первая потеряется.'],
  ['О','А остальные шесть?'],
  ['Е','Это я искал вторую.']
 ]],
 tomorrow:[5,'Как назовём следующий выпуск?',[
  ['М','Есть идея. «Срочно».'],
  ['О','Мишка.'],
  ['М','Ладно. Пойду молча поставлю чайник.']
 ]]
}
const notices={
 queued:[['Е','Забрал папку на проверку. Можешь открыть следующую — я сам разберусь со стопкой.']],
 review:[['Е','Вернул папку с закладкой. Проверь решение в тетради, а потом отправь ответ ещё раз.'],['О','Я оставила прежний ответ в поле, чтобы было с чем сравнить.']],
 retry:[['О','Исправленная папка в архиве. Снимаю закладку и прячу её от Сони.']],
 manual:[['О','Эту папку посмотрит учитель. Оставь тетрадь открытой на странице с решением.']],
 returned:[['Е','Учитель вернул работу. Открой папку на доработке и посмотри, есть ли там комментарий.']],
 hint:[['Т','Подсказку можно закрыть и открыть ещё раз. Я так с эскизами делаю. Иногда раз сорок.']],
 scene0:[['Ж','Снимок получился! Видны Мишка, карандаш и момент, когда Енот понял, что уже утро.'],['Е','Сотри утро.']],
 scene1:[['М','Соня, второе яблоко я пронумеровал.'],['О','Чем?'],['М','Зубами.']],
 scene2:[['Т','Енот, я забрала рисунок. Ты кивнул.'],['Е','Я засыпал.'],['Т','А выглядело очень убедительно.']],
 scene3:[['Ж','Из трёх портретов два — полосатые.'],['Т','У хвоста сегодня удачный день.']],
 scene4:[['О','У моего чая уже есть история. Скоро появится ледяная корочка.']],
 scene5:[['Е','Свободная коробка была свободна примерно полсекунды.'],['С','Мяу.']],
 scene6:[['О','Енот снял со стены часы. На обороте моя подпись. Рисовала в третьем классе.']]
}
const headlines=[
 ['П','Соня спасла редакцию от лишней строчки','Пока редакция искала пропавшую часть объявления, Соня хранила её в самом надёжном месте — под собой. За это ей вручили пустую коробку.','С','Мур-р-р!'],
 ['Ч','Чай Овечки всё-таки выпит горячим','Наука пока не может объяснить, как это произошло. Мишка согласился поделиться секретом. Оказывается, он просто заварил новый.','О','И даже кружку нагрел. Мишка, спасибо.'],
 ['Ф','Фотограф поймал вчерашний день','Жираф сфотографировал записку до того, как Соня взялась за правки. Снимок оказался единственным экземпляром объявления с обеими кавычками.','Ж','Снимал дверь. Снял историю.']
]
const entries=Object.create(null)
chapters.forEach(([title,lines],i)=>entries['c'+i]={title,lines})
for(const [key,[level,question,lines]] of Object.entries(replies))entries[key]={lines:[['Я',question],...lines],level}
for(const [key,lines] of Object.entries(notices))entries[key]={lines}
headlines.forEach(([key,title,body,who,reply])=>entries[key]={lines:[['Я',title],[who,reply],['М','Отправил в печать!'],['Е','А записку на завтра я напечатаю сам. Одним куском.']]})
function storyState(x){
 const old=x.newsroom
 const log=Array.isArray(old?.log)?[...new Set(old.log.filter(k=>typeof k==='string'&&Object.hasOwn(entries,k)))]:[]
 const read=Number.isInteger(old?.read)?Math.max(0,Math.min(old.read,log.length)):0
 const add=k=>{if(!log.includes(k))log.push(k)}
 const n=x.docs.length,sent=x.docs.filter(d=>d.attempts.length).length
 const attempts=x.docs.flatMap(d=>d.attempts)
 add('c0')
 if(x.docs.some(d=>d.state==='wait'))add('queued')
 if(x.docs.some(d=>d.hints.length))add('hint')
 if(attempts.some(a=>a.result==='wrong'))add('review')
 if(x.docs.some(d=>d.state==='manual'))add('manual')
 if(attempts.some(a=>a.result==='returned'))add('returned')
 if(x.docs.some(d=>d.state==='done'&&d.attempts.length>1))add('retry')
 for(const e of x.events)if(/^scene[0-6]$/.test(e.key))add(e.key)
 // Short sets unlock several clues together. Retries never advance the plot.
 for(let i=1;i<=4;i++)if(sent>=Math.max(1,Math.ceil(n*i/5)))add('c'+i)
 if(x.ended)add('c5')
 if(old&&Array.isArray(old.log)&&old.read===read&&old.log.length===log.length&&log.every((k,i)=>old.log[i]===k))return old
 return x.newsroom={log,read}
}
function portrait(who){
 const [name,k,i,x,y,size]=castInfo[who]
 const [left,top]=actors[k].slice(i*4,i*4+2)
 const icon=tile(k,[left+x,top+y,size,size])
 icon.setAttribute('aria-hidden','true')
 return div('face',icon)
}
function storyPreview(){
 const {log,read}=storyState(s)
 const [who,line]=entries[log.at(-1)].lines.at(-1)
 const unread=log.slice(read).reduce((a,k)=>a+entries[k].lines.length,0)
 return btn([portrait(who),div('teaser',el('b',{},'Чат редакции'),el('span',{},castInfo[who][0]+' · '+line)),unread?el('b',{class:'new-count'},unread):'›'],()=>openChat(),'inbox',false,{id:'inbox','aria-label':'Чат редакции'+(unread?' · Новых сообщений — '+unread:'')})
}
function edition(){
 const selected=headlines.find(([id])=>s.newsroom.log.includes(id))
 if(!selected)return null
 const [,title,body,who]=selected
 return div('edition',label('Лесная газета   •   Спецвыпуск'),h(2,'Вчера'),portrait(who),h(3,title),p(body),muted('Материалы выпуска — '+active().title+' · В архиве '+s.docs.length+' из '+s.docs.length))
}
function refreshChat(){
 if($('inbox'))$('inbox').replaceWith(storyPreview())
 if($('issue'))$('issue').replaceChildren(edition()||primary('Выбрать первую полосу',()=>openChat(true)))
}
function openChat(finalChoice=false){
 const news=storyState(s),log=new Set(news.log)
 const thread=div('thread'),actions=div('chat-actions')
 thread.tabIndex=0;thread.setAttribute('aria-label','Переписка редакции')
 function append(key){
  const {title,lines}=entries[key]
  const block=div('exchange')
  if(title)block.append(div('chapter',title))
  for(const [who,text] of lines){
   const me=who==='Я'
   const msg=div('msg'+(me?' me':''),!me&&portrait(who),div('bubble',!me&&el('strong',{style:'color:'+castInfo[who][5]},castInfo[who][0]),el('span',{},text)))
   block.append(msg)
  }
  thread.append(block)
  return block
 }
 function answer(key){
  if(log.has(key))return
  log.add(key);news.log.push(key);news.read=news.log.length
  const block=append(key)
  save();refreshChat();draw()
  thread.scrollTop=block.offsetTop
  thread.focus({preventScroll:true})
 }
 function draw(){
  actions.replaceChildren()
  const choices=Object.entries(replies).filter(([id,[level]])=>log.has('c'+level)&&!log.has(id))
  if(s.ended&&!edition()){
   actions.append(label('Выбери заголовок выпуска'),...headlines.map(([id,title])=>btn(title,()=>answer(id))))
  }else if(choices.length){
   actions.append(label('Спросить в чате'),...choices.map(([id,[level,text]])=>btn(text,()=>answer(id))))
  }else actions.append(muted(s.ended?'Выпуск готов. Можно перечитать переписку.':'Новые сообщения появятся по мере отправки папок.'))
 }
 const blocks=news.log.map(append)
 const start=finalChoice?news.log.indexOf('c5'):news.read
 news.read=news.log.length
 save();refreshChat();draw()
 modalOpen('Чат редакции',div('messenger',thread,actions),div('chat-footer',btn('К началу',()=>thread.scrollTop=0),btn('К последним',()=>thread.scrollTop=thread.scrollHeight),primary(s.ended?'К выпуску':'К заданию',modalClose)))
 thread.scrollTop=blocks[start]?.offsetTop??thread.scrollHeight
}
function editorialNote(d,docs){
 const count=docs.filter(x=>x.state==='done').length
 const backlog=docs.filter(x=>x.state==='redo').length
 if(d.state==='done'&&backlog)return 'Енот — Принято! На доработке ещё '+backlog+'.'
 const lines={
 done:['Овечка — Можно убирать в архив!','Енот — Принято. Печать ещё тёплая.','Жираф — Снял! Папка на пути в архив.','Тигрица — Принято! Рисую галочку.','Мишка — Готово. Одной папкой меньше.'],
 redo:['Енот — Вернул папку. Проверь решение ещё раз.','Овечка — Папка вернулась. Давай сверим с тетрадью.','Енот — Оставил закладку в папке на доработку.'],
 manual:['Овечка — Передала учителю. Тетрадь пока не закрывай.','Енот — Здесь нужна проверка учителя. Передал!'],
 wait:['Енот — Забрал на проверку.','Овечка — Папка у Енота, берём следующую.','Енот — Принял в очередь. Штамп наготове.']
 }
 const list=lines[d.state]
 return list[(d.state==='done'?count-1:docs.reduce((n,x)=>n+x.attempts.length,0)-1)%list.length]
}
