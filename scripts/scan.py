"""Inspect reachable Git objects or distribution folders. Never echo their contents."""
import argparse
from collections import Counter
from io import BytesIO
from pathlib import Path, PurePosixPath
import re
import struct
import subprocess
from zipfile import ZipFile
from patterns import patterns

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--history', action='store_true')
parser.add_argument('folders', type=Path, nargs='*')
args = parser.parse_args()
if not args.history and not args.folders:
    parser.error('Specify --history or folders to check.')
hits = Counter()
checked = Counter()

def commit_email_text(text):
    # Dependabot branches arrive with a full checkout. Recognize only these
    # public GitHub metadata lines, never a whole commit, branch or domain.
    header, sep, message = text.partition('\n\n')
    if not re.search(r'^author dependabot\[bot\] <49699333\+dependabot\[bot\]@users\.noreply\.github\.com> \d+ [+-]\d{4}$', header, re.M):
        return text
    header = re.sub(r'^committer GitHub <noreply@github\.com> \d+ [+-]\d{4}$', '', header, flags=re.M)
    message = re.sub(r'^Signed-off-by: dependabot\[bot\] <support@github\.com>$', '', message, flags=re.M)
    return header + sep + message

def scan(kind, data, name=''):
    checked[kind] += 1
    if data.startswith(b'\x89PNG\r\n\x1a\n'):
        at = 8
        while at < len(data):
            size, chunk = struct.unpack('>I4s', data[at:at+8])
            if chunk in (b'eXIf',b'tEXt',b'zTXt',b'iTXt'):
                hits[kind,'image metadata'] += 1
            at += size+12
        data = b''
    if name.lower().endswith('.zip'):
        with ZipFile(BytesIO(data)) as z:
            assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))
            for entry in z.infolist():
                inspect(entry.filename,z.read(entry))
        return
    text = name+'\n'+data.decode('utf8',errors='replace')
    for category,pattern in patterns.items():
        subject = commit_email_text(text) if kind == 'commit' and category == 'email' else text
        if re.search(pattern,subject):
            hits[kind,category] += 1
    if re.search(r'(?i)(?:\b(?:api_key|apikey|access_token|password)|["\x27](?:token|password|apiKey)["\x27])\s*[:=]\s*["\x27][a-z0-9_./+=-]{16,}',text):
        hits[kind,'possible credential'] += 1

def inspect(name, data):
    p=PurePosixPath(name)
    if p.is_absolute() or '\\' in name or set(p.parts) & {'..','.git','node_modules','.env','.npmrc','__pycache__'}:
        hits['release','unexpected path'] += 1
    scan('release',data,name)

def git(*args):
    return subprocess.check_output(['git',*args],cwd=root)

if args.history:
    for row in git('rev-list','--objects','--all').splitlines():
        code,_,name=row.partition(b' ')
        kind=git('cat-file','-t',code).decode().strip()
        if kind in ('commit','tag','blob'):
            scan(kind,git('cat-file',kind,code),name.decode('utf8','replace'))
        elif name:
            scan('tree path',name)
    print('Unique Git author and committer identities (redacted):',
          len(set(git('log','--all','--format=%an <%ae>%n%cn <%ce>').splitlines())))
for folder in args.folders:
    if not folder.is_dir(): parser.error('Missing distribution folder.')
    for path in folder.rglob('*'):
        if path.is_file():
            inspect(path.relative_to(folder).as_posix(),path.read_bytes())
print('Scanned:',dict(checked))
for (kind,label),n in sorted(hits.items()):
    print(kind,label,n)
print('Pattern checks only. Review identity, provenance and screenshot content separately.')
# Do not change history. Old build logs and tests used machine-local paths.
if any(kind=='release' or label!='local path' for kind,label in hits):
    raise SystemExit('Review findings before release.')
