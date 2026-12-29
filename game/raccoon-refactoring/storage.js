/* P1 catalogue: immutable bank snapshots/resources, per-assignment fencing.
   The original v1 progress store is retained as a migration reserve. */
class StorageFault extends Error{constructor(code,message){super(message);this.code=code}}
function storageCode(e){return e?.code&&typeof e.code==='string'?e.code:e?.name==='QuotaExceededError'?'QUOTA':e?.name==='VersionError'?'VERSION':e?.name==='InvalidStateError'?'VERSION':['AbortError','UnknownError','TransactionInactiveError'].includes(e?.name)?'TEMPORARY':'UNAVAILABLE'}
// A broken record is different from an unavailable database. Only the former
// is isolated; transaction/permission/blocked failures must still surface.
const damagedRecord=message=>new StorageFault('CORRUPT',message);
const recordID=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const snapshotID=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function dataFault(e,message){if(e instanceof StorageFault||e instanceof DOMException&&!['DataError','InvalidCharacterError'].includes(e.name))throw e;throw damagedRecord(message)}
const request=q=>new Promise((ok,no)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const done=tx=>new Promise((ok,no)=>{tx.oncomplete=ok;tx.onabort=tx.onerror=()=>no(tx.error||new Error('Транзакция отменена'))});
async function digestBytes(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b=>b.toString(16).padStart(2,'0')).join('')}
// RFC 8785 permits I-JSON values only. Keep the legacy P0 bank hash
// unchanged, but reject malformed UTF-16 and non-JSON values in new manifests.
function assertIJSON(value){
 if(typeof value==='string'){for(let i=0;i<value.length;i++){const n=value.charCodeAt(i);if(n>=0xd800&&n<=0xdbff){const k=value.charCodeAt(++i);if(!(k>=0xdc00&&k<=0xdfff))throw Error('Некорректный Unicode в снимке.')}else if(n>=0xdc00&&n<=0xdfff)throw Error('Некорректный Unicode в снимке.')}return}
 if(value===null||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value))return;
 if(Array.isArray(value)){for(const v of value)assertIJSON(v);return}
 if(value&&typeof value==='object'){for(const [k,v] of Object.entries(value)){assertIJSON(k);assertIJSON(v)}return}
 throw Error('Некорректное JSON-значение в снимке.')
}
async function packSnapshot(bank){
 assertIJSON(bank);
 const manifest={schemaVersion:1,adapterVersion:'urock-sheep-v1',checkerVersion:1,bank:structuredClone(bank)},resources=new Map();
 for(const t of manifest.bank.tasks)for(const im of t.images){
  const m=/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(im.dataUrl);if(!m)throw Error('Недопустимый формат ресурса');
  const raw=atob(m[2]),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),hash=await digestBytes(bytes),canonical=btoa(raw);
  resources.set(hash,{hash,base64:canonical,bytes:bytes.length});delete im.dataUrl;im.resourceHash=hash;im.mime=m[1];if(canonical!==m[2])im.encodingVariant=m[2];
 }
 return {key:await Refactor.hash(manifest),manifest,resources};
}
async function unpackSnapshot(manifest,getResource){
 const bank=structuredClone(manifest.bank);
 for(const t of bank.tasks)for(const im of t.images){if(!snapshotID(im?.resourceHash))throw Error('Некорректная ссылка ресурса');const r=await getResource(im.resourceHash);if(!r)throw Error('Ресурс снимка отсутствует');im.dataUrl='data:'+im.mime+';base64,'+(im.encodingVariant||r.base64);delete im.resourceHash;delete im.mime;delete im.encodingVariant}
 return bank
}
class ProgressStore{
 constructor(){this.owner=crypto.randomUUID();this.db=null;this.fence=null;this.memory=false;this.locked=false;this.invalidated=false;this.currentId=null;this.bankCache=new Map();this.memMap=new Map();this.damaged=[]}
 async tx(names,mode,fn){if(this.invalidated)throw new StorageFault('VERSION','Версия хранилища изменилась. Обновите игру.');if(!this.db)throw new StorageFault('NOT_READY','Хранилище ещё не открыто. Дождитесь загрузки игры.');const t=this.db.transaction(names,mode),finish=done(t);try{const r=await fn(t);await finish;return r}catch(e){try{t.abort()}catch{}await finish.catch(()=>{});throw e}}
 async get(name,key){return this.tx([name],'readonly',t=>request(t.objectStore(name).get(key)))}
 async open(){
  this.db=await new Promise((ok,no)=>{const r=indexedDB.open('urock-raccoon-p0',2);let blocked=false;r.onupgradeneeded=()=>{for(const n of ['progress','meta','assignments','snapshots','resources','labels'])if(!r.result.objectStoreNames.contains(n))r.result.createObjectStore(n)};r.onsuccess=()=>{if(blocked)r.result.close();else ok(r.result)};r.onerror=()=>no(r.error);r.onblocked=()=>{blocked=true;no(new StorageFault('BLOCKED','Хранилище заблокировано другой вкладкой.'))}});
  this.db.onversionchange=()=>{this.invalidated=true;this.locked=false;this.release?.();clearInterval(this.heartbeat);this.db.close()};
  await this.migrate();
  const id=await this.get('meta','active-assignment'),all=await this.list();
  const candidates=[...all.filter(a=>a.assignmentId===id),...all.filter(a=>a.assignmentId!==id)];
  for(const a of candidates){
   try{const restored=await this.select(a.assignmentId);if(restored)return restored}
   catch(e){if(storageCode(e)!=='CORRUPT')throw e;await this.releaseCurrent();this.currentId=null}
  }
  this.locked=true;return null
 }
 async migrate(){
  if(await this.get('meta','migrated-v2'))return;
  const keys=['current','archived-demo','archived-study'];
  const old=await this.tx(['progress'],'readonly',async t=>{const s=t.objectStore('progress');return Promise.all(keys.map(k=>request(s.get(k))))});
  const entries=[],isolated=[];
  for(const [i,a] of old.entries()){
   if(a===undefined)continue;
   try{
    if(!Refactor.verifySnapshot(a)||await Refactor.hash(a.bank)!==a.bankHash)throw Error('Старое сохранение не прошло проверку.');
    entries.push({key:keys[i],a,packed:await packSnapshot(a.bank)})
   }catch(e){
    // No deletion or rewriting of the original v1 reserve. A bad item must
    // not prevent the independently valid entries from being migrated.
    if(e instanceof StorageFault||e instanceof DOMException&&!['DataError','InvalidCharacterError'].includes(e.name))throw e;
    isolated.push({key:keys[i],reason:'Старое сохранение не прошло проверку.'});
   }
  }
  await this.tx(['assignments','snapshots','resources','meta','labels'],'readwrite',async t=>{
   const meta=t.objectStore('meta');if(await request(meta.get('migrated-v2')))return;
   for(const {a,packed} of entries){if(await request(t.objectStore('assignments').get(a.assignmentId))!==undefined)continue;this.putPacked(t,a,packed);}
   const current=entries.find(x=>x.key==='current');
   if(current&&!await request(meta.get('active-assignment')))meta.put(current.a.assignmentId,'active-assignment');
   meta.put(isolated,'migration-quarantine-v1');meta.put(true,'migrated-v2')
  })
 }
 putPacked(t,a,packed){
  const {bank,nickname,...record}=a;record.snapshotKey=packed.key;t.objectStore('snapshots').put(packed.manifest,packed.key);for(const [hash,r] of packed.resources)t.objectStore('resources').put(r,hash);
  t.objectStore('assignments').put(record,a.assignmentId);if(nickname)t.objectStore('labels').put(nickname,a.assignmentId);
 }
 async list(){
  if(this.memory){this.damaged=[];const rows=[...this.memMap.values()];if(this.mem&&!rows.some(a=>a.assignmentId===this.mem.assignmentId))rows.push(this.mem);return rows.map(a=>({...a,bank:undefined,title:a.bank.title,nickname:a.nickname||''}))}
  const [records,keys,legacy]=await this.tx(['assignments','meta'],'readonly',async t=>Promise.all([request(t.objectStore('assignments').getAll()),request(t.objectStore('assignments').getAllKeys()),request(t.objectStore('meta').get('migration-quarantine-v1'))]));
  const valid=[],isolated=[];
  for(const [i,r] of records.entries()){
   const key=keys[i];
   try{
    const a=await this.hydrate(r,key,true,false);
    const {bank,...entry}=a;valid.push({...entry,title:bank.title});
   }catch(e){
    if(storageCode(e)!=='CORRUPT')throw e;
    const label=await this.get('labels',key);
    isolated.push({source:'assignments',key,title:typeof label==='string'&&label.trim()?label.slice(0,80):'Повреждённое назначение',reason:e.message})
   }
  }
  if(Array.isArray(legacy))for(const item of legacy){
   if(!item||!['current','archived-demo','archived-study'].includes(item.key))continue;
   isolated.push({source:'progress',key:item.key,title:({'current':'Текущее старое сохранение','archived-demo':'Старое демо','archived-study':'Старое учебное назначение'})[item.key],reason:'Старое сохранение не прошло проверку.'})
  }
  this.damaged=isolated;
  return valid.sort((a,b)=>b.created-a.created)
 }
 async hydrate(record,key,fresh=false,retain=true){
  if(!record||typeof record!=='object'||!recordID(key)||record.assignmentId!==key||!snapshotID(record.snapshotKey)||!snapshotID(record.bankHash))throw damagedRecord('Неверная структура сохранения.');
  let bank=fresh?null:this.bankCache.get(record.snapshotKey);
  if(!bank){
   const manifest=await this.get('snapshots',record.snapshotKey);
   if(!manifest)throw damagedRecord('Снимок банка отсутствует.');
   try{if(await Refactor.hash(manifest)!==record.snapshotKey)throw Error('hash')}catch(e){dataFault(e,'Снимок банка повреждён.')}
   try{
    bank=await unpackSnapshot(manifest,k=>this.get('resources',k));
    if((await packSnapshot(bank)).key!==record.snapshotKey)throw Error('snapshot hash');
   }catch(e){dataFault(e,'Банк или изображения сохранения повреждены.')}
  }
  try{if(await Refactor.hash(bank)!==record.bankHash)throw Error('bank hash')}catch(e){dataFault(e,'Хэш банка не совпадает.')}
  const label=await this.get('labels',key),a={...record,bank,nickname:typeof label==='string'?label:''};
  if(!Refactor.verifySnapshot(a))throw damagedRecord('Прогресс не прошёл проверку целостности.');
  if(retain)this.bankCache.set(record.snapshotKey,bank);return a
 }
 async read(id=this.currentId,fresh=false){
  if(!id)return null;
  if(this.memory)return this.mem?.assignmentId===id?this.mem:this.memMap.get(id)||null;
  const record=await this.get('assignments',id);return record===undefined?null:this.hydrate(record,id,fresh)
 }
 async readRole(role){const other=(await this.list()).find(a=>a.isDemo===role&&a.assignmentId!==this.currentId);return other?this.read(other.assignmentId):null}
 // This diagnostic export is not a playable progress file. Preserve the raw
 // record and its existing snapshot/resources, including missing references.
 async recoveryBackup(source,key){
  if(this.memory||!['assignments','progress'].includes(source))throw Error('Резерв повреждённой записи недоступен.');
  return this.tx(['progress','assignments','snapshots','resources','labels'],'readonly',async t=>{
   const record=await request(t.objectStore(source).get(key));
   if(record===undefined)throw Error('Запись больше не найдена.');
   const out={kind:'damaged-progress',schemaVersion:1,exportedAt:new Date().toISOString(),source,key,record};
   if(source==='assignments'){
    out.label=(await request(t.objectStore('labels').get(key)))??null;
    const snapshot=typeof record?.snapshotKey==='string'?await request(t.objectStore('snapshots').get(record.snapshotKey)):undefined;
    out.snapshot=snapshot??null;out.resources=[];
    const refs=new Set();
    if(Array.isArray(snapshot?.bank?.tasks))for(const task of snapshot.bank.tasks)if(Array.isArray(task?.images))for(const image of task.images)if(snapshotID(image?.resourceHash))refs.add(image.resourceHash);
    for(const hash of refs)out.resources.push({hash,value:(await request(t.objectStore('resources').get(hash)))??null});
   }
   return out
  })
 }
 key(id=this.currentId){return 'lease:'+id}
 async lease(force=false,id=this.currentId){
  if(!id)return false;
  const key=this.key(id),fence=this.fence,owner=this.owner;
  const claim=await this.tx(['meta'],'readwrite',async t=>{const s=t.objectStore('meta'),prev=await request(s.get(key)),now=Date.now();
   if(!force){if(prev&&prev.owner!==owner&&prev.expires>now)return null;if(fence!=null&&(prev?.fence!==fence||prev?.owner!==owner||prev.expires<=now))return null}
   const next=prev?.owner===owner&&prev?.fence===fence&&!force?fence:(prev?.fence||0)+1;s.put({owner,fence:next,expires:now+20000},key);return next});
  if(id===this.currentId){this.locked=claim!==null;if(this.locked)this.fence=claim}
  return claim!==null
 }
 async releaseCurrent(){
  clearInterval(this.heartbeat);const id=this.currentId,fence=this.fence;this.locked=false;this.fence=null;
  if(id&&fence!=null&&this.db&&!this.invalidated&&!this.memory)try{await this.tx(['meta'],'readwrite',async t=>{const s=t.objectStore('meta'),k=this.key(id),prev=await request(s.get(k));if(prev?.owner===this.owner&&prev.fence===fence)s.put({...prev,expires:0},k)})}catch{}
  this.release?.();this.release=null;
 }
 async acquire(id,force=false){
  if(this.memory){this.currentId=id;this.locked=true;return true}
  if(this.invalidated)throw new StorageFault('VERSION','Версия хранилища изменилась.');
  if(this.currentId===id&&this.locked&&!force)return true;
  await this.releaseCurrent();this.currentId=id;
  if(navigator.locks){const acquired=await new Promise((resolve,reject)=>{navigator.locks.request('urock-raccoon-writer:'+id,force?{steal:true}:{ifAvailable:true},async lock=>{if(!lock){resolve(false);return}resolve(true);await new Promise(r=>this.release=r)}).catch(reject)});if(!acquired)return false;await this.lease(true,id)}
  else await this.lease(force,id);
  if(this.locked)this.heartbeat=setInterval(()=>{if(this.locked)this.lease().catch(()=>this.locked=false)},5000);
  return this.locked
 }
 async select(id,force=false){
  if(!await this.read(id,true))return null;
  const previous=this.currentId;
  await this.acquire(id,force);
  try{
   const a=await this.read(id,true);if(!a)throw new StorageFault('REVISION','Назначение больше не найдено.');
   if(!this.memory)await this.tx(['meta'],'readwrite',t=>{t.objectStore('meta').put(id,'active-assignment')});return a
  }catch(e){
   await this.releaseCurrent();this.currentId=null;
   if(previous&&previous!==id)await this.acquire(previous).catch(()=>{});
   throw e
  }
 }
 async assertOwner(t,id){const prev=await request(t.objectStore('meta').get(this.key(id)));if(!this.locked||this.currentId!==id||prev?.owner!==this.owner||prev?.fence!==this.fence||prev.expires<=Date.now()){this.locked=false;throw new StorageFault('WRITER','Потерян владелец записи. Откройте каталог и явно перехватите назначение.')} }
 async install(a,expected){
  if(this.memory){this.memMap.set(a.assignmentId,a);this.mem=a;this.currentId=a.assignmentId;return a}
  const packed=await packSnapshot(a.bank),previous=this.currentId;
  if(!await this.acquire(a.assignmentId)){if(previous&&previous!==a.assignmentId)await this.acquire(previous);throw new StorageFault('WRITER','Назначение открыто другой вкладкой.');}
  try{await this.tx(['assignments','snapshots','resources','meta','labels'],'readwrite',async t=>{await this.assertOwner(t,a.assignmentId);const old=await request(t.objectStore('assignments').get(a.assignmentId));if(old?.revision!==expected)throw new StorageFault('REVISION','Назначение изменилось. Перечитайте каталог.');this.putPacked(t,a,packed);t.objectStore('meta').put(a.assignmentId,'active-assignment')});this.bankCache.set(packed.key,a.bank);return {...a,snapshotKey:packed.key}}
  catch(e){if(previous&&previous!==a.assignmentId)await this.acquire(previous).catch(()=>{});throw e}
 }
 async write(next,expected,replace=false,operationId=null){
  if(replace)return this.install(next,expected);
  if(this.invalidated)throw new StorageFault('VERSION','Версия хранилища изменилась.');
  if(this.memory){this.mem=next;this.memMap.set(next.assignmentId,next);return next}
  const result=await this.tx(['assignments','meta'],'readwrite',async t=>{await this.assertOwner(t,next.assignmentId);const s=t.objectStore('assignments'),old=await request(s.get(next.assignmentId));if(!old)throw new StorageFault('REVISION','Назначение удалено.');
   if(operationId&&old.operations.includes(operationId))return old;
   if(old.revision!==expected||old.bankHash!==next.bankHash||old.algorithm!==next.algorithm)throw new StorageFault('REVISION','Конфликт revision. Перечитайте прогресс.');
   const {bank,nickname,...record}=next;record.snapshotKey=old.snapshotKey;s.put(record,next.assignmentId);return record});
  return {...result,bank:next.bank,nickname:next.nickname||''}
 }
 async rename(id,nickname){if(this.memory){const a=await this.read(id);if(a)a.nickname=nickname;return}await this.tx(['assignments','labels'],'readwrite',async t=>{if(!await request(t.objectStore('assignments').get(id)))throw Error('Назначение отсутствует');t.objectStore('labels').put(nickname,id)})}
 async remove(id){
  if(this.memory){this.memMap.delete(id);if(this.mem?.assignmentId===id)this.mem=null;return}
  await this.list(); // Refresh quarantine before any shared-resource cleanup.
  const previous=this.currentId;if(!await this.acquire(id)){if(previous&&previous!==id)await this.acquire(previous);throw new StorageFault('WRITER','Нельзя удалить назначение, открытое другой вкладкой.');}
  try{await this.tx(['assignments','snapshots','resources','meta','labels'],'readwrite',async t=>{
   await this.assertOwner(t,id);const a=t.objectStore('assignments');a.delete(id);t.objectStore('labels').delete(id);const records=await request(a.getAll()),snap=t.objectStore('snapshots'),resourceRefs=new Set(),refs=new Set();
   // If a remaining record is quarantined or its references cannot be read,
   // keep all shared assets. A later healthy cleanup can collect them.
   let safeGC=!this.damaged.some(x=>x.source==='assignments');
   for(const r of records){if(!snapshotID(r?.snapshotKey)){safeGC=false;break}refs.add(r.snapshotKey)}
   if(safeGC)for(const key of refs){
    const m=await request(snap.get(key));
    if(!Array.isArray(m?.bank?.tasks)||m.bank.tasks.some(task=>!Array.isArray(task?.images)||task.images.some(im=>!snapshotID(im?.resourceHash)))){safeGC=false;break}
    for(const task of m.bank.tasks)for(const im of task.images)resourceRefs.add(im.resourceHash)
   }
   if(safeGC){
    for(const key of await request(snap.getAllKeys()))if(!refs.has(key)){snap.delete(key);this.bankCache.delete(key)}
    const res=t.objectStore('resources');for(const key of await request(res.getAllKeys()))if(!resourceRefs.has(key))res.delete(key)
   }
   const meta=t.objectStore('meta');if(await request(meta.get('active-assignment'))===id)meta.delete('active-assignment')
  });}catch(e){if(previous&&previous!==id)await this.acquire(previous).catch(()=>{});throw e}await this.releaseCurrent();this.currentId=null;if(previous&&previous!==id)await this.select(previous)
 }
}
