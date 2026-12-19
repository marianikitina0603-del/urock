import {cases,endings,opening,events,followups,chapters} from '../data/story.js';
import {schedule,validateBank} from './task-engine.js';
export const clone=x=>JSON.parse(JSON.stringify(x));
export function createSession(bank,seed=Math.floor(Math.random()*4294967296)){
 validateBank(bank);return {version:1,id:globalThis.crypto.randomUUID(),seed,bank:clone(bank),plan:schedule(bank,seed),pos:0,caseChoices:{},history:[],team:[],pending:clone(opening),flags:[],clues:[],followupsSeen:[],results:{},draft:'',selected:[],hintCount:0,feedback:'',eventIdsSeen:[],ending:null,viewEnding:null,createdAt:new Date().toISOString()};
}
export const chapter=s=>chapters.findIndex(c=>s.pos<c[2])===-1?4:chapters.findIndex(c=>s.pos<c[2]);
export const activeTask=s=>{const p=s.plan.find(p=>p.after<=s.pos&&!s.results[p.id]?.solved);return p?s.bank.tasks.find(t=>t.id===p.id):null};
export const joined=s=>s.pos>=13?10:s.pos>=8?9:7;
export function advanceChat(s){if(!s.pending.length)return false;s.team.push(s.pending.shift());return true}
export function completeCase(s,actionId){
 if(s.pending.length||activeTask(s)||s.pos>=19)return false;
 const c=cases[s.pos],a=c.actions.find(a=>a.id===actionId);if(!a||s.caseChoices[c.id])return false;
 s.caseChoices[c.id]=a.id;s.history.push({id:c.id,client:c.client,prompt:c.prompt,action:a.label,reply:a.reply});if(a.flag&&!s.flags.includes(a.flag))s.flags.push(a.flag);
 s.pos++;s.pending.push(...clone(events[s.pos]||[]));
 if([8,11,13].includes(s.pos))s.clues.push([8,11,13].indexOf(s.pos));
 for(const k of Object.keys(followups))if(s.flags.includes(k)&&!s.followupsSeen.includes(k)&&!c.actions.some(x=>x.flag===k)){
   s.followupsSeen.push(k);s.pending.push(followups[k]);
 }
 s.eventIdsSeen.push(a.id);return true;
}
export function finish(s,index){
 if(s.pos!==19&&s.pos!==20||s.pending.length||activeTask(s)||!endings[index])return false;
 if(s.pos===19){s.pos=20;s.ending=index;s.caseChoices['20']='ending-'+index;s.eventIdsSeen.push('ending-'+index);s.history.push({id:'20',client:cases[19].client,prompt:cases[19].prompt,action:endings[index].label,reply:endings[index].description})}
 s.viewEnding=index;return true;
}
export function validateSession(s){
 if(!s||s.version!==1||typeof s.id!=='string'||['__proto__','constructor','prototype'].includes(s.id)||!Number.isInteger(s.seed)||!Number.isInteger(s.pos)||s.pos<0||s.pos>20)throw Error('Неверная версия или позиция сессии.');
 validateBank(s.bank);
 if(JSON.stringify(s.plan)!==JSON.stringify(schedule(s.bank,s.seed)))throw Error('Повреждён порядок заданий.');
 if(!Array.isArray(s.history)||s.history.length!==s.pos||!Array.isArray(s.team)||!Array.isArray(s.pending)||!Array.isArray(s.flags)||!Array.isArray(s.clues)||!Array.isArray(s.followupsSeen)||!Array.isArray(s.eventIdsSeen)||!s.results||!s.caseChoices||!Array.isArray(s.selected)||typeof s.draft!=='string'||!Number.isInteger(s.hintCount))throw Error('Повреждена история сессии.');
 for(let i=0;i<Math.min(s.pos,19);i++)if(!cases[i].actions.some(a=>a.id===s.caseChoices[cases[i].id])||s.history[i]?.id!==cases[i].id)throw Error('Неверная история заявок.');
 if(![...s.team,...s.pending].every(x=>Array.isArray(x)&&x.length===2&&x.every(t=>typeof t==='string')))throw Error('Повреждён чат.');
 for(const [id,r] of Object.entries(s.results)){if(!s.plan.some(p=>p.id===id)||!r||!Array.isArray(r.attempts)||!Array.isArray(r.hints)||typeof r.solved!=='boolean'||!Number.isFinite(r.seconds))throw Error('Повреждён отчёт.')}
 if(s.pos===20&&(!endings[s.ending]||!endings[s.viewEnding]||s.plan.some(p=>!s.results[p.id]?.solved)))throw Error('Повреждён финал.');
 return s;
}
