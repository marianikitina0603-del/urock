'use strict';
// Keep the actual editor nodes while inspecting a preview, including form state.
function scenePage(title,children){
 const previous=[...body.childNodes],heading=$('modalTitle').textContent,scroll=panel.scrollTop,focus=document.activeElement;
 function back(){
  TheatreScenes.stopCue();
  openPanel(heading,'teacher',previous);panel.scrollTop=scroll;
  if(focus?.isConnected)focus.focus({preventScroll:true});
 }
 const button=btn('← Назад',back,'',false,{'data-scene-back':'true'});
 const tools=children.find(n=>n.classList.contains('scene-tools'));
 if(tools)tools.prepend(button);
 openPanel(title,'teacher',[tools?null:button,...children]);panel.scrollTop=0;
}
function inspectScene(id){
 const host=div('card');
 function show(state){
  TheatreScenes.stopCue();host.replaceChildren();
  if(state==='play'){
   if(id==='S07'||R.sceneNames[id])P1Scenes.preview(id,host,true);
   else Finale.repair(id,host);
   host.append(p(reduced?'Включено ограничение движения. Показан итоговый кадр.':Nav.finished[id],'small'));
  }else host.append(diagnostics(id,state==='after'));
 }
 scenePage(R.names[id],[div('row',btn('До ремонта',()=>show('before')),btn('▶ Повторить',()=>show('play'),'primary'),btn('После ремонта',()=>show('after'))),host]);
 show('play');
}
function sceneGallery(selection){
 const grid=div('scene-grid'),filter=el('select',{'aria-label':'Район'},el('option',{value:''},'Все районы'),R.districts.map(d=>el('option',{value:d.id},d.name)));
 const counter=el('strong',{'aria-live':'polite'}),cards=[];
 const row=selection?.row;
 function syncCards(){
  if(!row)return;
  counter.textContent='Выбрано '+row.filter(Boolean).length+' из '+row.length;
  for(const [id,box] of cards){
   box.checked=row.includes(id);box.disabled=!box.checked&&!row.includes(null);
  }
  selection.changed();
 }
 for(const area of R.districts){
  const group=div('scene-group');
  for(const id of R.ACTIVE_ORDER.filter(x=>R.districtForBug(x)===area).sort()){
   const thumb=div('scene-thumb'),card=div('scene-tile',thumb,el('strong',{},R.names[id]),p(R.descriptions[id],'small'));
   if(id==='S07'||R.sceneNames[id])P1Scenes.preview(id,thumb,false,false);
   else specialDiagnostic(id,thumb);
   const actions=div('row',btn('▶ Просмотр',()=>inspectScene(id),'small',false,{'aria-label':'Просмотр · '+R.names[id]}));
   if(row){
    const box=el('input',{type:'checkbox','data-scene':id,'aria-label':R.names[id]});
    box.onchange=()=>{
     if(box.checked)row[row.indexOf(null)]=id;else row[row.indexOf(id)]=null;
     syncCards();
    };
    cards.push([id,box]);actions.append(el('label',{class:'scene-check'},box,'Выбрать'));
    const used=selection.used(id);
    if(used.length)card.append(p('В других частях: '+used.join(', '),'small muted'));
   }
   card.append(actions);group.append(card);
  }
  const section=el('section',{},el('h3',{},area.name),group);
  filter.addEventListener('change',()=>section.hidden=!!filter.value&&filter.value!==area.id);
  grid.append(section);
 }
 const controls=div('row scene-tools',filter,counter);
 if(row){
  const fill=random=>{
   const pool=R.scenePlan([34],random)[0].filter(id=>!row.includes(id));
   pool.sort((a,b)=>selection.used(a).length-selection.used(b).length);
   for(let i=0;i<row.length;i++)if(!row[i])row[i]=pool.shift();
   syncCards();
  };
  controls.append(btn('Снять выбор',()=>{row.fill(null);syncCards()}),btn(row.length===34?'Выбрать все':'Дополнить',()=>fill(false)),btn('Выбрать случайно',()=>{row.fill(null);fill(true)}));
  syncCards();
 }
 scenePage(row?'Анимации · часть '+(selection.index+1):'Галерея анимаций',[controls,grid]);
}
function sceneEditor(source,input,changed){
 let sizes=[],plan=[],index=0;
 const mode=el('select',{id:'sceneMode'},...['Автоматический','Случайный','Ручной'].map((t,i)=>el('option',{value:['auto','random','manual'][i]},t)));
 const parts=el('select',{id:'scenePart','aria-label':'Часть назначения'}),info=p('','small'),summary=p('','small'),list=el('details',{},el('summary',{},'Задания и анимации')),rows=div('scene-rows');
 list.append(rows);
 const random=btn('Перемешать заново',()=>{plan=R.scenePlan(sizes,true);refresh()});
 const edit=btn('Выбрать анимации',()=>{
  mode.value='manual';
  sceneGallery({row:plan[index],index,used:id=>plan.flatMap((r,i)=>i!==index&&r.includes(id)?[i+1]:[]),changed:refresh});
 });
 const node=div('card scene-editor',el('h3',{},'Сценарий игры'),el('label',{class:'field'},'Подбор анимаций',mode),info,parts,summary,div('row',edit,random),list,p('В пакет войдут все принятые задания по порядку и выбранные сцены без прогресса. Настройки количества и перемешивания из банка не применяются.','small muted'));
 function render(){
  const row=plan[index],offset=sizes.slice(0,index).reduce((a,b)=>a+b,0);
  info.textContent={auto:'Начинаем с утки. Все 34 сцены идут по кругу без повторов до конца списка.',random:'Случайный порядок сохранится в пакете. Задания идут в порядке банка.',manual:'Снимите отметку, чтобы заменить сцену. В другой части её можно выбрать снова. Изменение разбивки создаст новую раскладку.'}[mode.value];
  random.hidden=mode.value!=='random';
  parts.replaceChildren(...plan.map((r,i)=>el('option',{value:i,selected:i===index},'Часть '+(i+1)+' · '+r.filter(Boolean).length+' из '+r.length)));
  const incomplete=plan.flatMap((r,i)=>r.includes(null)?[i+1]:[]);
  summary.textContent=incomplete.length?'Не хватает сцен в частях: '+incomplete.join(', '):'Все задания распределены · разных сцен '+new Set(plan.flat()).size;
  rows.replaceChildren(...row.map((id,j)=>{
   const task=source.tasks[offset+j];
   const select=el('select',{'aria-label':'Анимация задания '+(offset+j+1)},el('option',{value:''},'Без сцены'),R.ACTIVE_ORDER.map(x=>el('option',{value:x},R.names[x]+(row.includes(x)&&x!==id?' ↔ №'+(offset+row.indexOf(x)+1):''))));
   select.value=id||'';
   select.onchange=()=>{
    const next=select.value||null,other=next?row.indexOf(next):-1;
    if(other>=0)row[other]=id;
    row[j]=next;mode.value='manual';refresh();
    rows.querySelectorAll('select')[j].focus({preventScroll:true});
   };
   return div('scene-task',el('b',{},'№ '+(offset+j+1)),mathText(task.prompt),select);
  }));
 }
 function refresh(){render();changed()}
 mode.onchange=()=>{
  if(mode.value!=='manual')plan=R.scenePlan(sizes,mode.value==='random');
  refresh();
 };
 parts.onchange=()=>{index=Number(parts.value);render()};
 return {node,resize(next){
  if(String(next)===String(sizes))return;
  sizes=next;index=0;plan=R.scenePlan(sizes,mode.value==='random');render();
 },ready:()=>plan.length>0&&plan.every(row=>row.every(Boolean)),bank(){
  R.validatePlan(plan,R.split(source.tasks.length,Number(input.value)));
  return {...source,scenePlan:structuredClone(plan)};
 }};
}
