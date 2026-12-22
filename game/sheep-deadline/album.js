const plates={
 sent:['Первая отправка','Успел снять, как папка перешла из копытец в лапы.'],
 accepted:['Первая папка в архиве','Енот ставит штамп с таким звуком, что я каждый раз нажимаю на спуск.'],
 fixed:['Снова в архиве','Ластик за работой. Овечка просила отметить, что он тоже в штате.'],
 finish:['Рабочий день окончен','Чай ещё горячий. Считаю это главным достижением редакции.'],
 scene0:['Карандаш','Мишка поднял карандаш. Соня уже прицелилась к следующему.'],
 scene1:['Яблочная катастрофа','Удалось поймать яблоко в полёте. Мне — в кадр, Мишке — на пол.'],
 scene2:['Спящий контролёр','Тигрица забрала рисунок с разрешения Енота. Во сне он дважды кивнул.'],
 scene3:['Неудачный ракурс','Фотографировал коллег. Получился крупный план восьми полосок.'],
 scene4:['Чайная пауза','На этом снимке особенно хорошо видно, что у Овечки заняты обе лапы.'],
 scene5:['Освободившаяся коробочка','Снял коробку через секунду после того, как она освободилась. Уже поздно.'],
 scene6:['Коллективное ожидание','Енот пододвинул табуретку. Часы так и не пошли. Зато Енот сходил туда и обратно.'],
 scene7:['Вся редакция в сборе','Поставил автоспуск на десять секунд. Я успел в кадр, а Соня успела уснуть.']
}
function photoURL(key){
 return typeof atlas==='undefined'?key+'.webp':atlas[key]
}
function albumEvents(x){
 const used=new Set()
 return x.events.filter(({key})=>{
  if(!Object.hasOwn(plates,key)||used.has(key))return false
  if((key==='finish'||key==='scene7')&&!x.ended)return false
  used.add(key);return true
 })
}
function album(){
 const events=albumEvents(s)
 if(!events.length){
  modalOpen('Альбом Жирафа',el('img',{src:photoURL('studio'),class:'cover-art',alt:'Кабинет редакции'}),p('Обложка альбома. Первый снимок появится после отправки папки или завершения сценки.'))
  return
 }
 const page=div('folio'),rail=div('negatives'),viewer=div('viewer',page,rail)
 let pos=events.length-1
 const prev=btn('← Назад',()=>show(pos-1)),next=btn('Дальше →',()=>show(pos+1))
 const counter=el('strong',{'aria-live':'polite'})
 const photo=el('img',{class:'print-photo'}),heading=h(3,''),caption=p(''),stamp=muted('')
 const savePhoto=el('a',{class:'save-shot'},'Скачать снимок')
 page.append(photo,div('mat',heading,caption,div('split',stamp,savePhoto)))
 for(const {key} of events){
  const i=rail.children.length
  rail.append(btn(el('img',{src:photoURL(key),alt:plates[key][0]}),()=>show(i),'thumb'))
 }
 function show(i){
  if(i<0||i>=events.length)return
  pos=i
  const {key,time}=events[pos], [title,comment]=plates[key]
  photo.src=photoURL(key);photo.alt=title;heading.textContent=title
  caption.textContent=comment;stamp.textContent=date(time)
  savePhoto.href=photo.src;savePhoto.download='urock-'+key+'.webp'
  counter.textContent=(pos+1)+' / '+events.length
  prev.disabled=pos===0;next.disabled=pos===events.length-1
  Array.from(rail.children).forEach((n,j)=>n.setAttribute('aria-pressed',j===i))
  const thumb=rail.children[i]
  rail.scrollLeft=thumb.offsetLeft-(rail.clientWidth-thumb.clientWidth)/2
 }
 let down
 photo.onpointerdown=e=>{down=e.clientX;photo.setPointerCapture(e.pointerId)}
 photo.draggable=false
 photo.onpointerup=e=>{if(Math.abs(e.clientX-down)>42)show(pos+(e.clientX<down?1:-1))}
 modalOpen('Альбом Жирафа',viewer,div('split turnpage',prev,counter,next))
 const arrow=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(pos+(e.key==='ArrowLeft'?-1:1))}}
 modal.addEventListener('keydown',arrow)
 modal.addEventListener('close',()=>modal.removeEventListener('keydown',arrow),{once:true})
 show(pos)
}
function endControls(active){
 if(!$('final-action'))return
 $('final-action').hidden=pref.calm
 $('final-action').textContent=active?'Пропустить финал':'Повторить финал'
}
function finalPortrait(){
 if(!$('portrait'))return
 const complete=s?.events.some(e=>e.key==='scene7')
 $('portrait').hidden=!complete
 if(complete)$('portrait').src=photoURL('scene7')
 endControls(false)
}
function playEnd(){
 if(!s?.ended||screen!=='game'||pref.calm||document.hidden)return
 stop();$('portrait').hidden=true
 endControls(true);play(7)
}
function endFrame(t,r,cue){
 const file=smooth(r(.4,2)),take=smooth(r(2,3.8))
 const sheet=$('proof')
 sheet.hidden=t>=2
 if(t<2){
  sheet.style.opacity=String(1-r(1.65,2))
  move('proof',814-131*file,345+74*file,-12-76*file)
 }
 pose('raccoon',t<2.1?8:t<8?4:0)
 const tiger=smooth(r(1.4,2.7))-smooth(r(3.55,5.08))
 if(t>1.4&&t<5.08)drawing('tiger','office',tiger>.9?2:Math.floor(8*tiger)%2,365+195*tiger,327-4*Math.abs(Math.sin(tiger*Math.PI*8)),208)
 else pose('tiger',t>5?1:0)
 move('copies',-144*take, -74*take,-3*take)
 $('copies').style.opacity=String(1-r(3.25,3.82))
 pose('bear',t<3.6?1:7)
 if(t>5.5)drawing('sheep','tea',t<6.45?0:1,488,373,209)
 else pose('sheep',t<4.6?2:1)
 const settle=smooth(r(6.7,7.8))
 if(t>=6.7&&t<7.8)drawing('cat','jump',1,243+72*settle,363-27*Math.sin(settle*Math.PI),104)
 else pose('cat',t>=7.8?2:0,242+80*settle,371)
 pose('giraffe',t<8?0:t<10.5?2:4)
 if(t<2)cue(0,'Енот — Последняя папка в архиве!',310)
 else if(t<3.9)cue(1,'Тигрица — Забираю рисунки. Можно печатать!')
 else if(t<5.65)cue(2,'Мишка — А что это у нас на столе?')
 else if(t<7.6)cue(3,'Овечка — Свободное место. И мой чай!')
 else if(t<8.95)cue(4,'Мишка — Место уже занято.')
 else if(t<10.5)cue(5,'Жираф — Ставлю автоспуск. Подвиньтесь!')
 else cue(6,'Щёлк!',1060)
}
