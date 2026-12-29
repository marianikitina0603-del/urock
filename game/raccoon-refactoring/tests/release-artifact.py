"""Verify deterministic standalone build, strict CSP script hashes, release
number and bundled Worker. No network; no student data.
Usage: python tests/release-artifact.py [STANDALONE]
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib,base64,re,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
html=(ROOT/'index.html').read_text()
version,=re.findall(r'34 ремонта · v([0-9]+\.[0-9]+\.[0-9]+)(?=</span>)',html)
artifact=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT.parent/f'raccoon-refactoring-v{version}.html'
data=artifact.read_bytes();s=data.decode('utf-8')
with TemporaryDirectory() as d:
    rebuilt=Path(d)/'rebuilt.html'
    subprocess.run([sys.executable,str(ROOT/'build-standalone.py'),str(rebuilt)],check=True)
    assert rebuilt.read_bytes()==data, 'Non-reproducible release bytes'
assert f'34 ремонта · v{version} · автономная сборка' in s
assert not re.search(r'<script\s+src=|<link\s+rel="stylesheet"|<img\s+src="assets/',s)
script_hashes=re.findall(r"'sha256-([A-Za-z0-9+/=]+)'",s.split('</head>',1)[0])
scripts=re.findall(r'<script>(.*?)</script>',s,re.S)
actual=[base64.b64encode(hashlib.sha256(script.encode('utf-8')).digest()).decode() for script in scripts]
assert len(scripts)==len(script_hashes)>0 and actual==script_hashes
assert 'const IMPORT_WORKER_SOURCE=' in s and f"'import-worker.js?v={version}'" in s
assert "worker-src 'self' blob:" in s
assert f"model.js?v={version}" in (ROOT/'import-worker.js').read_text()
assert (ROOT/'assets'/'KATEX-LICENSE.txt').is_file()
print(f'v{version}: {len(scripts)} inline scripts / {len(actual)} exact CSP hashes / deterministic build / inline Worker / SHA-256 {hashlib.sha256(data).hexdigest()} / {len(data)} bytes')
