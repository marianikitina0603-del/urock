'use strict';
importScripts('bank-donor.js?v=0.5.20','model.js?v=0.5.20');
self.onmessage=async({data:{file,ext}})=>{try{self.postMessage(Refactor.parseImportText(await file.text(),ext))}catch(e){self.postMessage({error:e instanceof TypeError||e instanceof RangeError||e instanceof SyntaxError?'Некорректная структура файла. Проверьте формат и поля назначения.':e.message||'Не удалось прочитать файл.'})}};
