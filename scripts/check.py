"""Read-only preflight for a Git checkout or unpacked source tree. Never print matches."""
import hashlib
import json
import re
import struct
import subprocess
from pathlib import Path
from patterns import patterns

root = Path(__file__).resolve().parents[1]
errors = []


def require(ok, msg):
    if not ok:
        errors.append(msg)


def text(path):
    return (root / path).read_text(encoding='utf8')


if (root / '.git').exists():
    tracked = subprocess.check_output(['git','ls-files','-z'],cwd=root).decode().strip('\0').split('\0')
else:
    tracked = [p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()
               and not set(p.relative_to(root).parts) & {'dist','node_modules','release','__pycache__'}]
for name in tracked+['dist/database.json','dist/Chemistry-Atlas.html']:
    p = root / name
    require(not p.is_symlink(), 'symlink: '+name)
    require(not set(Path(name).parts) & {'.git','node_modules','.npmrc','.DS_Store','.env','__pycache__'}
            and not re.search(r'\.env\.|\.(?:pem|key|p12|zip|log|bak|sqlite|pyc)$', name), 'excluded file: '+name)
    if name.endswith('.png'):
        data = p.read_bytes()
        require(name.startswith('docs/screenshots/') and data.startswith(b'\x89PNG\r\n\x1a\n'), 'image: '+name)
        at = 8
        while at < len(data):
            size, chunk = struct.unpack('>I4s',data[at:at+8])
            require(chunk not in (b'eXIf',b'tEXt',b'zTXt',b'iTXt'), 'metadata: '+name)
            at += size+12
        continue
    body = text(name)
    for label,pattern in patterns.items():
        if re.search(pattern,body):
            errors.append(label+' in '+name)
    if name.endswith('.md'):
        for target in re.findall(r'\]\(([^)\s]+)\)',body):
            link = target.split('#')[0]
            if link and '://' not in link:
                require((p.parent/link).is_file(), name+' broken link: '+link)
    if name.startswith('src/'):
        require(not re.search(r'@import\s|@font-face|url\(["\x27]?https?://|fetch\(["\x27]https?://',body), 'external asset: '+name)

pkg = json.loads(text('package.json'))
lock = json.loads(text('package-lock.json'))['packages']
require(not pkg.get('dependencies') and pkg['version']==lock['']['version'], 'package mismatch')
for dep,meta in lock.items():
    if dep:
        require(meta.get('dev') and meta['integrity'].startswith('sha512-') and
                meta['resolved'].startswith('https://registry.npmjs.org/'), 'unverified dependency: '+dep)
html = (root/'dist/Chemistry-Atlas.html').read_bytes()
sw = text('sw.js')
require(hashlib.sha256(html).hexdigest()[:16] in sw,'stale service worker')
require(text('LICENSE').encode() in html,'offline licence missing')
for path in (root/'src').iterdir():
    require("'"+path.name+"'" in sw, 'cache missing '+path.name)
db = json.loads(text('dist/database.json'))
for key,n in dict(chemicals=124,rules=382,equipment=50,elements=118).items():
    require(len(db[key])>=n,'catalogue regression: '+key)
require(set(db)=={'chemicals','rules','equipment','elements','stocks'},'unexpected database fields')
require(all((root/p).is_file() for p in ['LICENSE','THIRD_PARTY','RELEASE_MANIFEST.md','README.md','README.en.md']),'public files missing')
print('Source files:',len(tracked),'plus two built artifacts. Pattern, path, metadata, link, lock and cache checks.')
if errors:
    raise SystemExit('\n'.join(errors))
print('Preflight passed. Heuristics cannot certify rights, privacy or security.')
