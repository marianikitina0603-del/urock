from playwright.sync_api import sync_playwright
import os,json,sys,traceback
from pathlib import Path
import subprocess
root=Path(__file__).resolve().parents[1]
url=os.environ.get('URL',(root/'index.html').as_uri())
inputs=json.loads(subprocess.check_output(['node','tests/keys.cjs','--inputs'],cwd=root))
Path('snaps').mkdir(exist_ok=True)
errs=[]
def start():
 global page
 page=b.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
 page.on('pageerror',lambda e: errs.append(str(e)))
 page.on('response', lambda r: errs.append([r.status,r.url]) if r.status>=400 else None)
 page.set_default_timeout(12000)
 page.goto(url,timeout=60000)
 page.evaluate("localStorage.setItem('bear.v1.marker','firstgame')")
def press(s):
 page.locator('[data-action="'+s+'"]:visible').first.click()
def snap(s):
 page.wait_for_timeout(330 if s in ['end','road4'] else 145)
 page.screenshot(path='snaps/'+str(r)+'-'+s+'.jpg',quality=84)
def overflow(s):
 over=page.evaluate("""[...document.querySelectorAll('body,header,.paper,.reading,.formula,.actions,#inputs,.interval,.options,.choices,.math,button,fieldset')].filter(e=>e.clientWidth>0&&e.scrollWidth-e.clientWidth>3).map(e=>[e.className,e.innerText.slice(0,40),e.scrollWidth-e.clientWidth])""")
 if over:raise AssertionError((s,over[:3]))
def fill(d):
 for k,v in d.items():
  group=page.locator('input[name="'+k+'"]')
  t=group.first.get_attribute('type')
  if t=='text': group.fill(v)
  elif t=='checkbox':
   if type(v)==list:
    for j in v:group.nth(j).check()
   else:group.check()
  elif t=='radio':
   index=page.evaluate('([k,v])=>current().fields[Number(k[1])].options.indexOf(v)',[k,v])
   assert index>=0
   group.nth(index).check()
def run():
 start()
 press('choose');press('route:'+str(r));press('start')
 overflow('intro');press('depart')
 cnt=0
 while cnt<100:
  cnt+=1
  scene=page.locator('body').get_attribute('data-view')
  g=page.evaluate('S.location')
  if scene=='road':
   if r==3 and g==0:page.reload()
   snap('road'+str(g));overflow('road')
   if g==0:page.keyboard.down('ArrowRight');page.wait_for_timeout(230);page.keyboard.up('ArrowRight')
   else:press('walk')
   page.wait_for_selector('#lab')
  elif scene=='scroll':
   for i in range(4):
    assert page.evaluate('S.scrollSection')==i
    if i==1 and g==4:
     for j in range(5):page.locator('[data-lab=rule]').nth(j).click();overflow('rule'+str(j))
    if i==2:
     if r==3:page.reload()
     for k in [['a','k','role'],['a','b','L','M','R'],['a','k'],['a','x','y'],['op','eq']][g]:
      page.locator('[data-lab="'+k+'"]').last.click()
     page.locator('[data-lab=trial]').nth([1,2,1,1,2][g]).click()
     assert 'Верно!' in page.locator('.trial').inner_text()
     snap('lab'+str(g))
    overflow('scroll'+str(g)+str(i))
    if i<3:press('nextPage')
   press('practice')
  elif scene in ['practice','final']:
   id=page.evaluate('idNow()');print(id,end=' ',flush=True)
   if id=='F1' and r==3:
    press('read');press('book:2');press('close');page.reload()
   if id=='B4' and r==3:
    press('mode:f0:two');fill(dict(f0l='2',f0r='3',f0u='3',f0v='8'))
   else:fill(inputs[id])
   if id=='A1':
    press('map');page.keyboard.press('Escape');press('bag');press('close')
    if r==3:page.reload()
   if id in ['A1','B1','B4','X1','D4','C3','E5','F2','F4','X5']:snap(id)
   overflow(id)
   page.locator('button[type=submit]').click()
   page.wait_for_selector('[data-action=next]')
   press('next')
  elif scene=='reward':
   if r==3:page.reload()
   overflow('reward')
   if g==3:snap('reward')
   press('depart')
  elif scene=='finalIntro': press('final')
  elif scene=='epilogue':
   page.reload();snap('end')
   assert page.evaluate('S.finished && totalDone()===S.plan.length && S.rewards.length===5&&S.scrollSeen.length===5')
   assert page.evaluate("localStorage.getItem('bear.v1.marker')")=='firstgame'
   press('report')
   text=page.locator('#report').input_value()
   assert 'Ошибочных попыток — 0' in text
   if r==3:assert 'F1 · Дробное основание — С подсказкой или свитком' in text
   press('close');press('pause');press('continue')
   press('teacher');press('reset');press('close')
   assert page.evaluate('S.finished')
   press('teacher');press('reset');press('resetYes')
   assert page.evaluate('!active()')
   print('route passed',r,'errors',errs)
   return
  else:raise Exception(scene)
 raise Exception('loop')
if __name__=='__main__':
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
  for r in map(int,sys.argv[1:] or range(4)):
   w,h=[(1280,720),(390,844),(844,390),(360,800)][r]
   try:
    run()
    assert not errs,errs
   except Exception:
    snap('fail')
    raise
   finally:
    page.close()
