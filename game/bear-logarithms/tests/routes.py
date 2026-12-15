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
 page.on('console',lambda msg: errs.append(msg.text) if msg.type=='error' else None)
 page.add_init_script("""const set=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){
  if(k==='bear.logs.v1.journey')decode(v);
  return set.call(this,k,v)
 }""")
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
def check_labs():
 results=page.evaluate("""()=>{
 const res=[];let total=0;
 for(const a of ['−2','0','1/2','1','2','3'])for(const b of ['−4','0','1','4','1/4']){
  const s=lab(1,2,{a,b});
  total++;
  if(a==='3'&&b==='4'&&(!s.includes('логарифм по основанию (3) от 4')||/≈|иррационал/.test(s)))res.push('3,4');
  if(a==='2'&&b==='4'&&!s.includes('логарифм по основанию (2) от 4 = 2'))res.push('2,4');
  if(s.includes('Логарифм существует')!==(['1/2','2','3'].includes(a)&&['1','4','1/4'].includes(b)))res.push([a,b])
 }
 for(const a of ['1/2','2','3','4'])for(let k=-3;k<=3;k++){
  const p=power(a,k);total++;
  if(Math.abs(value(p)-value(a)**k)>1e-10)res.push([a,k]);
  if(a!=='4'&&Math.abs(k)<=2){
   const el=document.createElement('div');el.innerHTML=lab(2,2,{a,k});
   const circles=el.querySelectorAll('circle');
   const [u,v]=[...circles].map(c=>[c.cx.baseVal.value,c.cy.baseVal.value]);total++;
   if(Math.abs(u[0]+v[1]-el.querySelector('svg').viewBox.baseVal.width)>0.0001 || Math.abs(v[0]+u[1]-el.querySelector('svg').viewBox.baseVal.width)>0.0001)res.push([a,k,'reflections']);
  }
 }
 for(const a of ['2','3','1/2','1/3'])for(const x of ['1/9','1/4','1/2','1','2','4','9']){
  const el=document.createElement('div');el.innerHTML=lab(3,2,{a,x});
  const path=el.querySelector('path[fill=none]').getAttribute('d');
  if(/NaN|Infinity/.test(path))res.push([a,x]);total++;
  if(a==='2'||a==='1/2'){
   const svg=el.querySelector('svg'),axis=svg.querySelector('[stroke-dasharray="6 4"]');
   const axisX=Number(axis.getAttribute('d').slice(1).split(' ')[0]);
   const origin=svg.querySelector('circle'),unit=+origin.getAttribute('cx')-axisX;
   const zero=+origin.getAttribute('cy');
   const points=path.slice(1).split('L').map(p=>p.split(',').map(Number));
   const visible=points.filter(([u,v])=>v>=22&&v<=svg.viewBox.baseVal.height-22);
   if(visible.some(([u,v],j)=>u<=axisX||Math.abs((u-axisX)/unit-(a==='2'?2:.5)**((zero-v)/unit))>.01||
     (j>0&&(u-visible[j-1][0])*(a==='2'?1:-1)<0)))res.push([a,x,'curve']);
   if(!visible.some(([u,v])=>Math.abs(u-axisX-unit)<.01&&Math.abs(v-zero)<.01))res.push([a,x,'zero']);
   const sign=value(x)===1?'ноль':(a==='2')===(value(x)>1)?'положительный':'отрицательный';
   if(!logValue(a,x).includes(sign))res.push([a,x,'sign'])
  }
 }
 for(let op=0;op<5;op++)for(let eq=0;eq<4;eq++){
 const s=lab(4,2,{op,eq});if(s.includes('Верно!')!==(Math.min(op,3)===eq))res.push([op,eq]);total++;
 }
 return {total,res}
 }""")
 assert not results['res'],results
def run():
 start()
 check_labs()
 press('choose');press('route:'+str(r));press('start')
 assert page.evaluate('S.route')==r and page.evaluate('S.plan.length')==[26,11,26,31][r]
 overflow('intro')
 assert not page.locator('.note,.speech').count()
 press('unseal' if r%2 else 'readInvite')
 if r==3:page.reload()
 assert page.locator('dialog[open] .ink').is_visible()
 assert 'Снежный Барс' in page.locator('.ink').inner_text()
 snap('letter')
 if r==2:page.keyboard.press('Escape')
 else:press('fold')
 page.locator('.speech.panda').wait_for(state='visible')
 press('reply')
 if r==3:
  page.reload()
  page.locator('.speech.bear').wait_for(state='visible')
  press('previous');press('previous');press('fold')
  page.locator('.speech.panda').wait_for(state='visible')
  press('reply')
 page.locator('.speech.bear').wait_for(state='visible')
 press('reply')
 page.locator('.speech.cat').wait_for(state='visible')
 press('depart')
 cnt=0
 while cnt<100:
  cnt+=1
  scene=page.locator('body').get_attribute('data-view')
  g=page.evaluate('S.location')
  if scene=='road':
   if r==3 and g==0:page.reload()
   snap('road'+str(g));overflow('road')
   assert page.locator('.speaker').inner_text()==['Мишка','Мишка','Мишка','Песец','Снежный Барс'][g]
   press('reply')
   page.locator('.speech.cat').wait_for(state='visible')
   assert page.locator('.speaker').inner_text()=='Кот'
   if g==0:page.keyboard.down('ArrowRight');page.wait_for_timeout(230);page.keyboard.up('ArrowRight')
   else:press('walk')
   page.wait_for_selector('#lab')
  elif scene=='scroll':
   for i in range(4):
    assert page.evaluate('S.scrollSection')==i
    if i==1 and g==2:
     assert 'Свойство степени' in page.locator('#lab').inner_text()
     snap('C3lesson')
    if i==1 and g==4:
     for j in range(5):page.locator('[data-lab=rule]').nth(j).click();overflow('rule'+str(j))
    if i==2:
     if g==1:
      page.locator('[data-lab="a"]').first.click()
      assert 'Не все условия выполнены' in page.locator('#lab').inner_text()
     if r==3:page.reload()
     plan=page.evaluate('[S.route,S.location,S.cursor,S.plan]')
     for k in [['a','k','role'],['a','b','L','M','R'],['a','k'],['a','x','y'],['op','eq']][g]:
      page.locator('[data-lab="'+k+'"]').last.click()
     assert page.evaluate('[S.route,S.location,S.cursor,S.plan]')==plan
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
   if id in ['A1','B1','B4','X1','D4','C3','E4a','E4b','E5','F2','F4','X5']:snap(id)
   overflow(id)
   page.locator('button[type=submit]').click()
   page.wait_for_selector('[data-action=next]')
   press('next')
  elif scene=='reward':
   if r==3:page.reload()
   overflow('reward')
   if g in [1,3]:
    press('mail:'+str(g))
    assert page.locator('dialog[open] .signed').inner_text()=='Твоя Пандочка'
    press('fold')
    press('bag');press('mail:0');press('fold')
    assert page.locator('#modalHeading').inner_text()=='Рюкзак'
    press('close')
   if g==3:snap('reward')
   press('depart')
  elif scene=='finalIntro': press('final')
  elif scene=='epilogue':
   page.wait_for_function("document.querySelector('.teaScene img')?.naturalWidth===1714")
   score=page.evaluate('[totalDone(),S.rewards,S.plan,S.reviewVisits]')
   page.reload();snap('end')
   assert page.evaluate('[totalDone(),S.rewards,S.plan,S.reviewVisits]')==score
   assert page.evaluate('''() => {
    const img=document.querySelector('.teaScene img'),card=document.querySelector('.teaMessage');
    const r=img.getBoundingClientRect();
    return img.naturalHeight===918 && getComputedStyle(img).objectFit==='contain' &&
     r.width>0 && r.left>=0 && r.right<=innerWidth && r.bottom<=card.getBoundingClientRect().top+.5 &&
     getComputedStyle(document.querySelector('.teaScene svg')).display==='none'
   }''')
   overflow('epilogue')
   press('bag');press('book:0');press('close')
   assert page.evaluate('S.finished && totalDone()===S.plan.length && S.rewards.length===5&&S.scrollSeen.length===5')
   assert page.evaluate("localStorage.getItem('bear.v1.marker')")=='firstgame'
   press('report')
   text=page.locator('#report').input_value()
   assert ('Завершено частично' if r==1 else 'Завершено полностью') in text
   if r==2:assert 'Помощь при решении — использовалась' in text
   assert 'Ошибочных попыток — 0' in text
   if r==3:assert 'F1 · Дробное основание — С подсказкой или свитком' in text
   press('close')
   if r==1:
    press('resumeMissing')
    page.reload()
    assert page.evaluate("view()==='practice' && idNow()==='A3' && pending().length===15 && S.rewards.length===5")
    press('teacher');press('finish');press('finishYes')
   press('pause')
   assert not page.locator('.teaScene').count()
   press('continue')
   assert page.locator('.teaScene').is_visible()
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
