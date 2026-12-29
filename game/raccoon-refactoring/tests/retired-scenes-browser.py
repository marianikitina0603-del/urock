"""v0.5.17: actual upgrade from v0.5.16, archived tasks and 34 live repairs.
Usage: python tests/retired-scenes-browser.py CHROMIUM OLD_HTML NEW_HTML
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,time,json,shutil
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
def wait(p,expr,seconds=25):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        if p.evaluate(expr):return
        p.wait_for_timeout(60)
    raise AssertionError(expr+' / '+str(p.evaluate("({mode:wa.mode,task:currentTask?.doc.bugId,modal:modalType,repair:wa.repair,feedback:document.querySelector('#feedback')?.textContent})")))
def approach(p,id):
    assert p.evaluate("(id)=>wa.snapFor(id)",id)
    p.evaluate("wa.resetSelection();hud()")
    for _ in range(10):
        if p.evaluate(f"wa.target()?.id==='{id}'"):break
        p.click('#cycleTarget')
    assert p.evaluate(f"wa.target()?.id==='{id}'")
    p.click('#interact');wait(p,f"currentTask?.doc.bugId==='{id}'")
def answer(p,id,correct=True):
    val=p.evaluate('currentTask.task.answers[0]') if correct else '0'
    p.locator('#answer').evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}",str(val))
    p.click('#submit')
    if correct:wait(p,f"dFor('{id}').fixed&&!busy&&!pending")
    else:wait(p,f"dFor('{id}').attempts.some(a=>a.result==='wrong')&&!busy&&!pending")
def skip(p):
    if p.evaluate('!!wa.repair'):p.click('#skip');wait(p,'!wa.repair')
def archive_row(p,id):
    title=p.evaluate('(id)=>R.names[id]',id)
    return p.locator('.object-row').filter(has=p.get_by_text(title,exact=True))
def archive_open(p,id):
    p.click('#objects')
    p.get_by_role('heading',name='Архивные задания',exact=True).wait_for()
    archive_row(p,id).get_by_role('button',name='Решить задание',exact=True).click()
    wait(p,f"currentTask?.doc.bugId==='{id}'")
    assert p.locator('.scene-preview').count()==0 and p.get_by_text('Эта сцена удалена из города.',exact=True).is_visible()
def set_prefs(p):
    p.evaluate("Prefs.set('music',false);Prefs.set('effects',false);Prefs.set('reduced',false)")
def no_retired_world(p):
    assert p.evaluate("""()=>['S03','P05'].every(id=>!wa.active(id)&&!wa.snapFor(id)&&!wa.navigate(id)&&!P1Scenes.cfg[id])""")
    # Pixel-identical original ground/façade in the precise removed overlay areas.
    out=p.evaluate("""()=>{const out=[];for(const [x,y,w,h,visible] of [[320,400,360,145,(x,y)=>x===500&&y===474],[1940,298,55,61,(x,y)=>x===2160&&y===350],[2235,298,55,61,(x,y)=>x===2160&&y===350]]){
      const c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.translate(-x,-y);g.drawImage(scene,0,0);
      const before=c.toDataURL();P1Scenes.ground(g,visible);out.push(before===c.toDataURL())}
      const c=canvas(130,70),g=c.getContext('2d');g.translate(-350,-470);g.drawImage(scene,0,0);const a=c.toDataURL();drawHomePad(g,.02);out.push(a!==c.toDataURL());return out}""")
    assert out==[True,True,True,True],out
with TemporaryDirectory() as tmp,sync_playwright() as pw:
    path=Path(tmp)/'index.html';shutil.copyfile(sys.argv[2],path)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=tmp))
    Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
    browser=pw.chromium.launch(executable_path=sys.argv[1],args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    c=browser.new_context(viewport={'width':1366,'height':768},accept_downloads=True)
    p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url);wait(p,'!loading');p.click('#test36');wait(p,"wa.mode==='world'&&part()?.docs.length===36");set_prefs(p)
    approach(p,'S03');answer(p,'S03');skip(p)
    approach(p,'P05');answer(p,'P05',False);p.click('#close');wait(p,"wa.mode==='world'")
    old=p.evaluate("({id:assignment.assignmentId,hash:assignment.bankHash,algorithm:assignment.algorithm,docs:part().docs.map(d=>[d.taskId,d.bugId,d.fixed,d.attempts,d.draft,d.recipe])})")
    assert old['algorithm']=='normative-v1.3'
    shutil.copyfile(sys.argv[3],path);p.reload();wait(p,"!loading&&!!assignment&&!!R.ACTIVE_ORDER")
    assert p.evaluate("({id:assignment.assignmentId,hash:assignment.bankHash,algorithm:assignment.algorithm,docs:part().docs.map(d=>[d.taskId,d.bugId,d.fixed,d.attempts,d.draft,d.recipe])})")==old
    p.click('#resume');wait(p,"wa.mode==='world'");no_retired_world(p)
    archive_open(p,'P05');answer(p,'P05',True);wait(p,"wa.mode==='world'&&!wa.repair")
    assert p.evaluate("R.verifySnapshot(assignment)&&dFor('P05').attempts.length===2&&dFor('S03').attempts.length===1")
    p.reload();wait(p,"!loading&&dFor('P05').fixed&&dFor('S03').fixed");p.click('#resume')
    p.click('#album')
    for id in ['P05','S03']:
        card=p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · '+id,exact=True))
        assert card.get_by_role('button',name='Повторить ремонт',exact=True).count()==0
        card.get_by_role('button',name='Посмотреть запись',exact=True).click()
        assert p.locator('canvas.scene-preview').count()==0
        p.get_by_role('button',name='Назад',exact=True).click()
    assert p.evaluate("reportObject().parts[0].total===36&&reportObject().parts[0].fixed===2")
    p.click('#close');print('ACTUAL v0.5.16 → v0.5.17, old 36 preserved, archived answer/reload/report PASS',flush=True)
    p.click('#home');p.click('#catalog');p.click('#test36');wait(p,"wa.mode==='world'&&assignment.algorithm===R.READY_ALGORITHM")
    assert p.evaluate("part().docs.length===34&&R.ACTIVE_ORDER.every(id=>wa.active(id))&&wa.active('S06')")
    no_retired_world(p)
    p.click('#objects');assert p.get_by_role('heading',name='Архивные задания',exact=True).count()==0;p.click('#close')
    approach(p,'T04')
    p.locator('canvas.scene-preview').wait_for()
    p.wait_for_timeout(150)
    assert p.evaluate("""()=>{const p=TheatreScenes.posterLayout,a=p.art;return Math.abs(a.w/a.h-193/221)<1e-10&&a.x>p.left+p.src.left*p.k&&a.x+a.w<p.left+p.src.right*p.k&&a.y>=p.top+p.topH&&a.y+a.h<=p.top+p.topH+p.apertureH}""")
    before=p.locator('canvas.scene-preview').evaluate('c=>c.toDataURL()')
    answer(p,'T04',False);assert p.locator('canvas.scene-preview').evaluate('c=>c.toDataURL()')==before
    answer(p,'T04');wait(p,'!wa.repair')
    p.click('#album');p.locator('#panelBody .card').filter(has=p.get_by_text('Часть 1 · T04',exact=True)).get_by_role('button',name='Посмотреть статичную диагностику',exact=True).click()
    p.wait_for_timeout(180);after=p.locator('canvas.scene-preview').evaluate('c=>c.toDataURL()');assert after!=before
    p.get_by_role('button',name='Назад',exact=True).click();p.click('#close')
    print('34 active targets, original ground/doors, preserved rug, T04 full repair & fitted poster PASS',flush=True)
    # Complete every remaining current target using the actual task UI; skip
    # already-tested full vignettes to exercise the state machine efficiently.
    for id in p.evaluate("R.ACTIVE_ORDER.filter(id=>!dFor(id).fixed)"):
        approach(p,id);answer(p,id);skip(p)
    assert p.evaluate("R.completed(assignment)&&R.verifySnapshot(assignment)&&part().docs.every(d=>d.fixed)")
    wait(p,"modalType==='finale'");p.click('#finalSkip');wait(p,"assignment.finalShown&&wa.mode==='world'")
    assert p.evaluate("assignment.homeOffset===.02&&reportObject().parts[0].total===34&&reportObject().parts[0].fixed===34")
    p.reload();wait(p,"!loading&&assignment.finalShown&&assignment.homeOffset===.02");p.click('#resume')
    print('ALL 34 UI repairs, finale +2 cm, report & reload PASS',flush=True)
    # Teacher bank with 36 tasks is not truncated; it is split into two parts.
    bank=p.evaluate("""()=>({...testBank,title:'36 учебных задач',settings:{...testBank.settings,count:36},tasks:[...testBank.tasks,...[35,36].map(i=>mk('p18-'+i,'number',i+'+1',[String(i+1)]))]})""")
    p.click('#home');p.click('#teacher')
    p.locator('#bankFile').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(bank).encode()})
    wait(p,"document.querySelector('#modalTitle').textContent==='Предпросмотр импорта'")
    assert p.locator('#partSize').get_attribute('max')=='34'
    p.fill('#partSize','34');assert '18 + 18' in p.locator('#panelBody').inner_text()
    p.get_by_role('button',name='Запустить назначение').click()
    wait(p,"wa.mode==='world'&&!assignment.isDemo")
    assert p.evaluate("assignment.parts.length===2&&assignment.parts.flatMap(p=>p.docs).length===36&&assignment.parts.every(p=>p.docs.every(d=>!R.isRetired(d.bugId)))&&R.verifySnapshot(assignment)")
    print('Teacher 36 tasks → 18 + 18, all IDs retained PASS',flush=True)
    assert not errors,errors;browser.close();server.shutdown()
    print('PASS: no JavaScript errors.',flush=True)
