const names=['Ягодная поляна','Медовая лавка','Мост через ручей','Пчелиная головоломка','Пикник у моря'];
const reward=[3,4,null,5,null],prizes=['Корзинка ягод','Баночка мёда','Мост открыт','Печенье','Пикник'];
const routeNames=['Обычный · 60 мин','Короткий · 10–15 мин','С поддержкой','Углублённый'];
function load(k){try{return JSON.parse(localStorage.getItem('bear.v1.'+k))}catch{return null}}
let pref=load('prefs')||{bg:true,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,volume:0,ambient:true};
function fresh(q=plan(0),mode='step',hints=true,r=0){
 return {q,mode,hints,r,loc:q.findIndex(x=>x.length),log:[],skipped:[],work:{},intro:false,finished:false,seen:[]}
}
let saved=load('game'),S=saved||fresh(),view='home',route=0;
function save(){
 try{localStorage.setItem('bear.v1.prefs',JSON.stringify(pref));if(view!=='home'){saved=S;localStorage.setItem('bear.v1.game',JSON.stringify(S))}}
 catch{if(!$('#warn'))document.body.insertAdjacentHTML('beforeend','<small id="warn">Сохранение недоступно. Не закрывай вкладку.</small>')}
}
const total=()=>S.q.flat().length,done=l=>S.log.filter(a=>a.l===l).length,complete=l=>S.q[l].length>0&&done(l)===S.q[l].length,
loot=()=>reward.filter((i,l)=>i!=null&&complete(l)),remaining=l=>S.q[l].length&&!complete(l)&&!S.skipped.includes(l),
current=()=>S.q[S.loc][done(S.loc)],limit=()=>S.finished||complete(S.loc)?1:(.15+.81*done(S.loc)/S.q[S.loc].length);
function report(){
 const a=S.log,all=[...a,...Object.values(S.work)],errors=all.flatMap(x=>x.errors),count=k=>errors.filter(e=>e===k).length,
 solo=a.filter(x=>!x.hints&&!x.support),first=solo.filter(x=>!x.errors.length&&!x.incomplete),mixed=count('mixed'),factors=all.filter(x=>x.product&&x.errors.length).length,div=count('divisor'),exam=a.filter(x=>x.l===4);
 let rows=[
 ['Решено',a.length+' из '+total()],['С первой попытки без помощи',first.length],['Исправлено самостоятельно (задач)',solo.filter(x=>x.errors.length).length],['С подсказками (включая начатые)',all.filter(x=>x.hints).length],['Ошибки выбора делителя',div],['Произведения с затруднениями',factors],['Ошибки в целой части или остатке',mixed],['Проверка у моря без помощи',exam.filter(x=>!x.hints&&!x.support).length+' из '+exam.length+' решённых']];
 const skills=[...new Set(first.flatMap(x=>x.skills))];
 return '<h2>Итоги пути</h2>'+rows.map(([k,v])=>'<p class="stat">'+k+'<b>'+v+'</b></p>').join('')+
 '<h3>Получилось самостоятельно с первой попытки</h3>'+(skills.join(', ')||'Пока мало данных.')+
 '<h3>На следующем занятии</h3>'+([div&&'Ищи общие простые делители, начиная с 2, 3 и 5.',factors&&'Сокращай по одной паре множителей.',mixed&&'Проверяй деление умножением с остатком.',errors.includes('review')&&'Проверяй равенство крест-накрест.',all.some(x=>x.hints)&&'Повтори примеры с подсказками на новых числах.'].filter(Boolean).join(' ')||(first.length>=5?'Попробуй четырёхзначные числа и сокращение на НОД.':'Реши несколько дробей самостоятельно.'))+
 (S.skipped.length?'<p>Пропущено — '+S.skipped.map(i=>names[i]).join(', ')+'</p>':'')+
 '<details><summary>По заданиям</summary>'+a.map(x=>'<p>'+x.id+' · ошибок '+x.errors.length+' · подсказок '+x.hints+(x.support?' · с опорой':'')+'</p>').join('')+'</details>'
}
