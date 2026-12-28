import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chemicals, create, act, read } from '../src/engine.js'
import { appearance, stockIcon } from '../src/art.js'

const get = (id) => chemicals.find((c) => c.id === id)
const drawings = (e, open, fraction) => stockIcon(e, { open, fraction }).replaceAll(/ars\d+/g, 'ars')

test('every chemical has bilingual stock metadata and a self-contained SVG with local references', () => {
  const images = []
  for (const c of chemicals) {
    const a = appearance(c)
    for (const pair of [a.form, a.tone, a.kind, a.container]) {
      assert.equal(pair.length, 2)
      assert.match(pair[0], /\p{Script=Han}/u)
      assert.match(pair[1], /[a-z]/i)
    }
    assert.match(a.color, /^#[0-9a-f]{6}$/i)
    assert.equal(a.tools.length === 0, c.phase === 'g')
    const art = stockIcon(c)
    images.push(art)
    assert.ok(art.includes(c.id))
    if (c.phase !== 'g') {
      images.push(stockIcon(c, { open: true, fraction: 0.37 }), stockIcon(c, { fraction: 0 }))
      assert.notEqual(drawings(c, false, 1), drawings(c, true, 1), c.id)
      assert.notEqual(drawings(c, false, 1), drawings(c, false, 0.5), c.id)
      assert.notEqual(drawings(c, false, 0.5), drawings(c, false, 0), c.id)
    }
  }
  execFileSync(
    'python3',
    [
      '-c',
      `
from xml.etree import ElementTree as ET
import sys,re
root=ET.fromstring(sys.stdin.buffer.read())
all_ids=set()
for svg in root:
    assert svg.tag=='{http://www.w3.org/2000/svg}svg'
    ids=set()
    refs=set()
    for e in svg.iter():
        assert e.tag.rsplit('}',1)[-1] not in ['script','image','foreignObject','use']
        for k,val in e.attrib.items():
            if k=='id':
                assert val not in all_ids
                ids.add(val)
                all_ids.add(val)
            assert not any(x in val for x in ['Infinity','undefined','https:','http:'])
            if k != 'aria-label': assert 'NaN' not in val
            assert not k.startswith('on')
            if val.startswith('url('):
                assert val.startswith('url(#')
                refs.add(val[5:-1])
    assert refs<=ids
`,
    ],
    { input: '<root>' + images.join('') + '</root>' },
  )
})

test('stock identity distinguishes hydrate crystals, aqueous salts, metals, water and gases', () => {
  const hydrate = get('CuSO4·5H2O')
  assert.equal(appearance(hydrate).kind[1], 'Hydrate')
  assert.deepEqual(appearance(hydrate).tools, ['spoon'])
  assert.equal(appearance(get('CuSO4')).kind[1], 'Aqueous solution')
  assert.deepEqual(appearance(get('CuSO4')).tools, ['dropper', 'pipette', 'cylinder'])
  assert.deepEqual(appearance(get('Cu')).tools, ['tweezers'])
  assert.equal(appearance(get('H2O')).kind[1], 'Pure substance')
  assert.equal(appearance(get('CO2')).tools.length, 0)
  assert.ok(appearance(get('AgNO3')).amber)
  assert.ok(appearance(get('KOH')).plastic)
  assert.equal(appearance(get('AgCl')).tone[1], 'White')
  assert.equal(appearance(get('AgBr')).tone[1], 'Cream')
  assert.equal(appearance(get('AgI')).tone[1], 'Yellow')
  assert.equal(stockIcon({ id: 'Unknown' }), '')
})

test('transition-metal solution tints follow the engine for two concentrations', () => {
  for (const e of chemicals.filter((c) => c.phase === 'aq' && /^(Cu|Fe|Mn|Co|Ni)/.test(c.id))) {
    for (const c of [0.01, 0.1]) {
      const v = create()
      act(v, 'add', { id: e.id, ml: 10, c })
      assert.ok(stockIcon(e, { c }).includes(read(v).color), e.id)
    }
  }
})
