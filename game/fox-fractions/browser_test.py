import os
from playwright.sync_api import sync_playwright
from pathlib import Path
w=sync_playwright().start()
b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
print(b.version,flush=True)
p=b.new_page(viewport={'width':1440,'height':900})
errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
p.goto(Path('index.html').resolve().as_uri())
p.set_default_timeout(2200)
E=p.evaluate
def click(a):p.locator('[data-act="'+a+'"]').first.click()
def shot(a):p.screenshot(path='../'+a+'.png')
for width,height,route in [(1440,900,'ids'),(768,1024,'short'),(360,800,'ids')]:
 p.set_viewport_size(dict(width=width,height=height))
 E('state=fresh();state.route='+route+';state.reduced=true;state.text=true;state.phase="map";overlay="";render()')
 result=E("""()=>{
 let overflow=[]
 const test=()=>{if(document.documentElement.scrollWidth>innerWidth)overflow.push([state.phase,current()]);validate(JSON.parse(JSON.stringify(state)))}
 const act=a=>{if(!article.querySelector('[data-act="'+a+'"]'))throw Error(a+' '+article.innerText);action(a);if(locked)finishFlip();test()}
 let count=0
 while(state.phase!='exam'&&count++<150){
 let p=state.phase
 if(p=='map')act('open')
 else if(p=='letter')act('begin')
 else if(p=='end')act('advance')
 else if(p=='task'){
 let id=focusKey(),r=rec(id),q=task()
 if(id=='IV04'){act('visual');for(let i=0;i<3;i++)act('model');if(!article.innerText.includes('Остаток'))throw Error('bars')}
 if(id=='V01')act(innerWidth==360?'plan2':'plan1')
 if(id=='IV03')act('method2')
 while(article.querySelector('[data-act=step]')){
 let n=r.steps.length,st=steps(q,r,id)[n]
 st.v.forEach((v,i)=>state.drafts[id+'s'+n+i]=String(id=='II02'&&innerWidth==360&&st.multiple?24:v))
 act('step');if(r.steps.length==n)throw Error('step '+id+' '+article.innerText)
 }
 state.drafts[id+'t']=q.key;act('check');act('turn')
 }else throw Error(p)
 }
 for(let id of exam)state.drafts[id+'t']=solve(bank[id]).key
 if(innerWidth==360)state.drafts.VI01t='1'
 act('submit')
 if(innerWidth==360){act('fixVI01');act('hint');state.drafts.VI01t='3 5/7';act('check');act('turn');state.drafts[rid()+'t']=task().key;act('check');act('turn');if(!rec('VI01').transfer)throw Error('transfer')}
 act('end');act('advance');act('skip');act('report')
 return [countFirst(),state.route.length,state.flags,overflow]
}""")
 print(width,result,flush=True)
 assert result==[4 if width==360 else 5,19 if width==768 else 27,list(range(6)),[]]
E("state.reduced=false;overlay='';action('again')")
click('freeze');click('freeze')
p.wait_for_function('state.viewed',timeout=120000)
print('film',E('[state.viewed,state.active[7]]'))
assert not errors,errors
