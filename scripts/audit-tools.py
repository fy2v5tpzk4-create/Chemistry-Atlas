"""Check the inlined npm component inventory against Playwright's published notices."""
import csv
import json
from pathlib import Path
import re
import sys
from urllib.request import Request, urlopen

root = Path(__file__).resolve().parents[1]
with (root/'docs/test-components.csv').open(encoding='utf8') as f:
    records = list(csv.DictReader(f))
manifest = {r['package']+'@'+r['version']:r['notice'] for r in records}
actual = {}
for tool in ['playwright','playwright-core']:
    folder = root/'node_modules'/tool
    for f in sorted(folder.rglob('*.LICENSE')):
        for item in re.findall(r'^%% (.*?) NOTICES AND INFORMATION BEGIN HERE',f.read_text(encoding='utf8'),re.M):
            actual.setdefault(item, set()).add(f.name)
if not actual or {k:' '.join(sorted(v)) for k,v in actual.items()} != manifest:
    sys.exit('Bundled component inventory differs. Check npm ci and review new notices.')
print('Test-only npm versions in Playwright notices:', len(actual))
if '--online' in sys.argv:
    packages = {}
    for item in sorted(actual):
        name,version = item.rsplit('@',1)
        packages.setdefault(name,[]).append(version)
    req = Request('https://registry.npmjs.org/-/npm/v1/security/advisories/bulk',
                  data=json.dumps(packages).encode(),headers={'Content-Type':'application/json'})
    with urlopen(req,timeout=45) as response:
        results=json.load(response)
    if results != {}:
        for name,advisories in results.items():
            for a in advisories:
                print(name,a['severity'],a['url'])
        sys.exit('Review test tool advisories before release.')
    print('No matches returned by npm bulk advisories for these versions.')
