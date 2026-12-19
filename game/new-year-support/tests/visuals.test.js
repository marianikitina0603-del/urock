import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cases,cast,followups} from '../data/story.js';
import {employeePortraits,clientPortraits,aliases} from '../data/visuals.js';
test('every employee and client has a unique dedicated watercolor avatar',()=>{
 assert.deepEqual(Object.keys(employeePortraits).sort(),Object.keys(cast).sort());
 assert.deepEqual(Object.keys(clientPortraits).sort(),[...new Set(cases.map(c=>c.client))].sort());
 const assets=[...Object.values(employeePortraits),...Object.values(clientPortraits)];
 assert.equal(new Set(assets).size,28);
 for(const asset of assets){
  const filename=asset.split('?')[0];const bytes=readFileSync(new URL('../assets/visuals/'+filename,import.meta.url));
  assert.equal(bytes.subarray(0,4).toString(),'RIFF',filename);
  assert.equal(bytes.subarray(8,12).toString(),'WEBP',filename);
  assert.ok(bytes.length>1000,filename);
 }
 for(const [sender] of Object.values(followups))assert.ok(clientPortraits[aliases[sender]||sender],sender);
});
