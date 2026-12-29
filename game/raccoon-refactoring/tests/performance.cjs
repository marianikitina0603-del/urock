const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
for(const f of ['bank-donor.js','model.js'])vm.runInThisContext(fs.readFileSync(__dirname+'/../'+f,'utf8'));
const R=globalThis.Refactor;
function oldFree(x,y,r=17){return x>=r+25&&x<=R.world.w-r-25&&y>=r+35&&y<=R.world.h-r-25&&!R.world.obstacles.some(o=>x+r>o.x&&x-r<o.x+o.w&&y+r>o.y&&y-r<o.y+o.h)}
function oldSeg(a,b,r=17){let n=Math.max(1,Math.ceil(R.dist(a,b)/7));for(let i=0;i<=n;i++)if(!oldFree(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r))return false;return true}
function oldRoute(a,b,r=17){if(oldSeg(a,b,r))return [b];const step=35,key=(x,y)=>x+','+y,start={x:Math.round(a.x/step),y:Math.round(a.y/step)},end={x:Math.round(b.x/step),y:Math.round(b.y/step)},q=[start],seen=new Map([[key(start.x,start.y),null]]);let found=false;
 while(q.length){const p=q.shift();if(p.x===end.x&&p.y===end.y){found=true;break}for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,y=p.y+dy,k=key(x,y);if(!seen.has(k)&&oldFree(x*step,y*step,r)){seen.set(k,p);q.push({x,y})}}}
 if(!found)return [];let p=end,out=[b];while(p){out.unshift({x:p.x*step,y:p.y*step});p=seen.get(key(p.x,p.y))}while(out.length&&oldSeg(a,out[0],r)&&out.length>1&&oldSeg(a,out[1],r))out.shift();return out.filter(p=>R.dist(a,p)>4)}
test('indexed collision equals original on 200000 seeded points, all real obstacle edges and band boundaries',()=>{
 let seed=789;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let i=0;i<200000;i++){const x=rnd()*(R.world.w+100)-50,y=rnd()*(R.world.h+100)-50,r=[0,17,20,28,40,90,160,-1][i%8];assert.equal(R.free(x,y,r),oldFree(x,y,r),[x,y,r].join(','))}
 for(const o of R.world.obstacles)for(const r of [0,17,20,28,40])for(const x of [o.x-r,o.x+o.w+r])for(const y of [o.y-r,o.y+o.h+r,o.y+o.h/2])for(const e of [-.001,0,.001])assert.equal(R.free(x+e,y,r),oldFree(x+e,y,r))
 for(let x=160;x<R.world.w;x+=160)for(const e of [-.001,0,.001])for(let y=50;y<R.world.h;y+=35)for(const r of [0,17,20,28,40])assert.equal(R.free(x+e,y,r),oldFree(x+e,y,r))
});
test('compact BFS returns identical coordinates and ordering for all district pairs, 36 legacy anchors, both radii',()=>{
 const points=R.districts.map(d=>d.walk),pairs=[];
 for(const a of points)for(const b of points)pairs.push([a,b]);
 for(const [i,id] of R.ORDER.entries())pairs.push([points[i%points.length],R.anchors[id]],[R.anchors[id],points[(i+2)%points.length]]);
 for(const [a,b] of pairs)for(const r of [17,20])assert.deepEqual(R.route(a,b,r),oldRoute(a,b,r),JSON.stringify([a,b,r]))
 // Cache eviction and rebuilding must not change the path.
 for(let r=1;r<=12;r++)assert.deepEqual(R.route(points[0],points[4],r),oldRoute(points[0],points[4],r));
 assert.deepEqual(R.route(points[0],points[4],17),oldRoute(points[0],points[4],17))
});
test('legacy bank matrix: B=0,1,5,36,37,47,100 and all legal current/legacy part lengths; no lost tasks',()=>{
 for(const b of [0,1,5,36,37,47,100])for(let l=1;l<=36;l++){
  const sizes=R.split(b,l);assert.equal(sizes.reduce((a,n)=>a+n,0),b);
  assert(sizes.every(n=>n>=1&&n<=l));assert(sizes.length===Math.ceil(b/l))
  if(b){const tasks=Array.from({length:b},(_,i)=>({id:'q'+i,type:'number',prompt:'1+1',answers:['2'],options:[],hints:[],images:[]})),bank={schemaVersion:1,title:'synthetic',tasks,settings:{count:b,shuffle:false,frequency:'normal'}};
   const a=R.createAssignment(bank,l,false,l===35||l===36?R.NORMATIVE_ALGORITHM:R.READY_ALGORITHM);
   assert(R.verifySnapshot(a));assert.deepEqual(a.parts.flatMap(p=>p.docs.map(d=>d.taskId)),tasks.map(t=>t.id))
  }
 }
});
