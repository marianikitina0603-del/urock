const fs=require('fs'),path=require('path');const base=__dirname;
const validate=new Function(fs.readFileSync(path.join(base,'routes.js'),'utf8')+'\n'+fs.readFileSync(path.join(base,'validate.js'),'utf8')+'\nreturn d=>validateProject(d,mathNumber);')();
try{const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));const r=validate(d);console.log(JSON.stringify(r,null,2));process.exitCode=r.errors.length?1:0;}catch(e){console.error(e.message);process.exitCode=1;}
