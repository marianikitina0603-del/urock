'use strict'
const opening=[
 [5,'Лисёнок, ты случайно не помнишь, где у меня был мост?'],
 [0,'Какой именно?'],
 [5,'Для начала — тот, что на третьей странице. Утром я открыл атлас, а там два берега и кофейное пятно.'],
 [3,'Кофе мой. Пятно, пожалуй, тоже. А куда делись остальные мосты?'],
 [5,'Часть чертежей выцвела. А к ярмарке нам ещё и новые переправы нужны.'],
 [1,'Вот калька. Положишь её поверх пейзажа — и сразу видно, где чему стоять.'],
 [0,'Значит, где моста нет, построим. А где есть — нарисуем заново!'],
 [3,'Я принёс бутерброды. На всякий случай положу их подальше от атласа.']
]
const meetings=[null,
 [[1,'Видишь колышек у воды? Тут будет начало координат.'],[0,'А куда мне поставить второй колышек?'],[1,'Сперва разберёмся со шнурами. Красный натянем вдоль воды, а синий пустим вверх.']],
 [[2,'Я выглянула из пекарни и вижу, как мимо окна проплывает кусочек нашего моста.'],[0,'Сам по себе?'],[2,'Да. На нём ещё утка сидела. Утка вернулась, а понтон нет.'],[0,'Запишу, где стоят оставшиеся секции. Тогда станет ясно, куда вернуть беглеца.']],
 [[3,'Я три раза пересчитал треугольники. Сходится! А на вид всё равно что-то не так.'],[0,'Гляди, верхушка на чертеже ниже вешки.'],[3,'Вот и нашлась! Я пока расстелю плед.']],
 [[4,'С этой скалы видно оба берега. А у тебя на листе почему-то только правый.'],[0,'Ой. Я же его вчетверо сложил, чтобы в сумку влез!'],[4,'Расправь левый угол. И нижний тоже. Нам понадобятся отметки под водой.']],
 [[5,'Тише, пожалуйста.'],[0,'Мы же на улице!'],[5,'Я по привычке. Видишь подвесной мост? В атласе от его троса остались только две ниточки.'],[0,'Сниму координаты прямо с моста. И все подвесы верну на страницу.']],
 [[6,'Ветер вырвал страницу. Пока я за ней бегал, три записи размазались.'],[0,'А вешки уцелели?'],[6,'Все до одной. Я за них держался.']],
 [[7,'Фонарики на лодке, гости на берегу, а мост им нужен одновременно!'],[0,'Лодка пройдёт, когда створки поднимутся. Потом сомкнём их для гостей.'],[7,'Я зажгу огни у шарниров. Проверь, где створки должны встретиться.']],
 [[8,'Здесь давно никто не ходил. Даже плющ успел перебраться на другой берег.'],[0,'А в атласе этот мост есть?'],[8,'Есть только подпись. «Старик».'],[0,'Тогда посидим у воды и нарисуем его как следует.']]
]
function goodbyes(i){
 const answer=[i,speech[i]]
 return [null,
 [[0,'Слышишь, как дерево скрипит? По-моему, он со мной здоровается.'],answer],
 [[0,'Первый, второй, третий… А четвёртый я уже обнимал?'],answer,[0,'Теперь точно все. А оладушек можно тоже четыре?']],
 [[0,'Я только на секундочку. Он так ловко сложился из треугольников!'],answer],
 [[0,'А камень-то тёплый! Я думал, он будет холодный.'],[4,'Хороший камень, спору нет. Но обниматься с ущельем лучше издали.'],[4,'Пойдём, у Чёрного Кота в архиве пропала страница.']],
 [[0,'У меня получился точный портрет моста. Даже все подвесы на месте.'],answer,[0,'Так и запишем. «Обмерено». И чуть ниже — «Обнято».']],
 [answer,[0,'Я не обнимаю. Я проверяю соединения'],[6,'Разумеется']],
 [[0,'Лодка прошла. Гости тоже. А я ещё кое с кем не поздоровался.'],answer],
 [[0,'И тебя не забыли'],answer]
 ][i]
}
let sceneLine=0,sceneWatch=null,stageTimer=0,awaitingHug=false
function scriptForScene(){
 if(view=='intro')return opening
 if(view=='meet'||view=='recall')return meetings[page]
 if(view=='again')return [[page==8?0:page,again[page]]]
 return goodbyes(page)
}
function talking(){return ['intro','meet','recall','friend','hug','memory','again'].includes(view)}
function sceneAction(){
 return ({intro:'Развернуть карту',meet:'Раскрыть кальку',recall:'К чертежу',friend:'Продолжить путь',hug:'Открыть разворот',memory:'В атлас',again:'Обнять ещё раз'})[view]
}
function sceneButtons(){
 const list=scriptForScene(),last=sceneLine===list.length-1
 let title=last?sceneAction():'Дальше →'
 return (sceneLine?btn('← Назад','speakStep(-1)'):'')+main(title,'speakStep(1)')+
 (view=='again'?nav('К мостам','walkmap'):!last&&['intro','meet','recall','memory'].includes(view)?btn('Пропустить','endConversation()','omit'):'')
}
function rememberLine(){
 if(['intro','meet','friend','hug'].includes(view)){S.dialogue={view,i:page,line:sceneLine};save()}
}
function speakStep(delta){
 if(!talking())return
 if(awaitingHug){finishArrival();return}
 if(sceneLine+delta>=scriptForScene().length)return endConversation()
 sceneLine=Math.max(0,sceneLine+delta);rememberLine();showLine(true)
}
function endConversation(){
 const v=view
 if(!talking())return
 if(['intro','meet','friend','hug'].includes(v))delete S.dialogue
 if(v=='intro')return go('map')
 if(v=='meet')return start(page,S.route=='short'&&[1,2,4,5].includes(page)?'short':'full')
 if(v=='recall')return resume()
 if(v=='friend')return after()
 if(v=='again')return go('again')
 if(v=='memory')return go('atlas')
 go('atlasEnd')
}
function positionBalloon(){
 let bubble=$('.balloon'),stage=$('.theatre')
 if(!bubble||!stage||!talking()||awaitingHug)return
 let speaker=scriptForScene()[sceneLine][0],anchor=stage.querySelector('[data-anchor="'+speaker+'"]')
 if(!anchor)return
 let box=stage.getBoundingClientRect(),a=anchor.getBoundingClientRect(),span=bubble.offsetWidth
 let pin=(a.left+a.right)*.5-box.left
 let left=Math.max(12,Math.min(box.width-span-12,pin-span*.5))
 let ceiling=a.top
 for(const el of stage.querySelectorAll('[data-anchor]')){
   const r=el.getBoundingClientRect()
   if(r.left>=box.left+left-40&&r.left<=box.left+left+span+40)ceiling=Math.min(ceiling,r.top)
 }
 let top=ceiling-box.top-bubble.offsetHeight-32
 bubble.style.left=left+'px';bubble.style.top=Math.max(23,top)+'px'
 bubble.style.setProperty('--pin',Math.max(20,Math.min(span-20,pin-left))+'px')
 bubble.classList.toggle('rightTail',pin-left>span/2)
 bubble.style.visibility='visible'
}
function showLine(focus=false){
 const list=scriptForScene(),[id,line]=list[sceneLine],stage=$('.theatre')
 const controls=$('.choices')
 const dock=$('.voice')
 const onBubble=document.activeElement?.classList.contains('replica')
 dock.innerHTML='<div class="balloon voice'+id+'"><button class="replica" onclick="speakStep(1)" aria-label="'+esc(who[id]+'. '+line)+'"><span class="by">'+who[id]+'</span><span>'+esc(line)+'</span></button><svg class="pointer" viewBox="0 0 42 32" aria-hidden="true"><path d="M1 1 Q10 19 36 29 Q26 16 32 1" stroke-width="2.4" stroke-linejoin="round"/></svg></div>'
 controls.innerHTML=sceneButtons()
 stage.querySelectorAll('[data-actor]').forEach(el=>el.classList.toggle('speaking',Number(el.dataset.actor)===id))
 positionBalloon()
 if(focus)(onBubble?$('.replica'):$('.choices .primary'))?.focus({preventScroll:true})
}
function finishArrival(){
 if(!awaitingHug)return
 clearTimeout(stageTimer);awaitingHug=false
 const stage=$('.theatre')
 if(!stage)return
 stage.classList.add('landed')
 showLine()
}
function mountScene(){
 if(!talking())return
 const i=page,old=S.dialogue
 sceneLine=old?.view==view&&old.i==i&&Number.isInteger(old.line)&&old.line>=0&&old.line<scriptForScene().length?old.line:0
 const stage=$('.theatre')
 if(!stage)return
 sceneWatch=new ResizeObserver(positionBalloon);sceneWatch.observe(stage)
 let waiting=(!S.settings.less&&!skip&&!sceneLine&&['hug','friend','again'].includes(view))
 if(waiting){
  awaitingHug=true
  let duration=i==2?3350:Math.max(view=='hug'?1250:550,parseFloat(stage.querySelector('.traveller')?.style.getPropertyValue('--time')||0)*1000+120)
  $('.choices').innerHTML=btn('Пропустить анимацию','finishArrival()')
  stageTimer=setTimeout(finishArrival,duration)
 }else{stage.classList.add('landed');showLine()}
}
function unmountScene(){clearTimeout(stageTimer);stageTimer=0;awaitingHug=false;sceneWatch?.disconnect();sceneWatch=null}
function bankside(i,openingScene){
 let cast=openingScene?[[0,18,24],[5,41,20],[3,62,23],[1,82,21]]:[[0,27,25],[i,73,24]]
 let trees='<img class="meadow" src="'+meadowArt+'" alt="">'
 return trees+cast.map(([id,x,w])=>{
  let flip=(id==1||id==3)&&x>50||id==2&&x<50
  let hero=id===0&&openingScene?'draw':pics[id]
  let sole=footprint(hero,flip)
  return '<div class="animal" data-actor="'+id+'" style="--pad:'+(100*sole.pad)+'%;--centre:'+(100*sole.centre)+'%;--spread:'+(100*sole.spread)+'%;--left:'+x+'%;--size:'+w+'%;--face:'+(flip?-1:1)+'"><span data-anchor="'+id+'"></span>'+art(hero,'figure')+'</div>'
 }).join('')
}
function theatre(){
 let pro=view=='intro',arrive=['meet','recall'].includes(view),i=pro?1:page,walk=view=='walk'
 let title=pro?'Мастерская у ручья':names[i]
 let part=pro?'Пролог':arrive?models[i].name+(i==8?'':' мост'):view=='friend'?'Мост друзей':walk||view=='again'?'Прогулка':status(i)
 let inner=pro||arrive?bankside(i,pro):scene(i,walk?'walk':'hug')
 let controls=walk?main('Обнять мост',"go('again')")+nav('На карту','walkmap'):''
 return '<section class="bookscene"><header class="location"><h2>'+title+'</h2>'+tag(part)+'</header><div class="theatre '+(pro||arrive?'shore':'crossing')+'" style="background-image:url('+scenery[i]+')">'+inner+'<div class="voice" aria-live="polite" aria-atomic="true"></div></div><div class="choices">'+controls+'</div></section>'
}
document.addEventListener('pointerdown',e=>{
 const menu=$('.quick[open]')
 if(menu&&!menu.contains(e.target))menu.open=false
})
window.addEventListener('keydown',e=>{
 const menu=$('.quick[open]')
 if(menu){if(e.key=='Escape'){menu.open=false;menu.querySelector('summary').focus()}return}
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.repeat||!talking())return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'||(e.key===' '||e.key==='Enter')&&e.target===document.body){
  e.preventDefault();speakStep(e.key==='ArrowLeft'?-1:1)
 }
})
