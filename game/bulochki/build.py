from pathlib import Path
import json,re,base64
root=Path(__file__).resolve().parent; src=root/'src'; data=root/'data'
story=json.loads((data/'story.json').read_text())
inv=json.loads((data/'investigation.json').read_text())
art={r['id']:r for r in json.loads((data/'art-manifest.json').read_text())}
def jsdata(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('</script','<\\/script')
code='const SCENES='+jsdata(story)+';\nconst INV='+jsdata(inv)+';\nconst ART='+jsdata(art)+';\n'
for f in ['task-engine.js','ui.js','core.mjs','storage.mjs','layout.mjs','app.mjs']:
 text=(src/f).read_text()
 text=re.sub(r'^import .*?;\s*$', '', text,flags=re.M)
 text=re.sub(r'^export\s+', '',text,flags=re.M)
 code+=text+'\n'
# Avoid global variable collisions and ensure game opens even using file:// (classic script).
code='(()=>{\n'+code+'\n})();'
external=code.replace('const SCENES=','const imgURL=id=>"assets/"+id+".webp";\nconst SCENES=',1)
(root/'game.bundle.js').write_text(external)
head='''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#181817"><title>В джазе только булочки · UROCK</title>'''
body='''</head><body><a class="skip" href="#main">К содержанию</a><header id="top"><div class="brand">В джазе только булочки<small>ТУШЁВКА · UROCK · v1.0.1</small></div><nav id="nav" aria-label="Меню"></nav></header><aside id="status" role="status" hidden></aside><main id="main" tabindex="-1"><p>Загружается новелла…</p></main><dialog id="modal" aria-labelledby="modal-title"></dialog>'''
(root/'index.html').write_text(head+'<link rel="stylesheet" href="style.css?v=1.0.1">'+body+'<script src="assets/katex.js"></script><script src="game.bundle.js?v=1.0.1"></script></body></html>')
images={id:'data:image/webp;base64,'+base64.b64encode((root/'assets'/f'{id}.webp').read_bytes()).decode() for id in art}
single=code.replace('const SCENES=','const IMAGES='+jsdata(images)+';\nconst imgURL=id=>IMAGES[id]||"";\nconst SCENES=',1)
out=root.parent/'bulochki-v1.0.1.html';out.write_text('<!-- KaTeX license: '+(root/'assets/katex-LICENSE.txt').read_text()+' -->\n'+head+'<style>'+ (root/'style.css').read_text()+'</style>'+body+'<script>'+ (root/'assets/katex.js').read_text().replace('</script','<\\/script')+'</script><script>'+single.replace('</script','<\\/script')+'</script></body></html>')
print(out,out.stat().st_size)
