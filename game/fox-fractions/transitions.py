"""Run python transitions.py with Playwright and optional CHROME path."""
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
    # Capture actual draw calls in scene coordinates, including flip, sit and
    # scale. Compare only the two layers of each joint. Scenery, shadows,
    # tails and other limbs cannot bridge a gap. Use the original limb code.
    page.evaluate("""()=>{
      paused=true;canvas.width=canvas.height=600
      window.audit={frames:0,actors:0,counts:{},min:{},errors:[]}
      const originalSprite=sprite,actor=critter
      const test=new OffscreenCanvas(46,46).getContext('2d',{willReadFrequently:true})
      const bodies={},arms={},legs={},integrated={},heads={},cups=[]
      let who,layer
      c.drawImage=(...args)=>{if(layer)layer.push([c.getTransform(),args])}
      shadow=plate=prop=path=line=oval=room=()=>{}
      prop=(item,x,y,w,r=0)=>{if(item==='cup')cups.push([x,y,r]);if(item==='wool'&&scene==='film'&&t>=56)throw Error('Loose yarn')}
      const capture=(list,fn,args)=>{
        const save=layer;layer=list;fn(...args);layer=save
      }
      sprite=(name,box,...args)=>{
        if(box===parts[3][0])capture(heads[4]=[],originalSprite,[name,box,...args])
        if(name==='poses'||box===foxParts[2]||parts.some(row=>box===row[1])){
          if(box===foxParts[2])who=0
          integrated[who]=name==='poses'
          capture(bodies[who]=[],originalSprite,[name,box,...args])
        }
      }
      critter=(k,...args)=>{who=k;actor(k,...args)}
      const wrap=(fn,group,getId)=>(...args)=>{
        const list=[]
        ;(group[getId(...args)]??=[]).push(list)
        capture(list,fn,args)
      }
      leg=wrap(leg,legs,k=>k)
      reach=wrap(reach,arms,k=>k)
      pandaPaw=wrap(pandaPaw,arms,()=>2)
      readingPaw=wrap(readingPaw,arms,()=>0)
      function check(k,key,a,b,point){
        const [m,args]=point
        const x=Math.floor(m.a*(args[5]+args[7]/2)+m.c*(args[6]+args[8]/2)+m.e)-23
        const y=Math.floor(m.b*(args[5]+args[7]/2)+m.d*(args[6]+args[8]/2)+m.f)-23
        function mask(list){
          test.resetTransform();test.clearRect(0,0,46,46)
          for(const [z,data] of list){
            test.setTransform(z.a,z.b,z.c,z.d,z.e-x,z.f-y);test.drawImage(...data)
          }
          return test.getImageData(0,0,46,46).data
        }
        const one=mask(a),two=mask(b)
        let n=0
        for(let i=3;i<one.length;i+=4)if(one[i]>75&&two[i]>75)n++
        audit.counts[key]=(audit.counts[key]||0)+1
        audit.min[key]=Math.min(audit.min[key]??Infinity,n)
        if(n<3&&!audit.errors.some(e=>e[0]===scene&&e[2]===k&&e[3]===key))audit.errors.push([scene,t,k,key,n,x,y])
      }
      window.sample=(mode,u,chapter=0)=>{
        for(const table of [bodies,arms,legs,integrated,heads])for(const id in table)delete table[id]
        cups.length=0;scene=mode;film=t=u;since=0;chapterArt=chapter;draw();audit.frames++
        if(mode==='film'&&u>=56){
          if(!integrated[4]||cups.length!==3||cups[0][2]!==0||cups[0][1]>370)throw Error('Tea props '+u)
        }
        if(heads[4]){
          const [m,args]=heads[4][0],point=[m,args.slice()]
          point[1][6]+=args[8]*.46
          check(4,'neck',bodies[4],heads[4],point)
        }
        for(const k of Object.keys(bodies)){
          audit.actors++
          if(!integrated[k]&&arms[k]?.length!==2)throw Error('Missing arms '+k+' '+mode+' '+u)
          if(legs[k]&&legs[k].length!==2)throw Error('Missing legs '+k)
          for(const arm of arms[k]||[]){
            check(k,'shoulder',bodies[k],arm.slice(0,12),arm[3])
            check(k,'wrist',arm.slice(-7,-1),arm.slice(-1),arm.at(-2))
          }
          for(const foot of legs[k]||[]){
            check(k,'hip',bodies[k],[foot[0]],foot[0])
            check(k,'ankle',[foot[0]],[foot[1]],foot[1])
          }
        }
      }
    }""")
    for mode,duration in [('film',80),('shelf',5),('turn',1.32),('paste',2.4),('scarf',2.4),
                          ('idle',3),('yes',2),('hint',2),('think',2),('tea',3),('letter',3)]:
        page.evaluate('([m,d])=>{for(let j=0;j<d*30;j++)sample(m,j/30)}',[mode,duration])
        print(mode,page.evaluate('audit'),flush=True)
    page.evaluate('for(let k=0;k<6;k++)sample("art",0,k)')
    result=page.evaluate('audit')
    print(result,flush=True)
    assert not result['errors']
    browser.close()
    server.shutdown()
