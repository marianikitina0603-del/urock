let im=new Image()
im.onload=()=>{
 let c=document.createElement('canvas'),w=c.width=c.height=im.width,g=c.getContext('2d');g.drawImage(im,0,0)
 let data=g.getImageData(0,0,w,w),a=data.data,stack=[]
 function visit(j){let p=4*j;if(a[p+3]&&Math.min(a[p],a[p+1],a[p+2])>204&&Math.abs(a[p]-a[p+2])<19){a[p+3]=0;stack.push(j)}}
 for(let i=0;i<w;i++)for(let k=0;k<=4;k++){let x=Math.min(w-1,Math.round(k*w/4));visit(i*w+x);visit(x*w+i)}
 while(stack.length){let j=stack.pop();visit(j-1);visit(j+1);visit(j+w);visit(j-w)}
 g.putImageData(data,0,0);document.head.appendChild(document.createElement('style')).textContent='.sprite{background-image:url('+c.toDataURL()+')}'
};im.src=atlas
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),btn=(x,f,c='',off=false)=>'<button class="'+c+'" onclick="'+f+'" '+(off?'disabled':'')+'>'+x+'</button>',sprite=i=>'<span class="sprite" style="--u:'+i%4*100/3+'%;--v:'+Math.floor(i/4)*100/3+'%"></span>',face=i=>'<span class="face">'+sprite(i)+'</span>',world=i=>'style="--x:'+i%3*50+'%;--y:'+Math.floor(i/3)*100/3+'%"',line=()=>'<div class="line world" '+world(10)+'>'+ids.map(sprite).join('')+'</div>',dlg=$('dialog'),root=$('main')
function show(html){save();$('nav').innerHTML=btn('◆ АРЕНА','home()')+'<div>'+btn('Итоги','report()')+btn('Звук и эффекты','settings()')+btn('Преподаватель','teacher()')+'</div>';root.innerHTML=html;scrollTo(0,0)}
function pop(html){dlg.innerHTML=btn('Закрыть ×','dlg.close()')+html;dlg.showModal()}
function settings(){pop('<h2>Настройки</h2>'+['music','fx'].map((k,i)=>'<p>'+(i?'Эффекты':'Музыка')+' <input type=range min=0 max=1 step=.1 value='+S[k]+' oninput="S.'+k+'=+this.value;save();sound(440)"></p>').join('')+btn('Выключить звук','S.fx=S.music=0;save();settings()')+check('small','Меньше движения'))}
function check(k,t){return '<label><input type=checkbox '+(S[k]?'checked':'')+' onchange="S.'+k+'=this.checked;save()">'+t+'</label>'}
function home(){show('<b>ОГЭ • МАТЕМАТИКА / 09</b><h1>АРЕНА БОССОВ</h1><h3>Вторжение из ФИПИ</h3>'+line()+'<p>Одиннадцать ИИ объявили себя непобедимыми. Твоё оружие — карандаш и тетрадь.</p><input id=nick maxlength=28 placeholder="Имя бойца" value="'+esc(S.name)+'"><div>'+[12,13,14,15].map(i=>btn(sprite(i),'choose('+i+',this)','avatar '+(i===S.avatar?'selected':'')).replace('<button','<button aria-label="Боец '+(i-11)+'"')).join('')+'</div>'+btn('Начать турнир','start()','gold')+btn('Продолжить','mapScreen()','',!S.name)+'<small>Точный ответ пробивает защиту. Ошибка стоит '+S.damage+' HP. Время не ограничено.</small>')}
function choose(i,b){S.avatar=i;document.querySelectorAll('.avatar').forEach(x=>x.classList.toggle('selected',x===b))}
function start(){if(S.runs.length&&!confirm('Начать заново и удалить историю боёв?'))return;S.name=$('#nick').value.trim()||'Искатель';S.runs=[];S.best=S.combo=0;mapScreen()}
function card(i){let a=main(i),locked=!S.free&&!a&&S.route.some(k=>k<i&&!done(main(k)));return btn(face(i)+'<br><b>'+signs[i]+' '+names[i]+'</b><small>№'+num(i)+' · '+S.sets[i].length+' задач.</small>'+topics[i]+'<small>'+(perfect(a)?'★ Безупречно':done(a)?'✓ Победа':a?'В бою · '+a.at:locked?'Закрыто':'Не пройден')+(done(a)?' · Реванш':'')+'</small>','fight('+i+')','card',locked)}
function mapScreen(){show('<h2>'+esc(S.name)+' · Выбор соперника</h2>'+[0,1].map(g=>{let l=S.route.filter(i=>+(i>=6)===g);return l.length?'<h3>'+(g?'Элита • Геометрия':'Алгебра')+'</h3><div class=grid>'+l.map(card).join('')+'</div>':''}).join('')+(full()?btn('Ода Claude','finale()','gold'):'')+btn('Результаты','report()'))}
function fight(i,extra){
 let rev=!!done(main(i));r=extra?null:S.runs.find(a=>a.i===i&&!done(a)&&!a.extra)
 if(!r){r={i,rev,extra:!!extra,list:extra||S.sets[i].map(j=>rev?(j+43)%86:j),hp:100,at:0,log:[],hints:[],deaths:0,combo:0,best:0};S.runs.push(r)}
 if(S.fx&&window.speechSynthesis){let u=new SpeechSynthesisUtterance('Раунд '+(i+1));u.lang='ru-RU';u.volume=S.fx;speechSynthesis.speak(u)}
 chord([220,440]);battle(say(i,0))}
function paper(q){return '<section class=paper>'+q.text.replace(/\\\((.*?)\\\)/g,(_,s)=>katex.renderToString(s,{output:'mathml',throwOnError:false}))+'</section>'}
function zoom(){pop(paper(Q[r.list[r.at]])+btn('Увеличить ×2','magnify()'))}
function magnify(){let p=$('dialog section');p.style.overflow='auto';p.style.fontSize='25px';p.querySelectorAll('img,svg').forEach(x=>x.style.cssText='max-width:none;width:155%;height:auto;max-height:none;float:none')}
function bar(i,n,h){return '<div>'+face(i)+' '+esc(n)+' · '+h+' HP<div class=hp><div style="width:'+h+'%"></div></div></div>'}
function battle(msg=''){
 let i=r.i,j=r.list[r.at],q=Q[j],count=r.hints.filter(x=>x===j).length
 if(!r.hp){chord([196,130,82]);return show('<h1>Нокаут</h1><p>Решённые задания сохранены. Поражений в бою — '+r.deaths+'</p>'+btn('Вернуть 100 HP','r.hp=100;battle()','gold')+btn('К соперникам','mapScreen()'))}
 if(done(r))return victory()
 show('<div class=hud>'+bar(S.avatar,S.name,r.hp)+'<div>Фаза '+(r.at+1)+'/'+r.list.length+'<br><b>× '+(r.rev?r:S).combo+' КОМБО</b></div>'+bar(i,names[i],enemy(r))+'</div><div id=stage class=world '+world(i)+'><div class="unit hero">'+sprite(S.avatar)+'</div><div class="unit foe">'+sprite(i)+'</div><div class=speech>'+msg+'</div></div><div class=bar>'+btn('‹ Арены','mapScreen()')+'<b>'+(r.rev?'Реванш · ':'')+'№'+num(i)+' · '+topics[i]+' / '+q.id+'</b>'+btn('Развернуть ⤢','zoom()')+'</div>'+paper(q)+'<form onsubmit="attack();return false"><input autocomplete=off id=ans aria-label="Ответ" placeholder="'+({7:'Номер варианта',11:'Три цифры АБВ',19:'Номера подряд'}[q.number]||'Число или дробь')+'"><button class=gold>Атаковать</button>'+(S.help&&!r.extra?'<button type=button onclick="hint()">Подсказка '+count+'/4</button>':'')+'<div role=status></div></form>')
 $('.paper').onclick=e=>{if(e.target.closest('img,svg'))zoom()};$('#ans').focus({preventScroll:true})}
function hint(){let j=r.list[r.at],n=r.hints.filter(x=>x===j).length
 if(n===3&&!r.log.some(l=>l.j===j))return pop('<p>Сначала отправь собственный ответ.</p>')
 if(n<4){r.hints.push(j);n++;save();$('form button[type=button]').textContent='Подсказка '+n+'/4'}
 pop(Q[j].h.slice(0,n).map((s,k)=>'<p>H'+(k+1)+' · '+esc(s)+'</p>').join('')+(n===4?'Ответ '+Q[j].answer+'<p>После победы можно решить резервное задание.</p>':''))}
function attack(){
 if(busy)return
 let ok=hit($('#ans').value);if(ok===null){$('[role=status]').textContent='Проверь формат ответа. Урон не нанесён.';return}
 busy=true;document.body.inert=true
 let st=$('#stage'),combo=(r.rev?r:S).combo,msg=say(r.i,ok?combo>1?3:1:2)
 $('.speech').textContent=(ok?'Удар! ':'Контратака! ')+msg
 if(!ok)st.innerHTML+=volley(r.i);if(combo>1)st.classList.add('combo');st.classList.add(ok?'good':'bad');st.innerHTML+='<div class=bolt>'+(ok?'✦':signs[r.i].repeat(3))+'</div>'
 $('.hud').firstElementChild.outerHTML=bar(S.avatar,S.name,r.hp);$('.hud').lastElementChild.outerHTML=bar(r.i,names[r.i],enemy(r))
 chord(ok?combo>1?[330,494,660]:[262,392]:[147,73])
 if(done(r))setTimeout(()=>st.classList.add('win'),440)
 setTimeout(()=>{busy=false;document.body.inert=false;battle(msg)},S.small?90:done(r)?1160:760)
}
function victory(){
 chord([392,494,587,784]);if(!r.rev&&full())return finale()
 let extra=[...new Set(r.hints)].filter(j=>r.hints.filter(k=>j===k).length===4).map(j=>(j+43)%86)
 show('<h1>'+(perfect(r)?'FLAWLESS VICTORY':'ПОБЕДА')+'</h1><div class="line world" '+world(r.i)+'>'+sprite(S.avatar)+'</div><p>'+names[r.i]+' · '+say(r.i,4)+'</p>'+btn('К соперникам','mapScreen()','gold')+btn('Реванш','fight('+r.i+')')+btn('Итоги','report()')+(extra.length?btn('Закрепить без подсказок','fight('+r.i+',['+extra+'])'):''))
}
const first=a=>a.log.filter(x=>x.ok&&x.first).length
function stats(){let a=S.runs.filter(x=>!x.rev),log=a.flatMap(x=>x.log),geo=a.filter(x=>x.i>=6)
 return {wins:a.filter(done).length,clean:a.filter(perfect).length,total:log.filter(x=>x.ok).length,first:log.filter(x=>x.first&&x.ok).length,tried:log.filter(x=>x.first).length,fixed:log.filter(x=>x.ok&&!x.first).length,damage:log.reduce((s,x)=>s+x.loss,0),geo:geo.reduce((s,x)=>s+first(x),0),deaths:a.reduce((s,x)=>s+x.deaths,0),helps:a.flatMap(x=>x.hints).length,errors:[...new Set(log.filter(x=>!x.ok).map(x=>Q[x.j].h[0]))]}}
function practice(){return S.runs.filter(a=>!a.rev).map(a=>{let l=[...new Set(a.hints)].filter(j=>a.hints.filter(k=>j===k).length===4).map(j=>(j+43)%86);return l.length?btn('Закрепить №'+num(a.i),'fight('+a.i+',['+l+'])'):''}).join('')}
function report(){let t=stats()
 show('<h2>Протокол · '+esc(S.name)+'</h2><section>Победы '+t.wins+'/11 · Решено '+t.total+'/43 · Безупречно '+t.clean+'<h2>С первой попытки '+t.first+' из '+t.tried+' · '+(t.tried?Math.round(t.first*100/t.tried)+'%':'—')+'</h2>Исправлено '+t.fixed+' · Геометрия сразу '+t.geo+'/25 · Серия '+S.best+'<br>Урон '+t.damage+' HP · Поражения '+t.deaths+' · Подсказки '+t.helps+'</section>'+ids.map(i=>{let a=main(i),n=a?first(a):0,m=S.sets[i].length;return '<div class=bar><span>№'+num(i)+' '+topics[i]+'</span><span>'+n+'/'+m+' <progress max='+m+' value='+n+'></progress></span></div>'}).join('')+'<p>Повторить · '+(t.errors.join(', ')||'Ошибок пока нет')+'</p>'+S.runs.filter(a=>a.rev).map(a=>'<p>'+(a.extra?'Закрепление':'Реванш')+' · '+names[a.i]+' · решено '+a.at+'/'+a.list.length+', сразу '+first(a)+'</p>').join('')+practice()+exportsUI()+(S.name?btn('К соперникам','mapScreen()'):'')+(full()?btn('Ода Claude','finale()'):''))
}
function finale(){let t=stats();chord([262,330,392,523,659,784])
 show(line()+'<div class="world line" '+world(11)+'>'+sprite(11)+'</div><div class=award>✦ &nbsp; АРЕНА БОССОВ &nbsp; ✦<h2>Ода победителю · '+esc(S.name)+'</h2>Одиннадцать владык сложили сталь,<br>И над ареной светится тетрадь.<br>'+(t.fixed?'Пусть первый ход не всё решить помог —<br>Ты возвращался и менял итог.':'Ни разу не пришлось удар менять —<br>Так точно может мысль в цель попадать!')+'<p>'+(t.geo===25?'Все двадцать пять задач по геометрии<br>Покорены без единой осечки.':'От первой точки до последней теоремы<br>Ты шаг за шагом разобрал все схемы.')+'</p>★ Безупречных побед — '+t.clean+' · Лучшая серия — '+S.best+'<br>Геометрия с первой попытки — '+t.geo+'/25 · Исправлено — '+t.fixed+'<p>'+face(11)+' <i>Claude, придворный поэт</i></p></div>'+practice()+btn('Печать / PDF','print()','gold')+btn('Итоги','report()')+btn('К соперникам','mapScreen()'))}
function exportsUI(){return btn('JSON','download(false)')+btn('CSV','download(true)')}
function download(csv){
 let data=csv?'\ufeffБоец;Тип;ID;Ввод;Верно;Первая;Урон;Время;Подсказки\n'+S.runs.flatMap(a=>a.log.map(x=>[names[a.i],a.extra?'Практика':a.rev?'Реванш':'Турнир',x.id,x.v,x.ok,x.first,x.loss,x.time,a.hints.filter(j=>j===x.j).length].join(';'))).join('\n'):JSON.stringify({...S,summary:stats()},null,2)
 let a=document.createElement('a');a.download='arena.'+(csv?'csv':'json');a.href=URL.createObjectURL(new Blob([data]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function route(l){if(!l.length)return teacher();S.route=l;teacher()}
function toggle(i){route(S.route.includes(i)?S.route.filter(k=>k!==i):[...S.route,i].sort((a,b)=>a-b))}
function setTask(i,j){let l=S.sets[i];if(l.includes(j)){if(l.length>1)l.splice(l.indexOf(j),1)}else{S.sets[i]=l.filter(k=>k%43!==j%43).concat(j).sort((a,b)=>a%43-b%43)}teacher(i)}
function teacher(open=-1){
 show('<h2>Панель преподавателя</h2>'+btn('Все боссы','route(ids.slice())')+btn('Алгебра','route(ids.slice(0,6))')+btn('Геометрия','route(ids.slice(6))')+btn('Стандартные задания','restore()')+'<p>'+check('free','Свободный выбор')+check('help','Тренировка с подсказками')+' Урон <select onchange="S.damage=+this.value;save()">'+[5,10,20,25,50].map(n=>'<option '+(S.damage==n?'selected':'')+'>'+n+'</option>').join('')+'</select></p><small>Состав начатого боя закреплён до сброса. Для полной церемонии пройдите все 43 основных задания.</small>'+ids.map(i=>'<article><div class=bar>'+btn((S.route.includes(i)?'✓ ':'+ ')+'№'+num(i)+' '+names[i],'toggle('+i+')',S.route.includes(i)?'selected':'')+topics[i]+' · '+S.sets[i].length+(done(main(i))?btn('Реванш','fight('+i+')'):'')+'</div><details '+(open===i?'open':'')+'><summary>Задания и решения</summary>'+pool(i).flatMap(j=>[j,j+43]).map(j=>{let q=Q[j];return '<p><label><input type=checkbox '+(S.sets[i].includes(j)?'checked ':'')+(main(i)?'disabled ':'')+'onchange="setTask('+i+','+j+')">'+q.id+(j>=43?' резерв':' основа')+' · '+q.h[0]+'</label> '+btn('Условие','pop(paper(Q['+j+']))')+'<br>'+esc(q.h[3])+' → <b>'+q.answer+'</b></p>'}).join('')+'</details></article>').join('')+'<details><summary>История попыток</summary>'+S.runs.map(a=>'<p>'+names[a.i]+(a.rev?' · резерв':'')+'<br>'+a.log.map(l=>l.id+' · '+esc(l.v)+(l.ok?' ✓':' ×')+' · '+new Date(l.time).toLocaleString()).join('<br>')+'</p>').join('')+'</details>'+exportsUI()+btn('Сохранить','save();pop("Настройки сохранены в текущем сеансе")')+btn('Сброс','resetAll()')+btn(S.name?'К соперникам':'На старт',S.name?'mapScreen()':'home()','gold'))
 if(open>=0)$('details[open]').scrollIntoView()}
function restore(){for(let i of ids)if(!main(i))S.sets[i]=pool(i);teacher()}
function resetAll(){if(confirm('Удалить все результаты и настройки?')){S=blank();home()}}
home()
