/* A02: four branches, four grandchildren. Analytic pool; no spawned entities,
   collisions or accumulated copies. All positions are relative to the tree's
   ground socket. Identical poses drive the world, diagnostics and the album. */
(()=>{
 const PERIOD=5,DURATION=2.8,ASPECT=504/461,WIDTH=146;
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const mix=(a,b,k)=>a+(b-a)*k;
 const point=(a,b,k)=>({x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)});
 // Lower/upper branch pairs are vertically separated instead of painting
 // tiny trees on top of the original crown. Each grandchild grows out of
 // the respective parent's own branch, not directly from the main tree.
 const slots=[
  {id:0,level:1,root:{x:-3,y:-47},end:{x:-84,y:-21},w:54,fruit:{x:-49,y:-64}},
  {id:1,level:1,root:{x:2,y:-45},end:{x:69,y:-20},w:54,fruit:{x:45,y:-61}},
  {id:2,level:1,root:{x:-21,y:-106},end:{x:-69,y:-96},w:48,fruit:{x:-36,y:-111}},
  {id:3,level:1,root:{x:22,y:-110},end:{x:65,y:-104},w:48,fruit:{x:33,y:-119}},
  {id:4,level:2,parent:0,twig:{x:-12,y:-34},end:{x:-128,y:-57},w:34,fruit:{x:-57,y:-91}},
  {id:5,level:2,parent:1,twig:{x:12,y:-34},end:{x:94,y:-77},w:33,fruit:{x:54,y:-91}},
  {id:6,level:2,parent:2,twig:{x:-10,y:-27},end:{x:-111,y:-125},w:33,fruit:{x:-14,y:-131}},
  {id:7,level:2,parent:3,twig:{x:10,y:-27},end:{x:109,y:-131},w:33,fruit:{x:13,y:-137}},
 ];
 // Return a pose for every pool slot (including invisible ones). That
 // makes the sampled state at a successful answer exactly reproducible.
 function cycle(time,less=false){
  const phase=less?0:((time%PERIOD)+PERIOD)%PERIOD,trees=[];
  for(const s of slots){
   const parent=s.parent==null?null:trees[s.parent];
   const start=s.level===1?.06+s.id*.09:1.88+(s.id-4)*.085;
   const end=s.level===1?4.48:3.98;
   const growth=less?1:ease((phase-start)/.65)*(1-ease((phase-end)/(.51)));
   const root=parent?{x:parent.x+s.twig.x*parent.growth,y:parent.y+s.twig.y*parent.growth}:s.root;
   const p=point(root,s.end,growth);
   trees.push({id:s.id,level:s.level,parent:s.parent,root,x:p.x,y:p.y,w:s.w*growth,growth,alpha:growth,twig:growth});
  }
  return {mode:less?'static':'active',phase,trees,fruit:[]};
 }
 function fixed(){return {mode:'fixed',phase:0,trees:[],fruit:slots.map(s=>({id:s.id,...s.fruit,scale:1,alpha:1}))}}
 function repair(time,elapsed,less=false){
  if(less||elapsed>=DURATION)return fixed();
  const initial=cycle(time);
  if(elapsed<=0)return {...initial,mode:'repair'};
  const trees=[],fruit=[];
  // The farther generation folds back first. Branches shorten with the
  // copies; each growing fruit ends on a real branch of the original tree.
  for(const p of initial.trees){
   const s=slots[p.id],start=p.level===2?0:.32,finish=p.level===2?1.8:2.23;
   const k=ease((elapsed-start)/(finish-start)),fade=ease((k-.52)/.48),q=point(p,s.fruit,k);
   const ratio=1-k,parent=s.parent==null?null:trees[s.parent];
   const root=parent?{x:parent.x+s.twig.x*parent.growth,y:parent.y+s.twig.y*parent.growth}:s.root;
   trees.push({...p,...q,root,w:p.w*ratio,growth:p.growth*ratio,alpha:p.alpha*(1-fade),twig:p.twig*ratio*(1-fade)});
   // Absent copies do not pop into existence on repair. Their fruit buds
   // directly on the original branch, thus all phases yield the same tree.
   const bud=ease((elapsed-1.05)/1.25),visible=p.growth>.001;
   const f=visible?point(q,s.fruit,fade):s.fruit;
   const a=visible?fade:bud;
   fruit.push({id:s.id,...f,scale:.32+.68*a,alpha:a});
  }
  return {mode:'repair',phase:initial.phase,trees,fruit};
 }
 globalThis.RecursiveTree={PERIOD,DURATION,ASPECT,WIDTH,slots,cycle,fixed,repair};
})();
