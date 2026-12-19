let dbPromise;
function open(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
  const req=indexedDB.open('urock-new-year-support',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('records');
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Хранилище занято'));
 });return dbPromise;
}
export async function read(key){let db=await open();return new Promise((ok,no)=>{const r=db.transaction('records').objectStore('records').get(key);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
export async function write(key,value){let db=await open();return new Promise((ok,no)=>{const tx=db.transaction('records','readwrite');tx.objectStore('records').put(value,key);tx.oncomplete=ok;tx.onerror=()=>no(tx.error);tx.onabort=()=>no(tx.error)})}
