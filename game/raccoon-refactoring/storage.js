/* IndexedDB: every progress write is revision-checked in a readwrite transaction.
   Web Locks gives exclusive writer, with an IDB fencing lease fallback.
   P0 keeps one inactive opposite-role snapshot; an assignment catalogue is P1. */
class StorageFault extends Error{
 constructor(code,message){super(message);this.code=code}
}
function storageCode(e){return e?.code&&typeof e.code==='string'?e.code:e?.name==='QuotaExceededError'?'QUOTA':e?.name==='VersionError'?'VERSION':e?.name==='InvalidStateError'?'VERSION':['AbortError','UnknownError','TransactionInactiveError'].includes(e?.name)?'TEMPORARY':'UNAVAILABLE'}
class ProgressStore{
 constructor(){this.owner=crypto.randomUUID();this.db=null;this.fence=null;this.memory=false;this.locked=false;this.memRoles={};this.invalidated=false}
 async open(){
  this.db=await new Promise((ok,no)=>{const r=indexedDB.open('urock-raccoon-p0',1);let blocked=false;r.onupgradeneeded=()=>{r.result.createObjectStore('progress');r.result.createObjectStore('meta')};r.onsuccess=()=>{if(blocked)r.result.close();else ok(r.result)};r.onerror=()=>no(r.error);r.onblocked=()=>{blocked=true;no(new StorageFault('BLOCKED','Хранилище заблокировано другой вкладкой.'))}});
  this.db.onversionchange=()=>{this.invalidated=true;this.db.close();this.locked=false;this.release?.();clearInterval(this.heartbeat)};
  if(navigator.locks){await new Promise((resolve,reject)=>{navigator.locks.request('urock-raccoon-p0-writer',{ifAvailable:true},async lock=>{if(!lock){resolve();return}this.locked=true;resolve();await new Promise(r=>this.release=r)}).catch(reject)})}
  else {await this.lease();this.heartbeat=setInterval(()=>{if(this.locked)this.lease().catch(()=>this.locked=false)},5000)}
  return this.read();
 }
 async lease(){
  const db=this.db;return new Promise((ok,no)=>{const tx=db.transaction('meta','readwrite'),s=tx.objectStore('meta'),r=s.get('lease');let nextFence=null;r.onsuccess=()=>{let prev=r.result,now=Date.now();if(prev&&prev.owner!==this.owner&&prev.expires>now)return;if(this.fence!=null&&prev?.fence!==this.fence)return;nextFence=prev?.owner===this.owner?prev.fence:(prev?.fence||0)+1;s.put({owner:this.owner,fence:nextFence,expires:now+20000},'lease')};tx.oncomplete=()=>{this.locked=nextFence!==null;if(this.locked)this.fence=nextFence;ok(this.locked)};tx.onabort=tx.onerror=()=>{this.locked=false;no(tx.error||Error('Lease'))}})
 }
 read(key='current'){if(this.memory)return Promise.resolve(key==='current'?this.mem||null:this.memRoles[key]||null);return new Promise((ok,no)=>{const q=this.db.transaction('progress').objectStore('progress').get(key);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>no(q.error)})}
 roleKey(isDemo){return isDemo?'archived-demo':'archived-study'}
 readRole(isDemo){return this.read(this.roleKey(isDemo))}
 async write(next,expected,replace=false,operationId=null,expectedId=null){
  if(this.invalidated)throw new StorageFault('VERSION','Версия хранилища изменилась. Перезагрузите страницу.');
  if(this.memory){const old=this.mem;if(replace&&old&&old.isDemo!==next.isDemo)this.memRoles[this.roleKey(old.isDemo)]=structuredClone(old);if(replace)delete this.memRoles[this.roleKey(next.isDemo)];this.mem=structuredClone(next);return next}
  if(!this.locked)throw new StorageFault('WRITER','Другая вкладка — только чтение.');
  return new Promise((ok,no)=>{
   const tx=this.db.transaction(['progress','meta'],'readwrite'),s=tx.objectStore('progress');let fault=null,result=next;
   const fail=(code,m)=>{fault=new StorageFault(code,m);tx.abort()};
   const proceed=()=>{const r=s.get('current');r.onsuccess=()=>{const old=r.result;if(operationId&&old?.assignmentId===next.assignmentId&&old.operations.includes(operationId)){result=old;return}if((old?.assignmentId??null)!==(replace?expectedId:next.assignmentId)||old?.revision!==expected){fail('REVISION','Конфликт revision. Перечитайте прогресс.');return}if(replace){if(old&&old.isDemo!==next.isDemo)s.put(structuredClone(old),this.roleKey(old.isDemo));s.delete(this.roleKey(next.isDemo))}s.put(structuredClone(next),'current')}};
   if(navigator.locks)proceed();else{const r=tx.objectStore('meta').get('lease');r.onsuccess=()=>{if(r.result?.owner!==this.owner||r.result?.fence!==this.fence||r.result.expires<=Date.now()){this.locked=false;fail('WRITER','Потерян владелец записи.');return}proceed()}}
   tx.oncomplete=()=>ok(result);tx.onerror=tx.onabort=()=>no(fault||tx.error||Error('Запись отменена'));
  })
 }
}
