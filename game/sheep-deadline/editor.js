const el=(tag,attrs={},...children)=>{
 const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){
 if(v==null)continue;if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else if(k.startsWith('on')&&typeof v==='function')n.addEventListener(k.slice(2),v);else if(['checked','disabled','value','hidden','selected'].includes(k))n[k]=v;else n.setAttribute(k,String(v))}
 for(const c of children.flat(Infinity))if(c!=null&&c!==false)n.append(c instanceof Node?c:document.createTextNode(String(c)));return n;
};
const div=(c,...x)=>el('div',{class:c},x),p=(t,c='')=>el('p',{class:c},t),h=(n,t)=>el('h'+n,{},t),btn=(t,fn,c='',disabled=false,attrs={})=>el('button',{type:'button',class:c,onclick:fn,disabled,...attrs},t);
function field(label,control,hint){return el('label',{class:'field'},label,control,hint?p(hint,'muted'):null)}
const input=(v,fn,attr={})=>el('input',{value:v,oninput:e=>fn(e.target.value),...attr});
const textarea=(v,fn,attr={})=>el('textarea',{value:v,oninput:e=>fn(e.target.value),...attr});
function select(v,options,fn){return el('select',{onchange:e=>fn(e.target.value)},Object.entries(options).map(([k,t])=>el('option',{value:k,selected:k===String(v)},t)))}
function download(name,data,type='application/json'){const a=el('a',{href:URL.createObjectURL(new Blob([data],{type})),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function upload(accept){return new Promise(ok=>{const f=el('input',{type:'file',accept});f.addEventListener('change',()=>ok(f.files?.[0]||null));f.addEventListener('cancel',()=>ok(null));f.click()})}
function mathText(text){
 const node=div('task-text');const re=/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/g;
 for(const part of String(text).split(re)){
  if(!part)continue;
  const display=part.startsWith('$$')||part.startsWith('\\[');
  if((part.startsWith('$')||part.startsWith('\\(')||part.startsWith('\\['))&&globalThis.katex){
   const cut=part.startsWith('$$')||part.startsWith('\\')?2:1,span=el('span',{class:display?'math-display':''});
   try{globalThis.katex.render(part.slice(cut,-cut),span,{output:'mathml',displayMode:display,trust:false,throwOnError:true,strict:'ignore'});node.append(span)}catch{node.append(document.createTextNode(part))}
  }else node.append(document.createTextNode(part));
 }return node
}
function editor(){
 const b=editBank,t=b.tasks[editing];
 const err=el('p',{role:'alert',class:'feedback'},editError);
 const setError=e=>{editError=e;err.textContent=e;if(e)err.scrollIntoView({block:'nearest'})};
 function replaceBank(next){
  if(b.tasks.length&&!confirm('Заменить текущий банк в редакторе?'))return
  editBank=next;editing=0;editError='';modalClose();render()
 }
 const topSettings=div('doc',h(2,'Банк преподавателя · '+b.tasks.length+' заданий'),field('Название',input(b.title,v=>b.title=v)),div('row',div('',field('Обязательных заданий',input(String(b.settings.count),v=>b.settings.count=Number(v),{type:'number',min:0,max:b.tasks.length}))),field('Частота проверок',select(b.settings.frequency,{rare:'Редкая',normal:'Обычная',often:'Частая'},v=>b.settings.frequency=v)),el('label',{class:'row'},el('input',{type:'checkbox',checked:b.settings.shuffle,onchange:e=>b.settings.shuffle=e.target.checked}),'Перемешать')));
 const toolbar=div('row',btn('Новый банк',()=>replaceBank(emptyBank())),btn('Добавить задачу',()=>{if(b.tasks.length>=100){setError('Максимум 100 заданий.');return}if(b.settings.count===b.tasks.length)b.settings.count++;b.tasks.push(newTask());editing=b.tasks.length-1;render()},'primary'),btn('Массовая вставка TSV',()=>{let value='';modalOpen('Массовая вставка',p('По одной задаче в строке: условие [Tab] ответ [Tab] тип. Тип по умолчанию number. Несколько ответов разделяйте точкой с запятой. Типы для таблицы — number, text, unorderedNumbers, sequence и manual. Варианты выбора добавляйте через редактор или JSON. Вставка заменит банк в редакторе.'),textarea('',v=>value=v,{rows:8}),btn('Вставить',()=>{try{replaceBank(bankFromTable(value,'\t'))}catch(e){alert(e.message)}},'primary'),btn('Отмена',modalClose))}),btn('Импорт JSON, CSV, TSV',async()=>{const f=await upload('.json,.csv,.tsv,application/json,text/csv');if(!f)return;try{if(f.size>20971520)throw Error('Файл больше 20 МиБ');const txt=(await f.text()).replace(/^\uFEFF/,'');const next=/\.json$/i.test(f.name)?validateBank(JSON.parse(txt)):/\.tsv$/i.test(f.name)?bankFromTable(txt,'\t'):csvBank(txt);replaceBank(next)}catch(e){setError('Импорт отменён: '+e.message)}}),btn('Экспорт JSON',()=>{try{validateBank(b);download('sheep-bank.json',JSON.stringify(b,null,2));setError('')}catch(e){setError(e.message)}}));
 const entries=div('task-list',...b.tasks.map((x,i)=>btn((i+1)+'. '+(x.prompt.slice(0,55)||'Новое задание'),()=>{editing=i;editError='';render()},'',false,{'aria-pressed':i===editing})));
 let form=div('doc',p('Добавьте задачи, которые ученик будет решать во время сюжета.','muted'));
 if(t){
  const ansHelp=t.type==='number'?'Целое число или десятичная дробь. Допустимые ответы разделяйте точкой с запятой.':['singleChoice','multipleChoice'].includes(t.type)?'Введите ID правильных вариантов (например, A; C).':'Для набора и последовательности — значения через ;. Для текста — допустимые варианты через ;.';
  form=div('doc',div('row split',h(2,'Задание '+(editing+1)),div('row',btn('↑',()=>move(-1),'',editing===0,{'aria-label':'Передвинуть вверх'}),btn('↓',()=>move(1),'',editing===b.tasks.length-1,{'aria-label':'Передвинуть вниз'}),btn('Копия',()=>{if(b.tasks.length>=100){setError('Максимум 100 заданий.');return}let x=clone(t);x.id=crypto.randomUUID();if(b.settings.count===b.tasks.length)b.settings.count++;b.tasks.splice(editing+1,0,x);editing++;render()}),btn('Удалить',()=>{if(confirm('Удалить задачу?')){b.tasks.splice(editing,1);editing=Math.max(0,editing-1);b.settings.count=Math.min(b.settings.count,b.tasks.length);render()}},'danger'))),field('Тема',input(t.topic||'',v=>t.topic=v)),field('Условие',textarea(t.prompt,v=>t.prompt=v,{rows:4}),'Формулы LaTeX пишите между $…$ или $$…$$.'),field('Тип проверки',select(t.type,TYPES,v=>{t.type=v;if(v.includes('Choice')&&!t.options?.length)t.options=[{id:'A',text:''},{id:'B',text:''}];render()})),
  ['singleChoice','multipleChoice'].includes(t.type)?field('Варианты (ID | текст, по строке)',textarea(t.options.map(o=>o.id+' | '+o.text).join('\n'),v=>t.options=v.split('\n').filter(Boolean).map(x=>{const [id,...txt]=x.split('|');return {id:id.trim(),text:txt.join('|').trim()}}))):null,
  t.type!=='manual'?field('Правильный ответ',textarea(t.answers.join('; '),v=>t.answers=v.split(';').map(x=>x.trim())),ansHelp):null,
  t.type==='text'?el('label',{class:'row'},el('input',{type:'checkbox',checked:!!t.caseSensitive,onchange:e=>t.caseSensitive=e.target.checked}),'Учитывать регистр'):null,
  field('Подсказки (до 3, по одной на строку)',textarea(t.hints.join('\n'),v=>t.hints=v.split('\n').filter(Boolean))),
  h(3,'Изображения'),...t.images.map((im,i)=>div('row',el('img',{src:im.dataUrl,alt:im.alt,class:'task-img',style:'max-height:100px'}),field('Описание',input(im.alt,v=>im.alt=v)),btn('Удалить',()=>{t.images.splice(i,1);render()},'danger'))),
  div('row',btn('Добавить файл',async()=>{const f=await upload('image/png,image/jpeg,image/webp');if(f)await addImage(f,t,setError)}),btn('Предпросмотр',()=>{modalOpen('Предпросмотр задания',mathText(t.prompt),...t.images.map(im=>el('img',{src:im.dataUrl,alt:im.alt,class:'task-img'})),...(t.type.endsWith('Choice')?t.options:[]).map(o=>mathText(o.id+' · '+o.text)),btn('Закрыть',modalClose))})),p('Можно вставить рисунок из буфера обмена (Ctrl+V).','muted'));
 }
 function move(by){let i=editing+by;[b.tasks[editing],b.tasks[i]]=[b.tasks[i],b.tasks[editing]];editing=i;render()}
 main.append(div('page editor',div('row split',h(1,'Редактор заданий'),btn('Назад',()=>{if(confirm('Выйти из редактора без сохранения изменений?'))leaveEditor()})),p('Сюжет не зависит от темы заданий. Изменения банка применяются только в новой смене.','muted'),topSettings,toolbar,div('editor-grid',entries,form),err,div('row',btn('Сохранить банк',()=>{try{validateBank(b);bank=clone(b);persist();leaveEditor()}catch(e){setError(e.message)}},'primary'),btn('Сохранить и начать новую смену',()=>{try{validateBank(b);assert(b.settings.count,'Укажите хотя бы одно обязательное задание для начала смены.');bank=clone(b);persist();start(bank)}catch(e){setError(e.message)}}))));
}
async function addImage(f,t,setError){if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>2*1024*1024){setError('Допустим PNG, JPEG, WebP до 2 МБ.');return}try{const dataUrl=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(f)});const img=new Image();img.src=dataUrl;await img.decode();t.images.push({dataUrl,alt:'Рисунок к заданию'});editError='';render()}catch{setError('Не удалось открыть изображение. Проверьте файл.')}}
document.addEventListener('paste',async e=>{if(screen!=='editor'||!editBank.tasks[editing])return;const im=[...e.clipboardData.items].find(x=>x.kind==='file'&&x.type.startsWith('image/'));if(im){e.preventDefault();await addImage(im.getAsFile(),editBank.tasks[editing],msg=>{editError=msg;render()})}});
