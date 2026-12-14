const fs=require('fs'),vm=require('vm')
vm.runInThisContext(['tasks.js','math.js'].map(x=>fs.readFileSync(x,'utf8')).join('\n'))
const assert=require('node:assert/strict')
for(let [id,v] of Object.entries(require('./key.json')))assert.equal(solve(bank[id]).key,v,id)
for(let i=0;i<2700;i++){
 let id=ids[i%27],a=generate(id,i,Object.values(bank)),q=solve(a.e)
 assert(q.out.n>=0&&q.mid.n>=0&&q.D<=120)
 let {x,y,z,s,word}=q
 let d=x.b*y.b*(z?.b||1),n=v=>(v.w*v.b+v.a)*(d/v.b)
 assert.equal(q.out.n*d,(n(x)*(word&&!z?2:1)+(z?-1:s)*n(y)-(z?n(z):0))*q.out.d)
}
for(let s of ['1/0','','−1/2','1/2/3','0.5','2 3/2','1e4','1111111','-1/2'])assert.equal(parse(s),null)
assert.equal(grade('26/7',solve(bank.VI01)),'equivalent_noncanonical')
assert.equal(grade('14/24',solve(bank.II02)),'equivalent_noncanonical')
assert.equal(fmt(parse('0')),'0')
console.log('43 keys, 2700 generated, format OK',short.length)
