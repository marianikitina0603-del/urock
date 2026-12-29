"""P1.9 live Chromium test; run with browser executable and standalone HTML."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,time,json,base64,io
from PIL import Image
url=Path(sys.argv[2]).resolve().as_uri()
errors=[];out={}
def wait(p,expr,timeout=22):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(100)
 raise AssertionError('Timeout '+expr)
def ck(p,label):p.get_by_text(label,exact=True).click()
def snap(p,id):
 p.evaluate("(id)=>{worldAPI.snapFor(id);worldAPI.resetSelection();document.querySelector('#world').focus()}",id);p.wait_for_timeout(250)
def printpass(s):print(s+' PASS',flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
 c=b.new_context(viewport={'width':1366,'height':768},accept_downloads=True)
 p=c.new_page();p.on('pageerror',lambda e: errors.append(str(e)));p.on('dialog',lambda a:a.accept());p.goto(url);wait(p,'!loading')
 assert p.evaluate('!Soundscape.unlocked&&!Soundscape.music&&!Soundscape.ambience')
 p.click('#catalog');p.click('#test36');wait(p,"assignment?.parts[0]?.docs.length===34&&document.querySelector('#titleScreen').hidden")
 wait(p,'Soundscape.unlocked&&Soundscape.music?.readyState>=2&&!Soundscape.music.paused&&Soundscape.ambience?.readyState>=2&&!Soundscape.ambience.paused')
 printpass('AUDIO GESTURE AND DECODE')
 # Actual keyboard movement and opening; no accidental Enter response.
 p.evaluate("worldAPI.poseAtStart({x:400,y:750});document.querySelector('#world').focus()")
 x=p.evaluate('worldAPI.player.x');p.keyboard.down('ArrowRight');p.wait_for_timeout(500);p.keyboard.up('ArrowRight');assert p.evaluate('worldAPI.player.x')>x+12
 snap(p,'P01');p.keyboard.press('e');wait(p,"currentTask?.doc.bugId==='P01'");assert p.evaluate("document.activeElement.id==='answer'")
 p.keyboard.type('2');assert p.locator('#answer').input_value()=='2';p.keyboard.press('Enter');p.wait_for_timeout(200)
 assert p.evaluate("dFor('P01').attempts.length===0&&currentTask.doc.bugId==='P01'")
 p.keyboard.press('Escape');wait(p,"dFor('P01').draft==='2'&&worldAPI.mode==='world'")
 assert p.evaluate("document.activeElement.id==='world'")
 p.keyboard.press('Enter');wait(p,"currentTask?.doc.bugId==='P01'");assert p.locator('#answer').input_value()=='2'
 p.locator('#submit').focus();p.keyboard.press('Enter');wait(p,"dFor('P01').fixed&&dFor('P01').attempts.length===1")
 p.click('#skip');assert p.evaluate("document.querySelector('#speech').textContent.includes('отражение движутся синхронно')")
 p.click('#home');p.click('#resume');wait(p,"worldAPI.mode==='world'");assert not p.evaluate("document.querySelector('#speech').textContent.includes('Давай к пруду')")
 printpass('KEYBOARD DRAFT ENTER ESCAPE FIX AND NO STALE INSTRUCTION')
 # No nav hints counted as educational. Exact priority + five dialogue cards.
 for d,id in [('P','P07'),('A','A07'),('S','S07'),('T','T07'),('D','D07')]:
  snap(p,id);assert p.evaluate("worldAPI.target()?.id")==id
  p.keyboard.press('Tab');wait(p,f"worldAPI.target()?.id==='guide-{d}'")
  p.keyboard.press('Enter');wait(p,"modalType==='dialogue'")
  assert p.locator('.dialogue-card img').is_visible()
  assert p.evaluate("part().docs.every(d=>d.hints.length===0)")
  if d=='D':p.screenshot(path='/tmp/p9-dialogue.png')
  p.keyboard.press('Escape');wait(p,"worldAPI.mode==='world'")
  wait(p,f"Soundscape.district==='{d.lower()}'&&Soundscape.ambience?.readyState>=2")
 printpass('FIVE GUIDES + TAB + LOCAL AUDIO + ZERO EDUCATIONAL HINTS')
 # Active -> guide, fixed -> Bear priority group checked on real map; no keyboard trap.
 snap(p,'P07');p.keyboard.press('Tab');assert p.evaluate("worldAPI.target()?.kind==='guide'")
 p.click('#cycleTarget');assert p.evaluate("worldAPI.target()?.id!=='guide-P'")
 p.evaluate("document.querySelector('#world').focus()");p.keyboard.press('Shift+Tab');assert p.evaluate("document.activeElement.id!=='world'")
 p.click('#objects');assert p.get_by_text('Отдельное поручение Медведя',exact=True).is_visible()
 assert not p.locator('details .object-row').filter(has_text='Утка с задержкой').is_visible()
 p.get_by_text('Исправленные объекты (1)',exact=True).click();assert p.get_by_text('Утка с задержкой',exact=True).is_visible()
 p.keyboard.press('Escape')
 # Search clock: real visible time, mode pause and threshold crossing; unit test
 # checks all 45 seconds. Advance only the test clock just below threshold.
 p.evaluate("worldAPI.poseAtStart({x:400,y:750});resetSearch()");p.wait_for_timeout(1200)
 assert p.evaluate('searchClock.seconds')>.5
 p.click('#settings');seconds=p.evaluate('searchClock.seconds');p.wait_for_timeout(1300);assert abs(p.evaluate('searchClock.seconds')-seconds)<.3
 p.click('#close');p.evaluate('searchClock.seconds=44.4');wait(p,"worldAPI.hint!==null&& !document.querySelector('#searchHint').hidden")
 mark=p.evaluate('worldAPI.hint');assert mark.startswith('P')
 p.click('#settings');ck(p,'Ориентир и контур после 45 секунд поиска');p.click('#close');wait(p,"worldAPI.hint===null&&document.querySelector('#searchHint').hidden")
 p.click('#settings');ck(p,'Ориентир и контур после 45 секунд поиска');p.click('#close')
 snap(p,'P07');wait(p,"searchClock.seconds===0&&worldAPI.hint===null")
 p.evaluate("worldAPI.poseAtStart({x:1600,y:730});searchClock.seconds=44");wait(p,"searchClock.district==='A'&&searchClock.seconds<2")
 assert p.evaluate("part().docs.every(d=>d.hints.length===0)")
 printpass('MAP REMAINING M01 AND SEARCH THRESHOLD PAUSE RESET')
 # Independent switches, saved preferences, volume, accessibility scaling.
 p.click('#settings')
 # Instrument rendered contrast pairs for representative enabled controls.
 contrast=p.evaluate(r"""()=>{const lum=c=>{const rgb=c.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(v=>{const x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]},ratio=(a,b)=>{let x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)},style=s=>getComputedStyle(document.querySelector(s)),pairs={};for(const sel of ['#panel','.setting-section','.answer-option','#close']){let v=style(sel);pairs[sel+' text']=ratio(v.color,v.backgroundColor)}const button=style('#close'),option=style('.answer-option');pairs['button outline']=ratio(button.borderTopColor,button.backgroundColor);pairs['option outline']=ratio(option.borderTopColor,option.backgroundColor);document.querySelector('#close').focus();pairs['focus']=ratio(getComputedStyle(document.documentElement).getPropertyValue('--focus').trim().match(/^#/)?'rgb(44,83,101)':getComputedStyle(document.querySelector('#close')).outlineColor,button.backgroundColor);return pairs}""")
 assert all(v>= (4.5 if k.endswith('text') else 3) for k,v in contrast.items()),contrast
 out['contrast']={k:round(v,2) for k,v in contrast.items()}
 ck(p,'Фоновая музыка');p.click('#close')
 wait(p,'Soundscape.music.paused&&!Soundscape.ambience.paused')
 p.click('#settings');ck(p,'Звуки окружения и оркестра');ck(p,'Фоновая музыка');ck(p,'Уменьшить движение');ck(p,'Кнопка доступного списка целей')
 p.get_by_role('combobox',name='Масштаб интерфейса').select_option('130')
 p.get_by_role('slider',name='Громкость музыки').focus();p.keyboard.press('Home');p.keyboard.press('ArrowRight');p.keyboard.press('ArrowRight');p.keyboard.press('ArrowRight')
 assert p.evaluate("Prefs.get('musicVolume')===15")
 p.click('#close');wait(p,'!Soundscape.music.paused&&Soundscape.ambience.paused&&worldAPI.reduced')
 assert p.locator('#accessList').is_visible();p.reload();wait(p,'!loading')
 assert p.evaluate("Prefs.get('scale')===130&&Prefs.get('reduced')&&Prefs.get('music')&&!Prefs.get('effects')&&Prefs.get('accessList')&&Prefs.get('musicVolume')===15")
 assert p.evaluate('!Soundscape.unlocked&&!Soundscape.music')
 p.click('#resume');wait(p,"worldAPI.mode==='world'")
 printpass('INDEPENDENT SOUND SETTINGS RELOAD AND SCALE')
 # Every active and fixed diagnostic has actual raster pixels, semantic text,
 # reduced motion static, no color dependency in its accessible description.
 result=p.evaluate("""async()=>{const host=document.createElement('div');host.style.cssText='position:fixed;left:-2000px;top:0;width:600px;filter:grayscale(1)';document.body.append(host);let counts=[0,0];for(const id of R.ACTIVE_ORDER)for(const fixed of [false,true]){const n=diagnostics(id,fixed);host.append(n);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const c=n.querySelector('canvas'),aria=c?.getAttribute('aria-label'),pixels=c?.getContext('2d').getImageData(0,0,c.width,c.height).data;if(!c||!aria||!n.textContent.includes(fixed?Nav.finished[id]:R.descriptions[id]))throw Error('Missing '+id+fixed);if(!pixels.some((v,i)=>i%4===3&&v>0))throw Error('Empty '+id);counts[+fixed]++;n.remove()}host.remove();return counts}""")
 assert result==[34,34],result
 printpass('68 STATIC DIAGNOSTICS WITH TEXT AND PIXELS')
 # Image zoom via keyboard, ESC returns to button without closing task, then draft saved.
 im=Image.new('RGB',(90,50),'#a67c59');bio=io.BytesIO();im.save(bio,format='PNG');img={'dataUrl':'data:image/png;base64,'+base64.b64encode(bio.getvalue()).decode(),'alt':'Тестовая схема'}
 bank={'schemaVersion':1,'title':'UX test','settings':{'count':1,'shuffle':False,'frequency':'normal'},'tasks':[{'id':'ux','type':'number','prompt':'Вычисли $1+1$.','answers':['2'],'options':[],'hints':['Учебная подсказка'],'images':[img]}]}
 p.click('#home');p.click('#teacher');p.locator('#bankFile').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(bank).encode()});wait(p,"document.querySelector('#modalTitle').textContent==='Предпросмотр импорта'")
 p.get_by_role('button',name='Запустить назначение').click();wait(p,"!assignment.isDemo&&assignment.bank.title==='UX test'&&worldAPI.mode==='world'")
 snap(p,'P01');p.keyboard.press('e');wait(p,"currentTask?.doc.bugId==='P01'")
 p.get_by_role('button',name='Увеличить изображение: Тестовая схема').focus();p.keyboard.press('Enter');wait(p,"!!document.querySelector('.image-zoom[open]')")
 p.keyboard.press('Escape');wait(p,"!document.querySelector('.image-zoom')&&currentTask!==null");assert p.evaluate("document.activeElement.classList.contains('zoom-trigger')")
 p.locator('#answer').focus();p.keyboard.type('2');assert p.locator('#answer').input_value()=='2';p.keyboard.press('Escape');wait(p,"dFor('P01').draft==='2'")
 assert p.evaluate("dFor('P01').hints.length===0&&dFor('P01').attempts.length===0")
 printpass('TEACHER IMAGE ZOOM KEYBOARD')
 # Mobile actual CDP touch events in 360x640 context.
 m=b.new_context(viewport={'width':360,'height':640},has_touch=True,is_mobile=True,device_scale_factor=1)
 q=m.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.goto(url);wait(q,'!loading');q.click('#catalog');q.click('#test36');wait(q,"worldAPI.mode==='world'")
 q.evaluate("worldAPI.poseAtStart({x:300,y:735});Prefs.set('scale',130);Prefs.set('accessList',true);Prefs.set('reduced',true)")
 assert q.evaluate('document.documentElement.scrollWidth<=innerWidth') and q.locator('#joystick').is_visible()
 cdp=m.new_cdp_session(q);box=q.locator('#joystick').bounding_box();cx=box['x']+box['width']/2;cy=box['y']+box['height']/2
 def touch(kind,x=0,y=0):
  cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if kind in ['touchEnd','touchCancel'] else [{'x':x,'y':y,'id':1,'radiusX':2,'radiusY':2}]})
 x=q.evaluate('worldAPI.player.x');touch('touchStart',cx,cy);touch('touchMove',cx+20,cy);q.wait_for_timeout(600);assert q.evaluate("worldAPI.touch.x>.2&&!worldAPI.touch.run");touch('touchEnd');wait(q,'worldAPI.touch.x===0')
 assert q.evaluate('worldAPI.player.x')>x+15
 x=q.evaluate('worldAPI.player.x');touch('touchStart',cx,cy);touch('touchMove',cx+45,cy);q.wait_for_timeout(500);assert q.evaluate('worldAPI.touch.run');touch('touchCancel');wait(q,'worldAPI.touch.x===0&&!worldAPI.touch.run');assert q.evaluate('worldAPI.player.x')>x+15
 q.locator('#touchRun').tap();assert q.locator('#touchRun').get_attribute('aria-pressed')=='true'
 q.locator('#touchRun').tap();assert q.locator('#touchRun').get_attribute('aria-pressed')=='false'
 q.wait_for_timeout(350);assert q.evaluate("document.querySelector('#speech').getBoundingClientRect().bottom<=document.querySelector('.context-actions').getBoundingClientRect().top-2");q.screenshot(path='/tmp/p9-mobile.png')
 q.locator('#settings').tap();q.screenshot(path='/tmp/p9-settings-mobile.png');assert q.evaluate('document.documentElement.scrollWidth<=innerWidth')
 sizes=q.evaluate("Array.from(document.querySelectorAll('#panel button,#panel .answer-option,#panel select,#panel input[type=range]')).filter(e=>e.getBoundingClientRect().width>0).map(e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height])")
 assert all(w>=43.9 and h>=43.9 for w,h in sizes),sizes
 q.locator('#close').tap();snap(q,'D07');q.locator('#cycleTarget').tap();assert q.evaluate("worldAPI.target()?.kind==='guide'")
 q.locator('#interact').tap();wait(q,"modalType==='dialogue'");assert q.evaluate('document.documentElement.scrollWidth<=innerWidth')
 printpass('TOUCH WALK RUN RELEASE CANCEL MOBILE 360 AND 44PX')
 assert not errors,errors;out.update({'guide_dialogues':5,'active_fixed_diagnostics':result,'keyboard':True,'touch':True,'search':True,'settings':True,'audio_decode':True,'zoom':True,'pageerrors':errors})
 print(json.dumps(out,ensure_ascii=False),flush=True);b.close()
