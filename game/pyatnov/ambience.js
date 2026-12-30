/* Location ambience. Independent of investigation progress and save ownership. */
(function(root){
'use strict';
const PREF_KEY='urock.pyatnov.ambience.v1';
function create({tracks,storage,visible=true,notify=()=>{}}){
 let enabled=true,volume=30,location='office',unlocked=false,requested=null,epoch=0;
 try{const p=JSON.parse(storage?.getItem(PREF_KEY)||'null');if(typeof p?.enabled==='boolean')enabled=p.enabled;if(Number.isInteger(p?.volume)&&p.volume>=0&&p.volume<=100)volume=p.volume;}catch{}
 function persist(){try{storage?.setItem(PREF_KEY,JSON.stringify({enabled,volume}));}catch{}}
 function state(){return {enabled,volume,unlocked,location,visible,requested};}
 function sync(){
  const target=enabled&&unlocked&&visible&&volume>0?location:null;
  for(const a of Object.values(tracks))a.volume=volume/100;
  if(target===requested){notify(state());return;}
  requested=target;const stamp=++epoch;
  for(const [name,a] of Object.entries(tracks))if(name!==target)a.pause();
  if(target&&tracks[target]){
   const a=tracks[target];
   const reject=()=>{if(stamp!==epoch)return;requested=null;unlocked=false;a.pause();notify(state());};
   try{Promise.resolve(a.play()).then(()=>{if(stamp!==epoch&&requested!==target)a.pause();},reject);}catch{reject();}
  }
  notify(state());
 }
 return {
  state,
  setLocation(value){if(value==='office'||value==='cafe')location=value;sync();},
  setVisible(value){visible=!!value;sync();},
  activate(){if(enabled&&!unlocked){unlocked=true;sync();}},
  toggle(){if(volume===0){volume=30;enabled=true;}else enabled=!enabled||!unlocked;unlocked=enabled;persist();sync();},
  setEnabled(value){enabled=!!value;unlocked=enabled;persist();sync();},
  setVolume(value){const n=Number(value);if(!Number.isFinite(n))return;volume=Math.max(0,Math.min(100,Math.round(n)));persist();sync();},
  sync
 };
}
if(typeof module==='object'&&module.exports)module.exports={create,PREF_KEY};
else root.PyatnovAmbience={create};
})(typeof window==='object'?window:globalThis);
