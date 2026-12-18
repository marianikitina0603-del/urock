// Minimal DOM adapter for deterministic tests of actual event handlers; not a browser/layout engine.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
class N {
 constructor(tag='',text=''){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.style={};this.dataset={};this.listeners={};this._text=text;this.className='';this.value='';this.disabled=false;this.checked=false;this.hidden=false;this.scrollTop=0;this.classList={add:(s)=>{this.className+=' '+s},toggle:(s,v)=>{const a=this.className.split(/\s+/).filter(x=>x&&x!==s);if(v)a.push(s);this.className=a.join(' ')}}}
 append(...nodes){for(const x of nodes.flat(Infinity))this.children.push(x instanceof N?x:new N('#text',String(x)))}
 replaceChildren(...x){this.children=[];this._text='';this.append(...x)}
 setAttribute(k,v){this.attributes[k]=String(v);if(k==='id')this.id=String(v);if(k==='data-focus')this.dataset.focus=String(v);if(k==='class')this.className=String(v)}
 getAttribute(k){return this.attributes[k]??null}
 removeAttribute(k){delete this.attributes[k]}
 addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
 dispatch(k){for(const f of this.listeners[k]||[])f({target:this})}
 click(){if(!this.disabled){this.focus();this.dispatch('click')}}
 focus(){if(this.document)this.document.activeElement=this}
 set textContent(x){this.children=[];this._text=String(x)}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('')}
 get firstChild(){return this.children[0]}
 querySelectorAll(s){let a=[];const match=n=>s==='[data-focus]'?n.dataset.focus!==undefined:s.startsWith('[data-focus="')?n.dataset.focus===s.slice(13,-2):s.startsWith('.')?n.className.split(/\s+/).includes(s.slice(1)):s.startsWith('#')?n.id===s.slice(1):n.tagName===s.toUpperCase();const walk=n=>{for(const c of n.children){if(match(c))a.push(c);walk(c)}};walk(this);return a}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 showModal(){this.open=true}close(){this.open=false;this.dispatch('close')}
}
function createHarness(initial=null,storageBlocked=false){
 const doc=new N('document');doc.body=new N('body');doc.append(doc.body);doc.activeElement=doc.body;
 doc.createElement=(tag)=>{const n=new N(tag);n.document=doc;return n};doc.createElementNS=(_,tag)=>doc.createElement(tag);doc.createTextNode=t=>new N('#text',t);
 doc.getElementById=id=>doc.querySelector('#'+id);for(const id of ['top','storage-warning','screen','notice','dialog']){const n=doc.createElement(id==='dialog'?'dialog':'div');n.id=id;doc.body.append(n)}
 let raw=initial,errors=[],interval=null;
 const ctx={document:doc,Node:N,console:{log:console.log,error:e=>errors.push(String(e?.stack||e))},TextEncoder,Blob,URL,setTimeout:f=>0,setInterval:f=>{interval=f;return 1},clearInterval:()=>{interval=null},localStorage:{getItem:k=>{if(storageBlocked)throw Error('blocked');return raw},setItem:(k,v)=>{if(storageBlocked)throw Error('blocked');raw=v}},window:{scrollTo(){},matchMedia:()=>({matches:true}),addEventListener(){},confirm:()=>true,scrollY:0}};
 ctx.globalThis=ctx;vm.createContext(ctx);
 for(const f of ['data','math','engine','ui','main'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js',f+'.js'),'utf8'),ctx,{filename:f+'.js'});
 function find(key){return doc.querySelectorAll('[data-focus]').find(n=>n.dataset.focus===key&&!n.disabled)}
 function click(key){const n=find(key);if(!n)throw Error('Нет кнопки '+key+'; '+doc.getElementById('screen').textContent.slice(0,250));n.click();if(errors.length)throw Error(errors.at(-1))}
 function fill(key,value,event='input'){const n=find(key);if(!n)throw Error('Нет поля '+key);n.value=String(value);n.dispatch(event);if(errors.length)throw Error(errors.at(-1))}
 function clickText(text){const n=doc.querySelectorAll('button').find(n=>n.textContent===text&&!n.disabled);if(!n)throw Error('Нет кнопки '+text);n.click();if(errors.length)throw Error(errors.at(-1))}
 function saved(){return JSON.parse(raw)}
 function tick(){if(interval)interval()}
 return {ctx,doc,find,click,fill,clickText,saved,tick,errors,raw:()=>raw,text:()=>doc.getElementById('screen').textContent}
}
module.exports={createHarness}
