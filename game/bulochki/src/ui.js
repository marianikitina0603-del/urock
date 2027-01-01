export const el=(tag,attrs={},...children)=>{
 const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){
 if(v==null)continue;if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else if(k.startsWith('on')&&typeof v==='function')n.addEventListener(k.slice(2),v);else if(['checked','disabled','value','hidden','selected'].includes(k))n[k]=v;else n.setAttribute(k,String(v))}
 for(const c of children.flat(Infinity))if(c!=null&&c!==false)n.append(c instanceof Node?c:document.createTextNode(String(c)));return n;
};
export const div=(c,...x)=>el('div',{class:c},x),p=(t,c='')=>el('p',{class:c},t),h=(n,t)=>el('h'+n,{},t),btn=(t,fn,c='',disabled=false,attrs={})=>el('button',{type:'button',class:c,onclick:fn,disabled,...attrs},t);
export function field(label,control,hint){return el('label',{class:'field'},label,control,hint?p(hint,'muted'):null)}
export const input=(v,fn,attr={})=>el('input',{value:v,oninput:e=>fn(e.target.value),...attr});
export const textarea=(v,fn,attr={})=>el('textarea',{value:v,oninput:e=>fn(e.target.value),...attr});
export function select(v,options,fn){return el('select',{onchange:e=>fn(e.target.value)},Object.entries(options).map(([k,t])=>el('option',{value:k,selected:k===v},t)))}
export function download(name,data,type='application/json'){const a=el('a',{href:URL.createObjectURL(new Blob([data],{type})),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
export async function upload(accept){return new Promise(ok=>{const f=el('input',{type:'file',accept});f.addEventListener('change',()=>ok(f.files?.[0]||null));f.addEventListener('cancel',()=>ok(null));f.click()})}
