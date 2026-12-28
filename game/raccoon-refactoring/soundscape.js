/* Local-only two-channel soundtrack. No WebAudio/network service. Sound starts
   on a real user gesture, never on page load. World/menu and visibility gate. */
const Soundscape=(()=>{
 let unlocked=false,music=null,ambience=null,district='',blocked=false;
 const source=name=>typeof SOUNDS_DATA==='object'&&SOUNDS_DATA[name]?SOUNDS_DATA[name]:'assets/'+name+'.mp3';
 const make=name=>{const a=new Audio(source(name));a.preload='none';a.loop=true;return a};
 function pause(a){if(a&&!a.paused)a.pause()}
 function play(a){if(!a||blocked||!a.paused||a._starting)return;a._starting=true;const q=a.play();if(q?.then)q.then(()=>{a._starting=false}).catch(e=>{a._starting=false;if(e?.name!=='AbortError')blocked=true});else a._starting=false}
 function stop(){pause(music);pause(ambience);TheatreScenes.stopCue()}
 function update(){
  if(!unlocked||document.hidden||worldAPI.mode!=='world'){pause(music);pause(ambience);if(document.hidden)TheatreScenes.stopCue();return}
  const playingCue=TheatreScenes.cue&&!TheatreScenes.cue.paused,area=R.districtAt(worldAPI.player.x).id.toLowerCase();
  if(!playingCue&&Prefs.get('music')&&Prefs.get('musicVolume')>0){if(!music)music=make('cozy-theme');music.volume=Prefs.get('musicVolume')/100;play(music)}else pause(music);
  if(!playingCue&&Prefs.get('effects')&&Prefs.get('effectsVolume')>0){
   if(area!==district||!ambience){pause(ambience);ambience=make('ambience-'+area);district=area}
   ambience.volume=Prefs.get('effectsVolume')/100;play(ambience)
  }else pause(ambience);
 }
 function gesture(e){if(!e.isTrusted)return;unlocked=true;blocked=false;update()}
 document.addEventListener('pointerdown',gesture,{capture:true});
 document.addEventListener('keydown',gesture,{capture:true});
 Prefs.subscribe((k,v)=>{if(k==='effects'){TheatreScenes.setSound(v);if(!v)TheatreScenes.stopCue()}if(k==='effectsVolume'&&TheatreScenes.cue)TheatreScenes.cue.volume=v/100;if(k==='effectsVolume'&&v===0)TheatreScenes.stopCue();update()});
 TheatreScenes.setSound(Prefs.get('effects'));
 document.addEventListener('visibilitychange',update);
 return {update,stop,get unlocked(){return unlocked},get music(){return music},get ambience(){return ambience},get district(){return district}};
})();
