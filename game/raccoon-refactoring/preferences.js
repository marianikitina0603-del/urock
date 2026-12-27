/* Browser-local display/sound preferences; never part of teacher reports. */
const Prefs=(()=>{
 const key='urock-raccoon-ui-v1',defaults={music:true,effects:true,musicVolume:22,effectsVolume:35,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,glow:true,accessList:false,scale:100};
 let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{};if(!Object.hasOwn(saved,'effects')&&localStorage.getItem('raccoon-theatre-sound')==='off')saved.effects=false}catch{}
 const state={...defaults};
 function cleaned(k,v){if(typeof defaults[k]==='boolean')return typeof v==='boolean'?v:defaults[k];if(k==='scale')return [100,115,130].includes(v)?v:100;return typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(100,v)):defaults[k]}
 for(const k of Object.keys(defaults))if(Object.hasOwn(saved,k))state[k]=cleaned(k,saved[k]);
 const listeners=new Set();
 function set(k,v){if(!Object.hasOwn(defaults,k))return;state[k]=cleaned(k,v);try{localStorage.setItem(key,JSON.stringify(state))}catch{};listeners.forEach(fn=>fn(k,state[k]))}
 return {get:k=>state[k],set,snapshot:()=>({...state}),subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn)}};
})();
