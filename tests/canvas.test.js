import { test } from 'node:test'
import assert from 'node:assert/strict'
import { equipment, measure, canLink, icon } from '../src/canvas.js'
test('catalog uniqueness, functions, SVG and symmetric connection rules', () => {
  assert.ok(equipment.length >= 40)
  assert.equal(new Set(equipment.map((e) => e.id)).size, equipment.length)
  for (const e of equipment) {
    assert.ok(e.zh && e.en)
    assert.ok(e.ops.length || e.metric || e.role === 'support')
    assert.ok(!e.capacity || (e.precision > 0 && e.precision <= e.capacity))
    assert.match(icon(e.id, { volume: 1, color: 'rgb(1,2,3)' }), /^<svg.*(?:path|rect).*<\/svg>$/s)
    assert.ok(
      equipment.some((f) => canLink(f.id, e.id)),
      e.id,
    )
    for (const f of equipment) assert.equal(canLink(e.id, f.id), canLink(f.id, e.id))
  }
  assert.equal(canLink('rack', 'tube'), true)
  assert.equal(canLink('rack', 'beaker'), false)
  assert.equal(canLink('balance', 'probe'), false)
})
test('connected instruments round to their resolution and respect range', () => {
  assert.equal(measure('paper', { pH: 7.891 }), '8 pH')
  assert.equal(measure('ph', { pH: 7.891 }), '7.89 pH')
  assert.equal(measure('thermometer', { temp: 22.32 }), '22.5 °C')
  assert.equal(measure('balance', { mass: 510 }), 'OL')
  assert.equal(measure('scale', { mass: 510 }), '510.0 g')
  assert.equal(measure('paper', { pH: null }), '—')
})
import { surface } from '../src/canvas.js'
test('liquid levels are monotone and spherical bulb half-volume lies at center', () => {
  for (const shape of new Set(equipment.map((e) => e.shape))) {
    let last = 107,
      top = shape === 'bowl' ? 72 : 10
    for (let i = 0; i <= 100; i++) {
      const y = surface(shape, top, 107, i / 100)
      assert.ok(y <= last && y >= top)
      last = y
    }
    assert.equal(last, top)
  }
  assert.ok(Math.abs(surface('round', 39, 109, 0.5) - 73) < 0.1)
  assert.ok(surface('cone', 10, 107, 0.5) > 80)
  assert.equal(surface('beaker', 26, 107, 0.5), 66.5)
})
test('solid dosing tools draw samples only when loaded, and stock is not a vessel', () => {
  assert.equal(
    equipment.find((e) => e.id === 'reagent'),
    undefined,
  )
  for (const type of ['tweezers', 'spoon']) {
    const e = equipment.find((e) => e.id === type)
    assert.equal(e.capacity, 0)
    assert(!icon(type).includes('#acbd23'))
    assert(icon(type, { solid: true, solidColor: '#acbd23' }).includes('#acbd23'))
    assert(!icon(type, { solid: true, solidColor: 'invalid" onload="alert(1)' }).includes('onload'))
  }
  for (const e of equipment) assert.equal(canLink('reagent', e.id), false)
})
