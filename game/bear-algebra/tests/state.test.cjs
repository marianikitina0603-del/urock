const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const mem=new Map(),els=new Map();
const el=()=>({innerHTML:'',textContent:'',style:{},open:false,focus(){},showModal(){this.open=true},close(){this.open=false}});
const ctx={console,confirm:()=>true,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,document:{documentElement:{dataset:{}},querySelector(s){if(!els.has(s))els.set(s,el());return els.get(s)},body:{dataset:{},classList:{toggle(){}}},addEventListener(){}},localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)},addEventListener(){}};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext('Object.defineProperty(globalThis,"top",{value:globalThis,writable:false,enumerable:true,configurable:false});',ctx);
for(const f of ['katex.js','math.js','bank.js','game.js']){let code=fs.readFileSync(require.resolve('../js/'+f),'utf8');if(f==='game.js')code=code.replace(/\}\)\(\);\s*$/, 'window.__testEval=s=>eval(s);})();');vm.runInContext(code,ctx,{filename:f});}
assert.equal(ctx.document.documentElement.dataset.gameReady,'true');assert(els.get('#ui').innerHTML.includes('Тайна квадратного сада'));assert(els.get('#nav').innerHTML.includes('Учителю'));assert(els.get('#backdrop').style.backgroundImage.includes('before-0.webp'));assert(els.get('#characters').innerHTML.includes('bear-7.webp'));
const run=s=>ctx.__testEval(s);assert(run("katex.renderToString('x^2',{output:'mathml'})").includes('<msup>'));
for(let i=0;i<56;i++)assert(run('katex.renderToString(ALL['+i+'].expr,{output:"mathml",throwOnError:true})').includes('<math'));
for(const t of run('ALL')){if(!/[=\\]/.test(t.expr)&&['expand','factor','square','number'].includes(t.type)&&!['R20','R22'].includes(t.id)){
 const m=ctx.MathCore;assert(m.same(m.pol(m.parse(t.expr)),m.pol(m.parse(t.answer))),t.id+' independent expression expansion')}}
// Dialogue staging regression: verify the rendered speaker and every listener.
const cast=['bear','raccoon','panda'], stageX={bear:24,raccoon:50,panda:76};
function verifyConversation(){
 const scene=run("S.scene==='intro'?intro[S.line]:S.scene==='talk'?(S.noCube&&S.loc===2?(S.line===0?['panda']:['raccoon']):currentLoc().talk[S.line]):S.scene==='reward'?(S.noCube&&S.loc===2?['bear']:currentLoc().end):finale[S.line]");
 const speaker=scene[0],html=els.get('#characters').innerHTML;
 assert.equal(els.get('#characters').className,'conversation');
 assert(els.get('#ui').innerHTML.includes('data-speaker="'+speaker+'"'));
 for(const c of cast){
   const node=html.match(new RegExp('class="character character-'+c+'[^"]*" data-character="'+c+'" data-facing="(left|right)"'));
   assert(node,c+' present in scene');
   if(c!==speaker)assert.equal(node[1],stageX[speaker]<stageX[c]?'left':'right',c+' faces '+speaker);
 }
 assert.equal((html.match(/ speaking/g)||[]).length,1);
}
for(let i=0;i<5;i++){run('S.scene="intro";S.line='+i+';render()');verifyConversation()}
for(let l=0;l<5;l++){
 for(let i=0;i<2;i++){run('S.scene="talk";S.loc='+l+';S.line='+i+';render()');verifyConversation()}
 run('S.scene="reward";S.loc='+l+';render()');verifyConversation();
}
for(let i=0;i<5;i++){run('S.scene="finale";S.line='+i+';render()');verifyConversation()}
run('S.scene="talk";S.loc=2;S.noCube=true;S.line=0;render()');verifyConversation();
run('S.line=1;render()');verifyConversation();
run('S=fresh();render()');
console.log('PASS 27 dialogue turn compositions and listener directions.');

run("act('route');act('start');act('skipIntro')");
for(let loc=0;loc<5;loc++){
 run("act('loc:"+loc+"');act('nextLine');act('nextLine')");
 if(loc===2){for(let j=0;j<8;j++)run("act('cube:"+j+"')");run("act('cubeNext')")}
 const ids=run('S.plan['+loc+'].slice()');
 for(const id of ids){
 assert.equal(run('S.current'),id);
 if(id==='A1'){run("act('tile:0');act('cell:1')");for(let j=0;j<4;j++)run("act('tile:"+j+"');act('cell:"+j+"')")}
 else {
 if(id==='A2')run("S.draft='9x^2+30xy+25y^2';act('check');act('hint')");
 if(id==='B1'){run("S.draft='(x^2-9)(x^2+9)';act('step')");assert.equal(run('S.chain.length'),1)}
 run("S.draft=BY[S.current].answer;S.choice=BY[S.current].correct??null");
 }
 run("act('check')");assert(run('S.feedback.ok'),id+' '+run('S.feedback.msg'));
 run("act('nextTask')");
 }
 assert.equal(run('S.scene'),'reward');run("act('nextLine')");
}
assert.equal(run('completed()'),32);run("act('finish')");for(let i=0;i<5;i++)run("act('nextLine')");assert.equal(run('S.scene'),'report');assert.equal(run('S.finished'),true);assert.equal(run("S.records.A2.status"),'help');
assert.equal(JSON.parse(mem.get('urock-bear-algebra-v1')).finished,true);
run("act('route');routeCube=true;routeMode='short';act('start');act('skipIntro')");assert.equal(run('assigned().length'),15);assert.equal(run('S.plan[2][0]'),'R01');
console.log('PASS KaTeX MathML (all 56), symbolic source/answer cross-check, 32-task state route, area, cube, step, error, hint, save, report, short no-cube route.');
