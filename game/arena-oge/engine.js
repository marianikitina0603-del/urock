const names='ChatGPT Gemini Mistral Codex Grok GitHub·Copilot Qwen Kimi Work GLM DeepSeek'.split(' '),topics='Дроби|Координатная прямая|Степени и корни|Уравнения|Вероятность|Графики функций|Треугольники|Окружность|Четырёхугольники|Клетчатая бумага|Утверждения'.split('|'),signs=['⅔','±','√','≡','⚄','∿','△','◎','◇','▦','∴'],voices=['Сверим расчёты','Зеркала, на сцену','Лови ветер','Запускаю проверку','Ну что, рискнёшь','Строю проекцию','С уважением, соперник','Луна поднимается','Проверим опоры','Сетка активна','Рассуждаем строго'],ids=names.map((_,i)=>i),num=i=>i+(i<6?6:9),pool=i=>Q.map((q,j)=>q.number==num(i)&&j<43?j:-1).filter(j=>j>=0)
const lines=['Раунд открыт|Покажи свой первый ход|Начинаем дуэль','Точный удар|Защита пробита|Твой ход засчитан|Красиво решено|Верный расчёт','Ответ не сошёлся|Проверь запись ещё раз|Защита выдержала|Попробуй другой путь|Возвращаю удар','Вот это серия|Тебя не остановить|Комбо растёт','Признаю победу|Арена твоя|Склоняю голову'].map(x=>x.split('|'))
function say(i,k){return voices[i]+'. '+lines[k][Math.floor(Math.random()*lines[k].length)]+'!'}
const $=s=>document.querySelector(s),key='arena.oge.1',blank=()=>({version:1,name:'',avatar:12,damage:20,music:0,fx:0,small:matchMedia('(prefers-reduced-motion: reduce)').matches,route:ids.slice(),sets:ids.map(pool),runs:[],combo:0,best:0})
let S=blank(),busy=false,r,ctx,beat=0
function warn(){$('aside').textContent='Хранилище недоступно. Скачайте JSON в панели преподавателя.'}
try{S=JSON.parse(localStorage.getItem(key))||S}catch{warn()}
function save(){try{localStorage.setItem(key,JSON.stringify(S))}catch{warn()}document.body.classList.toggle('small',S.small)}
const main=i=>S.runs.find(a=>a.i===i&&!a.rev),done=a=>a&&a.at===a.list.length,perfect=a=>done(a)&&a.log.every(x=>x.ok),full=()=>ids.every(i=>done(main(i))&&main(i).list.length===pool(i).length&&main(i).list.every(j=>j<43)),enemy=a=>100-Math.ceil(100*a.at/a.list.length)
function valid(q,v){
 v=v.trim().replaceAll('−','-');let k=q.answer.replace('−','-').replace(',','.')
 if(q.number===7)return /^[1-4]$/.test(v)?v===k:null
 if(q.number===11||q.number===19){if(!(q.number===11?/^[123]{3}$/:q.prototype==1?/^[123]$/:/^[123]{1,3}$/).test(v)||new Set(v).size!==v.length)return null;return (q.number===19?[...v].sort().join(''):v)===k}
 v=v.replace(',','.');if(!/^[+-]?(?:\d+(?:\.\d+)?|\d+\/\d+)$/.test(v)||v.length>50)return null
 function pair(s){if(s.includes('/'))return s.split('/').map(BigInt);let [a,b='']=s.split('.');return [BigInt(a+b),10n**BigInt(b.length)]}
 let [a,b]=pair(v),[c,d]=pair(k);return b?a*d===b*c:null
}
function hit(v){
 let j=r.list[r.at],ok=valid(Q[j],v);if(ok===null)return null
 let first=!r.log.some(l=>l.j===j),loss=ok?0:Math.min(S.damage,r.hp)
 r.log.push({j,id:Q[j].id,v,ok,first,loss,time:new Date().toISOString()})
 if(ok)r.at++;else if(!(r.hp-=loss))r.deaths++
 let a=r.rev?r:S;a.combo=ok&&first?a.combo+1:0;a.best=Math.max(a.best,a.combo);save();return ok
}
function sound(freq,vol=S.fx,len=.22,delay=0){
 if(!vol||!ctx)return;let o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;o.type='triangle';o.frequency.value=freq;g.gain.setValueAtTime(vol*.12,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+len)
}
document.addEventListener('click',()=>{if(window.AudioContext)ctx??=new AudioContext()},{capture:true})
setInterval(()=>{if(!document.hidden)sound(($('#stage')?[110,165,110,220,130,165,98,147]:[130,196,261,294,220,196,147,165])[beat++%8],S.music,.65)},410)
function chord(arr){arr.forEach((f,i)=>sound(f,S.fx,.42,i*.115))}
const styles=['½ ¾ ÷ ∑','↔ ± ⇆ ⋮','√ ∛ ² ∞','≠ { } =','⚄ ⚂ ⚅ ⚀','∿ ↗ ⌁ ↘','△ ▲ ◢ ◣','○ ◯ ◌ ◎','▥ ◇ ▣ ◈','▦ ▤ ▩ ▧','∵ ∴ ⇒ ∀']
function volley(i){
 let s=styles[i].split(' ')
 return '<div class=wave style="--a:hsl('+[150,270,24,200,0,290,160,222,42,180,48][i]+' 100% 55%)">'+Array.from({length:10},(_,k)=>'<i style="--top:'+(42+Math.sin(k*2)*22)+'%;--rot:'+(i*45)+'deg;--d:'+k*14+'ms;--dy:'+Math.sin(i+k)*43+'px">'+s[k%4]+'</i>').join('')+'</div>'
}
