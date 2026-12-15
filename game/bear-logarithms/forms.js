'use strict';
const $=s=>document.querySelector(s),ui=$('#ui'),modal=$('#modal');
const B=(id,s,cl='',attrs='')=>'<button type="button" class="'+cl+'" data-action="'+id+'" '+attrs+'>'+s+'</button>';
const primary=(id,label)=>B(id,label,'primary');
const img=(n,cl='icon')=>'<img alt="" class="'+cl+'" src="assets/'+n+'.webp">';
const item=(i,cl)=>img('item'+i,cl);
const label=t=>'<div class="label">'+t+'</div>';
const actions=t=>'<div class="row actions">'+t+'</div>';
const tick=(k,v,t)=>'<label class="tick"><input type="checkbox" name="'+k+'" '+(v?'checked':'')+'> '+t+'</label>';
function input(k,d,name,disable=false){
 return '<input type="text" name="'+k+'" class="num" autocomplete="off" spellcheck="false" maxlength="24" placeholder="?" aria-label="'+esc(name)+'" value="'+esc(d[k]??'')+'" '+(disable?'disabled':'')+'>'
}
function domainForm(k,d){
 const mode=d[k+'mode']==='two';
 function interval(l,r,j){
  function edge(p,side){
   const key=k+p,inf=!!d[key+'Inf'],closed=d[key+'C']&&!inf;
   const bracket='<select name="'+key+'C" aria-label="'+(side?'Правая':'Левая')+' скобка '+j+'" '+(inf?'disabled':'')+'><option value="">'+(side?')':'(')+'</option><option value="1" '+(closed?'selected':'')+'>'+(side?']':'[')+'</option></select>';
   return '<div class="edge"><div>'+(side?'':bracket)+(inf?'<b>'+(side?'+':'−')+'∞</b>':input(key,d,(side?'Правая':'Левая')+' граница '+j))+(side?bracket:'')+'</div>'+tick(key+'Inf',inf,(side?'+':'−')+'∞')+'</div>'
  }
  return '<div class="interval">'+edge(l,0,j)+'<span> ; </span>'+edge(r,1,j)+'</div>'
 }
 return '<div class="domain"><div class="row">'+['one','two'].map((m,i)=>B('mode:'+k+':'+m,['Интервал или луч','Два интервала'][i],'','aria-pressed="'+(!!i===mode)+'"')).join('')+'</div>'+
 '<small>Задай границы и скобки. Для луча отметь бесконечность.</small>'+interval('l','r',1)+
 (mode?'<b>∪</b>'+interval('u','v',2):'<label>Исключить точку x = '+input(k+'ex',d,'Исключить точку')+'</label><small>Оставь пустым, если исключений нет.</small>')+'</div>'
}
function field(f,i,d,t){
 const k='f'+i;
 let form='';
 if(f.kind==='number'){
  const carried=i===1&&t.id.endsWith('E4b')&&record(t.id).carried;
  form=input(k,d,mathPlain(f.label),carried)+(carried?'<small>Число подтверждено в прежнем E4. Выбери только равную запись.</small>':'')
 }
 if(f.kind==='domain')form=domainForm(k,d);
 if(f.kind==='choice'||f.kind==='many'){
  if(t.id.endsWith('D4')&&!i)form=miniGraphs();
  form+='<div class="row choices">'+f.options.map((o,j)=>{
   const many=f.kind==='many',checked=many?d[k]?.includes(j):d[k]===o;
   return '<label class="pick"><input type="'+(many?'checkbox':'radio')+'" name="'+k+'" value="'+j+'" '+(checked?'checked':'')+'>'+math(o)+'</label>'
  }).join('')+'</div>'
 }
 return '<fieldset class="'+f.kind+'"><legend>'+math(f.label)+'</legend>'+form+'</fieldset>'
}
function formMarkup(t,r){
 let d=r.draft;
 return '<div id="inputs">'+t.fields.map((f,i)=>field(f,i,d,t)).join('')+'</div>'+
 (t.fields.some(f=>['domain','number'].includes(f.kind))?'<div class="row keypad"><small>Для дроби подойдёт запись 1/2</small>'+B('type:−','−','','aria-label="Вставить минус"')+B('type:slash','/','','aria-label="Вставить дробную черту"')+'</div>':'')
}
function taskPanel(){
 const t=current(),r=record(t.id),g=t.group,ids=itemsFor(g),j=ids.indexOf(original())+1;
 const stage=S.extra?'Новый пример':S.retry?'Возврат к заданию':g===5?topics[g]:romans[g]+' · '+topics[g];
 const steps=ids.map((k,n)=>'<i class="'+(k===original()?'now':S.records[k]?.solved?'ok':S.records[k]?.skipped?'skip':'')+'"></i>').join('');
 const hint=r.hints?'<aside id="hint" aria-live="polite">'+img('friend0','avatar')+'<div><b>Кот · '+['','Наводящий вопрос','Правило и пример','Разбор'][r.hints]+'</b>'+para(t.hints[r.hints-1])+'</div></aside>':'';
 let controls='',body='';
 if(r.solved){
  body='<div class="success" role="status">'+item(8,'rewardArt')+'<h2>Верно!</h2>'+para(t.hints[2])+'</div>';
  controls=primary('next',S.retry?'Вернуться':S.extra?'Дальше →':'Продолжить →')
 }else{
  body='<form id="answer"><h2>'+t.title+'</h2>'+(t.expr?large(t.expr):'')+
   (t.id.endsWith('A1')?large('L{□}□ = □'):'')+formMarkup(t,r)+
   (S.help&&!r.hints&&g!==5?'<small>Кот поможет по шагам. Начни с кнопки «Подсказка».</small>':'')+
   '<div id="feedback" aria-live="polite"></div>'+hint+'</form>';
  controls='<button class="primary" type="submit" form="answer">Проверить</button>'+
   (r.hints<3?B('hint',r.hints===0?'Подсказка':r.hints===1?'Правило':'Разбор'):'')+
   (S.scrollSeen.length?B('read',img('item5')+'Свиток'):'')+
   (r.reviewed&&!S.extra&&!S.records['R'+original()]?.solved?B('analog','Похожее задание'):'')+
   (r.reviewed||S.extra?B('leaveExample','Дальше с опорой'):'')
 }
 return '<section class="paper lesson"><div class="lessonTop">'+label(stage+' · '+j+' из '+ids.length)+'<div class="steps">'+steps+'</div></div>'+
 '<div class="reading">'+body+'</div>'+actions(controls)+'</section>'
}
function bookPanel(g,n,review=false){
 return '<section class="paper lesson book"><div class="booktop">'+img('friend0','portrait')+'<div>'+label('Свиток '+romans[g]+' · '+(n+1)+' из 4')+'<h2 '+(review?'id="modalHeading"':'')+'>'+scrollNames[g]+'</h2></div></div>'+
 '<div class="steps">'+sections.map((s,i)=>'<i class="'+(i===n?'now':i<n?'ok':'')+'"></i>').join('')+'</div>'+
 '<div class="reading"><h3 class="chapter">'+sections[n]+'</h3><div id="'+(review?'reviewLab':'lab')+'">'+lab(g,n,S.labs[g])+'</div></div>'+
 actions((n?B('prevPage','← Назад'):'')+(n<3?primary('nextPage','Дальше →'):review?'':primary('practice','Начать задания'))+
 (review?B('close',['practice','final'].includes(view())?'К заданиям':'Закрыть'):''))+'</section>'
}
function drawBook(g,n,review){
 const root=review?modal:ui;
 root.innerHTML=bookPanel(g,n,review);
 root.querySelector('.reading').tabIndex=0;
 root.querySelector('.reading').focus({preventScroll:true})
}
function refreshLab(button){
 const g=modal.open?bookIndex:S.location,n=modal.open?bookPage:S.scrollSection;
 const key=button.dataset.lab,d=S.labs[g],group=[...button.parentElement.children],idx=group.indexOf(button);
 d[key]=button.dataset.val;if(key==='op')delete d.eq;
 save();
 const body=$(modal.open?'#reviewLab':'#lab');
 const area=body.closest('.reading'),top=area.scrollTop;
 body.innerHTML=lab(g,n,d);area.scrollTop=top;
 const controls=body.querySelectorAll('[data-lab="'+key+'"]');
 (controls[idx]||controls[0])?.focus({preventScroll:true})
}
let lastInput=null,lastAnswerField=null;
ui.addEventListener('focusin',e=>{
 if(e.target.matches('#answer input,#answer select'))lastAnswerField=e.target;
 if(e.target.matches('input.num:not(:disabled)'))lastInput=e.target
});
modal.addEventListener('close',()=>{
 if(modal.open)return;
 modal.replaceChildren();
 if(lastAnswerField?.isConnected&&!lastAnswerField.disabled){
  lastAnswerField.focus({preventScroll:true});lastAnswerField.scrollIntoView({block:'nearest'})
 }
});
ui.addEventListener('input',e=>{
 const el=e.target;if(!el.closest('#answer'))return;
 const k=el.name,r=record(idNow()),d=r.draft,f=current().fields[Number(k[1])];
 if(f.kind==='many')d[k]=[...ui.querySelectorAll('input[name="'+k+'"]:checked')].map(b=>Number(b.value));
 else if(f.kind==='choice')d[k]=f.options[Number(el.value)];
 else d[k]=el.type==='checkbox'?el.checked:el.value;
 $('#feedback').textContent='';
 if(k.endsWith('Inf')){
  const p=ui.querySelector('.reading'),top=p.scrollTop;
  $('#inputs').outerHTML=formMarkup(current(),r).split('<div class="row keypad">')[0];
  p.scrollTop=top;ui.querySelector('[name="'+k+'"]').focus({preventScroll:true})
 }
 save()
});
ui.addEventListener('submit',e=>{e.preventDefault();if(!modal.open&&e.target.id==='answer'&&e.target.isConnected)transition(verify)});
