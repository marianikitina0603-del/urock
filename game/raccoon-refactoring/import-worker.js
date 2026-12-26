'use strict';
importScripts('bank-donor.js','model.js');
self.onmessage=async({data:{file,ext}})=>{try{const txt=(await file.text()).replace(/^\uFEFF/,'');const obj=ext==='csv'?csvBank(txt):ext==='tsv'?bankFromTable(txt,'\t'):JSON.parse(txt);const preview=['progress','assignment','report'].includes(obj.kind)?null:Refactor.preview(obj);self.postMessage({obj,preview})}catch(e){self.postMessage({error:e.message})}};
