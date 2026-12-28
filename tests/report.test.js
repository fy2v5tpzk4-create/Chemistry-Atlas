import { test } from 'node:test'
import assert from 'node:assert/strict'
import { csv, linear, word, validateTemplate } from '../src/report.js'
import { execFileSync } from 'node:child_process'

test('least squares with non-zero residual and degenerate inputs', () => {
  // Normal equations: 3a + 3b = 7, 5a + 3b = 10.
  const fit = linear([
    { x: 0, y: 1 },
    { x: 1, y: 2 },
    { x: 2, y: 4 },
  ])
  assert.equal(fit.slope, 1.5)
  assert.ok(Math.abs(fit.intercept - 5 / 6) < 1e-12)
  assert.ok(Math.abs(fit.r2 - 27 / 28) < 1e-12)
  assert.equal(
    linear([
      { x: 1, y: 0 },
      { x: 1, y: 2 },
    ]),
    null,
  )
  assert.equal(
    linear([
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ]).r2,
    null,
  )
})
test('CSV quotes multiline strings, preserves numeric signs and neutralizes formulas', () => {
  assert.equal(csv([['=1', 'a,"b"\nc', -1]]), '\ufeff"\'=1","a,""b""\nc","-1"')
})
test('DOCX has valid archive checksums and escaped XML parts', async () => {
  const input = Buffer.from(await word('A&B', 'x<y', [['mL'], [1]], ['烧杯']).arrayBuffer())
  execFileSync(
    'python3',
    [
      '-c',
      `
import io, zipfile, sys, xml.etree.ElementTree as ET
z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))
assert z.testzip() is None
for f in z.namelist(): ET.fromstring(z.read(f))
assert 'A&amp;B' in z.read('word/document.xml').decode()
`,
    ],
    { input },
  )
})
test('templates reject unlisted reagents, bad scores, and invalid numbers', () => {
  const t = {
    mode: 'puzzles',
    allowed: ['H2O'],
    initial: [],
    equipment: [],
    limit: 1,
    seconds: 30,
    weights: [40, 25, 20, 15],
    goal: { key: 'volume', target: 1, tolerance: 0 },
  }
  for (const key of ['title', 'principle', 'steps', 'variables', 'measurement', 'analysis', 'quiz', 'answer'])
    t[key] = ['水', '']
  const check = (props) => validateTemplate({ ...t, ...props }, [{ id: 'H2O' }], [])
  assert.deepEqual(check({}).title, ['水', '水'])
  assert.throws(() => check({ weights: [1, 1, 1, 1] }))
  assert.throws(() => check({ allowed: ['__proto__'] }))
  assert.throws(() => check({ initial: [{ id: 'H2O', ml: Infinity, c: 1 }] }))
  assert.throws(() => check({ goal: { key: 'volume', target: 1, tolerance: -1 } }))
})
