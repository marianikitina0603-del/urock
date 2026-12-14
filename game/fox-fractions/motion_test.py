"""Run python motion_test.py with Playwright and optional CHROME path."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    page = browser.new_page()
    page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
    page.wait_for_function('Object.values(atlas).every(x=>x.complete&&x.naturalWidth>0)')
    # Remove scenery and the contact shadow so they cannot conceal gaps.
    page.evaluate('paused=true;canvas.width=260;canvas.height=300;shadow=()=>{}')
    for k, name in enumerate(['fox', 'bear', 'panda', 'wolf', 'lamb']):
        broken, examples, floor_error, slide = page.evaluate("""k=>{
 let issues=[],contact=0,slide=0,prev=[]
 for(let j=0;j<=96;j++){
 let distance=j<=72?j*1.5:108, sit=j>72?(j-72)/24:0
 t=j/24
 c.clearRect(0,0,260,300)
 critter(k,130,126,1,{travel:distance,route:108,sit,hold:k==1?'honey':undefined})
 let pix=c.getImageData(0,0,260,300).data,mask=new Uint8Array(78000)
 let floor=0
 for(let i=0;i<78000;i++)if(pix[4*i+3]>99){mask[i]=1;floor=(i/260)|0}
 let components=[]
 for(let i=0;i<78000;i++)if(mask[i]){
 let stack=[i],n=0;mask[i]=0
 while(stack.length){let v=stack.pop();n++
 for(let z of [v+1,v-1,v+260,v-260])if(mask[z]){mask[z]=0;stack.push(z)}}
 if(n>45)components.push(n)}
 if(components.length!=1)issues.push([j,components])
 if(j<72){
 contact=Math.max(contact,Math.abs(floor-282))
 for(let i of [-1,1]){let [x,lift]=stride(distance,108,i)
 if(lift<1e-8&&prev[i]!=null)slide=Math.max(slide,Math.abs(prev[i]-(x+distance)))
 prev[i]=lift<1e-8?x+distance:null}}
 }
 return [issues.length,issues.slice(0,2),contact,slide]
}""", k)
        print(name, '97 frames', broken, 'splits', floor_error, 'px ground error', slide, 'px slip')
        assert not broken and floor_error <= 1 and slide < 1e-6, (name, examples)
    for k in range(5):
        assert page.evaluate('k=>{let arm=armImage(k),[x,y]=shoulders[k];return !!arm && arm.getContext("2d").getImageData(arm.width>>1,arm.height>>1,1,1).data[3]>160 && y>=40 && x<=45}',k)
    # Sample the final composited scene as well as the separate props. A
    # connected arm can still disappear under the table or under the book.
    result = page.evaluate("""()=>{
      canvas.width=canvas.height=600
      const drawPaw=pandaPaw,drawProp=prop
      let targets={},hands=[],checked=0,min=Infinity
      prop=(name,...args)=>{targets[name]=args;drawProp(name,...args)}
      pandaPaw=(...args)=>{hands.push(args);drawPaw(...args)}
      for(let j=0;j<=120;j++){
        hands=[];targets={};t=20+j/24;memory(2,j/24)
        if(hands.length!==2)throw Error('Missing paw '+j)
        const grips=hands.map(a=>c.getImageData(a[4]-12,a[5]-12,24,24).data)
        hands.forEach((a,i)=>{
          const x=a[4]-12,y=a[5]-12,key=i?'leaf':'book'
          c.clearRect(0,0,600,600);drawProp(key,...targets[key])
          const object=c.getImageData(x,y,24,24).data
          c.clearRect(0,0,600,600);drawPaw(...a)
          const paw=c.getImageData(x,y,24,24).data
          let n=0
          for(let k=0;k<paw.length;k+=4)
            if(object[k+3]>100&&paw[k+3]>250&&
               [0,1,2].every(d=>Math.abs(paw[k+d]-grips[i][k+d])<6))n++
          if(n<35)throw Error('Grip lost '+key+' '+j+' '+n)
          min=Math.min(n,min);checked++
        })
      }
      return [checked,min]
    }""")
    print('Panda grip checks, minimum visible overlap', result)
    browser.close()
    server.shutdown()
