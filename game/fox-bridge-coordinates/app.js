'use strict'
const $=s=>document.querySelector(s),root=$('main'),key='urock.foxBridgeCoordinates.v1',files={parts:'parts.webp',valley:'valley.webp',fair:'fair.webp',picnic:'picnic.webp',fox:'f0.webp',draw:'f2.webp',wolf:'f3.webp',panda:'panda.webp',bear:'bear.webp',snow:'snow.webp',cat:'cat.webp',white:'white.webp',bunny:'bunny.webp'}
for(let k of ['valley','fair'])document.body.style.setProperty(k=='fair'?'--fair':'--bg','url('+files[k]+')')
const words=s=>s?s.split(' '):[],ids=[1,2,3,4,5,6,7,8],names='|Ивовый ручей|Тихая заводь|Каменный перекат|Каменное ущелье|Архивная расселина|Ветреная протока|Ярмарочная гавань|Старик'.split('|'),who='Лисёнок|Волчонок|Пандочка|Мишка|Снежный Барс|Чёрный Кот|Песец|Кролик|Чёрный Кот'.split('|'),pics=words('fox wolf panda bear snow cat white bunny cat')
const speech=['','Балка никуда не убежит, мастер. Поднимайся — у Тихой заводи уже ждут понтоны, а твоя тележка сама не поедет','Ты обнял уже все секции? Тогда пойдём, я напекла оладушек','Лис, отпусти железяку. Пошли обедать','Хороший камень, спору нет. Но обниматься с ущельем лучше издали. Пойдём, у Чёрного Кота в архиве пропала страница','Красивая картинка — не документ. Мост обнял? Теперь сохрани чертёж','Он уже построен. От дополнительных объятий конструкция не изменится','Лис, там уже все собрались. Идём?','Теперь у Старика есть и чертёж, и страница в атласе']
const again=['','Он на месте, мастер','Мостик тебя тоже помнит','Ну всё, поздоровался?','Хорошо стоит. Полюбуемся?','В атласе порядок','Повторное наблюдение подтверждено','Фонарики уже горят!','Добрый день, Старик']
const bounds=[null,[0,10,0,5,2,8,2],[0,12,0,4,2,10,1],[0,8,0,6,1,7,2],[-8,8,-3,7,-5,5,4],[-8,8,-2,8,-7,7,2],[-8,8,-4,8,-6,6,2],[-7,7,-5,6,-5,5,2],[-7,7,-2,7,-6,6,5]]
const types=words('I II III IV Ox Oy начало'),causes=['перестановка','знак y','смещение'],axis=['Ox','Oy'],nums=words('0 1 2 −2 3 4 5'),q=(label,a,o=nums,s=7)=>({label,a,o,s}),classify=(labels,v)=>words(labels).map((l,i)=>q(l,types[v[i]],types,v[i]<4?6:7)),pair=p=>'('+p.join('; ')+')',canon=e=>e.split('-').sort().join('-'),keys=Object.keys,clone=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)==JSON.stringify(b)
function phase(title,put='',read='',edge='',questions=[],bad={},temp=null){return {title,put:words(put),read:words(read),edges:words(edge),questions,bad,temp,edit:words([put,read].filter(Boolean).join(' '))}}
function plan(i,mode){
let h=mode=='short',x=mode=='extra',p=phase,all=models[i]?.e.join(' '),a=[
null,
[p('Поставь флажок и ответь на три вопроса','Ф','','',[q('Горизонтальная ось','Ox',axis,1),q('Начало координат','(0;0)',['(1;0)','(0;1)','(0;0)'],1),q('Клеток в единичном отрезке','1',nums,1)],{},{Ф:[3,1]}),p('Собери опоры и настил',x?'A C':h?'B D':'A B C D','',x?'A-C':h?'A-B B-D':all),p('Проверь опоры','','','',[q('Ось точки D','Ox',axis),q('Ордината C','0',nums,2)])],
[p('Сними координаты секций с колец на воде','',x?'P4':h?'P1 P3':'P1 P3 P4'),p('Верни секцию между P1 и P3','P2','','P1-P2 P2-P3'),p('Сверь центры понтонов','','','',[q('Что равно нулю?','ордината y',['абсцисса x','ордината y'],2),q('Ось всех центров','Ox',axis)])],
[p('Сверь F с вешкой и исправь копию','','F','',[],{F:[4,3]}),p('Дострой решётку','G','','C-D F-G C-G D-G')],
[p('Поставь две пробные метки','X Y','','',[],{},{X:[-3,1],Y:[2,-2]}),p('Восстанови арку и фундаменты',x?'E F G':h?'H I':'E F G H I','',x?'C-E E-G G-F F-D G-M':h?'C-H D-I':'C-E E-G G-F F-D C-H D-I G-M'),...(h?[p('Поставь учебную метку вне модели','J','','',[],{},{J:[-2,1]})]:[]),p('Разложи метки по четвертям и осям','','','',classify('E F H I C G O',[1,0,2,3,4,5,6]))],
[p('Перенеси кольца с моста в атлас','',x?'K C3':h?'N C1 C2':'K N C1 C2 C3','',x?[]:[q('Абсцисса C2','0'),q('Ордината N','0')]),p('Верни трос и подвесы на страницу','','',x?'C2-C3 C3-R C1-D3 C3-D5':h?'L-C1 C1-C2 C2-D4':'L-C1 C1-C2 C2-C3 C3-R C1-D3 C2-D4 C3-D5')],
[p('Исправь копию по вешкам и назови причины','','B D P','',causes.map((a,j)=>q('Ошибка в '+'BDP'[j],a,causes,9)),{B:[2,-3],D:[3,-2],P:[0,6]}),p('Верни две внутренние ванты','','','P-B P-D')],
[p('Внеси L, прочитай R и исправь M, BL, BR по вешкам','L','R M BL BR','',[],{M:[1,2],BL:[-2,-5],BR:[5,2]}),p('Соедини створки и приводы','','',all),p('Проверь итоговый чертёж','','','',[...classify('L R BL BR M O',[1,0,2,3,5,6]),q('Абсцисса M','0',nums,2),q('Ордината BR','−2',nums,2)])],
[p('Сними координаты с арки','','E G F'),p('Восстанови арку на бумаге','','','C-E E-G G-F F-D G-M',classify('E G',[1,5]))]
][i]
if(x)a=i==5?a:[a[i==2?0:1]]
return a
}
const variants=[null,[[0,6,0,6],{K:[4,1]},p1()],[[0,8,0,4],{U:[6,0]},phase('Прочитай секцию','','U','',[q('Ось U','Ox',axis)])],[[0,6,0,5],{A:[1,1],B:[3,3],C:[5,1]},phase('Собери треугольник','B','','A-B B-C A-C')],[[-5,5,-5,5],{K:[-3,-1]},phase('Поставь опору','K','','',classify('K',[2]))],[[-5,5,-5,5],{U:[0,-3],V:[4,0]},phase('Прочитай точки','','U V','',classify('U V',[5,4]))],...[[1,-4,-4,1],[3,2,3,-2],[-2,3,-2,4]].map(([u,v,x,y],j)=>[[-6,6,-5,5],{K:[x,y]},phase('Исправь копию по оригиналу','','K','',[q('Причина',causes[j],causes,9)],{K:[u,v]})]),[[-6,6,-5,5],{U:[-4,1],V:[0,3],W:[4,1]},phase('Сними точки и восстанови видимые связи','','U V W','U-V V-W')],[[-5,5,-5,5],{A:[2,3],B:[-2,3],C:[-2,-3],D:[2,-3],E:[0,2],F:[-2,0]},phase('Укажи четверти и оси','','','',classify('A B C D E F O',[0,1,2,3,5,4,6]))],[[0,6,0,6],{K:[2,4]},phase('Исправь сдвиг','','K','',[],{K:[2,3]})]]
function p1(){return phase('Поставь колышек','K','','',[q('Абсцисса K','4',nums,2)])}
const similar=[[],[1,2],[2,1],[3,11],[4,10],[5,9],[6,7,8],[6,7,8,9,10],[9,5]]
function spec(t){
let {i,mode,j}=t,m=models[i],b=bounds[i],list
if(mode=='analog'){let [r,n,p]=variants[i];m={n,e:p.edges};b=r;list=[p]}
else if(mode=='tour')list=[phase('Прочитай отмеченный узел','',keys(m.n)[0])]
else list=plan(i,mode)
let p=list[j],future=list.slice(j).filter(z=>!z.temp)
let hidden=future.flatMap(z=>z.edit),pending=future.flatMap(z=>z.edges.map(canon))
return {...p,b,n:p.temp||m.n,base:p.temp?{}:Object.fromEntries(Object.entries(m.n).filter(([k])=>!hidden.includes(k))),fixed:p.temp?[]:m.e.filter(e=>!pending.includes(canon(e))),last:j==list.length-1,model:m}
}
function fresh(){return {schemaVersion:1,route:'',done:{},history:[],stack:[],view:'home',settings:{less:matchMedia('(prefers-reduced-motion: reduce)').matches,contrast:false,solo:false},finalSeen:false,neg:false}}
let S=fresh(),view='home',page=1,msg='',hint='',zoom=1,tab=0,labels=true,pairs=false,mesh=true,overlay=false,cursor=null,skip=false
const task=()=>S.stack.at(-1),rec=()=>S.history[task().r],own=i=>['short','full'].includes(S.done[i]),complete=()=>ids.slice(0,7).every(i=>S.done[i]),full=()=>ids.slice(0,7).every(i=>S.done[i]=='full'),status=i=>!S.done[i]?'Страница не заполнена':!own(i)?'Страница друзей':(i==5||i==8?'Обмерено':i==4&&S.done[i]=='short'?'Сокращённая сборка. Часть арки была готова':'Построено')+(S.done[i]=='short'?' · короткий':' · полный')
function assert(b){if(!b)throw Error('Повреждённые данные')}
function validateDraft(d,p){
assert(d&&d.raw&&Array.isArray(d.q)&&Array.isArray(d.e)&&typeof d.n=='object')
for(let [k,v] of Object.entries(d.n))assert(p.edit.includes(k)&&Array.isArray(v)&&v.length==2&&v.every(Number.isInteger)&&inside(p.b,...v))
for(let [k,v] of Object.entries(d.raw))assert(p.edit.includes(k)&&Array.isArray(v)&&v.length==2&&v.every(a=>typeof a=='string'&&a.length<=32))
assert(d.q.every((a,j)=>!a||p.questions[j]?.o.includes(a)))
let set=new Set(p.fixed.map(canon))
for(let e of d.e){assert(typeof e=='string'&&e.split('-').length==2&&!set.has(canon(e)));let [a,b]=e.split('-');assert(a!=b&&[a,b].every(k=>Object.hasOwn({...p.base,...d.n},k)));set.add(canon(e))}
}
function valid(s){
assert(['home','map','intro','meet','lift','hug','friend','atlasEnd','pan','fair','portrait','edit'].includes(s.view)&&(!s.loc||ids.includes(s.loc))&&(!s.backPage||ids.includes(s.backPage))&&(!s.back||['atlas','atlasEnd'].includes(s.back)))
assert(s.view!='edit'||s.stack.length)
assert(s.view!='lift'||s.loc==7)
if(s.view=='meet')assert(ids.includes(s.loc)&&!s.done[s.loc]&&(s.loc==8?s.done[4]:s.loc==1||s.done[s.loc-1]))
assert(s.stack.every(t=>t.d&&Number.isInteger(t.r)&&Array.isArray(t.queue)&&t.queue.every(i=>ids.includes(i))&&(!t.errors||Array.isArray(t.errors))))
assert(s.history.every(t=>!t.d&&typeof t.ok=='boolean'))
assert(s.schemaVersion===1&&['','full','short'].includes(s.route)&&Array.isArray(s.history)&&Array.isArray(s.stack)&&s.settings&&typeof s.done=='object')
for(let k of keys(s.done))assert(ids.includes(+k)&&['full','short','friend'].includes(s.done[k])&&(s.done[k]!='friend'||[3,6].includes(+k)&&s.route=='short'))
for(let t of [...s.history,...s.stack]){
assert(Number.isInteger(t.i)&&Number.isInteger(t.j)&&['short','full','extra','analog','repeat','tour'].includes(t.mode))
let p=spec(t);assert(p.title)
if(t.d){validateDraft(t.d,p);t.undo.forEach(d=>validateDraft(d,p));if(t.review)validateDraft(t.review,spec({...t,j:0}));assert(s.history[t.r].i===t.i&&s.history[t.r].j===t.j)
for(let [k,v] of Object.entries(t.d.n))assert(p.edit.includes(k)&&Array.isArray(v)&&v.length==2&&v.every(Number.isInteger)&&inside(p.b,...v))
assert(t.d.e.every(e=>typeof e=='string'&&e.split('-').length==2&&e.split('-').every(k=>Object.hasOwn(p.n,k)))&&Array.isArray(t.d.q)&&Array.isArray(t.undo)&&[...p.edit,''].includes(t.id))
}else {assert(Array.isArray(t.tries)&&Array.isArray(t.help)&&Number.isFinite(t.ms));for(let v of t.tries){validateDraft(v.answer,p);assert(Array.isArray(v.errors)&&v.skills)}
if(t.ok){let v=t.tries.at(-1),d=v.answer;assert(!v.errors.length&&p.edit.every(k=>eq(d.n[k],p.n[k]))&&p.questions.every((q,i)=>d.q[i]==q.a)&&eq(d.e.map(canon).sort(),p.edges.map(canon).sort()))}}}
for(let i of ids.slice(1,7))if(s.done[i])assert(s.done[i-1])
assert(!s.done[8]||s.done[4])
for(let k of keys(s.done))if(s.done[k]!='friend')assert(s.history.some(t=>t.i==+k&&t.ok&&spec(t).last&&['full','short','extra'].includes(t.mode)))
assert(!s.finalSeen||ids.slice(0,7).every(i=>s.done[i]))
return s}
function warn(t){$('#warning').textContent=t}
try{let raw=localStorage.getItem(key);if(raw)try{S=valid(JSON.parse(raw))}catch{localStorage.setItem(key+'.backup.'+Date.now(),raw);warn('Не удалось прочитать запись. Создана резервная копия.')}}catch{warn('Хранилище недоступно. Экспортируйте прогресс в JSON.')}
function save(){try{localStorage.setItem(key,JSON.stringify(S))}catch{warn('Сохранение недоступно. Используйте экспорт JSON в настройках.')}}
let focused=document.hasFocus()&&!document.hidden,tickAt=Date.now(),active=tickAt
function tick(input=false){let now=Date.now();if(view=='edit'&&task()&&!rec().ok&&focused)rec().ms+=Math.max(0,Math.min(active+90000,now)-tickAt);tickAt=now;if(input)active=now}
for(let e of ['pointerdown','keydown','input','focus'])window.addEventListener(e,()=>tick(true),true)
window.onblur=window.onpagehide=()=>{tick();focused=false;save()};window.onfocus=()=>{tick(true);focused=!document.hidden};document.onvisibilitychange=()=>{tick();focused=!document.hidden&&document.hasFocus();save()};setInterval(()=>{tick();if(view=='edit')save()},5000)
function start(i,mode,queue=[]){S.stack.push({i,mode,j:0,queue,solo:i==7&&mode!='analog'||mode=='tour'||S.settings.solo});init()}
function init(){let t=task(),p=spec(t);t.lastCheck=0;Object.assign(t,{d:{n:clone(p.bad),e:[],q:[],raw:{}},id:p.edit[0]||'',undo:[],r:S.history.length,fold:t.i==4&&!t.j&&p.temp&&!S.neg?true:false});S.history.push({i:t.i,j:t.j,mode:t.mode,tries:[],help:[],ms:0,ok:false});zoom=1;go('edit')}
function go(v){tick();unmountScene()
if(v=='intro')S.loc=page=1
if(v=='map')delete S.dialogue
if(['intro','meet','friend','hug'].includes(v)&&S.view!=v)delete S.dialogue
if(!task()&&S.view=='edit'&&v=='atlas')S.view='map'
if(motion){clearTimeout(motion);motion=0;if(!S.open)S.view='hug'}
if(v=='map'&&!task()&&S.route=='short'&&[3,6].includes(next())){page=S.loc=next();S.done[page]='friend';v='friend'}
if(v=='map'&&!task()&&S.view=='lift')v='lift';if(v=='map'&&!task())S.view='map'
if(['edit','intro','meet','lift','hug','friend','atlasEnd','pan','fair','portrait'].includes(v))S.view=v;view=v;msg=hint='';cursor=null;skip=false;save();render();scrollTo(0,0)}
function resume(){page=S.loc||1;go(task()?'edit':S.view=='home'?'map':S.view)}
function revisit(){let t=task();t.j=0;let d=t.review;init();if(d){t.d=clone(d);save();render()}}
function newGame(route){if(S.route&&!confirm('Заменить текущую игру? Сначала можно сохранить JSON в настройках.'))return;S={...fresh(),route,settings:S.settings};go('intro')}
function next(){return ids.slice(0,7).find(i=>!S.done[i])}
function visit(i){page=i;if(S.done[i])return S.view=='lift'&&i==7?resume():go('atlas');if(task())return resume();if(i!=next()&&!(i==8&&S.done[4]))return;S.loc=i;go('meet')}
function advance(){let t=task();if(!t||view!='edit')return;let p=spec(t);if(!rec().ok)return
if(!p.last){if(!t.j&&t.i==7)t.review=clone(t.d);t.j++;return init()}
S.stack.pop()
if(t.mode=='tour'&&t.queue.length)return start(t.queue[0],'tour',t.queue.slice(1))
if(['repeat','tour','analog'].includes(t.mode)){page=S.backPage||S.loc||1;return go(task()?'edit':S.back||'atlas')}
page=S.loc=t.i;S.done[page]=t.mode=='short'?'short':'full';if(page==7){S.open=false;return go('lift')}go('hug')}
function after(){if(view=='friend')return go('map')
if(S.route=='short'&&[2,5].includes(page)&&!S.done[page+1]){page=S.loc=page+1;S.done[page]='friend';return go('friend')}
if(page==7&&!S.finalSeen)return go('pan');go('map')}
function training(i,mode,queue=[]){if(!task()){S.back=view=='atlasEnd'?'atlasEnd':'atlas';S.backPage=page};start(i,mode,queue)}
function leave(){S.stack.pop();page=S.backPage||S.loc||1;go(task()?'edit':S.back||'atlas')}
function extend(i){if(!complete()||S.route!='short'||task())return;start(i,own(i)?'extra':'full')}
function inside([l,r,b,u],x,y){return x>=l&&x<=r&&y>=b&&y<=u}
function trans([l,r,b,u]){let step=48,W=(r-l+2.6)*step,H=(u-b+2.3)*step,X=x=>(x-l+1.15)*step,Y=y=>(u-y+1.2)*step;return {W,H,X,Y,inv:(x,y)=>[Math.round(x/step+l-1.15),Math.round(u+1.2-y/step)]}}
function scene(i,kind='art',t=null){
let live=kind=='edit',p=live?spec(t):null,m=p?.model||models[i],b=p?.b||bounds[i],[l,r,d,u,a,z,y]=b,{W,H,X,Y}=trans(b),orig=live&&!p.temp&&(t.mode=='tour'||t.mode=='analog'&&i==9||t.mode!='analog'&&[5,8].includes(i)),plain=t?.mode=='analog',grid=live||kind=='plan'||kind=='trace',fold=t?.fold,n=live?{...p.base,...t.d.n}:m.n,e=live?[...p.fixed,...t.d.e]:m.e
let onStage=(kind=='lift'||['hug','walk','again','friend','memory'].includes(view))&&!grid
let cam=onStage?stageFrame(i,W,Y,y):[0,0,W,H]
let s='<svg '+(live?'id="grid" tabindex="0" aria-label="Сетка. Стрелки перемещают курсор, Enter ставит точку" onclick="tap(event)" onkeydown="arrows(event)" style="width:'+zoom*100+'%;min-width:'+Math.round(W*.79)+'px"':'')+' viewBox="'+cam.join(' ')+'">'
function line(x1,y1,x2,y2,c,w=1,attr=''){s+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+w+'" '+attr+'/>'}
function dot(x,y,c,r=7,f='#fffbed'){s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+c+'" stroke-width="3"/>'}
function txt(x,y,v,c='',attr=''){s+='<text x="'+x+'" y="'+y+'" style="fill:'+c+'" '+attr+'>'+v+'</text>'}
if(kind!='plan'&&!plain)s+=ground(i,b,cam,X,Y,onStage)
function draw(nodes,edges,real){
if(real&&!plain){s+=bridgePaint(i,nodes,edges,X,Y,y,kind);return}
if(i==2&&!plain&&!p?.temp)for(let [k,[x,v]] of Object.entries(nodes)){if(!real&&['P1','P3','P4'].includes(k))continue
s+='<rect x="'+(X(x)-45)+'" y="'+(Y(v)-39)+'" width="90" height="48" rx="15" fill="'+(real?'#c06d35':'#31848080')+'" stroke="#543a28" stroke-width="4"/>'
line(X(x)-48,Y(v+1),X(x)+48,Y(v+1),'#6b3924',10)}
for(let edge of edges){let [h,k]=edge.split('-'),A=nodes[h],B=nodes[k];if(!A||!B)continue
let coords=[X(A[0]),Y(A[1]),X(B[0]),Y(B[1])]
line(...coords,real?'#493626':'#12605d',real?8:5,real?'':'stroke-dasharray="10 3" opacity=".8"')
}}
if(!grid||orig||kind=='trace')draw(m.n,m.e,true)
else if(i==2&&!plain&&kind!='plan')draw({P1:m.n.P1,P3:m.n.P3,P4:m.n.P4},['P3-P4'],true)
if(grid){
let L=fold?0:l,D=fold?0:d
s+='<g class="'+(live&&i==4&&!fold&&p.temp&&!S.neg?'fold':'')+'"><rect class="veil" x="'+(X(L)-40)+'" y="12" width="'+(X(r)-X(L)+90)+'" height="'+(Y(D)+29)+'" rx="12" fill="#fffff4" opacity="'+(kind=='trace'?.42:.76)+'"/>'
if(live||mesh){for(let j=L;j<=r;j++)line(X(j),Y(D),X(j),Y(u),'#84978e',1,'class="lattice"')
for(let j=D;j<=u;j++)line(X(L),Y(j),X(r),Y(j),'#84978e',1,'class="lattice"')}
let red='#992e20',blue='#174f94'
line(X(L)-9,Y(0),X(r)+23,Y(0),red,3);line(X(0),Y(D)+10,X(0),Y(u)-24,blue,3)
for(let k of [-1,1]){line(X(r)+23,Y(0),X(r)+12,Y(0)+k*6,red,3);line(X(0),Y(u)-24,X(0)+k*6,Y(u)-13,blue,3)}
txt(X(r)+36,Y(0)+5,'Ox',red);txt(X(0),Y(u)-33,'Oy',blue)
if(kind!='trace')draw(n,e,false)
for(let j=L;j<=r;j++)if(j){line(X(j),Y(0)-5,X(j),Y(0)+5,red,2);txt(X(j),Y(0)+24,String(j).replace('-','−'),red)}
for(let j=D;j<=u;j++)if(j){line(X(0)-5,Y(j),X(0)+5,Y(j),blue,2);txt(X(0)-22,Y(j)+5,String(j).replace('-','−'),blue)}
dot(X(0),Y(0),'#412c20',5,'#efb53d');txt(X(0)-16,Y(0)+22,'O')
if(live&&p.temp?.Ф){line(X(1),Y(0),X(1),Y(1),blue,2,'stroke-dasharray="4 3"');line(X(0),Y(0),X(1),Y(0),red,6);dot(X(1),Y(1),red);txt(X(1),Y(1)-15,'(1;1)')}
if(live&&p.temp?.X&&!fold){for(let [x,v,k] of [[1,1,'I'],[-1,1,'II'],[-1,-1,'III'],[1,-1,'IV'],[0,-1,'']]){dot(X(x),Y(v),blue,4);txt(X(x)+12,Y(v)-10,k)}}
let shown=live?[...p.read,...(i==7&&!plain&&t.j==0?['L']:[])]:[]
for(let k of shown){let [x,v]=m.n[k];dot(X(x),Y(v),'#79520c',11,'#fac558');txt(X(x)+14,Y(v)-13,k,'#6a3707')}
for(let [k,[x,v]] of Object.entries(n)){
let edit=live&&p.edit.includes(k),bad=live&&t.errors?.includes(k),c=bad?red:edit?'#753080':'#134a49'
dot(X(x),Y(v),c,edit?7:5,edit?'#fff':c)
if((live||labels)&&!(shown.includes(k)&&eq(m.n[k],n[k])))txt(X(x)+(edit&&shown.length?-13:12),Y(v)-10,k+(bad?' !':''),c)
}
if(live&&hint&&rec().help.length>=2&&p.read.includes(t.id)){let [x,v]=m.n[t.id];line(X(x),Y(v),X(x),Y(0),'#763891',3,'stroke-dasharray="6 4"');line(X(x),Y(v),X(0),Y(v),'#763891',3,'stroke-dasharray="6 4"')}
if(live&&cursor){dot(X(cursor[0]),Y(cursor[1]),'#131313',15,'none')}
s+='</g>'
}else{
if(kind=='hug'&&view=='hug'){s+='<g class="dissolve"><rect width="100%" height="100%" fill="#fffdf3" opacity=".8"/>';for(let x=l;x<=r;x++)line(X(x),Y(d),X(x),Y(u),'#889e9a',1);for(let v=d;v<=u;v++)line(X(l),Y(v),X(r),Y(v),'#889e9a',1);draw(m.n,m.e,false);s+='</g>'}
if(kind=='hug'||kind=='walk')s+=embrace(i,X,Y,cam,y,kind,onStage)
}
return s+'</svg>'}
function tap(ev){let g=$('#grid'),pt=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(g.getScreenCTM().inverse()),t=task(),p=spec(t),v=trans(p.b).inv(pt.x,pt.y);if(inside(p.b,...v))choose(v)}
function choose(v){let t=task(),p=spec(t);if(rec().ok||t.fold)return
if(p.put.includes(t.id)&&!p.read.some(k=>eq(p.n[k],v)))return put(v)
let k=p.read.find(k=>eq(p.n[k],v));if(k)selectId(k)}
function arrows(ev){let t=task(),p=spec(t),key=ev.key;if(key=='Enter'){ev.preventDefault();return choose(cursor||[0,0])}
if(key.startsWith('Arrow')){ev.preventDefault();let [x,y]=cursor||[0,0],v=[x+(key=='ArrowRight')-(key=='ArrowLeft'),y+(key=='ArrowUp')-(key=='ArrowDown')];if(inside(p.b,...v))cursor=v;render();$('#grid').focus({preventScroll:true});let sc=$('.scroll'),g=$('#grid'),pt=trans(p.b);if(cursor){sc.scrollLeft=pt.X(cursor[0])*g.clientWidth/pt.W-sc.clientWidth/2;sc.scrollTop=pt.Y(cursor[1])*g.clientHeight/pt.H-sc.clientHeight/2}}}
function edit(f){let t=task();t.undo.push(clone(t.d));if(t.undo.length>60)t.undo.shift();f(t.d);t.errors=[];msg=hint='';save();render()}
function selectId(k){task().id=k;save();render()}
function integer(s){if(typeof s!='string'||s.length>32)return NaN;s=s.trim().replaceAll('−','-');return /^[+-]?[0-9]{1,3}$/.test(s)?Number(s)||0:NaN}
function put(v){let t=task(),p=spec(t),k=t.id;if(!v)v=[$('#x').value,$('#y').value].map(integer)
if(!v.every(Number.isInteger))return say('Введи целое число, например −2 или 3')
if(!inside(p.b,...v))return say('Точка вне области чертежа. Проверь порядок x и y и границы сетки.')
edit(d=>{d.n[k]=v;delete d.raw[k];let next=p.edit.find(a=>!d.n[a]);if(next)t.id=next})}
function say(s){msg=s;$('#feedback').innerText=s}
function erase(){let k=task().id;edit(d=>{delete d.n[k];delete d.raw[k];d.e=d.e.filter(e=>!e.split('-').includes(k))});say('Метка и её редактируемые связи удалены. Можно отменить.')}
function connect(){let t=task(),p=spec(t),a=$('#a').value,b=$('#b').value,e=a+'-'+b
if(!a||!b||a==b)return say('Выбери два разных узла.')
if([...p.fixed,...t.d.e].map(canon).includes(canon(e)))return say('Эта связь уже есть.')
edit(d=>d.e.push(e))}
function diagnose([x,y],[a,b]){if(x==b&&y==a)return 'проверь порядок x и y';if(x==-a&&y==b||x==a&&y==-b)return 'проверь знак '+(x==a?'y':'x');if(Math.abs(x-a)+Math.abs(y-b)==1)return 'сдвиг на клетку по '+(x==a?'y':'x');return 'сверь обе координаты и букву'}
function check(){
let t=task(),p=spec(t),r=rec(),d=t.d;if(r.ok||t.fold||t.lastCheck&&Date.now()-t.lastCheck<350)return;t.lastCheck=Date.now()
if(keys(d.raw).length)return say('Сначала выбери '+keys(d.raw)[0]+' и запиши изменённую пару кнопкой «Внести».')
if(p.edit.some(k=>!d.n[k])||p.questions.some((_,j)=>!d.q[j]))return say('Заполни все точки и ответы на вопросы.')
let errors=[],bad=[],skills={}
function rate(s,ok){skills[s]=ok&&skills[s]!==false}
for(let k of p.edit){let v=d.n[k],w=p.n[k],ok=eq(v,w);if(!ok){bad.push(k);errors.push(k+' — '+diagnose(v,w))}
rate(p.read.includes(k)?4:3,ok);rate(2,ok);if(w.some(a=>a<0))rate(5,ok);if(w.includes(0))rate(7,ok);if(p.bad[k])rate('9.'+(eq([...p.bad[k]].reverse(),w)?1:p.bad[k][1]==-w[1]?2:3),ok)}
for(let e of p.edges)if(!d.e.map(canon).includes(canon(e)))errors.push('Пропущена связь '+e)
for(let e of d.e)if(!p.edges.map(canon).includes(canon(e)))errors.push('Лишняя связь '+e)
if(p.edges.length)rate(8,eq(d.e.map(canon).sort(),p.edges.map(canon).sort()))
p.questions.forEach((v,j)=>{let ok=v.a===d.q[j];rate(v.s,ok);if(!ok)errors.push(v.label+' — проверь ответ'+(v.label=='O'?' (начало принадлежит обеим осям)':''))})
if(p.last&&[2,5,7,8].includes(t.i)&&!['tour','analog'].includes(t.mode))rate(10,!errors.length)
tick();t.errors=bad;r.tries.push({answer:clone(d),errors,skills,help:r.help.length,cycleHelp:t.cycleHelp||r.help.length});r.ok=!errors.length
if(r.ok&&p.temp?.X)S.neg=true
msg=errors.join('. ');hint='';save();render()}
function help(){let p=spec(task()),r=rec(),level=Math.min(r.help.length,2),k=task().id
hint=[theory(),p.read.length?'Опусти мысленно отвес от золотого кольца до Ox. Какое деление под ним?':'Сверь концы каждого отрезка. На Ox высота равна нулю.',k?'Разбор одного узла. '+k+pair(p.n[k]):p.questions.length?p.questions[0].label+' → '+p.questions[0].a:'Например, A–B и B–A — одна связь. Соединяй соседние кольца.'][level];task().cycleHelp=true;r.help.push(level+1);save();render()}
function theory(){return 'От O (0; 0) сначала отсчитай x (абсциссу) по горизонтали Ox, затем y (ординату) по вертикали Oy. Одна клетка — один единичный отрезок. Вправо и вверх — плюс. На Ox всегда y = 0, на Oy всегда x = 0.'+(S.neg||task()?.i==4&&task().mode!='analog'?' Влево и вниз — минус. I (+,+), II (−,+), III (−,−), IV (+,−). Точки осей, включая O, вне четвертей.':'')}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),btn=(l,a,c='',off=false)=>'<button class="'+c+'" onclick="'+esc(a)+'" '+(off?'disabled':'')+'>'+l+'</button>',main=(l,a,off)=>btn(l,a,'primary',off),row=s=>'<div class="row">'+s+'</div>',box=s=>'<section class="box">'+s+'</section>',tag=s=>'<div class="tag">'+s+'</div>',art=(k,c='face')=>'<img class="'+c+'" src="'+files[k]+'" alt="">',talk=(i,s)=>'<div class="talk">'+art(pics[i])+'<div><b>'+who[i]+'</b><br>'+s+'</div></div>',opts=(arr,v)=>arr.map(k=>'<option '+(k==v?'selected':'')+'>'+k+'</option>').join(''),nav=(l,v)=>btn(l,"go('"+v+"')"),link=i=>btn(names[i],'page='+i+';go("atlas")',page==i?'sel':'')
function heading(){
 if(view=='fair'||view=='portrait')return ''
 if(talking()||view==='walk'||view==='lift')return '<details class="quick"><summary>☰ Меню</summary><nav>'+nav('Главная','home')+nav('Карта','map')+nav('Атлас','atlas')+nav('Отчёт','report')+nav('Настройки','settings')+'</nav></details>'
 return '<nav><button class="brand" onclick="go(\'home\')">Лисёнок <small>✦ Два берега</small></button><div>'+ (S.route?(task()&&view!='edit'?btn('К заданию','resume()'):['atlas','report','settings'].includes(view)&&['intro','meet','friend','hug','lift'].includes(S.view)?btn('Продолжить сцену','resume()'):'')+nav('Карта','map')+nav('Атлас','atlas')+nav('Отчёт','report'):'')+nav('Настройки','settings')+'</div></nav>'}
function home(){return '<div class="cover">'+art('fox','hero')+box(tag('Математика   /   6 класс')+'<h1>Лисёнок<span>Координаты двух берегов</span></h1><p>До ярмарки — семь переправ. Разверни кальку, соедини берега и собери атлас мостов.</p>'+(S.route?row(main('Продолжить','resume()')+btn('Сохранить JSON','download()')):'')+'<p><b>'+(S.route?'Новая игра':'Выбери маршрут')+'</b></p>'+row(btn('Полный · 7 мостов','newGame("full")','warm')+btn('Короткий · 5 мостов','newGame("short")'))+'<small>Ориентир — 60–80 или 29–40 минут. Без таймера.</small>')+'</div>'}
function intro(){return theatre()}
function mapView(walk){
let xy=[[14,72],[27,43],[39,20],[51,51],[65,75],[77,47],[87,20],[44,85]],s='<div class="map"><svg viewBox="0 0 100 50">'
for(let j=1;j<8;j++){let [x,y]=xy[j==7?3:j-1],[a,b]=xy[j];s+='<path d="M'+x+' '+y/2+' Q'+x+' '+b/2+' '+a+' '+b/2+'" stroke="'+(S.done[j==7?8:j]?'#ffcd49':'#fffbe5')+'" stroke-width=".65" fill="none" '+(!S.done[j==7?8:j]?'stroke-dasharray="1 1"':'')+'/>'}
s+='</svg>'+ids.map(i=>'<button class="pin '+(S.done[i]?'sel':next()==i?'warm':'')+'" style="left:'+xy[i-1][0]+'%;top:'+xy[i-1][1]+'%" onclick="'+(walk&&S.done[i]?'page='+i+';go(\'walk\')':'visit('+i+')')+'" '+(!S.done[i]&&next()!=i&&!(i==8&&S.done[4])?'disabled':'')+'>'+(own(i)?'✓ ':S.done[i]?'Друзья · ':i==8?'✦ ':i+' · ')+names[i]+'</button>').join('')+'</div>'
return tag(walk?'Свободная прогулка':(S.route=='short'?'Короткий':'Полный')+' маршрут · своих переправ '+ids.filter(i=>i<8&&own(i)).length)+'<h2>Долина Двух Берегов</h2>'+row((task()?main('Вернуться к чертежу','resume()'):next()?main('Дальше · '+names[next()],'visit(next())'):'')+(complete()?nav('Ярмарка','pan'):'')+(S.finalSeen?(walk?nav('К карте','map'):nav('Прогуляться по долине','walkmap')):''))+s+(complete()&&!full()?box('<h3>Дополнить до полного маршрута</h3>Только пропущенные действия. Первая история сохранится.'+row(ids.filter(i=>i<7&&S.done[i]!='full').map(i=>btn(names[i],'extend('+i+')','',!!task())).join(''))):'')}
function capture(){let t=task();t.d.raw[t.id]=[$('#x').value,$('#y').value];if(t.d.raw[t.id].every(x=>!x))delete t.d.raw[t.id];save()}
function undo(){let t=task();t.d=t.undo.pop();t.errors=[];msg='';save();render()}
function panel(t,p,r){
let d=t.d,k=t.id,vals=d.raw[k]||d.n[k]||['',''],available=keys({...p.base,...d.n}),a=t.mode=='analog',b=t.mode=='tour',i=t.i
let s=tag((a?'Аналог '+(i==11?'3+':i):b?'Тур':t.mode=='extra'?'Дополнение':t.mode=='repeat'?'Повтор':t.mode=='short'?'Короткий маршрут':'Полный маршрут')+' · '+(t.solo?'самостоятельно':'обучение'))+'<h3>'+p.title+'</h3>'
if(r.ok)return s+'<div class="note good">✓ Всё совпало! '+(r.help.length?'С подсказкой.':'Самостоятельно.')+'</div>'+main(p.last?(b?'Дальше':a||t.mode=='repeat'?'Закончить':i==7?'К створкам':'Снять кальку'):'Далее','advance()')
if(p.temp?.Ф)s+='<p>'+theory()+'</p><p>Посмотри на (1;1). Один шаг вправо и один вверх.</p>'
if(p.temp?.X){if(t.fold)return s+'Слева и снизу ещё две створки кальки.'+row(main('Раскрыть кальку','task().fold=false;save();render()'))
s+='<p>'+theory()+'</p>Примеры на сетке — (−1;1), (1;1), (−1;−1), (1;−1), (0;−1) и O.'}
if(p.put.length)s+='<p><b>Поставь</b> '+p.put.map(k=>k+pair(p.n[k])).join(', ')+'. Нажми на сетку или введи пару.</p>'
if(p.read.length)s+='<p><b>Прочитай</b> '+p.read.join(', ')+'. Золотые кольца — оригинал. Запиши x и y вручную.</p>'
if(p.edit.some(id=>d.n[id]&&keys({...p.base,...d.n}).some(h=>h!=id&&eq(d.n[id],({...p.base,...d.n})[h]))))s+='<small>Метки совпали. Выбери нужную букву в списке.</small>'
if(k)s+=row(p.edit.map(id=>btn(id+(d.n[id]?pair(d.n[id]):' …'),'selectId(\''+id+'\')',k==id?'sel':'')).join(''))+'<form onsubmit="event.preventDefault();put()" class="row"><b>'+k+'</b> '+['x','y'].map((l,j)=>'<label>'+l+'<input autocomplete="off" id="'+l+'" maxlength="32" oninput="capture()" value="'+esc(vals[j])+'"></label>').join('')+'<button class="sel">Внести</button></form>'+btn('Стереть '+k,'erase()','flat',!d.n[k])
if(p.edges.length)s+='<p><b>Соедини</b> '+(a&&i==9?'как на образце':p.edges.join(', '))+'</p>'+row('<select aria-label="От" id="a">'+opts(available)+'</select>—<select aria-label="До" id="b">'+opts(available,available[1])+'</select>'+btn('Соединить','connect()','sel'))+row(d.e.map((e,j)=>btn(esc(e)+' ×','edit(d=>d.e.splice('+j+',1))')).join(''))
s+=p.questions.map((v,j)=>'<label style="margin:5px 8px 4px 0">'+v.label+' <select onchange="answer('+j+',this.value)">'+opts(['…',...v.o],d.q[j])+'</select></label>').join('')
s+='<div role="status" id="feedback" class="'+(msg?'note':'')+'">'+esc(msg)+'</div>'+row(main(p.read.length||[5,8].includes(i)?'Сверить с оригиналом':'Примерить чертёж','check()')+btn('Подсказка','help()','',(t.solo||i==7&&!a)&&!r.tries.length))
if(hint)s+='<div class="note">'+hint+'</div>'
if(r.help.length>=3&&!a&&!b)s+=analogs(i)
if(i==7&&t.j==1&&!a)s+=btn('Вернуться к шарнирам','revisit()')
if(['analog','tour','repeat'].includes(t.mode))s+=btn('Сбросить упражнение','if(confirm("Начать эту фазу заново? История останется в отчёте."))init()')+btn('Вернуться','leave()')
return s}
function answer(j,v){let t=task();t.d.q[j]=v=='…'?'':v;save()}
function editor(){let t=task(),p=spec(t),r=rec(),i=t.i,a=t.mode=='analog',n={...p.base,...t.d.n}
if(!msg&&!r.ok&&r.tries.length&&t.errors?.length)msg=r.tries.at(-1).errors.join('. ')
return '<div class="work"><section class="left">'+tag(a?'Практика':(i==8?'Дополнительная страница':i+' · '+models[i].name+' мост')+' / '+(t.j+1)+' из '+(t.mode=='tour'?1:plan(i,t.mode).length))+'<h2>'+(a?'Пробная калька':names[i])+'</h2><div class="scroll">'+scene(i,'edit',t)+'</div>'+row(btn('−','zoom=Math.max(.7,zoom-.2);render()')+btn('+','zoom=Math.min(2,zoom+.2);render()')+btn('Отменить','undo()','',r.ok||!t.undo.length)+btn(t.solo?'К обучению':'Самостоятельно','task().solo=!task().solo;save();render()','flat')+(cursor?'<span aria-live="polite">'+pair(cursor)+'</span>':''))+(a||t.mode=='tour'?'':btn('Вспомнить разговор','page=task().i;go("recall")','flat'))+'<details><summary>Черновик и управление</summary>Стрелки и Enter работают в фокусе сетки. Выбор точки доступен по кнопке с буквой. Кольцо — редактируемая точка, сплошной круг — готовая.<p>'+keys(n).map(k=>k+pair(n[k])).join(' · ')+'</p>Связи — '+[...p.fixed,...t.d.e].filter(e=>e.split('-').every(k=>n[k])).map(esc).join(', ')+'</details></section><aside class="box panel">'+panel(t,p,r)+'</aside></div>'}
function analogs(i){return row(similar[i].filter(j=>S.neg||j<=3||j==11).map(j=>btn('Аналог '+(j==11?'3+':j),'training('+j+',"analog")')).join(''))}
function atlas(end){if(end)page=S.loc;let opened=ids.filter(i=>S.done[i]),i=page,m=models[i],locked=S.stack.some(t=>t.mode!='analog'&&t.i==i),active=task()
return tag('Полевой атлас')+row(ids.map(link).join(''))+(!S.done[i]||locked?box('<h2>'+names[i]+'</h2>'+(locked?'Черновик сохранён. Полный чертёж скрыт на время задания.':'Страница ждёт своего чертежа.')+(active?btn('К чертежу','resume()'):nav('На карту','map'))):'<div class="row mobile">'+btn('Чертёж','tab=0;render()')+btn('Мост','tab=1;render()')+'</div><div class="book"><section class="sheet '+(tab?'hide':'')+'"><h3>'+names[i]+'</h3>'+scene(i,'plan')+row(btn('Сетка','mesh=!mesh;render()')+btn('Буквы','labels=!labels;render()')+btn('Координаты','pairs=!pairs;render()'))+(pairs?keys(m.n).map(k=>k+pair(m.n[k])).join(' · '):'')+'</section><section class="sheet '+(!tab?'hide':'')+'">'+tag((own(i)?'🐾 ':'')+status(i))+scene(i,overlay?'trace':'hug')+btn(overlay?'Посмотреть мост':'Наложить кальку','overlay=!overlay;render()')+'<h3>'+m.name+'</h3>'+m.card+'<p><small>Это упрощённая учебная модель. Верные координаты помогают точно изобразить мост, но не доказывают прочность настоящего сооружения.</small></p></section></div>'+(!active?row(btn('Сцена объятий','go("memory")')+btn('Повторить чертёж','training('+i+',"repeat")')+(S.finalSeen?btn('Прогуляться','go("walk")'):''))+analogs(i):''))+row((end?main(i==7?'На ярмарку':'Продолжить путь','after()'):nav('Карта','map'))+btn('Тур по атласу','tour()','',!opened.length||!!active)+(!opened.length?'Сначала открой хотя бы одну страницу атласа':''))}
function tour(){let list=ids.filter(i=>S.done[i]).slice(0,5);training(list.shift(),'tour',list)}
let motion=0
function lift(){if(motion)return;let g=$('.harbour svg');g.querySelector('.boat')?.remove();S.open=!S.open;save();g.querySelectorAll('.leaf').forEach((el,j)=>el.style.transform='rotate('+(S.open?(j?53:-53):0)+'deg)');$('#controls').innerHTML=btn('Пропустить','stopLift()');motion=setTimeout(stopLift,S.settings.less?1:1450)}
function stopLift(){clearTimeout(motion);motion=0;if(view=='lift'){if(!S.open)go('hug');else render()}}
function story(){
 if(view!='lift')return theatre()
 return '<section class="bookscene"><header class="location"><h2>'+names[page]+'</h2>'+tag('Пропустим лодку')+'</header><div class="theatre crossing harbour" style="background-image:url('+scenery[page]+')">'+scene(page,'lift')+'</div><div class="choices" id="controls">'+main(S.open?'Опустить мост':'Поднять мост','lift()')+'</div></section>'
}
function finale(){if(view=='pan')return '<h2>Семь переправ через долину</h2><div class="pan">'+ids.slice(0,7).map(i=>'<div>'+scene(i,'art')+'<b>'+models[i].name+'</b><br><small>'+(own(i)?'🐾':'Друзья')+'</small></div>').join('')+'</div>'+row(main('На ярмарку',"go('fair')"))
const last=view=='portrait'
const alt='У реки за чаем собрались Лисёнок, Волчонок, Мишка, Пандочка, Чёрный Кот, Снежный Барс, Песец и Кролик.'
const actions=last
 ?main('Прогуляться по долине',"go('walkmap')")+nav('Атлас','atlas')+nav('Отчёт','report')+nav('Меню','home')
 :main('Последняя страница',"S.finalSeen=true;go('portrait')")
return '<section class="ending '+(last?'album':'fair-night')+'"><header><h2>'+(last?'Берега соединены. Атлас завершён':'Ярмарка у реки')+'</h2></header>'+
 '<button class="picture" type="button" aria-label="Рассмотреть иллюстрацию без кнопок" aria-pressed="false" onclick="showPicture()"><img src="'+files.picnic+'" width="1672" height="941" alt="'+alt+'"></button>'+
 '<div class="end-actions">'+actions+'</div></section>'
}
function showPicture(){
 const end=$('.ending'),button=$('.picture')
 if(!end||!button)return
 const full=end.classList.toggle('clear')
 button.setAttribute('aria-pressed',String(full))
 button.setAttribute('aria-label',full?'Вернуть кнопки':'Рассмотреть иллюстрацию без кнопок')
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('.ending.clear'))showPicture()})
function report(){
let ownIds=ids.filter(i=>i<8&&own(i)),skills={},s=['Координаты двух берегов · отчёт для репетитора',S.route=='short'?'Выбран короткий маршрут':'Выбран полный маршрут',full()?'Полный маршрут завершён':complete()?'Короткий маршрут завершён':'В процессе','Построено или восстановлено — '+ownIds.filter(i=>i!=5).length+' · обмерено — '+Number(own(5)),'']
for(let i of ids){s.push((i==8?'Дополнительно · ':'')+names[i]+' — '+status(i))
if(S.done[i]=='short'||S.done[i]=='friend')s.push('Не выполнено в основной работе — '+({1:'A, C, A–C',2:'P4',3:'исправление фермы и связи',4:'E, F, G, CE, EG, GF, FD, GM. Даны также A, M, B, C, D, AM, MB. Свои H, I, CH, DI и учебная J',5:'K, C3, C2–C3, C3–R, C1–D3, C3–D5',6:'ревизия вантового проекта'}[i]))}
s.push('','История заданий')
for(let [j,r] of S.history.entries()){
let p=spec(r),practice=['tour','repeat','analog'].includes(r.mode)
s.push('','№ '+(j+1)+' · '+({full:'Полный',short:'Короткий',extra:'Дополнение',analog:'Аналог '+r.i,tour:'Тур',repeat:'Повтор'}[r.mode])+' '+(r.mode=='analog'?'':names[r.i])+' · '+p.title,'Фаза '+(r.j+1)+' · '+(r.ok?'завершена':'начата')+' · '+Math.round(r.ms/1000)+' с · подсказок '+r.help.length+' · проверок '+r.tries.length)
r.tries.forEach((v,k)=>{let {n,e,q}=v.answer;s.push((k?'Попытка '+(k+1):'Первая попытка')+' · '+(v.help?'с помощью':'самостоятельно')+' · '+[...keys(n).map(h=>h+pair(n[h])),...e,...q.map((a,j)=>p.questions[j].label+' → '+a)].join(', ')+(v.errors.length?' · '+v.errors.join(', '):' · верно'))
if(!practice&&r.i!=8)for(let [id,ok] of Object.entries(v.skills))skills[id]=Math.max(skills[id]||0,ok?(v.help||id=='10'&&v.cycleHelp)?2:3:1)})}
let labels=['','Оси и единица','Порядок пары','Постановка','Чтение','Знаки','Четверти','На осях','Соединения','Причины ошибок','Обратный цикл'];labels['9.1']='Перестановка';labels['9.2']='Знак';labels['9.3']='Сдвиг'
s.splice(4,0,'','Навыки основного маршрута · лучший результат в задании',...keys(labels).filter(k=>+k).map(k=>'S'+k+' '+labels[k]+' — '+['не проверялся','выполнялся, но не подтверждён','подтверждён с помощью','подтверждён самостоятельно'][skills[k]||0]))
return s.join('\n')}
async function copyReport(){try{await navigator.clipboard.writeText(report());$('#copied').textContent='Отчёт скопирован'}catch{let r=document.createRange();r.selectNodeContents($('pre'));getSelection().removeAllRanges();getSelection().addRange(r);$('#copied').textContent='Текст выделен. Нажмите Ctrl+C.'}}
function download(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='fox-bridge.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
async function restore(f){if(!f)return;let old=S;try{let data=valid(JSON.parse(await f.text()));if(confirm('Заменить текущий прогресс записью из файла?')){S=data;resume()}}catch{S=old;save();go('settings');warn('Файл повреждён или имеет другую версию. Прежняя игра сохранена.')}}
function settings(){return box('<h2>Настройки</h2>'+row([['less','Меньше движения'],['contrast','Высокий контраст'],['solo','Самостоятельно по умолчанию']].map(([k,l])=>btn(l+(S.settings[k]?' ✓':''),'S.settings.'+k+'=!S.settings.'+k+';save();render()',S.settings[k]?'sel':'')).join(''))+'<h3>Сохранение на устройстве</h3>'+row(btn('Экспорт JSON','download()')+'<input style="width:auto" type="file" aria-label="Импорт JSON" accept=".json" onchange="restore(this.files[0])">')+row(S.route?main('Продолжить','resume()'):nav('В меню','home')))}
function render(){
unmountScene();if(['intro','meet','hug','lift','friend'].includes(view))page=S.loc||1
let scroll=$('.scroll'),x=scroll?.scrollLeft||0,y=scroll?.scrollTop||0
document.body.className=(talking()||view==='walk'||['lift','fair','portrait'].includes(view)?'cinema ':'')+(S.settings.less||skip?'still ':'')+(S.settings.contrast?'contrast':'')
root.innerHTML=heading()+({home,intro,map:()=>mapView(false),walkmap:()=>mapView(true),edit:editor,atlas:()=>atlas(false),atlasEnd:()=>atlas(true),settings,report:()=>box('<h2>Отчёт для репетитора</h2>'+row(btn('Копировать','copyReport()')+btn('Печать','print()')+'<span id="copied"></span>')+'<pre>'+esc(report())+'</pre>'),pan:finale,fair:finale,portrait:finale}[view]||story)()
mountScene();if($('.scroll'))$('.scroll').scrollTo(x,y)
if(view=='edit'&&task().fold)$('#grid').style.pointerEvents='none'
}
document.addEventListener('error',e=>{if(['IMG','image'].includes(e.target.tagName))$('#warning').innerHTML='Не загрузилась иллюстрация. Черновик доступен. <button onclick="render()">Повторить</button>'},true)
render()
