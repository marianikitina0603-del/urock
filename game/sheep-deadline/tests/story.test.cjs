const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {storyState,entries}=Function(fs.readFileSync(path.join(__dirname,'../story.js'),'utf8')+';return {storyState,entries}')()
for(const n of [1,3,7,30,100])test('Редакция · '+n,()=>{
 const s={docs:Array.from({length:n},()=>({attempts:[],hints:[],state:'todo'})),events:[]}
 const log=()=>storyState(s).log
 a.deepEqual(log(),['c0'])
 s.newsroom.log.push('brief')
 for(const d of s.docs){
  d.attempts.push({result:'wrong'})
  const before=log().slice()
  d.attempts.push({result:'wrong'})
  a.deepEqual(log(),before)
  d.state='manual'
 }
 a.ok(!log().includes('c5'))
 s.ended=Date.now();s.docs.forEach(d=>d.state='done')
 for(let i=0;i<6;i++)a.ok(log().includes('c'+i))
 a.equal(log().length,new Set(log()).size)
 a.ok(log().every(k=>entries[k]))
 a.deepEqual(storyState(JSON.parse(JSON.stringify(s))).log,log())
})
