"""Pack local assets and all scripts into one offline HTML; preserve CSP hashes."""
from pathlib import Path
import base64, hashlib, json, re, sys
root=Path(__file__).resolve().parent
destination=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'raccoon-refactoring-v0.5.21.html'
html=(root/'index.html').read_text()
assets={p.stem:'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode() for p in (root/'assets').glob('*.webp')}
html,nstyles=re.subn(r'<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">',lambda _: '<style>\n'+(root/'style.css').read_text()+'\n</style>',html)
assert nstyles==1, 'Expected one stylesheet to inline'
html=re.sub(r'src="assets/([^"]+)\.webp"',lambda m:'src="'+assets[m[1]]+'"',html)
hashes=[]
def safe(source):return re.sub(r'</script',r'<\\/script',source,flags=re.I)
def inline(m):
 name=m[1].split('?',1)[0];source=(root/name).read_text()
 if name=='world.js':
  source='const ASSET_DATA='+json.dumps(assets,separators=(',',':'))+';\n'+source.replace("i.src='assets/'+name+'.webp'","i.src=ASSET_DATA[name]")
 if name=='theatre.js':
  source='const THEATRE_AUDIO_DATA='+json.dumps('data:audio/mpeg;base64,'+base64.b64encode((root/'assets/theatre-orchestra-v2.mp3').read_bytes()).decode())+';\n'+source
 if name=='soundscape.js':
  tracks={p.stem:'data:audio/mpeg;base64,'+base64.b64encode(p.read_bytes()).decode() for p in (root/'assets').glob('*.mp3') if p.stem.startswith('ambience-') or p.stem=='cozy-theme'}
  source='const SOUNDS_DATA='+json.dumps(tracks,separators=(',',':'))+';\n'+source
 if name=='app.js':
  worker=(root/'bank-donor.js').read_text()+'\n'+(root/'model.js').read_text()+'\n'+(root/'import-worker.js').read_text().replace("importScripts('bank-donor.js?v=0.5.20','model.js?v=0.5.20');",'')
  source='const IMPORT_WORKER_SOURCE='+json.dumps(worker,ensure_ascii=False)+';\n'+source
  source=source.replace("href:'../sheep-deadline/'","href:'https://marianikitina0603-del.github.io/urock/game/sheep-deadline/'")
 source='\n'+safe(source)+'\n'
 hashes.append("'sha256-"+base64.b64encode(hashlib.sha256(source.encode()).digest()).decode()+"'")
 return '<script>'+source+'</script>'
html=re.sub(r'<script src="([^"]+)"></script>',inline,html)
html=html.replace("script-src 'self';","script-src "+' '.join(hashes)+";")
html=html.replace('href="../index.html"','href="https://marianikitina0603-del.github.io/urock/game/"')
html,n=re.subn(r'(34 ремонта · v[0-9.]+)(?=</span>)',r'\1 · автономная сборка',html)
assert n==1, 'Expected one release version footer'
destination.write_text(html)
print(destination,destination.stat().st_size)
