// IndexedDB: every state change and active pointer share a transaction.
// Owner/revision checked inside the same readwrite transaction; never use localStorage for the bank.
const STORAGE_DB='urock-bulochki-draft-v01';
let dbPromise;
export function openDB(){
 if(!globalThis.indexedDB)return Promise.reject(Error('IndexedDB недоступна.'));
 if(!dbPromise)dbPromise=new Promise((ok,no)=>{const r=indexedDB.open(STORAGE_DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('Хранилище занято.'))}).catch(e=>{dbPromise=null;throw e});
 return dbPromise;
}
export function readRecord(db,key){return new Promise((ok,no)=>{const tx=db.transaction('records','readonly'),r=tx.objectStore('records').get(key);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
export function writeRecord(db,key,value){return new Promise((ok,no)=>{const tx=db.transaction('records','readwrite');tx.objectStore('records').put(value,key);tx.oncomplete=()=>ok(value);tx.onabort=tx.onerror=()=>no(tx.error||Error('Не удалось записать.'))})}
export function changedRecord(previous,owner,expected,action,state){
 if(action==='new'){if(previous)throw Error('Сессия с таким ID уже существует.');return {owner,rev:1,state:structuredClone(state)}}
 if(!previous)throw Error('Сохранение не найдено.');
 if(action==='claim'){
  if(previous.owner&&previous.owner!==owner)throw Error('Другая вкладка управляет сессией. Требуется явное переключение.');
  return {...previous,owner,rev:previous.rev+1};
 }
 if(action==='takeover')return {...previous,owner,rev:previous.rev+1};
 if(previous.owner!==owner||previous.rev!==expected)throw Error('Владелец или версия изменились. Сохраните резервную копию и примите управление.');
 if(action==='release')return {...previous,owner:null,rev:previous.rev+1};
 if(action==='save')return {owner,rev:previous.rev+1,state:structuredClone(state)};
 throw Error('Неизвестная операция.');
}
export function sessionTransaction(db,id,owner,expected,action,state){
 return new Promise((ok,no)=>{const tx=db.transaction('records','readwrite'),os=tx.objectStore('records'),key='session:'+id,req=os.get(key);let result,err;
 req.onsuccess=()=>{try{result=changedRecord(req.result,owner,expected,action,state);os.put(result,key);if(action!=='release')os.put(id,'active');if(action==='new'){const list=os.get('sessions');list.onsuccess=()=>os.put([...new Set([...(list.result||[]),id])],'sessions');}}catch(e){err=e;tx.abort()}};
 tx.oncomplete=()=>ok(result);tx.onabort=tx.onerror=()=>no(err||tx.error||Error('Запись не завершена.'))});
}

// Delete the record, its list entry and its active pointer in one transaction.
// A list row's revision is a safety token, not permission to delete another
// tab's save. Never acquire/take over ownership implicitly for deletion.
export function deleteSession(db,id,owner,expected){
 return new Promise((ok,no)=>{
  const tx=db.transaction('records','readwrite'),os=tx.objectStore('records'),key='session:'+id;
  let remaining,err;
  const req=os.get(key);
  req.onsuccess=()=>{try{
   const previous=req.result;
   if(!previous)throw Error('Сессия уже удалена.');
   if(previous.owner&&previous.owner!==owner)throw Error('Сессией управляет другая вкладка. Примите управление, прежде чем удалять.');
   if(previous.rev!==expected)throw Error('Сессия изменилась. Проверьте обновлённый список и повторите удаление.');
   const list=os.get('sessions'),active=os.get('active');
   list.onsuccess=()=>{remaining=(list.result||[]).filter(x=>x!==id);os.put(remaining,'sessions')};
   active.onsuccess=()=>{if(active.result===id)os.delete('active')};
   os.delete(key);
  }catch(e){err=e;tx.abort()}};
  tx.oncomplete=()=>ok(remaining);
  tx.onabort=tx.onerror=()=>no(err||tx.error||Error('Не удалось удалить сессию.'));
 });
}
