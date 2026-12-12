const ui=$('#ui'),modal=$('#modal');
const B=(id,s,cl='',attrs='')=>`<button type="button" class="${cl}" data-action="${id}" ${attrs}>${s}</button>`;
const F=(a,b)=>'<span class="fr"><span>'+a+'</span><span>'+b+'</span></span>';
const I=(id,name)=>`<input id="${id}" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="${name}" placeholder="?">`;
const primary=(id,label)=>B(id,label,'primary');
const options=(id,names,i)=>'<select id="'+id+'">'+names.map((s,j)=>'<option '+(i===j?'selected':'')+' value="'+j+'">'+s+'</option>').join('')+'</select>';
const tick=(id,label,v)=>'<label><input id="'+id+'" type="checkbox" '+(v?'checked':'')+'> '+label+'</label>';
const row=(s,k)=>'<div class="line">'+s+k+'</div>';
function page(v,html){
 view=v;document.body.dataset.view=v;
 $('#nav').innerHTML=(v==='home'?'':B('map','Карта')+B('bag','Рюкзак'))+B('teacher','Учителю')+B('prefs','Настройки');
 ui.innerHTML=html;window.scrollTo(0,0);save()
}
function popup(s){modal.innerHTML=B('close','×','close','aria-label="Закрыть"')+s;if(!modal.open)modal.showModal();modal.scrollTop=0;held=0;goal=pos;arrive=null}
function home(){
 jump(0);page('home',`<section class="paper cover"><div class="kicker">Математика &nbsp; · &nbsp; 5–6 классы</div>
 <h1><span>Мишка</span>Долгий путь к несократимому счастью</h1>
 <p class="subtitle">Сокращай дроби, а не путь к счастью.</p>
 ${options('route',routeNames,route)}
 <div class="actions">${saved?primary('resume',saved.finished?'Итоги пути':'Продолжить · '+saved.log.length+' из '+total())+B('start','Сначала'):primary('start','В путь →')}</div></section>`)
}
function start(next){
 S=next;grouped=false;modal.close();jump(0);S.finished?finish():current()&&S.work[current().id]?(jump(limit()),task()):complete(S.loc)?advance():road()
}
function replace(next){
 if(saved){pending=next;popup('<h2>Начать новый путь?</h2>Новое прохождение заменит текущее сохранение.<div class="actions">'+primary('confirm','Начать заново')+B('close','Отмена')+'</div>')}
 else start(next)
}
let pending,grouped=false;
function road(){
 let l=S.loc;
 if(!S.seen.includes(l))S.seen.push(l);
 page('road',`<section class="wood banner"><small>Этап ${l+1} из 5 · ${done(l)} из ${S.q[l].length}</small><h2>${names[l]}</h2>${complete(l)?prizes[l]:['Собери ягоды для Пандочки','Замени этикетки на баночках','Открой следующий пролёт','Помоги пчёлам у улья','Проверь припасы и записи Мишки'][l]}</section>
 ${B('walk', ['Ягоды','Мёд','Мост','Ульи','Пикник'][l]+' →','signpost')}
 <div class="trail">${B('left','←','','aria-label="Идти влево"')}${primary('walk',complete(l)?'Дальше →':!l&&!S.intro?'К ягодам':l===2?'К мосту':l===1?'К лавке':l===3?'К улью':l===0?'К ягодам':'К пикнику')}${B('right','→','','aria-label="Идти вправо"')}</div>`)
}
function walk(){held=0;if($('.signpost'))$('.signpost').hidden=true;go(limit(),()=>{if(complete(S.loc))advance();else if(!S.loc&&!S.intro)intro();else task()})}
function intro(){
 act(2,8000);
 page('intro',`<section class="paper"><div class="kicker">Первая остановка</div><h2>Сколько ягод созрело?</h2>Из 12 ягод 8 красных. Пандочка ждёт нас у моря. Соберём ягоды для пикника!
 <div class="berries ${grouped?'grouped':''}">${'<span><i></i><i></i><i></i><i></i></span>'.repeat(3)}</div>
 ${grouped?'<div class="formula">'+F(8,12)+' = '+F('8 : 4','12 : 4')+' = '+F(2,3)+'</div>Две группы спелых ягод из трёх. Все 12 ягод на месте! Мы разделили оба числа на 4.':''}
 <div class="actions">${primary(grouped?'begin':'group',grouped?'Попробовать':'Сгруппировать по 4')}</div></section>`)
}
function advance(){
 const l=S.q.findIndex((q,i)=>remaining(i));
 if(l<0){S.finished=true;finish();return}
 S.loc=l;jump(0);road()
}
function finish(){
 if(complete(4))S.loc=4; jump(1);page('finish','<section class="wood banner"><h2>'+(S.loc===4&&complete(4)?'Вместе у моря!':'Маршрут завершён')+'</h2>'+(S.loc===4&&complete(4)?'«Я и печенье поделил поровну!»':'Решено задач — '+S.log.length)+'</section><div class="trail">'+primary('report','Итоги')+B('home','В начало')+'</div>')
}
function work(){
 let t=current();
 return S.work[t.id]??={id:t.id,l:t.l,n:values(t),f:t.f?.map(r=>[...r]),product:!!t.f,errors:[],hints:0,skills:[],hist:[],sel:[-1,-1],stage:t.review?'review':'reduce',support:!!t.support}
}
function factors(f,sel){
 return F(...f.map((r,j)=>r.map((v,i)=>sel?B('factor-'+j+'-'+i,v,'factor '+(sel[j]===i?'on':'')):v).join(' · ')))
}
function example(t){return t.f?factors(t.f):F(...t.n)}
const labels=['Полностью верно','Верно, но не до конца','Неверно'];
const sayings=['Я уже всё сократил! Наверное…','Пандочка просила проверить.','У меня лапы в мёде. Всё видно?','Я даже дважды подумал!','А знаменатель тоже делить?','Тут я о печенье задумался…'];
function task(msg=''){
 const t=current(),w=work(),l=S.loc,mix=w.stage==='mixed',review=w.stage==='review',step=S.mode==='step'&&!t.review&&!mix&&w.stage!=='final',pair=step&&t.f;
 let title=review?'Проверь Мишку':mix?'Выдели целую часть':w.stage==='fix'?'Исправь запись':pair?'Выбери два множителя':l===1?'Замени этикетку':'Сократи до конца';
 let prompt=review?'«'+sayings[(Number(t.id.slice(1))||done(l)+1)%6]+'»':mix?'Введи целую часть и правильную несократимую дробь.':pair?'Выбери по числу сверху и снизу. Введи делитель и оба частных.':step?'Введи общий делитель и новую дробь. Если получится целое число, нижнее поле можно оставить пустым.':t.l===2?'Сначала запиши несократимую неправильную дробь.':'Запиши несократимую дробь. Для целого числа оставь нижнее поле пустым.';
 if(t.test)title='Без подсказки · '+title.toLowerCase();
 let shown=t.f?factors(w.f,pair?w.sel:null):F(...w.n);
 let form=review?'<div class="actions">'+labels.map((v,i)=>B('judge-'+i,v)).join('')+'</div>':
 '<div class="formula">'+(step?'<label> : '+I('m','Общий делитель')+'</label> → ':mix?I('whole','Целая часть'):' = ')+F(I('a','Новый числитель'),I('b','Новый знаменатель'))+'</div>'+
 '<div class="actions">'+primary('check',pair?'Сократить пару':'Проверить')+(step?B('irreducible',pair?'Пары закончились':'Несократима','light'):'')+'</div>';
 page('task',`<section class="paper"><div class="kicker">${names[l]} · ${done(l)+1} из ${S.q[l].length}</div><h2>${title}</h2><p>${prompt}</p>
 ${w.hist.length?'<div id="history">'+w.hist.map(h=>'<div class="formula">'+h+'</div>').join('')+'</div>':''}
 <div class="formula ${l===1?'jar':''}">${shown}${review?t.claim?' = '+F(...t.claim):'<small>уже несократима</small>':''}</div>
 ${form}<div id="feedback" aria-live="polite" class="message good">${msg}</div>
 <div class="actions">${S.hints&&!t.test?B('hint','Пандочка · '+w.hints+'/4','light'):''}${l===3?B('trap','Ловушка со знаком +','light'):''}${B('back','На тропу','light')}</div>
 <div id="tips"></div></section>`);
 if(w.hints&&!w.hide&&S.hints)showHint();
 if($('#history'))$('#history').scrollTop=9999;
 if(!msg)act(review?2:1,2400)
}
function error(k,s){
 const w=work();if(k!=='format')w.errors.push(k);
 let el=$('#feedback');el.className='message';el.innerHTML=s+(k==='value'?'<div class="actions">'+I('why','Какой делитель использован')+B('explain','Проверить делитель')+'</div>':'');
 el.scrollIntoView({block:'nearest'});act(3);save()
}
function judge(i){
 const t=current(),w=work();
 if(i!==verdict(t))return error('review',t.claim?'Проверь равенство крест-накрест. Затем поищи общий делитель справа.':'Есть ли у числителя и знаменателя общий делитель больше 1?');
 w.skills.push('проверка решений');
 if(!i)return success();
 w.stage='fix';task(i===1?'Равенство верное. Заверши сокращение.':t.claim?'Значение изменилось. Сократи исходную дробь.':'Общий делитель есть. Найди его.')
}
function check(ir=false){
 const t=current(),w=work(),n=w.n,g=gcd(...n),mixed=w.stage==='mixed',pair=w.f&&$('#m');
 const get=id=>read($('#'+id)?.value||'');
 let a=get('a'),b=get('b'),m=get('m');
 if(ir){
 if(g!==1)return error('divisor','Ещё есть общий делитель больше единицы. Проверь оба числа.');
 if(pair){w.stage='final';return task('Перемножь оставшиеся множители.')}
 w.skills.push('распознавание несократимых дробей');return success()
 }
 if(mixed){
 let h=get('whole');if(!h||!a||!b)return error('input','Введи три положительных целых числа. Знаменатель не может быть нулём.');
 if(h!==Math.floor(n[0]/n[1])||a>=b||!equal([n[0]%n[1],n[1]],[a,b]))return error('mixed','Раздели числитель на знаменатель. Частное — целая часть, остаток меньше делителя.');
 if(gcd(a,b)>1)return error('format','Верно по значению. Сократи дробную часть.');
 w.skills.push('выделение целой части');return success()
 }
 if(!$('#b').value.trim()&&(!$('#m')||(!pair&&n[1]===m)))b=1;
 let old=n;
 if($('#m')){
 if(g===1&&a&&b&&!$('#m').value.trim()&&a===n[0]&&b===n[1])return check(true);
 if(g===1)return error('divisor','У этой записи нет общего делителя больше 1. Как это отметить?');
 if(pair){if(w.sel.includes(-1))return error('format','Сначала выбери множитель в каждой строке.');old=w.sel.map((v,j)=>w.f[j][v])}
 if(!m||m<2)return error('divisor','Делитель должен быть целым числом больше 1.');
 if(old.some(x=>x%m))return error('divisor','Проверь делимость и числа '+old[0]+', и числа '+old[1]+' на '+m+' без остатка.')
 }
 if(!a||!b)return error('input','Нужны положительные целые числа (до 8 цифр). Нулевой знаменатель недопустим.');
 if(m){
 if(a!==old[0]/m||b!==old[1]/m)return error(...diagnose(old,[a,b],m));
 w.hist.push(F(...old)+' : '+m+' → '+F(a,b));
 if(pair){
 w.sel.forEach((v,j)=>w.f[j][v]=[a,b][j]);w.sel=[-1,-1];w.n=w.f.map(product);
 if(gcd(...w.n)===1){w.stage='final';w.skills.push('сокращение множителей');return task('Общих делителей больше нет. Запиши результат.')}
 return task('Пара сокращена. Выбери следующую.')
 }
 }else{
 if(!equal(n,[a,b]))return error(...diagnose(n,[a,b]));
 if(gcd(a,b)>1){w.incomplete=true;return error('format','Значение сохранилось. Можно сократить ещё! Это не ошибка.')}
 }
 w.n=[a,b];
 if(gcd(a,b)>1)return task('Верный шаг! Найди ещё один общий делитель.');
 w.skills.push(t.f?'работа с произведениями':w.hist.length>1?'последовательное сокращение':m?'сокращение на НОД':g===1?'несократимость':'сокращение дробей');
 if(t.l===2&&b>1){w.stage='mixed';return task('Сокращение завершено!')}
 success()
}
function success(){
 const w=work(),l=S.loc,t=current();
 S.log.push({id:t.id,l,errors:w.errors,hints:w.hints,skills:w.skills,product:!!t.f,support:w.support,incomplete:w.incomplete});delete S.work[t.id];
 const last=complete(l);jump(pos);act(4,780);tone(550);tone(830,.28,.16);
 page('reward','<section class="wood banner"><h2>'+(last?prizes[l]:'Получилось!')+'</h2>'+done(l)+' из '+S.q[l].length+' · '+names[l]+'</section><div class="trail">'+primary('next','Дальше →')+'</div>');
 let token=++sequence;
 setTimeout(()=>{if(view!=='reward'||token!==sequence)return;
 if(last&&reward[l]!=null){act(5,700);tone(990,.32);setTimeout(()=>{if(view==='reward'&&token===sequence)act(8,1000)},710)}
 },780);
 setTimeout(()=>{if(view==='reward'&&token===sequence&&!modal.open)next()},last&&reward[l]!=null?2550:950)
}
let sequence=0;
function next(){sequence++;go(limit(),()=>{if(complete(S.loc))advance();else task()})}
function usedSet(){return new Set([...Object.values(bank),...S.q.flat()].map(signature))}
function hint(){
 let t=current(),w=work();act(2,4500);
 if(w.hints>=4){w.hide=!w.hide}else{
 w.hide=false;w.hints++;
 if(w.hints===4){
 const same=t.review?'review':t.f?'product':t.l===2?'mixed':gcd(...t.n)===1?'prime':reduced(t.n)[1]===1?'whole':'regular';
 let extra=generate(t.l,Math.max(1,S.r===3?2:1),usedSet(),same);extra.test=true;
 let q=S.q[t.l],at=done(t.l)+1;
 q.splice(at,S.r===2&&q[at]?1:0,extra)
 }
 }
 $('#tips').innerHTML='';showHint();save();$('[data-action=hint]').textContent=w.hints<4?'Пандочка · '+w.hints+'/4':w.hide?'Показать разбор':'Скрыть разбор';
 $('#tips').scrollIntoView({block:'nearest'})
}
function showHint(){
 let w=work(),t=current();if(w.hide)return;
 let rule='Если обе суммы цифр делятся на 3, оба числа делятся на 3. Для 2 смотри на последнюю цифру.';
 let tips=['Какое число больше 1 делит оба числа без остатка?',rule,'Проверь 2, 3, 5, 7, 11, 13 и дальше. Или дели большее на меньшее, затем делитель на остаток до нуля. Последний ненулевой делитель — НОД.','Для '+F(234,306)+' оба числа чётные. Делим на 2, получаем '+F(117,153)+'. Суммы цифр 9 и 9, делим на 9. Получаем '+F(13,17)+'. Общих простых делителей нет.'];
 if(gcd(...w.n)===1&&!t.review&&!t.f)tips=['Есть ли общий делитель больше единицы?', 'Проверяй только простые делители. Если два соседних натуральных числа имеют общий делитель, он делит и их разность.', 'Раздели большее число на меньшее с остатком. Продолжай с делителем и остатком. Если последний ненулевой остаток равен 1, сокращать нельзя.', 'Для '+F(31,43)+' получаем 43 = 31 + 12, 31 = 2 · 12 + 7, 12 = 7 + 5, 7 = 5 + 2, 5 = 2 · 2 + 1. НОД равен 1, дробь несократима.'];
 if(w.stage==='mixed')tips=['Сколько целых помещается в дроби?','Остаток меньше знаменателя.','Найди неполное частное. Вычти его произведение со знаменателем из числителя.','Для '+F(37,12)+' имеем 37 = 3 · 12 + 1. Целая часть 3, остаток 1. Ответ 3 '+F(1,12)+'.'];
 else if(t.f)tips=['Видишь пару с общим делителем сверху и снизу?','Можно делить множители из разных столбцов, но обязательно по разные стороны черты.','Выбери пару. Раздели оба числа на один делитель. Повтори для остальных пар и перемножь остатки.','В '+F('14 · 15','21 · 25')+' делим 14 и 21 на 7, затем 15 и 25 на 5. Получаем '+F('2 · 3','3 · 5')+'. Убираем две тройки, остаётся '+F(2,5)+'.'];
 else if(t.review)tips=['Мишка сохранил значение? А закончил ли сокращать?','Для равных дробей перекрёстные произведения равны.','Проверь равенство, если оно записано. Проверь НОД чисел в последней дроби. Если он больше 1, сокращение возможно.','В записи '+F(54,90)+' = '+F(9,15)+' оба произведения равны 810. Но 9 и 15 делятся на 3. Равенство верное, сокращение не закончено. Ответ '+F(3,5)+'.'];
 $('#tips').innerHTML='<div class="hint"><img src="assets/items/0.webp" alt="Пандочка">'+tips.slice(0,w.hints).map(s=>'<p>'+s+'</p>').join('')+(w.hints===4?'<b>Следом попробуй похожую задачу без подсказок.</b>':'')+'</div>'
}
function mapView(){
 popup('<h2>Путь к морю</h2>'+names.map((s,l)=>{
 let enabled=S.q[l].length&&(complete(l)||l===S.loc||S.seen.includes(l)||remaining(l)&&!S.q.some((_,i)=>i<l&&remaining(i)));
 return B('visit-'+l,`<img alt="" src="assets/backgrounds/${l}.webp"><span>${s}<small>${S.skipped.includes(l)?'Пропущено':!S.q[l].length?'Вне маршрута':complete(l)?'✓ '+prizes[l]:enabled?done(l)+' из '+S.q[l].length:'Впереди'}</small></span>`,'map',enabled&&!S.skipped.includes(l)?'':'disabled')
 }).join('')+B('home','В начало')+' '+B('report','Итоги'))
}
let draft;
function teacher(){
 draft=structuredClone(view==='home'&&!saved?fresh(plan(route),'step',true,route):S);
 draft.level=draft.r===2?0:draft.r===3?2:1;
 teacherForm()
}
function teacherForm(){
 const d=draft;
 popup('<h2>Учителю</h2>'+ (saved?'<div class="actions">'+B('report','Отчёт')+(!S.finished?B('skip','Пропустить этап'):'')+B('reset','Сбросить')+'</div>':'')+
 row('Маршрут',options('preset',routeNames,d.r))+
 row('Ввод',options('mode',['По шагам','Самостоятельно'],d.mode==='step'?0:1))+
 row(tick('hints','Подсказки Пандочки',d.hints),saved?B('apply','Изменить текущий ввод'):'')+
 '<p class="small">В заданиях Мишки исправление вводится самостоятельно. Настройки маршрута ниже применяются к новому прохождению.</p>'+
 row('Сложность генератора',options('level',['Базовая','Средняя','Высокая'],d.level))+
 '<p>Отметьте этапы и раскройте списки для выбора примеров. Число справа задаёт объём этапа.</p>'+
 names.map((s,l)=>`<section class="block">${row(tick('use'+l,s,!!d.q[l].length),'<input aria-label="Количество '+s+'" type="number" min="0" max="40" id="count'+l+'" value="'+d.q[l].length+'">')}
 <details><summary>Выбор заданий и генератор</summary><div id="list${l}">${[...Object.values(bank).filter(t=>t.l===l),...d.q[l].filter(t=>!bank[t.id])].map(t=>choice(t,d.q[l].some(x=>x.id===t.id))).join('')}</div>
 ${options('kind'+l,l===4?['Случайное','Несократимая','До целого','Проверка Мишки','Сокращение']:['По теме этапа'],0)} ${B('add-'+l,'+ Пример')}</details></section>`).join('')+
 '<div class="actions">'+primary('custom','Начать маршрут')+'</div><p id="issue"></p>')
}
function choice(t,on){return '<p>'+tick('id'+t.id,t.id+' &nbsp; '+example(t)+(t.review?(t.claim?' = '+F(...t.claim):' · «Несократима»'):''),on)+'</p>'}
function gen(l){
 let kind=['auto','prime','whole','review','regular'][+$('#kind'+l).value];
 let t=generate(l,+$('#level').value,new Set([...Object.values(bank),...draft.q.flat()].map(signature)),kind);
 draft.q[l].push(t);$('#list'+l).insertAdjacentHTML('beforeend',choice(t,true))
}
function selected(l){return [...$('#list'+l).querySelectorAll('input:checked')].map(e=>bank[e.id.slice(2)]||draft.q[l].find(t=>'id'+t.id===e.id))}
function count(l){let n=selected(l).length;$('#count'+l).value=n;$('#use'+l).checked=!!n}
function adjust(l){
 let n=Math.max(0,Math.min(40,Math.floor(+$('#count'+l).value)));
 let arr=[...$('#list'+l).querySelectorAll('input')].sort((a,b)=>b.checked-a.checked);
 arr.forEach((v,i)=>v.checked=i<n);
 for(let i=arr.length;i<n;i++)gen(l);count(l)
}
modal.onchange=e=>{
 let id=e.target.id,l=+id.slice(-1);
 if(id==='preset'){let r=+e.target.value;draft=fresh(plan(r),draft.mode,draft.hints,r);draft.level=r===2?0:r===3?2:1;teacherForm()}
 if(id==='mode')draft.mode=+e.target.value?'solo':'step';
 if(id==='hints')draft.hints=e.target.checked;
 if(id==='level')draft.level=+e.target.value;
 if(id.startsWith('count'))adjust(l);
 if(id.startsWith('use')&&e.target.checked&&!selected(l).length){$('#count'+l).value=1;adjust(l)}
 if(id.startsWith('id'))count(+e.target.closest('[id^=list]').id.slice(-1))
};
function preferences(){
 popup('<h2>Настройки</h2>'+row(tick('bg','Живой фон',pref.bg),'')+row(tick('reduce','Меньше движения',pref.reduce),'')+row('Громкость','<input type="range" min="0" max="100" id="vol" value="'+pref.volume+'">')+row(tick('ambient','Звуки природы',pref.ambient),'')+'<p>А / D или стрелки — идти. Нажми на тропинку, чтобы дойти до задания. Enter — проверить.</p>'+primary('set','Готово'))
}
function dispatch(id){
 const [a,k,j]=id.split('-'),l=+k;
 soundOn();
 switch(a){
 case 'close':modal.close();break;
 case 'home':modal.close();home();break;
 case 'prefs':preferences();break;
 case 'set':pref={bg:$('#bg').checked,reduce:$('#reduce').checked,volume:+$('#vol').value,ambient:$('#ambient').checked};soundOn();tone(660);save();modal.close();break;
 case 'start':route=+$('#route').value;replace(fresh(plan(route),'step',true,route));break;
 case 'confirm':start(pending);break;
 case 'resume':start(saved);break;
 case 'walk':walk();break;
 case 'right':if(pos>=limit()-.001)walk();else go(limit(),()=>{if(view==='road')walk()});break;
 case 'left':if($('.signpost'))$('.signpost').hidden=false;go(0);break;
 case 'next':next();break;
 case 'back':jump(pos);road();break;
 case 'group':grouped=true;intro();break;
 case 'begin':S.intro=true;task();break;
 case 'check':check();break;
 case 'irreducible':check(true);break;
 case 'judge':judge(l);break;
 case 'factor':{
 let w=work();w.sel[l]=+j;document.querySelectorAll('[data-action^="factor-'+l+'-"]').forEach(el=>el.classList.toggle('on',el.dataset.action===id));save();break}
 case 'explain':{
 let m=read($('#why').value),n=work().n,b=read($('#b').value)||1,x=read($('#a').value);
 $('#feedback').textContent=!m||m<2||n.some(z=>z%m)?'Этот делитель не подходит. Проверь оба числа.':x&&x*m===n[0]&&b*m===n[1]?'Делитель подходит. Проверь запись ещё раз.':diagnose(n,[x||1,b],m)[1];break}
 case 'hint':hint();break;
 case 'trap':popup('<h2>Мишкина ловушка</h2>«Разделю 6 и 12 на 6. А тройку оставлю!»<div class="formula">'+F('6 + 3',12)+' = '+F('1 + 3',2)+'</div>Можно ли так сделать?<div class="actions">'+B('no','Нет')+B('yes','Да')+'</div><p id="trap"></p>');break;
 case 'no':case 'yes':$('#trap').innerHTML=(a==='no'?'Верно! ':'Проверь ещё раз. ')+'Сокращать можно общие множители. Здесь 6 — слагаемое. Делить нужно всю сумму. '+F('6 + 3',12)+' = '+F(9,12)+' = '+F(3,4);break;
 case 'map':mapView();break;
 case 'visit':modal.close();S.loc=l;S.finished=false;jump(limit());if(complete(l))road();else walk();break;
 case 'bag':popup('<h2>Рюкзак Мишки</h2><div class="inventory row"><img src="assets/items/6.webp" alt="Рюкзак">'+(loot().map(i=>'<div><img src="assets/items/'+i+'.webp" alt=""><br>'+prizes[reward.indexOf(i)]+'</div>').join('')||'Пока пусто. Впереди пикник!')+'</div>');break;
 case 'teacher':teacher();break;
 case 'report':popup(report());break;
 case 'apply':S.mode=draft.mode;S.hints=draft.hints;modal.close();if(view==='task'){if(!S.hints)work().hide=true;task()}else if(view==='home'){start(S)}else save();break;
 case 'add':if(selected(l).length<40){gen(l);count(l)}break;
 case 'custom':{
 let q=names.map((_,i)=>$('#use'+i).checked?selected(i).map(t=>bank[t.id]||{...t,test:false}):[]);
 if(!q.flat().length||q.some(x=>x.length>40)){$('#issue').textContent='Выберите хотя бы одно задание и не более 40 на этап.';return}
 replace(fresh(q,draft.mode,draft.hints,draft.r));break}
 case 'skip':popup('<h2>Пропустить этап?</h2>За пропущенный этап припасы не выдаются.<div class="actions">'+B('skipOk','Пропустить')+B('close','Отмена')+'</div>');break;
 case 'skipOk':modal.close();if(!complete(S.loc))S.skipped.push(S.loc);advance();break;
 case 'reset':popup('<h2>Удалить сохранение?</h2>'+B('erase','Сбросить путь')+' '+B('close','Отмена'));break;
 case 'erase':try{localStorage.removeItem('bear.v1.game')}catch{}saved=null;S=fresh();modal.close();home();break
 }
}
document.addEventListener('click',e=>{
 let btn=e.target.closest('[data-action]');
 if(btn)dispatch(btn.dataset.action);
 else if(view==='road'&&!modal.open&&e.target===ui)walk()
});
document.addEventListener('keydown',e=>{
 if(modal.open)return;
 if(view==='task'&&e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();dispatch(e.target.id==='why'?'explain':'check');return}
 if(view!=='road')return;
 if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)){
 e.preventDefault();if(e.repeat)return;arrive=null;held=['KeyA','ArrowLeft'].includes(e.code)?-1:1;
 if(held>0&&pos>=limit()-.001)walk()
 }
});
function release(){if(held){held=0;goal=pos;if(pos>=limit()-.001&&view==='road')walk()}}
window.addEventListener('keyup',release);window.addEventListener('blur',release);
$('#ui').onchange=e=>{if(e.target.id==='route')route=+e.target.value};
home();requestAnimationFrame(frame)
