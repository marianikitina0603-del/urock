'use strict';
const E=Engine,{BANK,Q,DAYS,V,TOPICS,ROUTE,statusLabel}=E, $=s=>document.querySelector(s), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), key='urock-karelia-local-v1';
const mathText=t=>window.KareliaMath?window.KareliaMath.format(t):esc(t);
const asset=p=>window.INLINE_ASSETS?.[p]||p;
function embedMarkup(html){if(!window.INLINE_ASSETS)return html;return html.replace(/(src=")(assets\/[^"]+|math-bank\/diagrams\/[^"]+)(")/g,(_m,a,p,b)=>a+asset(p)+b)}
const artAdvice=['Снег имеет цветные тени.','Сначала целое, потом детали.','Оставляй белую бумагу для бликов.','Передавай фактуру камня оттенками.','Оставляй воздух между силуэтами.','Не перегружай тихую сцену.','Сначала наблюдай, потом рисуй.'];
const photoNames=['Ветвистый олень · Cervus ramosus','Деревянный олень · Cervus ligneus','Теневой олень · Cervus umbratilis','Пеньковый олень · Cervus truncinus','Песцовый олень · Cervus vulpinus','Настоящий северный олень · Rangifer tarandus'];
const bg=['bg-cabin.webp','scenery-a-0.webp','scenery-a-1.webp','scenery-a-2.webp','scenery-a-3.webp','scenery-b-0.webp','bg-north-forest.webp','scenery-b-2.webp','bg-cabin.webp'];
const roles={'Мишка':'bear','Барс':'snow-leopard','Песец':'arctic-fox','Тигрица':'tigress','Пандочка':'panda'};
let s=E.fresh(), feedback='', hintsVisible=false, snowMs=0,last=performance.now(), modalKind='', previous=null, currentSnow=-1, walk=false, visit=null, saveError=false;
try{let stored=localStorage.getItem(key);if(stored){let v=JSON.parse(stored);if(E.validate(v))s=v;else saveError=true}}catch{saveError=true}
E.enter(s);const modal=$('#modal');
// Decorative weather is independent of the mathematical snow timer.
const OUTDOOR_BACKGROUNDS=new Set(['scenery-a-0.webp','scenery-a-1.webp','scenery-a-2.webp','scenery-a-3.webp','scenery-b-0.webp','bg-north-forest.webp','scenery-b-1.webp','scenery-b-2.webp','scenery-b-3.webp']);
let weatherBackground='bg-cabin.webp';
function snowFlakes(count,front,seed){
 // Reproducible distribution. Negative delays fill the entire scene on
 // arrival instead of waiting for the first snowflakes to reach the ground.
 let state=seed>>>0;
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const px=n=>n.toFixed(2)+'px';
 const sec=n=>n.toFixed(2)+'s';
 return Array.from({length:count},(_,i)=>{
  const size=front?3.5+rand()*3.6:1.8+rand()*2.2;
  const duration=front?7.5+rand()*7:13+rand()*12;
  const left=(i+rand())/count*100,delay=-rand()*duration;
  const wind=(rand()-.35)*(front?82:55),sway=8+rand()*15;
  const alpha=front ? .48+rand()*.29 : .38+rand()*.34;
  return '<i class="snowflake'+(i%3===0?' snowflake-extra':'')+'" style="--flake-x:'+left.toFixed(2)+'%;--flake-size:'+px(size)+';--flake-opacity:'+alpha.toFixed(2)+';--flake-duration:'+sec(duration)+';--flake-delay:'+sec(delay)+';--flake-a:'+px(wind*.25+sway)+';--flake-b:'+px(wind*.5-sway*.6)+';--flake-c:'+px(wind*.75+sway*.5)+';--flake-d:'+px(wind)+'"></i>';
 }).join('');
}
function initSnowfall(){
 const back=$('#snowfall-back'),front=$('#snowfall-front');
 if(!back||!front||back.dataset.ready==='1')return;
 back.innerHTML=snowFlakes(64,false,24120);
 front.innerHTML=snowFlakes(22,true,71206);
 back.dataset.ready=front.dataset.ready='1';
 if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(syncWeather);observer.observe($('#stage'))}
}
function syncWeather(){
 const stage=$('#stage');if(!stage)return;
 const osReduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const snowing=OUTDOOR_BACKGROUNDS.has(weatherBackground)&&s.settings.animation&&!osReduced;
 const paused=s.paused||document.hidden||modal.open;
 stage.classList.toggle('snowing',snowing);
 stage.classList.toggle('snow-paused',paused);
 stage.dataset.weather=snowing?(paused?'paused':'snow'):'clear';
 // In long mobile cards particles travel the whole stage without intercepting
 // the scroll. The CSS fallback covers the viewport when measurement is absent.
 if(stage.style?.setProperty&&stage.clientHeight)stage.style.setProperty('--snowfall-travel',Math.max(stage.clientHeight,window.innerHeight||0)+35+'px');
}
function setWeather(background){weatherBackground=background;initSnowfall();syncWeather()}
if(typeof matchMedia==='function'){
 const mq=matchMedia('(prefers-reduced-motion: reduce)');
 mq.addEventListener?.('change',()=>{syncWeather();if(mq.matches)window.KareliaWalk?.stop()});
}
function msg(t){let n=$('#notice');n.textContent=t;n.classList.add('show');clearTimeout(msg.t);msg.t=setTimeout(()=>n.classList.remove('show'),7000)}
function save(){try{localStorage.setItem(key,JSON.stringify(s));saveError=false}catch{if(!saveError)msg('Хранилище недоступно. Экспортируйте JSON в настройках.');saveError=true}}
function dl(name,content,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function backup(){dl('mishka-karelia-progress.json',JSON.stringify({...s,exportedAt:new Date().toISOString()},null,2),'application/json')}
function cur(){return visit?{type:'scene',id:visit.id,day:visit.day}:s.review?{type:'q',id:s.review.id,day:Q[s.review.id].day}:ROUTE[s.cursor]}
function tFor(id){if(s.review?.kind==='repeat'){const a=s.sessions[s.review.session];return a.tasks[id]??(a.tasks[id]=E.freshTask())}return s.tasks[id]}
function isQuiet(r){return r.type==='scene'&&['D06-A','D07-END'].includes(r.id)}
function isActive(){return cur().type==='q'&&!s.paused&&!document.hidden&&(!modal.open||['hint','zoom'].includes(modalKind))&&tFor(cur().id).status!=='solved'}
function tick(){let now=performance.now(),delta=Math.max(0,Math.min(1500,now-last));last=now;if(isActive()){let t=tFor(cur().id);t.activeMs+=Math.round(delta);if(s.settings.snow){snowMs+=delta;let n=E.snowStage(snowMs);if(n!==currentSnow){currentSnow=n;renderHeroes();if(n>=6){E.uniq(s.photos,'snowdrifts');if(cur().day===3&&!s.messages.includes('SNOW-CHAT')){E.uniq(s.messages,'SNOW-CHAT');msg('В телефоне новое сообщение от Песца.')}save()}if(n>=7){E.uniq(s.photos,'monument');save()}}}}}
setInterval(tick,250);setInterval(()=>{tick();save()},3000);document.addEventListener('visibilitychange',()=>{last=performance.now();save();syncWeather()});window.addEventListener('pagehide',save);
function resetSnow(){tick();snowMs=0;currentSnow=-1;feedback='';hintsVisible=false;last=performance.now();walk=true}
function go(){tick();if(s.review){if(s.review.kind==='repeat'){let a=s.sessions[s.review.session],i=a.ids.indexOf(s.review.id);if(i+1<a.ids.length){s.review.id=a.ids[i+1];let t=tFor(s.review.id);if(t.status==='closed')t.status='work'}else{s.review=null;msg('Тренировка завершена.')}}else s.review=null;}else {const was=ROUTE[s.cursor].id;E.advance(s);if(was==='P00')setTimeout(()=>panels.map(),100)}resetSnow();save();render()}
function sceneNext(){if(visit){if(visit.line+1<SCENES[visit.id].lines.length){visit.line++;render()}else{visit=null;render()}return}let r=cur();if(s.line+1<SCENES[r.id].lines.length){s.line++;save();render()}else go()}
function review(id,kind='original',session=null){tick();close();s.review={id,kind,...(session===null?{}:{session})};let t=tFor(id);if(t.status==='closed')t.status='work';resetSnow();save();render()}
// The same approved wooden plaque is planted by the bear on the task card
// and hangs without its post at home, as required by the art specification.
function monumentMarkup(home=false){
 return '<figure class="monument-sign'+(home?' wall-sign':' planted-sign')+'" role="img" aria-label="Памятник терпеливому медведю"><img src="assets/props-blank-sign.webp" alt=""><figcaption>Памятник<br>терпеливому<br>медведю</figcaption></figure>';
}
// Feet and snow bases are registered against the actual opaque artwork,
// not against the bottom of its transparent WebP canvas. Lanes were
// measured on the original ten painted backgrounds.
const GROUND_PROFILES=Object.freeze({
 'scenery-a-0.webp':[836,471,0,.025,.59,.956],
 'scenery-a-1.webp':[836,471,.5,.035,.965,.925],
 'scenery-a-2.webp':[836,470,0,.015,.47,.964],
 'scenery-a-3.webp':[836,470,0,.015,.43,.960],
 'scenery-b-0.webp':[836,471,.5,.12,.87,.94],
 'bg-north-forest.webp':[1672,473,.5,.06,.88,.94],
 'scenery-b-1.webp':[836,471,.5,.08,.91,.94],
 'scenery-b-2.webp':[836,470,.5,.10,.9,.962],
 'scenery-b-3.webp':[836,470,.5,.10,.9,.962],
 'bg-cabin.webp':[1672,468,.5,.04,.89,.93]
});
 // [canvas width, canvas height, opaque left, top, right, contact x, contact y]
const CONTACT_ART=Object.freeze({
 'bear-logarithms-walk.webp':[418,398,82,11,340,209,381],
 'bear-think.webp':[512,512,103,27,409,267,477],
 'bear-idle.webp':[512,512,99,27,412,268,477],
 'snow-leopard-idle.webp':[512,512,53,15,458,310,478],
 'snow-leopard-read.webp':[512,512,40,31,471,310,477],
 'snow-leopard-think.webp':[512,512,57,20,455,310,478],
 'arctic-fox-idle.webp':[512,512,70,16,443,310,479],
 'arctic-fox-think.webp':[512,512,79,20,433,310,477],
 'arctic-fox-happy.webp':[512,512,58,63,455,254,476],
 'tigress-idle.webp':[512,512,71,34,440,315,480],
 'tigress-work.webp':[512,512,18,33,493,310,477],
 'panda-read.webp':[512,512,63,18,449,300,477],
 'panda-idle.webp':[512,512,83,16,428,315,480],
 'snow-0.webp':[512,512,99,48,441,278,489],
 'snow-1.webp':[512,512,66,49,409,247,489],
 'snow-2.webp':[512,512,34,28,481,259,469],
 'snow-3.webp':[512,512,15,27,477,254,471],
 'snow-5.webp':[512,512,0,212,493,253,429]
});
function groundLane(name,W,H){
 const [iw,ih,defaultAlign,lo,hi,gy]=GROUND_PROFILES[name]||GROUND_PROFILES['bg-cabin.webp'];
 const scale=Math.max(W/iw,H/ih),sw=iw*scale,sh=ih*scale,ratio=W/sw;
 // A portrait crop must still reveal the landmark alongside its safe shore.
 const align=defaultAlign===0&&W<H&&ratio<.65?Math.max(0,Math.min(.5,(hi+Math.min(.035,ratio*.12)-ratio)/(1-ratio))):defaultAlign;
 const ox=(W-sw)*align;
 const left=Math.max(W*.025,ox+lo*sw),right=Math.min(W*.975,ox+hi*sw);
 return {left,right,base:H-(1-gy)*sh,align};
}
let heroBackground='bg-cabin.webp', heroCastKey='', heroSceneKey='', heroMovementKey='';
const PARTY=['bear','snow-leopard','arctic-fox','tigress'];
function actorCast(r,line){
 if(r.id==='P00')return line<7?['bear','panda']:[...PARTY,'panda'];
 if(r.id==='D05-B'&&line<2)return ['bear','snow-leopard','tigress'];
 if(r.id==='D06-INTRO'&&line>=1)return ['bear'];
 if(r.id==='D06-A'&&line<4)return ['bear','snow-leopard'];
 return [...PARTY,...((r.day===0||r.day===8||r.type==='home')?['panda']:[])];
}
function movementActors(r,line,entered){
 if(r.type==='scene'){
  if(r.id==='P00'&&line===7)return PARTY.slice(1);
  if(r.id==='D05-B'&&line===2)return ['arctic-fox'];
  if(r.id==='D06-INTRO'&&line===1)return ['bear'];
  if(r.id==='D06-A'&&line===4)return ['arctic-fox','tigress'];
  if(r.id==='D07-INTRO'&&line===4)return PARTY;
  if(r.id==='D07-END'&&line===2)return PARTY;
  if(r.id==='D01-INTRO'&&line===0)return PARTY;
  if(entered&&line===0&&/^D0[2-5]-INTRO$/.test(r.id))return PARTY;
 }
 if(entered&&r.type==='q')return PARTY;
 return [];
}
// One independent decorative snowman per question. Question identity, not
// the snow timer or a rerender, determines where he appears.
const SNOWMAN_PLACES=Object.freeze(['foreground','card-right','ground-left','card-left','ground-right']);
function snowmanPlacement(q){return SNOWMAN_PLACES[((q.number-1)+2*(q.day-1))%SNOWMAN_PLACES.length]||SNOWMAN_PLACES[0]}
function snowmanMarkup(place,card=false){
 return '<span class="snowman-prop '+(card?'snowman-on-card':'snowman-on-ground')+'" data-snowman-placement="'+place+'" aria-hidden="true"><img class="snowman-art" src="assets/snow-4.webp" alt="" draggable="false"></span>';
}
function groundLayout({background,W,H,gx,gy,gw,gh,dialogue,task,names,paths,compact,home}){
 const lane=groundLane(background,W,H), left=Math.max(lane.left,gx+gw*.025),right=Math.min(lane.right,gx+gw*.975);
 const width=Math.max(1,right-left), party=home?[...PARTY,'panda']:PARTY;
 const grouped=!dialogue&&task&&!compact;
 const slots=dialogue?party:task?['bear','snow-leopard','tigress','arctic-fox']:names, count=slots.length;
 const items=names.map((name,i)=>{
  const artwork=CONTACT_ART[paths[i]]||CONTACT_ART[name+'-idle.webp'];
  const [aw,ah,al,at,ar,ax,ay]=artwork;
  const walkArt=CONTACT_ART[name==='bear'?'bear-logarithms-walk.webp':name+'-idle.webp'];
  const [ww,wh,wl,wt,wr,wx,wy]=walkArt;
  const index=Math.max(0,slots.indexOf(name));
  const pos=grouped?({bear:.18,'snow-leopard':.44,'arctic-fox':.87,tigress:.70}[name]??.84):(index+.5)/count;
  const depth=grouped?({bear:0,'snow-leopard':0,'arctic-fox':0,tigress:.08}[name]??0):0;
  // Limit sprite by visible extent, including asymmetric tails, so nothing
  // is clipped or placed beyond the painted walking lane.
  const available=grouped?width*(name==='arctic-fox'?.30:.42):width/count*.96;
  const targetH=dialogue?Math.min(H*.385,gh*.42):gh*(grouped?.67:.82);
  const size=({bear:1,'snow-leopard':.94,'arctic-fox':.75,tigress:.95,panda:.76}[name]||1);
  const sc=Math.min(available/(ar-al),targetH*size/(ay-at));
  const wc=Math.min(available/(wr-wl),targetH*size/(wy-wt));
  const extL=Math.max((ax-al)*sc,(wx-wl)*wc),extR=Math.max((ar-ax)*sc,(wr-wx)*wc);
  const x=Math.min(right-extR,Math.max(left+extL,left+width*pos+(extL-extR)*.35));
  const baseline=dialogue&&compact&&H>W?Math.min(lane.base,H-76):lane.base;
  const y=Math.min(H-9,Math.max(gy+8,baseline-H*depth));
  return {name,x,y,left:x-gx-ax*sc,top:y-gy-ay*sc,width:aw*sc,height:ah*sc,
   anchorX:ax*sc,anchorY:ay*sc,walkLeft:ax*sc-wx*wc,walkTop:ay*sc-wy*wc,walkWidth:ww*wc,walkHeight:wh*wc,
   shadowWidth:Math.min((ar-al)*sc*.73,(ar-al)*sc*.95),shadowHeight:Math.max(5,Math.min(18,targetH*.055)),scale:sc};
 });
 return {items,lane,width};
}
// Position by the opaque drawing's contact point, not the transparent canvas.
function snowmanGroundLayout(result,box,W,H,place){
 const {lane}=result,left=Math.max(lane.left,box.x),right=Math.min(lane.right,box.x+box.w);
 const width=Math.max(1,right-left);
 const w=Math.min(118,box.h*.31,width*.225);
 const fraction=({foreground:.53,'ground-left':.26,'ground-right':.88})[place]??.53;
 const x=Math.min(right-w*255/512,Math.max(left+w*154/512,left+width*fraction));
 const y=Math.min(H-6,Math.max(box.y+8,lane.base+Math.min(22,H*.028)));
 return {x,y,w,left:x-box.x-w*257/512,top:y-box.y-w*458/512};
}
let lastGround=null;
function placeHeroes(){
 const h=$('#heroes'),stage=$('#stage');if(!h?.getBoundingClientRect||!stage?.getBoundingClientRect)return;
 const rect=stage.getBoundingClientRect(),box=h.getBoundingClientRect(),r=cur(),dialogue=r.type==='scene'&&!s.paused;
 if(!rect.width||!rect.height||!box.width||!box.height)return;
 // Long conditions use a wider parchment. Keep the fox and wandering prop
 // entirely to its left; on mobile the cast instead occupies the footer.
 const cardRect=r.type==='q'&&!s.paused&&rect.width>980?$('#scene .card.task')?.getBoundingClientRect():null;
 const usableW=cardRect?Math.min(box.width,Math.max(100,cardRect.left-box.left-12)):box.width;
 const actors=Array.from(h.querySelectorAll('.hero')),names=actors.map(a=>a.dataset.character),paths=actors.map(a=>a.dataset.art);
 const result=groundLayout({background:heroBackground,W:rect.width,H:rect.height,gx:box.left-rect.left,gy:box.top-rect.top,gw:usableW,gh:box.height,dialogue,task:r.type==='q',names,paths,compact:rect.width<=980,home:r.day===0||r.day===8||r.type==='home'});
 lastGround=result;
 $('#backdrop').style.backgroundPosition=(result.lane.align*100).toFixed(2)+'% bottom';
 const px=v=>v.toFixed(2)+'px';
 result.items.forEach((g,i)=>{
  const a=actors[i];a.classList.add('grounded');
  for(const [k,v] of Object.entries({left:g.left,top:g.top,width:g.width,height:g.height,'anchor-x':g.anchorX,'anchor-y':g.anchorY,'walk-left':g.walkLeft,'walk-top':g.walkTop,'walk-width':g.walkWidth,'walk-height':g.walkHeight,'shadow-w':g.shadowWidth,'shadow-h':g.shadowHeight}))a.style.setProperty('--ground-'+k,px(v));
 });
 // The ground positions remain in front of the cast and within safe lanes.
 const snowman=h.querySelector('.snowman-on-ground');
 if(snowman){
  const g=snowmanGroundLayout(result,{x:box.left-rect.left,y:box.top-rect.top,w:usableW,h:box.height},rect.width,rect.height,snowman.dataset.snowmanPlacement);
  snowman.style.width=px(g.w);snowman.style.height=px(g.w);snowman.style.left=px(g.left);snowman.style.top=px(g.top);
 }
 const sign=h.querySelector('.planted-sign');
 if(sign){sign.style.bottom='auto';sign.style.top=px(result.lane.base-(box.top-rect.top)-sign.offsetHeight)}
}
function startHeroMovement(names,dialogue){
 const h=$('#heroes'),actors=Array.from(h.querySelectorAll('.hero')).filter(a=>names.includes(a.dataset.character));
 if(!actors.length||!lastGround||!window.KareliaWalk||!s.settings.animation||s.paused||typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const rect=$('#stage').getBoundingClientRect();
 const quiet=isQuiet(cur()),distance=Math.min(lastGround.width*.42,Math.max(45,rect.height*(dialogue?.27:.16)));
 const starting=lastGround.items.filter(g=>names.includes(g.name));
 // Enter from the left on the same dry ground. On an interior/forest
 // portrait crop a shorter approach keeps the paws inside the visible lane.
 const safeFromLeft=lastGround.lane.left<rect.width*.085;
 const allowed=safeFromLeft?distance:Math.max(14,Math.min(distance,...starting.map(g=>g.x-lastGround.lane.left)));
 window.KareliaWalk.start({hero:actors[0],actors,src:asset('assets/bear-logarithms-walk.webp'),sources:Object.fromEntries(names.filter(c=>c!=='bear').map(c=>[c,asset('assets/'+c+'-walk-atlas.webp')])),direction:1,distance:allowed,duration:quiet?2300:dialogue?1750:1200,onFrame:dialogue?placeSpeech:()=>{},active:()=>!s.paused&&!document.hidden&&!modal.open&&s.settings.animation});
}
function renderHeroes(){
 const r=cur(),quiet=isQuiet(r), home=r.day===0||r.day===8||r.type==='home', dialogue=r.type==='scene'&&!s.paused;
 const n=s.settings.snow&&r.type==='q'&&!quiet?E.snowStage(snowMs):0;
 if(r.type==='q')currentSnow=n;
 const line=visit?.line??s.line,list=actorCast(r,line);
 const h=$('#heroes');h.classList.toggle('task-cast',r.type==='q');h.dataset.snowStage=String(n);
 const sceneKey=r.id+':'+(visit?'visit':'route'),entered=walk||sceneKey!==heroSceneKey;
 const moveKey=sceneKey+':'+line,movers=(moveKey!==heroMovementKey||entered)?movementActors(r,line,entered):[];
 const castKey=[sceneKey,heroBackground,dialogue,s.paused,n,...list].join('|');
 heroSceneKey=sceneKey;heroMovementKey=moveKey;walk=false;
 if(castKey===heroCastKey){if(!s.settings.animation)window.KareliaWalk?.stop();placeHeroes();if(movers.length)startHeroMovement(movers,dialogue);return}
 heroCastKey=castKey;
 window.KareliaWalk?.stop();
 let html='';
 for(let i=0;i<list.length;i++){
  const c=list[i];let pose='idle';
  if(r.type==='q'){if(c==='bear')pose='think';if(c==='snow-leopard')pose=n>=4?'think':'read';if(c==='arctic-fox')pose=n>=6?'happy':'think';if(c==='tigress')pose='work'}
  if(c==='panda')pose='read';
  let path=c+'-'+pose+'.webp';
  if(c==='bear'&&dialogue)path='bear-logarithms-walk.webp';
  if(r.type==='q'&&s.settings.snow&&c==='bear')path='snow-'+Math.min(n,3)+'.webp';
  if(r.type==='q'&&n>=5&&c==='snow-leopard')path='snow-5.webp';
  const drift=r.type==='q'&&((c==='bear'&&n>=3)||(c==='snow-leopard'&&n>=5));
  const roleName=Object.keys(roles).find(k=>roles[k]===c);
  const position=list.length===2?[31,70][i]:((i+.5)/list.length*100);
  html+='<div class="hero '+c+(drift?' snowdrift':'')+'" data-character="'+c+'" data-art="'+path+'" style="--cx:'+position+'%;--count:'+list.length+'"><img class="hero-art" src="assets/'+path+'" alt="'+(drift?'Сугроб — '+roleName:roleName)+'">'+(c==='bear'?'<canvas id="bear-gait" width="418" height="398" aria-hidden="true"></canvas>':'<canvas class="companion-gait" width="512" height="512" aria-hidden="true"></canvas>')+'</div>';
 }
 if(r.type==='q'&&!quiet){for(let i=0;i<4;i++)for(let j=0;j<5;j++)html+='<i class="foot" style="left:'+(5+i*19+j*2.7)+'%;bottom:'+(i*5+j%2*2)+'%;background:'+['#7c715879','#55728880','#a4bed278','#8e6e5d77'][i]+'"></i>';if(n>=7)html+=monumentMarkup();const place=snowmanPlacement(Q[r.id]);if(!s.paused&&!place.startsWith('card-'))html+=snowmanMarkup(place)}
 if(r.id==='E00')html+=monumentMarkup(true);
 h.innerHTML=embedMarkup(html);
 placeHeroes();
 if(movers.length&&!s.paused){startHeroMovement(movers,dialogue)}
}
// Presentation-only index of the approved remote exchanges. The exact
// scenario lines, route cursor, rewards and save schema remain unchanged.
const PHONE_LINES=Object.freeze({
 'D01-B':[0,1,2,3],'D02-B':[6],'D03-B':[3,4,5],
 'D04-A':[0,1,2,3,4,5],'D04-B':[4],'D05-END':[3],
 'D06-A':[7,8],'D07-B':[1,2],'D07-END':[6]
});
const PHONE_PHOTOS=Object.freeze({'D01-B:2':0,'D02-B:6':1,'D03-B:3':2,'D04-B:4':3});
function isPhoneLine(id,i){return PHONE_LINES[id]?.includes(i)||false}
function phoneEntries(id,upto){
 const sc=SCENES[id];if(!sc||!PHONE_LINES[id])return [];
 const entries=[];
 for(const i of PHONE_LINES[id]){
  if(i>upto)break;
  const l=sc.lines[i],name=l.speaker?.split(' (')[0]||'Песец',key=id+':'+i,photo=PHONE_PHOTOS[key];
  const photoOnly=photo!==undefined&&(id==='D02-B'||id==='D04-B');
  if(photoOnly)entries.push({key:key+':photo',name:'Песец',text:'',photo,out:true});
  entries.push({key,name,text:l.text,photo:photoOnly?undefined:photo,out:name!=='Пандочка'});
 }
 return entries;
}
function snowThread(){
 return {id:'SNOW-CHAT',day:3,title:'Сообщение Песца',messages:[
  {key:'SNOW-CHAT:0',name:'Песец',text:'День третий. Экспедиция обнаружила двух представителей местной снежной фауны. Предположительно медведь и снежный барс.',out:true},
  {key:'SNOW-CHAT:1',name:'Пандочка',text:'«Песец, откопай мне Медведя, пожалуйста».',out:false},
  {key:'SNOW-CHAT:2',name:'Песец',text:'«Какого именно сугроба?»',out:true},
  {key:'SNOW-CHAT:3',name:'Пандочка',text:'«У которого зелёный рюкзак».',out:false},
  {key:'SNOW-CHAT:4',name:'Песец',text:'«Рюкзака уже не видно».',out:true}
 ]};
}
function phoneHistory(bound=null){
 const groups=[],actual=ROUTE[s.cursor];
 // In replay, respect the replay cursor, not the later saved completion.
 // In the archive, show only reached story messages, even after reload.
 for(const r of ROUTE){
  if(r.type!=='scene'||!PHONE_LINES[r.id])continue;
  const current=bound?r.id===bound.id:r.id===actual.id&&actual.type==='scene';
  const limit=current?(bound?bound.line:s.line):s.completed.includes(r.id)?Infinity:-1;
  const messages=phoneEntries(r.id,limit);
  if(messages.length)groups.push({id:r.id,day:r.day,title:SCENES[r.id].title||DAYS[r.day-1],messages});
  if(bound&&current)break;
 }
 // This bonus exchange is unlocked by the existing snow mechanic. It is
 // shown without inventing timestamps or adding new unlock conditions.
 if(!bound&&s.messages.includes('SNOW-CHAT')){
  const snow=snowThread(),third=groups.findIndex(g=>g.id==='D03-B');
  const before=third>=0&&(!s.completed.includes('D03-B')||s.messages.indexOf('SNOW-CHAT')<s.messages.indexOf('D03-B'));
  const later=groups.findIndex(g=>g.day>3);
  const pos=third>=0?(before?third:third+1):later>=0?later:groups.length;
  groups.splice(pos,0,snow);
 }
 return groups;
}
function phoneMessage(m,latest){
 const photo=m.photo===undefined?'':'<img class="chat-photo" src="assets/photo-'+m.photo+'.webp" alt="Фото Песца: '+esc(photoNames[m.photo].split(' · ')[0])+'" width="480" height="320">';
 const text=m.text?'<div class="chat-text">'+esc(m.text)+'</div>':'';
 return '<article class="chat-message '+(m.out?'outgoing':'incoming')+(latest?' chat-latest':'')+'" data-msg="'+esc(m.key)+'"'+(latest?' aria-live="polite"':'')+'><span class="chat-author">'+esc(m.name)+'</span>'+text+photo+'</article>';
}
function phoneMarkup(groups,story=null){
 const newest=groups.at(-1)?.messages.at(-1)?.key;
 const log=groups.map(g=>'<section class="chat-group" aria-label="День '+g.day+'"><div class="chat-day">День '+g.day+' · '+esc(g.title)+'</div>'+g.messages.map(m=>phoneMessage(m,story&&m.key===newest)).join('')+'</section>').join('');
 const header='<div class="phone-top"><div class="phone-speaker" aria-hidden="true"></div><div class="phone-contact"><div class="phone-avatar"><img src="assets/panda-happy.webp" alt=""></div><div><strong>Пандочка</strong><small>Связь с домом</small></div></div></div>';
 const body='<div id="'+(story?'story-chat-log':'archive-chat-log')+'" class="chat-log" role="log" aria-label="Переписка" tabindex="0">'+(log||'<p class="chat-empty">Здесь появятся сообщения из путешествия.</p>')+'</div>';
 const footer=story?'<div class="phone-footer"><button id="scene-next" class="primary">'+esc(story.label)+'</button></div>':'';
 return '<section class="phone-device'+(story?' phone-story':' phone-archive')+'" aria-label="Телефон Мишки">'+header+body+footer+'<div class="phone-home-indicator" aria-hidden="true"></div></section>';
}
function phoneSceneMarkup(r,sc,i){
 const next=i+1<sc.lines.length,isNextPhone=next&&isPhoneLine(r.id,i+1);
 const label=isNextPhone?'Следующее сообщение':next?'Убрать телефон':'Продолжить путь';
 return '<div id="story-phone" class="phone-scene">'+phoneMarkup(phoneHistory({id:r.id,line:i}),{label})+'</div>';
}
function placePhone(){
 const phone=$('#story-phone'),header=$('#top'),stage=$('#stage');
 if(phone&&phone.style&&header?.getBoundingClientRect&&stage?.getBoundingClientRect){
  const y=header.getBoundingClientRect().bottom-stage.getBoundingClientRect().top+8;
  phone.style.setProperty('--phone-top',Math.max(12,y)+'px');
 }
}
function scrollPhone(archive=false){
 const log=$(archive?'#archive-chat-log':'#story-chat-log');if(!log||typeof log.scrollHeight!=='number')return;
 log.scrollTop=log.scrollHeight;
 if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{if(log.isConnected)log.scrollTop=log.scrollHeight});
}

function dialogueMarkup(r,sc,i,l){
 if(isPhoneLine(r.id,i))return phoneSceneMarkup(r,sc,i);
 const name=l.speaker||'',speaker=roles[name.split(' (')[0]];
 const cls=speaker||'narrator',target=speaker||'';
 const tail=target?'<svg class="talk-tail" viewBox="0 0 42 32" aria-hidden="true"><path d="M1 1 Q10 19 36 29 Q26 16 32 1" stroke-width="2.4" stroke-linejoin="round"/></svg>':'';
 const title=(r.day===0?'Пролог':r.day===8?'Эпилог':'День '+r.day+' · '+DAYS[r.day-1]);
 const label=i===sc.lines.length-1?'Продолжить путь':'Далее';
 return '<div id="speech-bubble" class="talk-speech '+cls+'" data-anchor="'+target+'" aria-label="'+esc(sc.title||title)+'" aria-live="polite" aria-atomic="true"><button id="speech-click" class="talk-bubble" aria-label="'+esc((name?name+'. ':'')+l.text+'. '+label)+'">'+(name?'<span class="talk-speaker">'+esc(name)+'</span>':'')+'<span class="talk-words">'+esc(l.text)+'</span></button>'+tail+'</div><div class="talk-controls"><button id="scene-next" class="primary">'+label+' →</button></div>';
}
function placeSpeech(){
 const bubble=$('#speech-bubble'),stage=$('#stage');
 if(!bubble||!bubble.getBoundingClientRect||!stage.getBoundingClientRect)return;
 const box=stage.getBoundingClientRect(),header=$('#top').getBoundingClientRect(),target=bubble.dataset.anchor,hero=target?$('#heroes').querySelector('[data-character="'+target+'"]'):null;
 const rect=hero?.getBoundingClientRect(),w=bubble.offsetWidth||360,h=bubble.offsetHeight||100;
 const anchor=rect?rect.left-box.left+rect.width/2:box.width/2;
 const left=Math.max(12,Math.min(box.width-w-12,anchor-w/2));
 const safeTop=Math.max(12,header.bottom-box.top+32);
 const desired=rect?rect.top-box.top-h-35:Math.max(safeTop,box.height*.22);
 const bottomLimit=Math.max(safeTop,box.height-80-h);
 const top=Math.max(safeTop,Math.min(desired,bottomLimit));
 bubble.style.left=left+'px';bubble.style.top=top+'px';
 const pin=Math.max(15,Math.min(w-15,anchor-left));bubble.style.setProperty('--pin',pin+'px');
 bubble.classList.toggle('flip-tail',pin<w*.48);bubble.dataset.placed='1';
}
window.addEventListener('resize',()=>{placeHeroes();placeSpeech();placePhone();syncWeather()});
if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(()=>{placeHeroes();placeSpeech();placePhone()});observer.observe($('#stage'))}
function card(content,cls=''){return '<section class="card '+cls+'">'+content+'</section>'}
function progress(d,id){return '<div class="progress" aria-label="Ход дня">'+BANK.filter(q=>q.part===1&&q.day===d).map(q=>'<span title="'+q.id+': '+statusLabel[s.tasks[q.id].status]+'" class="'+s.tasks[q.id].status+(id===q.id?' current':'')+'"></span>').join('')+'</div>'}
function condition(q){return '<button class="condition '+(q.statement.length>250?'tall':'')+'" data-zoom="'+q.id+'" aria-label="Увеличить точное условие и чертёж"><img src="'+q.diagrams[0].path+'" alt="'+esc(q.statement)+'"><span class="sub">Увеличить условие и чертёж ↗</span></button>'}
function qCard(q){let t=tFor(q.id), solved=t.status==='solved', count=BANK.filter(x=>x.day===q.day&&x.part===1&&s.tasks[x.id].status==='solved').length, blocked=q.auditStatus==='issue';const place=snowmanPlacement(q),onCard=place.startsWith('card-');let html='<div class="task-heading'+(onCard?' task-heading-snowman '+place:'')+'">'+(onCard?snowmanMarkup(place,true):'')+'<div class="task-heading-copy"><div class="eyebrow">День '+q.day+' · '+DAYS[q.day-1]+' · вариант '+q.variant+' · № '+q.number+'</div>'+progress(q.day,q.id)+'<div class="sub" style="text-align:center">Решено '+count+'/12 · '+TOPICS[q.number-1]+(s.review?' · '+(s.review.kind==='repeat'?'Тренировка':'Возврат к отложенному'):'')+'</div></div></div>'+condition(q);
 if(blocked)html+='<div class="feedback error">Карточка заблокирована для проверки: обнаружено расхождение авторского ключа и условия. Условие не изменено. Можно отложить и продолжить маршрут.</div><div class="actions"><button id="defer" class="primary">Отложить</button></div>';
 else if(solved)html+='<div class="feedback math-explanation"><strong>Верно! Молодец!</strong><p>'+mathText(q.solution)+'</p></div><div class="actions"><button class="primary" id="next-q">Продолжить</button></div>';
 else html+='<form id="answer-form"><div class="answer-area"><label for="answer">Ответ</label><br><input id="answer" inputmode="decimal" autocomplete="off" maxlength="10000" value="'+esc(t.draft)+'"><button type="button" class="minus" id="minus" aria-label="Вставить минус">−</button><div class="sub">Целое число или конечная десятичная дробь без лишних нулей.</div></div><div id="feedback" aria-live="polite">'+(feedback?'<div class="feedback error">'+esc(feedback)+'</div>':'')+'</div><div class="actions"><button class="primary" type="submit">Проверить</button><button type="button" id="hint">Подсказка '+t.hint+'/3</button><button type="button" id="defer">Отложить</button></div></form>';
 return card(html,'task '+(q.statement.length>200?'wide':''));
}
function artInfo(d){return SCENES[E.sid(d,'END')].art}
function artTile(d,editable=true){let a=artInfo(d);return '<article class="tile"><img class="watercolor" src="assets/picture-'+(d-1)+'.webp" alt="'+esc(a.title)+'"><h3>'+esc(a.title)+'</h3><p>'+esc(a.caption)+'</p><p><strong>Совет Барса:</strong> '+artAdvice[d-1]+'</p>'+(editable?'<label>Твоя подпись<textarea data-caption="'+d+'" maxlength="500">'+esc(s.captions[d]||'')+'</textarea></label>':(s.captions[d]?'<p>'+esc(s.captions[d])+'</p>':''))+'</article>'}
function render(){const r=cur(),quiet=isQuiet(r);let b=bg[r.day]||bg[0];if(['P00','E00'].includes(r.id)||r.type==='home'||['D03-END','D06-INTRO','D07-B'].includes(r.id))b='bg-cabin.webp';if(r.id==='D06-INTRO'&&(visit?.line??s.line)>=1)b='bg-north-forest.webp';if(r.id==='D07-INTRO'&&(visit?.line??s.line)<4)b='bg-cabin.webp';if(r.id==='D06-A')b='scenery-b-1.webp';if(r.id==='D07-END')b=((visit?.line??s.line)<2?'bg-cabin.webp':'scenery-b-3.webp');if(r.type==='q'&&s.review?.kind==='repeat')b='bg-cabin.webp';heroBackground=b;$('#backdrop').style.backgroundPosition=(GROUND_PROFILES[b]?.[2]===0?'left':'center')+' bottom';$('#backdrop').style.backgroundImage='url("'+asset('assets/'+b)+'")';$('#aurora').classList.toggle('on',r.id==='D07-END'&&(visit?.line??s.line)>1);$('#stage').classList.toggle('quiet',quiet);$('#stage').classList.toggle('dialogue-mode',r.type==='scene'&&!s.paused);document.body.classList.toggle('reduced',!s.settings.animation);$('#pause').textContent=s.paused?'Продолжить':'Пауза';renderHeroes();let html='';
 if(s.paused)html=card('<h1>Пауза</h1><p style="text-align:center">Путешествие подождёт.</p><div class="actions"><button id="resume" class="primary">Продолжить</button></div>');
 else if(r.type==='q')html=qCard(Q[r.id]);
 else if(r.type==='scene'){const sc=SCENES[r.id],i=visit?.line??s.line;html=dialogueMarkup(r,sc,i,sc.lines[i])}
 else if(r.type==='art'){if(!s.arts.includes(r.day)){E.uniq(s.arts,r.day);save()}html=card('<div class="eyebrow">Акварель '+r.day+' из 7</div>'+artTile(r.day)+'<div class="actions"><button id="next-q" class="primary">'+(r.day===7?'Вернуться домой':'Следующий день')+'</button></div>')}
 else html=card('<div class="eyebrow">Путешествие завершено</div><h1>Мишка дома</h1><p>Две мечты исполнены. Все акварели остаются в альбоме.</p><div class="actions"><button data-open="album">Альбом</button><button data-open="repeat" class="primary">Повторение</button><button data-open="teacher">Учителю</button></div>');
 $('#scene').innerHTML=embedMarkup(html);placeHeroes();placeSpeech();placePhone();scrollPhone();setWeather(b);
 let f=$('#answer-form');if(f){let a=$('#answer');a.addEventListener('input',()=>{tFor(cur().id).draft=a.value;save()});f.addEventListener('submit',ev=>{ev.preventDefault();tick();let q=Q[cur().id],t=tFor(q.id);let result=E.check(q,t,a.value);if(result==='correct'){feedback='';snowMs=0;save();render();$('#next-q')?.focus()}else{feedback=({empty:'Введи ответ.',format:'Запиши ответ без незначащих нулей, знаков действий и единиц.',wrong:'Пока не получилось. Попробуй ещё раз.'})[result]||'';$('#feedback').innerHTML='<div class="feedback error">'+esc(feedback)+'</div>';save()}})}
 $('#scene-next')?.addEventListener('click',sceneNext);$('#speech-click')?.addEventListener('click',sceneNext);$('#next-q')?.addEventListener('click',go);$('#defer')?.addEventListener('click',()=>{tick();let t=tFor(cur().id);if(t.status!=='solved')t.status='deferred';save();go()});$('#hint')?.addEventListener('click',showHint);$('#minus')?.addEventListener('click',()=>{let a=$('#answer');a.value='−'+a.value.replace(/^[-−]/,'');a.dispatchEvent(new Event('input'));a.focus()});$('#resume')?.addEventListener('click',pause);bindContent($('#scene'))
}
function pause(){tick();s.paused=!s.paused;last=performance.now();save();render()}
$('#pause').onclick=pause;
function open(title,body,kind='menu'){tick();modalKind=kind;modal.classList.toggle('phone-modal',kind==='phone');$('#modal-title').textContent=title;$('#modal-body').innerHTML=embedMarkup(body);if(!modal.open)modal.showModal();bindContent($('#modal-body'));syncWeather()}
function close(){if(modal.open)modal.close();last=performance.now();modalKind='';syncWeather()}
$('#close').onclick=close;modal.addEventListener('close',()=>{last=performance.now();modalKind='';syncWeather()});
function bindContent(el){el.querySelectorAll('[data-open]').forEach(x=>x.onclick=()=>panels[x.dataset.open]?.());el.querySelectorAll('[data-zoom]').forEach(x=>x.onclick=()=>{let q=Q[x.dataset.zoom];open('Вариант '+q.variant+' · №'+q.number,'<div style="overflow:auto"><img style="width:max(100%,850px);height:auto" src="'+q.diagrams[0].path+'" alt="'+esc(q.statement)+'"></div>','zoom')});el.querySelectorAll('[data-caption]').forEach(x=>x.oninput=()=>{s.captions[x.dataset.caption]=x.value;save()});el.querySelectorAll('[data-review]').forEach(x=>x.onclick=()=>review(x.dataset.review));el.querySelectorAll('[data-history]').forEach(x=>x.onclick=()=>history(x.dataset.history));el.querySelectorAll('[data-secret]').forEach(x=>x.onclick=()=>secret(x.dataset.secret));el.querySelectorAll('[data-visit]').forEach(x=>x.onclick=()=>{let id=x.dataset.visit;visit={id,day:Number(id.slice(1,3)),line:0};close();render()})}
function showHint(){let q=Q[cur().id],t=tFor(q.id);if(!t.hint)t.hint=1;save();open('Пандочка помогает','<div class="hint-guide"><img src="assets/panda-read.webp" width="110" alt="Пандочка"><p>Попробуем разобраться вместе.</p></div><div class="hint-steps">'+q.hints.slice(0,t.hint).map(h=>'<article class="hint-step math-explanation"><strong>Уровень '+h.level+'</strong><p>'+mathText(h.text)+'</p></article>').join('')+'</div>'+(t.hint<3?'<div class="hint-actions"><button id="more-hint" class="primary">Следующая подсказка</button></div>':''),'hint');$('#more-hint')?.addEventListener('click',()=>{t.hint++;save();showHint()})}
const panels={
 map(){open('Карта путешествия','<p class="sub">Маршрут условный, не инструкция для реальной поездки.</p><div class="tile-grid">'+DAYS.map((d,i)=>'<div class="tile"><img src="assets/'+bg[i+1]+'" alt="" loading="lazy"><h3>День '+(i+1)+' · '+d+'</h3><p>Вариант '+V[i]+' • '+BANK.filter(q=>q.day===i+1&&q.part===1&&s.tasks[q.id].status==='solved').length+'/12 решено</p><p>'+(s.arts.includes(i+1)?'Акварель в альбоме':s.unlocked>=i+1?'Открыто':'Ещё не открыт')+'</p>'+(s.completed.includes(E.sid(i+1,'INTRO'))?['INTRO','A','B','END'].filter(a=>s.completed.includes(E.sid(i+1,a))).map(a=>'<button data-visit="'+E.sid(i+1,a)+'">'+esc(SCENES[E.sid(i+1,a)].title||'Начало')+'</button>').join(''):'')+'</div>').join('')+'</div>')},
 bag(){open('Рюкзак Мишки','<div class="tile-grid">'+s.items.map(i=>'<div class="tile">'+(i==='Фотоаппарат'?'<button id="camera">Фотоаппарат Песца</button>':esc(i))).join('')+'</div><h3>Отложенные задачи</h3>'+BANK.filter(q=>q.part===1&&s.tasks[q.id].status==='deferred').map(q=>'<div class="tile">'+q.id+' · '+TOPICS[q.number-1]+' <button data-review="'+q.id+'">Вернуться</button></div>').join('')+(Object.values(s.tasks).some(t=>t.status==='deferred')?'':'<p>Пока нет.</p>'));$('#camera').onclick=camera},
 album(){open('Альбом Мишки','<div class="tile"><h3>Две мечты</h3><p>'+(s.dreams[0]?'✓':'○')+' Встретить настоящего северного оленя</p><p>'+(s.dreams[1]?'✓':'○')+' Увидеть северное сияние</p></div><div class="tile-grid">'+s.arts.map(d=>artTile(d)).join('')+'</div><button id="print-album" class="no-print">Печать альбома</button>');$('#print-album').onclick=()=>printDoc('Альбом Мишки',s.arts.map(d=>artTile(d,false)).join(''))},
 phone(){open('Телефон',phoneMarkup(phoneHistory()),'phone');scrollPhone(true)},
 settings(){open('Настройки','<div class="stack"><label><input id="snow-setting" type="checkbox" '+(s.settings.snow?'checked':'')+'> Снежный таймер</label><label><input id="anim-setting" type="checkbox" '+(s.settings.animation?'checked':'')+'> Анимации (в том числе снегопад)</label><p class="sub">Прогресс локальный, не синхронизируется между устройствами.</p><div class="row"><button id="save-json">Экспорт JSON</button><button id="load-json">Импорт JSON</button><button id="reset">Сбросить</button></div></div>');$('#snow-setting').onchange=e=>{s.settings.snow=e.target.checked;snowMs=0;save();render()};$('#anim-setting').onchange=e=>{s.settings.animation=e.target.checked;save();render()};$('#save-json').onclick=backup;$('#load-json').onclick=()=>$('#import').click();$('#reset').onclick=()=>{if(confirm('Скачать резервную копию перед сбросом?'))backup();if(confirm('Удалить локальный прогресс?')){s=E.fresh();resetSnow();close();save();render()}}},
 teacher(){teacher()},
 repeat(){repeat()}
};
function camera(){open('Фотоархив Песца','<div class="tile-grid">'+s.photos.filter(x=>x.startsWith('deer-')).map(id=>'<div class="tile"><img loading="lazy" src="assets/photo-'+(Number(id.slice(-1))-1)+'.webp" alt="'+esc(photoNames[Number(id.slice(-1))-1])+'">'+esc(photoNames[Number(id.slice(-1))-1])+'<p class="sub">'+(id==='deer-6'?'Настоящий олень':'Шуточная классификация')+'</p></div>').join('')+'</div><div class="tile"><img src="assets/photo-6.webp" alt="Два сугроба"><b>Архивная фотография двух сугробов</b><p>Доступна без ожидания таймера.</p></div><div class="tile"><figure class="monument-photo"><img src="assets/photo-7.webp" alt="Памятник"><figcaption>Памятник<br>терпеливому<br>медведю</figcaption></figure><b>Ursus patiens monumentalis</b><p>Шуточный памятник, не олень.</p></div><h3>Дополнительные страницы</h3>'+BANK.filter(q=>q.part===2&&q.day<=s.unlocked).map(q=>'<div class="tile"><button data-secret="'+q.id+'">'+(q.day===7?'Страница памятника':'Страница '+q.day)+'</button> · '+(s.secrets[q.id].status==='hidden'?'Не открыта':statusLabel[s.secrets[q.id].status])+'</div>').join(''))}
function secret(id){let q=Q[id],t=s.secrets[id];if(q.day>s.unlocked)return;if(t.status==='hidden'){t.status='found';save()}let visible=['written','self','graded'].includes(t.status);open('Секретное задание · вариант '+q.variant+' №'+q.number,condition(q)+'<p>Реши в тетради. Автоматическая проверка и начисление баллов не используются.</p><p><b>'+statusLabel[t.status]+'</b></p>'+(visible?'<details open><summary>Эталонное решение</summary><p>'+mathText(q.solution)+'</p><h4>Критерии · максимум '+q.maxPrimaryPoints+'</h4><pre>'+esc(q.criteria[0].text)+'</pre><p class="sub">Источник: '+q.source.file+', стр. '+q.source.criteriaSource.pages.join(', ')+'</p></details>'+(t.status==='written'?'<button id="self-check">Самопроверка выполнена</button>':''):'<button class="primary" id="written">Решено в тетради</button>')+(t.status==='graded'?'<p>Баллы учителя: '+t.score+' / '+q.maxPrimaryPoints+'<br>'+esc(t.comment)+'</p>':''));$('#written')?.addEventListener('click',()=>{t.status='written';save();secret(id)});$('#self-check')?.addEventListener('click',()=>{t.status='self';save();secret(id)})}
function summary(){let ts=Object.values(s.tasks),cats={first:0,independent:0,hint:0,deferred:0,work:0,closed:0};ts.forEach(t=>cats[E.category(t)]++);return cats}
function matrix(){return '<div class="matrix"><table><thead><tr><th>Вариант</th>'+Array.from({length:12},(_,i)=>'<th>'+(i+1)+'</th>').join('')+'</tr></thead><tbody>'+V.map(v=>'<tr><th>'+v+'</th>'+BANK.filter(q=>q.variant===v&&q.part===1).map(q=>{let t=s.tasks[q.id],cat=E.category(t);return '<td><button class="status-'+(cat==='first'||cat==='independent'?'solved':cat)+'" title="'+statusLabel[cat]+'" data-history="'+q.id+'">'+({first:'✓',independent:'↻',hint:'?',deferred:'⏳',work:'•',closed:'—'})[cat]+'</button></td>'}).join('')+'</tr>').join('')+'</tbody></table></div>'}
function teacher(){let c=summary();open('Учителю','<div class="tile-grid"><div class="tile"><h3>'+ (c.first+c.independent+c.hint) +' / 84</h3>Решено</div><div class="tile"><h3>'+c.first+'</h3>С первого раза без помощи</div><div class="tile"><h3>'+ (c.first+c.independent)+'</h3>Самостоятельно (включая первые)</div><div class="tile"><h3>'+c.hint+'</h3>С подсказками</div></div><p>Отложено: '+c.deferred+' · В работе: '+c.work+' · Не открыто: '+c.closed+' · Акварели: '+s.arts.length+'/7 · Активное время: '+Math.round(Object.values(s.tasks).reduce((a,t)=>a+t.activeMs,0)/60000)+' мин.</p>'+matrix()+'<p class="sub">✓ первый верный · ↻ после ошибки · ? с подсказкой · ⏳ отложено · • в работе · — не открыто. Активное время не доказывает размышления.</p><h3>По номерам и темам</h3>'+TOPICS.slice(0,12).map((t,i)=>{let qs=BANK.filter(q=>q.part===1&&q.number===i+1),n=qs.filter(q=>s.tasks[q.id].status==='solved').length;return '<div class="row"><b>'+ (i+1)+' · '+t+'</b><progress value="'+n+'" max="7"></progress>'+n+'/7</div>'}).join('')+'<h3>Приоритет повторения</h3><p>'+BANK.filter(q=>q.part===1&&!['first','independent'].includes(E.category(s.tasks[q.id]))).map(q=>q.id).join(', ')+'</p><h3>Вторая часть</h3>'+BANK.filter(q=>q.part===2).map(q=>{let t=s.secrets[q.id];return '<div class="tile">'+q.id+' · '+statusLabel[t.status]+' · '+(t.score===null?'без оценки':t.score+'/'+q.maxPrimaryPoints)+' '+(['written','self','graded'].includes(t.status)?'<button data-grade="'+q.id+'">Оценить</button>':'')+'</div>'}).join('')+'<h3>Повторные сессии</h3>'+s.sessions.map(a=>'<p>'+esc(a.mode)+' · '+Object.values(a.tasks).filter(t=>t.status==='solved').length+'/'+a.ids.length+' решено · '+esc(a.date)+'</p>').join('')+'<div class="row"><button id="csv">CSV</button><button id="html-report">Автономный HTML</button><button id="print-report">Печать отчёта</button></div>');$('#csv').onclick=()=>dl('karelia-report.csv',E.exportCsv(s),'text/csv');$('#html-report').onclick=()=>dl('karelia-report.html',reportHtml(),'text/html');$('#print-report').onclick=()=>printDoc('Отчёт учителю',reportBody());modal.querySelectorAll('[data-grade]').forEach(x=>x.onclick=()=>grade(x.dataset.grade))}
function history(id){let q=Q[id],t=s.tasks[id];open('История · '+q.id,condition(q)+'<div class="tile"><p>Статус: '+statusLabel[E.category(t)]+'</p><p>Активное время: '+Math.round(t.activeMs/1000)+' с · Подсказки: '+t.hint+'</p><h4>Ответы</h4>'+t.attempts.map(a=>'<p>'+esc(a.raw)+' — '+(a.correct?'верно':'неверно')+' ('+Math.round(a.ms/1000)+' с)</p>').join('')+'<h4>Ошибки формата</h4>'+t.formats.map(a=>'<p>'+esc(a.raw)+'</p>').join('')+'</div>'+(t.hint?q.hints.slice(0,t.hint).map(h=>'<p>'+h.level+' · '+mathText(h.text)+'</p>').join(''):'')+(t.status==='solved'?'<div class="tile">'+mathText(q.solution)+'</div>':'')+'<button data-open="teacher">К сводке</button>')}
function grade(id){let q=Q[id],t=s.secrets[id];open('Учительская оценка · '+id,'<p>'+mathText(q.solution)+'</p><pre>'+esc(q.criteria[0].text)+'</pre><label>Баллы (0–'+q.maxPrimaryPoints+') <input type="number" id="score" min="0" max="'+q.maxPrimaryPoints+'" step="1" value="'+(t.score??'')+'"></label><label>Комментарий<textarea id="comment">'+esc(t.comment)+'</textarea></label><button id="save-grade">Сохранить</button>');$('#save-grade').onclick=()=>{let raw=$('#score').value,n=Number(raw);if(!raw||!Number.isInteger(n)||n<0||n>q.maxPrimaryPoints){msg('Введите целый балл в допустимом диапазоне.');return}t.score=n;t.comment=$('#comment').value;t.status='graded';save();teacher()}}
function repeat(){if(ROUTE[s.cursor].type!=='home'){msg('Повторные тренировки откроются после эпилога.');return}open('Повторение дома','<div class="stack"><label>Режим<select id="repeat-mode"><option value="deferred">Отложенные</option><option value="wrong">Ошибки</option><option value="hint">С подсказками</option><option value="number">Номер ЕГЭ</option><option value="topic">Тема</option><option value="mixed">Смешанная тренировка</option></select></label><label>Номер<select id="repeat-num">'+TOPICS.slice(0,12).map((t,i)=>'<option value="'+(i+1)+'">'+(i+1)+' · '+t+'</option>').join('')+'</select></label><label>Подтема<select id="repeat-tag">'+[...new Set(BANK.filter(q=>q.part===1).flatMap(q=>q.tags))].sort().map(t=>'<option>'+esc(t)+'</option>').join('')+'</select></label><button id="start-repeat" class="primary">Начать</button></div>');$('#start-repeat').onclick=()=>{let mode=$('#repeat-mode').value,n=Number($('#repeat-num').value),qs=BANK.filter(q=>q.part===1&&q.auditStatus!=='issue'),ids=qs.filter(q=>{let t=s.tasks[q.id];return mode==='deferred'?t.status==='deferred':mode==='wrong'?t.attempts.some(a=>!a.correct):mode==='hint'?t.hint>0:mode==='number'?q.number===n:mode==='topic'?q.tags.includes($('#repeat-tag').value):true}).map(q=>q.id);if(!ids.length){msg('Нет задач для этого режима.');return}let a={mode,date:new Date().toISOString(),ids,tasks:{}};s.sessions.push(a);review(ids[0],'repeat',s.sessions.length-1)}}
function reportBody(){let c=summary();return '<h1>Мишка. Акварели северного края — отчёт</h1><p>Снимок локального прогресса. Решено '+(c.first+c.independent+c.hint)+'/84. Первый верный без помощи '+c.first+', самостоятельно после ошибок '+c.independent+', с подсказками '+c.hint+', отложено '+c.deferred+', в работе '+c.work+', не открыто '+c.closed+'.</p><p>Активное время карточки не является доказательством размышления. Сумма не переводится в шкалу ЕГЭ.</p><table><thead><tr><th>Вариант</th>'+Array.from({length:12},(_,i)=>'<th>'+(i+1)+'</th>').join('')+'</tr></thead><tbody>'+V.map(v=>'<tr><th>'+v+'</th>'+BANK.filter(q=>q.variant===v&&q.part===1).map(q=>'<td>'+esc(statusLabel[E.category(s.tasks[q.id])])+'</td>').join('')+'</tr>').join('')+'</tbody></table><h2>Темы</h2>'+TOPICS.slice(0,12).map((t,i)=>{let count=BANK.filter(q=>q.part===1&&q.number===i+1&&s.tasks[q.id].status==='solved').length;return '<p>'+esc(t)+' <progress max="7" value="'+count+'"></progress> '+count+'/7</p>'}).join('')+'<h2>История и рекомендации</h2><p>Приоритет: '+BANK.filter(q=>q.part===1&&!['first','independent'].includes(E.category(s.tasks[q.id]))).map(q=>q.id).join(', ')+'</p><p>Закрепление: '+BANK.filter(q=>q.part===1&&E.category(s.tasks[q.id])==='independent').map(q=>q.id).join(', ')+'</p><label>Фильтр по ID/статусу <input id="filter"></label>'+BANK.map(q=>{let t=q.part===1?s.tasks[q.id]:s.secrets[q.id];return '<details><summary>'+q.id+' — '+esc(statusLabel[q.part===1?E.category(t):t.status])+'</summary><img style="max-width:100%;height:auto" src="'+(window.CONDITIONS?.[q.id]||asset(q.diagrams[0].path))+'" alt="'+esc(q.statement)+'"><p>'+esc((t.attempts||[]).map(a=>a.raw+' ('+(a.correct?'верно':'ошибка')+')').join('; '))+'</p><p>Ошибки формата: '+esc((t.formats||[]).map(a=>a.raw).join('; '))+' · Подсказки: '+(t.hint??'—')+' · Время: '+Math.round((t.activeMs||0)/1000)+' с · Балл учителя: '+esc(t.score??'—')+'</p>'+(q.part===1&&t.status==='solved'?'<p>'+mathText(q.solution)+'</p>':'')+'</details>'}).join('')+'<h2>Повторные сессии</h2>'+s.sessions.map(a=>'<p>'+esc(a.mode)+' · '+Object.values(a.tasks).filter(t=>t.status==='solved').length+'/'+a.ids.length+'</p>').join('')}
function reportHtml(){return '<!doctype html><html lang="ru"><meta charset="utf-8"><title>Отчёт учителю</title><style>body{font:16px/1.5 system-ui;max-width:1200px;margin:auto;padding:20px;color:#314642;background:#fffdf6}table{border-collapse:collapse;font-size:12px}td,th{border:1px solid #acb8b2;padding:5px}details{padding:10px;border-bottom:1px solid #ddd}summary{cursor:pointer}@media print{input,label{display:none}details{break-inside:avoid}}</style>'+reportBody()+'<script>document.getElementById("filter").oninput=e=>document.querySelectorAll("details").forEach(d=>d.hidden=!d.textContent.toLowerCase().includes(e.target.value.toLowerCase()))<\/script></html>'}
function printDoc(title,body){let w=window.open('','_blank');if(!w){msg('Разрешите всплывающее окно печати.');return}w.document.write('<!doctype html><meta charset="utf-8"><base href="'+esc(location.href)+'"><title>'+esc(title)+'</title><style>body{font:16px/1.5 Georgia;color:#35291d}img{max-width:100%;max-height:180mm;object-fit:contain}article{break-after:page;text-align:center}td,th{border:1px solid #aaa;padding:4px}table{border-collapse:collapse;font-size:11px}details{break-inside:avoid}label{display:none}</style><h1>'+esc(title)+'</h1>'+embedMarkup(body));w.document.close();let printed=false;const once=()=>{if(!printed){printed=true;w.print()}};w.onload=once;setTimeout(once,1500)}
$('#import').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(f.size>20e6)throw Error('Размер файла слишком велик');let o=JSON.parse(await f.text());if(!E.validate(o))throw Error('Несовместимый или повреждённый JSON');if(confirm('Скачать резервную копию текущего прогресса?'))backup();if(confirm('Заменить текущий прогресс импортированным?')){s=o;resetSnow();close();save();render()}}catch(err){msg(err.message+' — текущий прогресс сохранён.')}finally{e.target.value=''}};
window.KareliaWalk?.preload([asset('assets/bear-logarithms-walk.webp'),...['snow-leopard','arctic-fox','tigress'].map(c=>asset('assets/'+c+'-walk-atlas.webp'))]);
bindContent($('#top'));render();if(saveError)msg('Не удалось восстановить или прочитать сохранение. Проверьте резервную копию.');window.gameDebug={get state(){return s},get current(){return cur()},get snowMs(){return snowMs},get ground(){return lastGround}};
