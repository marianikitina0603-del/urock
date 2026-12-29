/* Student navigation is deliberately separate from assignment/learning hints. */
(function(g){
'use strict';
const guides={
 P:{id:'guide-P',name:'Заяц',anchor:'P07',portrait:'rabbit',hello:'Привет! Тут что-то неладно с парком. Погуляем?',thanks:'Ура! В парке стало чуточку уютнее.'},
 A:{id:'guide-A',name:'Лис',anchor:'A07',portrait:'fox',hello:'Привет! В саду много тихих уголков.',thanks:'Отлично! Теперь можно спокойно гулять по саду.'},
 S:{id:'guide-S',name:'Баюн',anchor:'S07',portrait:'bayun-idle',hello:'Добро пожаловать на Спасскую! Здесь пахнет свежим хлебом и кофе.',thanks:'Благодарю! На нашей улице снова порядок.'},
 T:{id:'guide-T',name:'Жираф',anchor:'T07',portrait:'giraffe-idle',hello:'Здравствуй! На площади много интересных деталей.',thanks:'Как чудесно! Площадь становится всё красивее.'},
 D:{id:'guide-D',name:'Тигрица',anchor:'D07',portrait:'tigress-idle',hello:'Добро пожаловать! Здесь рождаются нарядные глиняные игрушки.',thanks:'Ух ты! В мастерской снова всё на своих местах.'}
};
const hints={
 P01:'У большого пруда понаблюдай за уткой и её отражением.',P02:'У карусели сравни движение основания и фигурок.',P03:'Присмотрись к краю пруда и соседнему газону.',P04:'На дорожке у клумбы обрати внимание на шарик.',P05:'Присмотрись к плиткам на центральной дорожке.',P06:'У колеса обозрения сравни размеры кабинок.',P07:'Посмотри на Зайца рядом с аттракционами.',
 A01:'На нижней аллее посмотри, куда летят опавшие листья.',A02:'У большого дерева в северной части сада присмотрись к веткам.',A03:'Сбоку от аллеи проверь отдельную скамейку.',A04:'У цветов посмотри, куда попадает вода из лейки.',A05:'Рядом с ротондой сравни её и её тень.',A06:'На цветочной аллее проследи за бабочкой.',A07:'Посмотри, куда приходит Лис на деревянном мосту.',
 S01:'У книжной лавки и пекарни сравни вывески.',S02:'У пекарни обрати внимание на булочки.',S03:'У двух соседних дверей посмотри на их движения.',S04:'У столика кафе сравни чашку со столом.',S05:'На восточной части улицы присмотрись к фонарю.',S06:'У двери возле фонаря посмотри на коврик.',S07:'У Баюна рядом с лавками посмотри на копилку.',
 T01:'У фасада театра посмотри на стрелки часов.',T02:'Возле музыкантов сравни их ритмы.',T03:'На сцене понаблюдай за занавесом.',T04:'У афиши на фасаде проверь, вся ли она видна.',T05:'У связки шариков сравни узоры и шнуры.',T06:'Внизу площади понаблюдай за голубями.',T07:'Подойди к Жирафу с фотоаппаратом.',
 D01:'У первой полки сравни узоры барыни и коня.',D02:'На первом рабочем столе посмотри на кружочки коня.',D03:'На отдельной полке посмотри на матрёшку-гостью.',D04:'У стенда сравни две половины орнамента.',D05:'На нижнем столе посмотри на расписного индюка.',D06:'У палитры сравни краску и мазок.',D07:'Рядом с Тигрицей присмотрись к фартуку и игрушкам.',
 M01:'Медведь заглянул к скамейке в Александровском саду. Посмотри, получается ли у него сесть.'
};
const finished={
 P01:'Утка и отражение движутся синхронно.',P02:'Фигурки вращаются вместе с основанием.',P03:'Вода в пруду, трава на газоне.',P04:'Шарик поднимается вверх.',P05:'Плитки неподвижны.',P06:'Кабинки одинакового размера.',P07:'Уши и тело двигаются согласованно.',A01:'Листья падают на землю.',A02:'На ветвях нет копий дерева.',A03:'Скамейка стоит на своём месте.',A04:'Вода льётся на цветы.',A05:'Тень следует за ротондой.',A06:'Бабочка перелетает между цветами.',A07:'Лис проходит на другой берег и возвращается.',S01:'Вывески стоят у своих лавок.',S02:'На прилавке нет лишних копий булочек.',S03:'Двери работают независимо.',S04:'Чашка подходит по размеру к столу.',S05:'Фонарь освещает дорожку.',S06:'Коврик лежит ровно.',S07:'Круглая монета проходит в отверстие копилки.',T01:'Часы идут вперёд.',T02:'Музыканты играют в одном темпе.',T03:'Занавес открыт, сценка завершена.',T04:'Афиша целиком видна.',T05:'Узоры шаров совпадают со шнурами.',T06:'Голуби свободно летят.',T07:'Видоискатель показывает портрет целиком.',D01:'Орнаменты на своих игрушках.',D02:'Кружочки закреплены на коне.',D03:'На полке одна матрёшка.',D04:'Две половины узора симметричны.',D05:'Индюк обычного размера.',D06:'Мазок соответствует краске и узору.',D07:'Орнаменты вернулись на игрушки.',M01:'Медведь может сесть и встать со скамейки.'
};
const remaining=(docs,closed=false)=>closed?[]:docs.filter(d=>!d.fixed);
function nearestRemaining(docs,district,player,R,closed=false){
 const all=remaining(docs,closed).filter(d=>!R.isRetired(d.bugId));
 const rank=arr=>[...arr].sort((a,b)=>R.dist(player,R.anchors[a.bugId])-R.dist(player,R.anchors[b.bugId])||a.bugId.localeCompare(b.bugId));
 const local=rank(all.filter(d=>R.districtForBug(d.bugId)?.id===district));return {local:local[0]?.bugId||null,other:local.length?null:rank(all)[0]?.bugId||null};
}
function orient(docs,district,player,R,closed=false){
 const {local,other}=nearestRemaining(docs,district,player,R,closed);
 if(local)return hints[local];
 if(other)return 'Здесь всё спокойно. Ещё нужна помощь: '+R.districtForBug(other).name+'. '+hints[other];
 if(!closed&&remaining(docs).some(d=>R.isRetired(d.bugId)))return 'Остались задания из старой версии. Открой их в разделе «Архивные задания» на карте.';
 return closed?'Эта часть закрыта. Можно просто погулять.':'Все неисправности в этой части исправлены. Спасибо за помощь!';
}
// Count visible search time only, no learning/assignment mutation.
class SearchClock{
 constructor(){this.reset('')}
 reset(district){this.district=district;this.seconds=0;this.found=null;this.mark=null}
 step({district,dt,eligible,found,local,enabled}){
  if(this.district!==district)this.reset(district);
  if(found){if(this.found!==found)this.seconds=0;this.found=found;this.mark=null;return null}
  this.found=null;
  if(!local){this.seconds=0;this.mark=null;return null}
  if(eligible)this.seconds+=Math.max(0,Math.min(1,dt));
  this.mark=enabled&&this.seconds>=45?local:null;
  return this.mark;
 }
}
function compareTargets(a,b){return a.priority-b.priority||a.d-b.d||a.angle-b.angle||a.id.localeCompare(b.id)}
function targetEntry(id,a,p,R,priority,kind,extra={}){return {id,a,d:R.dist(p,a),angle:Math.abs(Math.atan2(a.y-p.y,(a.x-p.x)*(p.dir||1))),priority,kind,...extra}}
const api={guides,hints,finished,remaining,nearestRemaining,orient,SearchClock,compareTargets,targetEntry};
if(typeof module!=='undefined')module.exports=api;else g.Nav=api;
})(typeof globalThis!=='undefined'?globalThis:this);
