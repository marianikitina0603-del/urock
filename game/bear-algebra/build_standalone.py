"""Generate offline HTML containing the complete app and every runtime WebP asset."""
from pathlib import Path
import base64
import json
import re
import sys
root = Path(__file__).resolve().parent
output = Path(sys.argv[1]) if len(sys.argv)>1 else root.parent / 'bear-algebra-v1.2.html'
html = (root/'index.html').read_text(encoding='utf-8')
assets = {p.relative_to(root).as_posix(): 'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode('ascii') for p in (root/'assets').rglob('*.webp')}
html = html.replace('href="assets/characters/bear-0.webp"', 'href="'+assets['assets/characters/bear-0.webp']+'"')
html, n = re.subn(r'<link rel="stylesheet" href="css/game\.css(?:\?[^"]*)?">', lambda _: '<style>'+(root/'css/game.css').read_text(encoding='utf-8')+'</style>', html)
assert n==1
for name in ['katex','math','bank','game']:
    code=(root/'js'/f'{name}.js').read_text(encoding='utf-8')
    if name=='game':
        original='function assetPath(p){return p}'
        assert code.count(original)==1
        code=code.replace(original, 'const EMBED='+json.dumps(assets,separators=(',',':'))+';\nfunction assetPath(p){return EMBED[p]||p}')
    html, n = re.subn(r'<script src="js/'+name+r'\.js(?:\?[^"]*)?"></script>', lambda _: '<script>'+code.replace('</script','<\\/script')+'</script>', html)
    assert n==1, name
html=html.replace('href="../" aria-label="Каталог игр UROCK"','href="https://marianikitina0603-del.github.io/urock/game/" aria-label="Каталог игр UROCK"')
output.write_text(html,encoding='utf-8')
print(output)
