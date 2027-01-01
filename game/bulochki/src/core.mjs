import {validateBank,seeded,check} from './task-engine.js';
export function assignBank(source,seed,preview=false){
 const bank=structuredClone(validateBank(source)),N=bank.settings.count;
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||preview!== (N===0))throw Error('Недопустимое назначение.');
 const ids=bank.tasks.map(t=>t.id),rng=seeded(seed);
 if(bank.settings.shuffle)for(let i=ids.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
 const selected=ids.slice(0,N),points=Array.from({length:12},(_,i)=>selected.slice(Math.floor(i*N/12),Math.floor((i+1)*N/12)));
 return {bank,selected,points,seed,preview};
}
export function freshSession(bank,preview=false,alias='',seed= Math.floor(Math.random()*4294967296)){
 const assignment=assignBank(bank,seed,preview);
 return {version:1,id:crypto.randomUUID(),createdAt:new Date().toISOString(),alias:alias.slice(0,40),assignment,scene:1,beat:0,phase:'story',results:{},draft:{id:null,value:'',selected:[],hintCount:0,feedback:''},opened:[],verdicts:{},verdictDrafts:{},early:null,note:'',storyHints:0,album:0,times:{active:0,paused:0,hidden:0},completedAt:null};
}
export function result(s,id){return Object.hasOwn(s.results,id)?s.results[id]:null}
export function currentTask(s){
 if(s.phase!=='task')return null;
 const id=s.assignment.points[s.scene-1]?.find(id=>!result(s,id)?.solved);
 return id?s.assignment.bank.tasks.find(t=>t.id===id):null;
}
export function taskResult(s,id){if(!Object.hasOwn(s.results,id))Object.defineProperty(s.results,id,{value:{solved:false,manual:false,attempts:[],hints:[],seconds:0},enumerable:true,writable:true,configurable:true});return s.results[id]}
export function ensureDraft(s){const t=currentTask(s);if(t&&s.draft.id!==t.id)s.draft={id:t.id,value:'',selected:[],hintCount:0,feedback:''};return t}
export function submitAnswer(s,id,value,manual=false){
 const t=currentTask(s);if(!t||t.id!==id)return false;
 const status=manual&&t.type==='manual'?'correct':check(t,value);if(status==='manual')return false;
 const r=taskResult(s,id);r.attempts.push({value:structuredClone(value),status,at:new Date().toISOString()});
 s.draft.feedback=status==='format'?'Проверьте формат ответа.':'Пока неверно. Попробуйте ещё раз.';
 if(status==='correct'){r.solved=true;r.manual=manual;s.draft={id:null,value:'',selected:[],hintCount:0,feedback:''};ensureDraft(s)}
 return status;
}
export function verdictOK(s,v){const r=s.verdicts[v.id];return !!r&&v.options[r.option]?.correct===true&&v.required.every(id=>r.evidence?.includes(id))&&r.evidence.every(id=>s.opened.includes(id))}
function nextScene(s){s.scene++;s.beat=0;s.phase='story'}
export function completePoint(s,cards){if(s.phase!=='task'||currentTask(s))return false;
 for(const d of cards)if(d.opens===s.scene&&!s.opened.includes(d.id))s.opened.push(d.id);
 if(s.scene===10)s.phase='early';else if(s.scene===12)s.phase='late';else if(s.scene===5)s.phase='note';else nextScene(s);return true}
export function leaveGate(s,verdicts){
 if(s.phase==='note'){nextScene(s);return true}
 if(!['early','late'].includes(s.phase))return false;
 const early=s.phase==='early',needed=early?verdicts.slice(0,4):verdicts;
 if(!s.assignment.preview&&!needed.every(v=>verdictOK(s,v)))return false;
 if(early)s.early={verdicts:structuredClone(s.verdicts),opened:[...s.opened],correct:needed.filter(v=>verdictOK(s,v)).length,at:new Date().toISOString(),teacherPreview:s.assignment.preview};
 nextScene(s);return true;
}
// Original indices remain stable for sessions created before the presentation edit.
export function storyBeatIndex(s,scenes){
 const beats=scenes[s.scene-1].beats;
 if(!beats[s.beat].skip)return s.beat;
 if(s.phase==='story'){
  const next=beats.findIndex((b,i)=>i>s.beat&&!b.skip);
  if(next>=0)return next;
 }
 for(let i=s.beat-1;i>=0;i--)if(!beats[i].skip)return i;
 return 0;
}
export function nextVisibleBeat(s,scenes){
 const beats=scenes[s.scene-1].beats,shown=storyBeatIndex(s,scenes);
 return beats.findIndex((b,i)=>i>shown&&!b.skip);
}
export function advanceStory(s,scenes,cards){
 if(s.phase!=='story')return false;
 const next=nextVisibleBeat(s,scenes);
 if(next>=0){s.beat=next;return true}
 // Keep the original terminal index, including legacy skipped remarks.
 s.beat=scenes[s.scene-1].beats.length-1;
 if(s.scene===13){s.phase='credits';s.completedAt??=new Date().toISOString();return true}
 s.phase='task';if(!ensureDraft(s))completePoint(s,cards);return true;
}
export function validateSave(s,scenes,cards,verdicts){
 if(!s||s.version!==1||typeof s.id!=='string'||!/^[a-f0-9-]{36}$/i.test(s.id)||!Number.isInteger(s.scene)||s.scene<1||s.scene>13||!Number.isInteger(s.beat)||s.beat<0||s.beat>=scenes[s.scene-1].beats.length||!['story','task','note','early','late','credits','album','done'].includes(s.phase))throw Error('Повреждённая сессия.');
 const a=s.assignment,expected=assignBank(a.bank,a.seed,a.preview);
 if(JSON.stringify(a.selected)!==JSON.stringify(expected.selected)||JSON.stringify(a.points)!==JSON.stringify(expected.points))throw Error('Нарушен порядок задания.');
 const done=s.phase==='task'||s.phase==='story'?s.scene-1:s.scene;
 const opened=cards.filter(e=>e.opens<=done).map(e=>e.id);
 if(JSON.stringify(opened)!==JSON.stringify(s.opened))throw Error('Нарушен порядок открытия улик.');
 if(typeof s.alias!=='string'||s.alias.length>40||!Number.isInteger(s.album)||s.album<0||s.album>7||!s.results||typeof s.results!=='object'||!s.verdicts||!s.verdictDrafts||typeof s.note!=='string'||!Number.isInteger(s.storyHints)||!s.draft||typeof s.draft.value!=='string'||!Array.isArray(s.draft.selected)||!s.times||Object.values(s.times).some(n=>typeof n!=='number'||!Number.isFinite(n)||n<0))throw Error('Повреждены данные отчёта.');
 for(const [id,r] of Object.entries(s.results)){
  const t=a.bank.tasks.find(x=>x.id===id),slot=a.points.findIndex(xs=>xs.includes(id));
  if(!t||slot<0||slot>=s.scene||typeof r.solved!=='boolean'||!Array.isArray(r.attempts)||!Array.isArray(r.hints)||!Number.isFinite(r.seconds)||r.seconds<0||r.hints.some((h,i)=>h!==i+1||h>t.hints.length))throw Error('Повреждён результат задачи.');
  let correct=false;
  for(const att of r.attempts){if(correct||!att||!['correct','wrong','format'].includes(att.status)||!(typeof att.value==='string'||Array.isArray(att.value))||typeof att.at!=='string')throw Error('Повреждена попытка.');
   const status=t.type==='manual'&&r.manual?'correct':check(t,att.value);if(status!==att.status)throw Error('Некорректный результат проверки.');correct=att.status==='correct';
  }
  if(r.solved!==correct||r.manual&&t.type!=='manual')throw Error('Некорректный зачёт.');
 }
 for(let i=0;i<Math.min(done,12);i++)for(const id of a.points[i])if(!result(s,id)?.solved)throw Error('Нельзя пропустить учебную точку.');
 for(const [id,r] of Object.entries(s.verdicts)){const v=verdicts.find(x=>x.id===id);if(!v||!Number.isInteger(r.option)||!v.options[r.option]||!Array.isArray(r.evidence)||!r.evidence.every(e=>opened.includes(e)))throw Error('Повреждена версия.')}
 for(const [id,r] of Object.entries(s.verdictDrafts)){const v=verdicts.find(x=>x.id===id);if(!v||!Number.isInteger(r.option)||r.option<-1||r.option>=v.options.length||!Array.isArray(r.evidence)||!r.evidence.every(e=>opened.includes(e)))throw Error('Повреждён черновик версии.');}
 if(s.scene>=11&&(!s.early||!Array.isArray(s.early.opened)||s.early.opened.join(',')!==cards.filter(e=>e.opens<=10).map(e=>e.id).join(',')||!a.preview&&(s.early.correct!==4||!verdicts.slice(0,4).every(v=>verdictOK({verdicts:s.early.verdicts,opened:s.early.opened},v)))))throw Error('Отсутствует корректная ранняя версия.');
 if(s.scene>=13&&!a.preview&&!verdicts.every(v=>verdictOK(s,v)))throw Error('Не завершены выводы.');
 if(['credits','album','done'].includes(s.phase)&&(s.scene!==13||s.beat!==scenes[12].beats.length-1||!s.completedAt))throw Error('Неверный финал.');
 if(s.phase==='task'&&s.scene>12||s.phase==='note'&&s.scene!==5||s.phase==='early'&&s.scene!==10||s.phase==='late'&&s.scene!==12)throw Error('Неверный этап.');
 return s;
}
