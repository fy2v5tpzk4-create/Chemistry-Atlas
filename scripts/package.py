"""Create Public-Source.zip from the reviewed file list. Do not walk the development tree."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from io import BytesIO
import re

root = Path(__file__).resolve().parents[1]
members = (root/'PUBLIC_FILES.txt').read_text(encoding='utf8').splitlines()
if members != sorted(set(members)) or not {'PUBLIC_FILES.txt','SHA256SUMS','LICENSE','THIRD_PARTY',
    'RELEASE_MANIFEST.md','README.md','README.en.md','package.json','src/main.js'} <= set(members):
    raise SystemExit('Invalid or incomplete public inventory.')
data = {}
for name in members:
    parts = name.split('/')
    if (not re.fullmatch(r'[A-Za-z0-9_./-]+',name) or
        any(p in {'','.','..','.git','node_modules','dist','release','__pycache__'} or
            p.startswith('.') and p not in {'.github','.gitignore','.gitattributes'} for p in parts) or
        Path(name).suffix.lower() not in {'','.html','.js','.mjs','.cjs','.css','.md','.yml','.json','.py','.txt','.csv'}):
        raise SystemExit('Invalid path in public inventory.')
    path = root/name
    if not path.is_file() or path.is_symlink() or path.resolve() != path:
        raise SystemExit('Missing or non-regular file in public inventory.')
    raw = path.read_bytes()
    raw.decode('utf-8')
    data[name] = raw
expected = ''.join(sha256(b).hexdigest()+'  '+n+'\n' for n,b in data.items() if n!='SHA256SUMS')
if expected.encode() != data['SHA256SUMS']:
    raise SystemExit('Public inventory hash mismatch. Review the changes before refreshing SHA256SUMS.')
buf = BytesIO()
with ZipFile(buf,'w') as z:
    for name,raw in data.items():
        info = ZipInfo(name,(2000,1,1,0,0,0))
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        z.writestr(info,raw,compress_type=ZIP_DEFLATED,compresslevel=9)
with ZipFile(buf) as z:
    if z.testzip() or z.namelist()!=members or any(z.read(n)!=data[n] for n in members):
        raise SystemExit('Archive mismatch.')
out = root/'release'
out.mkdir(exist_ok=True)
(out/'Public-Source.zip').write_bytes(buf.getvalue())
print('Verified public archive members',len(members))
print(sha256(buf.getvalue()).hexdigest(),' Public-Source.zip')
