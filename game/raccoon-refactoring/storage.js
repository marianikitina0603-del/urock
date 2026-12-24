/* IndexedDB: every progress write is revision-checked in a readwrite transaction.
   Web Locks gives exclusive writer, with an IDB fencing lease fallback. */
class ProgressStore{
 constructor(){this.owner=crypto.randomUUID();this.db=null;this.fence=null;this.memory=false;this.locked=false;this.chain=Promise.resolve()}
 async open(){
  this.db=await new Promise((ok,no)=>{const r=indexedDB.open('urock-raccoon-p0',1);r.onupgradeneeded=()=>{r.result.createObjectStore('progress');r.result.createObjectStore('meta')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('Хранилище заблокировано другой вкладкой.'))});
  this.db.onversionchange=()=>{this.db.close();this.locked=false};
  if(navigator.locks){await new Promise((resolve,reject)=>{navigator.locks.request('urock-raccoon-p0-writer',{ifAvailable:true},async lock=>{if(!lock){resolve();return}this.locked=true;resolve();await new Promise(r=>this.release=r)}).catch(reject)})}
  else {await this.lease();this.heartbeat=setInterval(()=>{if(this.locked)this.lease().catch(()=>this.locked=false)},5000)}
  return this.read();
 }
 async lease(){
  const db=this.db;return new Promise((ok,no)=>{const tx=db.transaction('meta','readwrite'),s=tx.objectStore('meta'),r=s.get('lease');r.onsuccess=()=>{let prev=r.result,now=Date.now();if(prev&&prev.owner!==this.owner&&prev.expires>now){this.locked=false;return}if(this.fence!=null&&prev?.fence!==this.fence){this.locked=false;return}this.fence=prev?.owner===this.owner?prev.fence:(prev?.fence||0)+1;s.put({owner:this.owner,fence:this.fence,expires:now+20000},'lease');this.locked=true};tx.oncomplete=()=>ok(this.locked);tx.onabort=tx.onerror=()=>no(tx.error||Error('Lease'))})
 }
 read(){if(this.memory)return Promise.resolve(this.mem||null);return new Promise((ok,no)=>{const q=this.db.transaction('progress').objectStore('progress').get('current');q.onsuccess=()=>ok(q.result||null);q.onerror=()=>no(q.error)})}
 async write(next,expected,replace=false,operationId=null){
  if(this.memory){this.mem=structuredClone(next);return next}
  if(!this.locked)throw Error('Другая вкладка — только чтение.');
  return new Promise((ok,no)=>{
   const tx=this.db.transaction(['progress','meta'],'readwrite'),s=tx.objectStore('progress');let fault=null,result=next;
   const fail=m=>{fault=Error(m);tx.abort()};
   const proceed=()=>{const r=s.get('current');r.onsuccess=()=>{const old=r.result;if(operationId&&old?.operations?.includes(operationId)){result=old;return}if(!replace&&(old?.assignmentId!==next.assignmentId||old?.revision!==expected)){fail('Конфликт revision. Перечитайте прогресс.');return}if(replace&&old?.revision!==expected){fail('Прогресс изменился. Перечитайте данные.');return}s.put(structuredClone(next),'current')}};
   if(navigator.locks)proceed();else{const r=tx.objectStore('meta').get('lease');r.onsuccess=()=>{if(r.result?.owner!==this.owner||r.result?.fence!==this.fence||r.result.expires<=Date.now()){this.locked=false;fail('Потерян владелец записи.');return}proceed()}}
   tx.oncomplete=()=>ok(result);tx.onerror=tx.onabort=()=>no(fault||tx.error||Error('Запись отменена'));
  })
 }
}
