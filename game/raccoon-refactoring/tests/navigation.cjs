const test=require('node:test'),assert=require('node:assert/strict');
const Nav=require('../navigation.js');require('../model.js');const R=globalThis.Refactor;
test('36 descriptions, 36 fixed descriptions, 5 guide anchors',()=>{
 assert.deepEqual(Object.keys(Nav.hints).sort(),[...R.ORDER].sort());assert.deepEqual(Object.keys(Nav.finished).sort(),[...R.ORDER].sort());
 for(const [d,g] of Object.entries(Nav.guides)){assert.equal(R.districtForBug(g.anchor).id,d);assert.ok(R.free(R.anchors[g.anchor].x,R.anchors[g.anchor].y))}
});
test('search counts 45 visible seconds, pauses, resets on discovery and district, honors off',()=>{
 const s=new Nav.SearchClock(),base={district:'P',dt:1,eligible:true,local:'P01',enabled:true};
 for(let i=0;i<20;i++)assert.equal(s.step(base),null);
 for(let i=0;i<60;i++)assert.equal(s.step({...base,eligible:false}),null);
 assert.equal(s.seconds,20);
 for(let i=0;i<24;i++)assert.equal(s.step(base),null);
 assert.equal(s.step(base),'P01');assert.equal(s.step({...base,enabled:false}),null);assert.equal(s.step(base),'P01');
 assert.equal(s.step({...base,found:'P01'}),null);assert.equal(s.seconds,0);
 assert.equal(s.step({...base,district:'A',local:'A07'}),null);assert.equal(s.seconds,1);
 assert.equal(s.step({...base,district:'A',local:null}),null);assert.equal(s.seconds,0);
});
test('priority active, guide, fixed then bear; ties distance angle stable ID',()=>{
 const arr=[{priority:3,d:0,angle:0,id:'bear'},{priority:1,d:2,angle:0,id:'guide'},{priority:0,d:10,angle:1,id:'b'},{priority:2,d:0,angle:0,id:'fixed'},{priority:0,d:10,angle:.5,id:'c'},{priority:0,d:10,angle:.5,id:'a'}];
 assert.deepEqual(arr.sort(Nav.compareTargets).map(x=>x.id),['a','c','b','guide','fixed','bear']);
});
test('local orient excludes fixed, separate M01, other district, all fixed and closed',()=>{
 const docs=[{bugId:'P01',fixed:true},{bugId:'P07',fixed:false},{bugId:'M01',fixed:false}];
 assert.equal(Nav.nearestRemaining(docs,'P',{x:500,y:392},R).local,'P07');
 assert.match(Nav.orient(docs,'A',{x:1490,y:465},R),/Медведь/);
 assert.match(Nav.orient(docs,'D',{x:5000,y:500},R),/Здесь всё спокойно/);
 assert.match(Nav.orient(docs.map(x=>({...x,fixed:true})),'P',{x:1,y:1},R),/Все неисправности/);
 assert.match(Nav.orient(docs,'P',{x:1,y:1},R,true),/закрыта/);
});

test('archived tasks never receive a physical navigation hint',()=>{
 const docs=[{bugId:'P05',fixed:false},{bugId:'S03',fixed:false}];
 assert.deepEqual(Nav.nearestRemaining(docs,'P',{x:500,y:474},R),{local:null,other:null});assert.match(Nav.orient(docs,'P',{x:500,y:474},R),/Архивные задания/);
 const n=[...docs,{bugId:'T04',fixed:false}];assert.equal(Nav.nearestRemaining(n,'P',{x:500,y:474},R).other,'T04');
});
