"""Fault injection and v1 migrations in disposable Chromium profiles."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.environ.get('URL', (Path(__file__).resolve().parents[1]/'index.html').as_uri())
key = 'bear.logs.v1.journey'
errors = []
instrument = """
window.writes=[];window.deny=false;
const originalWrite=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v){
 if(window.deny)throw new DOMException('Full','QuotaExceededError');
 if(k==='bear.logs.v1.journey')writes.push(v);
 return originalWrite.call(this,k,v)
};
"""
def press(*actions):
    for a in actions:
        page.locator('[data-action="'+a+'"]:visible').first.click()

def load(raw):
    page.evaluate("([key,value])=>localStorage.setItem(key,value)", [key,raw if isinstance(raw,str) else json.dumps(raw)])
    page.reload()
    assert js("localStorage.getItem('bear.v1.marker')")=='keep'

def state():
    return js('JSON.parse(localStorage.getItem(storageKey))')

def submit():
    page.locator('button[type=submit]').click()

def old(task='E4'):
    s=js('fresh()')
    for k in ['legacyE4','eventId','resuming','powerSeen','autoWalk','earlyEnd','speech','readingInvite']:
        del s[k]
    g=4 if task=='E4' else 2
    s.update(schemaVersion=1,scene='practice',location=g,plan=[task],scrollSeen=[g],scrollSection=3)
    if task=='E4':
        r=js('emptyRecord()')
        r.update(solved=True,draft={'f0':'6','f1':'6/4'},attempts=[dict(correct=True,fields=[True,True],support=False,errors=[])])
        s['records']['E4']=r
        s['reviewVisits']=[dict(scroll=4,task='E4')]
    return s

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    page=browser.new_page(viewport=dict(width=390,height=844),reduced_motion='reduce')
    page.add_init_script(instrument)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append([r.status,r.url]) if r.status>=400 else None)
    page.set_default_timeout(6500)
    page.goto(url)
    js=page.evaluate
    js("localStorage.setItem('bear.v1.marker','keep')")
    load(old())
    assert js("writes.length===1 && S.records.E4a.solved && idNow()==='E4b' && !S.records.E4b.solved")
    assert js("S.legacyE4.E4.attempts.length===1 && S.records.E4b.draft.f1==='6/4'")
    assert page.locator('[name=f1]').is_disabled()
    page.locator('[name=f0]').nth(1).check()
    submit()
    page.reload()
    assert js("!issue && totalDone()===2 && S.legacyE4.E4.attempts.length===1")
    press('next','depart')
    assert js("completion()==='Завершено частично' && S.rewards.length===1")
    for fields,values,credit,number in [
        ([],['6','1.5'],False,False),([True,False],['6','-1'],True,False),
        ([False,True],['8','1.5'],False,True),([True,True],['7','3/2'],False,True),
        ([True,True],['6',None],True,False)]:
        s=old()
        r=s['records']['E4']
        r['attempts'][0]['fields']=fields
        r['draft']={f'f{i}':v for i,v in enumerate(values) if v}
        load(s)
        assert not js('!!issue')
        assert js('S.records.E4a.solved')==credit
        assert js('!!S.records.E4b.carried')==number
        assert not js('S.records.E4b.solved')
    s=old()
    del s['records']['E4']['draft']
    load(s)
    assert js("!issue && totalDone()===0 && S.legacyE4.E4.attempts.length===1")
    s=old()
    s.update(scene='epilogue',cursor=1,finished=True,rewards=[4])
    load(s)
    assert js("S.cursor===2 && S.records.E4b.skipped && !S.records.E4a.skipped")
    press('teacher','retry:E4b')
    page.locator('[name=f0]').nth(1).check()
    submit()
    press('next')
    assert js("view()==='epilogue' && totalDone()===2 && S.rewards.length===1")
    load(old('C3'))
    assert 'Свойство степени' in page.locator('#ui').inner_text() and not page.locator('#answer').count()
    press('powerReady')
    assert page.locator('#answer').count()==1
    print('Migration, partial evidence, read-only carried number, old C3 gate passed')

    good=state()
    for raw in ['{bad','',dict(good,schemaVersion=900),dict(good,plan=['B6']),dict(good,position='x'),
                dict(good,records={'E5':{}}),dict(good,scrollSeen=[]),dict(good,labs=[{},{},{'a':'0'},{},{}])]:
        load(raw)
        assert js("issue?.type==='read' && issue.backup && writes.length===0")
        original=js("localStorage.getItem(storageKey)")
        assert js("Object.keys(localStorage).some(k=>k.startsWith(storageKey+'.corrupted.')&&localStorage.getItem(k)===issue.raw)")
        press('confirmReset','cancelReset','memory','choose','start')
        assert js("localStorage.getItem(storageKey)")==original
    load('broken')
    js("localStorage.setItem(storageKey,JSON.stringify("+json.dumps(good)+"))")
    press('retryStorage')
    assert js("!issue && idNow()==='C3'")
    js("localStorage.setItem(storageKey,'no space')")
    page.add_init_script("if(localStorage.getItem('bear.logs.v1.journey')==='no space')window.deny=true")
    page.reload()
    assert js("!issue.backup && localStorage.getItem(storageKey)==='no space'")
    press('confirmReset','discard')
    assert js("!issue && !active() && localStorage.getItem(storageKey)===null")
    page.reload()
    page.wait_for_selector('[data-action=choose]')
    assert js("!active() && !issue && localStorage.getItem('bear.v1.marker')==='keep'")
    print('Corrupt JSON, schema, IDs, field types, recovery, failed backup and explicit reset passed')

    press('choose','route:2')
    js("window.deny=true")
    press('start')
    assert js("issue.type==='write' && !isTransitioning && !localStorage.getItem(storageKey)")
    press('retryStorage')
    js('window.deny=false')
    press('retryStorage')
    assert state()['scene']=='prologue'
    press('unseal','fold','reply','reply','depart','reply','walk')
    page.wait_for_selector('#ui #lab')
    press('nextPage','nextPage','nextPage')
    before=js('writes.length')
    press('practice')
    assert js('writes.length')==before+1 and state()['records']['A1']['hints']==1
    assert js('new Set(writes.map(r=>JSON.parse(r).eventId)).size===writes.length')
    for i,v in enumerate(['3','81','5']):
        page.locator('[name=f'+str(i)+']').fill(v)
    page.locator('button[type=submit]').dblclick()
    assert len(state()['records']['A1']['attempts'])==1
    press('bag','book:0','nextPage','nextPage')
    page.locator('#reviewLab [data-lab=a]').last.click()
    page.keyboard.press('Escape')
    page.wait_for_function("document.activeElement.name==='f2'")
    assert js("S.records.A1.draft.f2==='5' && S.records.A1.attempts.length===1 && idNow()==='A1' && !S.rewards.length")
    page.locator('[name=f2]').fill('1/0')
    page.keyboard.press('Enter')
    assert js("S.records.A1.formats.length===1 && S.records.A1.attempts.length===1")
    page.locator('[name=f2]').fill('4')
    page.locator('button[type=submit]').dblclick()
    assert js("idNow()==='A1' && S.records.A1.attempts.length===2 && S.records.A1.solved")
    press('next','pause')
    page.reload()
    assert js("view()==='home' && completion()==='В процессе'")
    press('continue','teacher','skip','teacher','retry:A2')
    assert js("idNow()==='A2' && S.retry==='A2'")
    press('hint','hint','analog')
    page.locator('[name=f0]').fill('3')
    submit()
    press('next')
    assert js("!S.retry && !S.extra && S.records.RA2.solved && !S.records.A2.solved")
    press('teacher','finish','finishYes')
    page.reload()
    assert js("completion()==='Завершено частично' && S.earlyEnd && pending().length===25")
    press('report')
    js("Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})")
    press('copy')
    assert js("document.querySelector('#report').selectionEnd===report().length")
    with page.expect_download() as downloaded:
        press('json')
    exported=json.loads(downloaded.value.path().read_text())
    assert exported['status']=='Завершено частично' and exported['assisted'] and len(exported['pending'])==25
    assert not any('draft' in x for x in exported['records'].values())
    press('close','resumeMissing')
    assert js("idNow()==='A2' && !S.finished && completion()==='В процессе'")
    before=state()
    js("window.deny=true")
    page.locator('[name=f0]').fill('5')
    press('memory')
    submit()
    assert js('!storageOk && S.records.A2.solved') and state()==before
    print('Atomic saves, quota retry, memory, focus, double clicks, pause, skip, analogue, early finish, continuation, copy and JSON passed')

    s=old('C3')
    s.update(scene='road',position=0.15,speech=1,scrollSeen=[],scrollSection=0)
    s['prefs']['reduce']=False
    js('window.deny=false')
    load(s)
    press('walk')
    page.wait_for_timeout(350)
    press('bag')
    x=js('S.position')
    page.wait_for_timeout(380)
    assert x==js('S.position') and x>0.15
    press('close')
    page.reload()
    assert js("view()==='road' && S.autoWalk && S.position>=0.15")
    page.wait_for_selector('#ui #lab')
    assert js("!S.autoWalk && S.scrollSeen.join()==='2' && !isTransitioning")
    load(s)
    js('window.requestAnimationFrame=()=>0')
    press('walk')
    page.wait_for_selector('#ui #lab')
    assert js("!S.autoWalk && !isTransitioning && !afterWalk && !S.rewards.length")
    assert js("localStorage.getItem('bear.v1.marker')==='keep'")
    page.close()
    page=browser.new_page(viewport=dict(width=360,height=800),reduced_motion='reduce')
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_init_script("Object.defineProperty(window,'localStorage',{get:()=>{throw new DOMException('blocked','SecurityError')}})")
    page.goto(url)
    press('choose','start','readInvite','fold','reply','reply','depart','reply','walk')
    page.wait_for_selector('#ui #lab')
    assert 'Без сохранения' in page.locator('#warning').inner_text()
    assert not errors,errors
    print('Paused, reloaded and stalled walks, denied storage, foreign key passed. No page errors or HTTP failures.')

