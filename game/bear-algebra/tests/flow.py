from playwright.sync_api import sync_playwright
from pathlib import Path
import json
BASE='http://127.0.0.1:8765'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1366,'height':768})
 errors=[];fail=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.on('response',lambda r: fail.append((r.status,r.url)) if r.status>=400 else None)
 page.goto(BASE);page.wait_for_timeout(500);page.screenshot(path='/tmp/garden-home.png')
 def click(a): page.locator('[data-act="'+a+'"]').first.click()
 def state(): return page.evaluate("JSON.parse(localStorage.getItem('urock-bear-algebra-v1'))")
 click('route');click('start')
 page.screenshot(path='/tmp/garden-intro.png')
 for _ in range(5):click('nextLine')
 page.screenshot(path='/tmp/garden-map.png')
 for i in range(5):
  click('loc:'+str(i));click('nextLine');click('nextLine')
  if i==2:
   for j in range(8):click('cube:'+str(j))
   page.screenshot(path='/tmp/garden-cube.png');click('cubeNext')
  ids=state()['plan'][i]
  for id in ids:
   assert state()['current']==id,(id,state()['current'])
   t=page.evaluate("id=>BY[id]",id)
   if id=='A1':
    # wrong placement, then all correct by clicks
    click('tile:0');click('cell:1')
    for j in range(4):click('tile:'+str(j));click('cell:'+str(j))
    page.screenshot(path='/tmp/garden-area.png')
   else:
    if id=='A2':
     page.locator('#answer').fill('9x^2+30xy+25y^2');click('check');assert not state()['feedback']['ok'];click('hint')
    if id=='B1':
     page.locator('#answer').fill('(x^2-9)(x^2+9)');click('step');assert len(state()['chain'])==1
    page.locator('#answer').fill(t['answer'])
    if 'options' in t:click('option:'+str(t['correct']))
   if id=='D1':
    page.screenshot(path='/tmp/garden-task.png')
    page.reload();assert state()['current']==id
    assert page.locator('#answer').input_value()==t['answer']
   click('check');assert state()['feedback']['ok'],(id,state()['feedback']);click('nextTask')
  assert state()['scene']=='reward'
  page.screenshot(path='/tmp/garden-reward.png');click('nextLine')
 assert len([x for x in state()['records'].values() if x['status']])==32
 click('finish')
 for _ in range(5):click('nextLine')
 assert state()['scene']=='report' and state()['finished']
 page.screenshot(path='/tmp/garden-report.png')
 print('Full flow pass; errors:',errors,'failed resources:',fail)
 assert not errors and not fail
 # Narrow mobile
 mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 mobile.goto(BASE);mobile.screenshot(path='/tmp/garden-mobile.png')
 for act in ['route','start','skipIntro','loc:0','nextLine','nextLine']:
  mobile.locator('[data-act="'+act+'"]').first.click()
 mobile.screenshot(path='/tmp/garden-mobile-task.png')
 assert mobile.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
 browser.close()
