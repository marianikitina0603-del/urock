"""Run with Chromium path and built standalone HTML path."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import time, json,base64,io,sys
from PIL import Image
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 p=b.new_page(viewport={'width':1366,'height':768},accept_downloads=True);p.on('dialog',lambda d:d.accept());errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def wait(e):
  end=time.monotonic()+15
  while time.monotonic()<end:
   if p.evaluate(e):return
   p.wait_for_timeout(100)
  raise AssertionError(e)
 p.goto(Path(sys.argv[2]).resolve().as_uri());wait('!loading');p.evaluate("start(testBank22,22,true,R.LEGACY_READY_ALGORITHM,'Проверка 22 сцен')");wait("assignment?.parts[0]?.docs.length===22&&document.querySelector('#titleScreen').hidden")
 # Renderer state has normal/active/transition independent values; both reduced and normal finite.
 assert p.evaluate("Object.keys(R.sceneNames).filter(id=>!R.isRetired(id)).every(id=>{const a=P1Scenes.state(id,1,0),b=P1Scenes.state(id,1,.5),c=P1Scenes.state(id,1,1),d=P1Scenes.state(id,1,0,true),e=P1Scenes.state(id,99,0,true);return a.bad===1&&b.bad===.5&&c.bad===0&&d.t===e.t&&[a,b,c].every(x=>Number.isFinite(x.phase))})")
 p.evaluate("showImportedReport({...reportObject(assignment),nickname:'  =1+1'})")
 with p.expect_download() as dl:p.get_by_role('button',name='Скачать CSV',exact=True).click()
 raw=Path(dl.value.path()).read_bytes();assert raw.startswith(b'\xef\xbb\xbf') and b'\"\'  =1+1\"' in raw and b'\r\n' in raw
 p.click('#close');p.click('#home');p.click('#teacher')
 i=Image.new('RGB',(1,1),'red');bio=io.BytesIO();i.save(bio,format='PNG');im={'dataUrl':'data:image/png;base64,'+base64.b64encode(bio.getvalue()).decode(),'alt':'x'}
 t=lambda id,n:{'id':id,'type':'number','prompt':id,'answers':['1'],'options':[],'hints':[],'images':[im]*n}
 bank={'schemaVersion':1,'title':'limit','tasks':[t('accepted',400),t('rejected',1)],'settings':{'count':2,'shuffle':False,'frequency':'normal'}}
 p.locator('#bankFile').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(bank).encode()});wait("document.querySelector('#modalTitle').textContent==='Предпросмотр импорта'");assert 'Принято 1' in p.locator('#panelBody').inner_text();assert 'Отклонено 1' in p.locator('#panelBody').inner_text()
 assert not errors,errors;print('28 active scene states + reduced-motion; CSV BOM and formula escaping; 400-reference cap PASS',flush=True)
 b.close()
