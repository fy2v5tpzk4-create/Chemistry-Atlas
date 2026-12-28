import test from 'node:test'
import assert from 'node:assert/strict'
import { act, chemicals, create, read, rules, solidTint } from '../src/engine.js'
import { appearance } from '../src/art.js'
import { measure } from '../src/canvas.js'
import { phenomena } from '../src/particles.js'
const near = (a, b, tol = 1e-8) => assert.ok(Number.isFinite(a) && Math.abs(a - b) < tol, a + ' vs ' + b)
const add = (v, id, ml, c = 1) => act(v, 'add', { id, ml, c })
const mass = (v) => read(v).mass + read(v).gasMass
const spontaneous = rules.filter((r) => !['electrolysis', 'equilibrium'].includes(r.type))

test('Every contact rule: either reagent in excess, first limiting extent, product amounts, total mass', () => {
  for (const rule of spontaneous) {
    for (const [first, second] of [Object.keys(rule.reactants), Object.keys(rule.reactants).reverse()]) {
      const v = add(create(), 'H2O', 50)
      const a = 0.75 * rule.reactants[first],
        b = 1.25 * rule.reactants[second]
      add(v, first, a)
      const total = mass(v) + mass(add(create(), second, b))
      add(v, second, b)
      const [evt] = v.events
      assert.deepEqual(evt.limiting, [first], first + ' / ' + second)
      near(evt.extent, 0.75)
      for (const [id, n] of Object.entries(rule.products)) near(evt.productAmounts[id], 0.75 * n)
      near(mass(v), total)
      assert.ok(Object.values(v.amounts).every((n) => n > 0 && Number.isFinite(n)))
    }
  }
})
test('Unlisted pairs never invent an event or gas at contact (hydrate tested separately)', (t) => {
  const stocks = chemicals.filter((c) => c.phase !== 'g' && !c.id.includes('·'))
  const key = (ids) => ids.slice().sort().join('|')
  const known = new Set(spontaneous.map((r) => key(Object.keys(r.reactants))))
  let count = 0
  for (const [i, a] of stocks.entries()) {
    for (const b of stocks.slice(i + 1)) {
      if (known.has(key([a.id, b.id]))) continue
      const v = add(create(), 'H2O', 10)
      add(v, a.id, 1)
      add(v, b.id, 1)
      assert.equal(v.events.length, 0, a.id + ' / ' + b.id)
      assert.equal(read(v).gasMade, 0)
      count++
    }
  }
  t.diagnostic(count + ' distinct unlisted ordinary pairs checked in water')
})
test('Only supported conditions trigger time and current effects. Unsupported pH stays unavailable.', () => {
  const mix = add(create(), 'CH3COOH', 10)
  add(mix, 'C2H5OH', 10)
  assert.match(read(mix).note, /Advance time/)
  act(mix, 'heat', { temp: 35 })
  assert.equal(mix.amounts.CH3COOC2H5, undefined)
  act(mix, 'wait', { seconds: 20 })
  assert.ok(mix.amounts.CH3COOC2H5 > 0)
  const cu = add(create(), 'CuSO4', 5, 0.2)
  act(cu, 'wait', { seconds: 1 })
  assert.equal(read(cu).gas, 0)
  act(cu, 'electrolyze', { seconds: 500 })
  near(read(cu).amounts.Cu, 1)
  near(read(cu).gas, 0.5)
  const last = structuredClone(cu)
  assert.throws(() => act(cu, 'electrolyze', { seconds: 10 }))
  assert.deepEqual(cu, last)
  for (const id of ['AgNO3', 'FeCl3', 'Na3PO4', 'CaO', 'MgO', 'CaCO3', 'Mg(OH)2']) {
    const v = add(create(), 'H2O', 20)
    add(v, id, 1)
    assert.equal(read(v).pH, null, id)
    assert.equal(measure('ph', read(v)), '—')
  }
  const unknown = add(create(), 'Cu', 1)
  const before = read(unknown)
  add(unknown, 'HNO3', 1, 0.1)
  assert.match(read(unknown).note, /No supported reaction/)
  assert.deepEqual(phenomena(before, unknown, 'add'), [])
  assert.equal(read(unknown).pH, null)
})
test('Independent pH roots, dilution, concentration and sensor rounding boundaries', () => {
  const p = (id, c) => read(add(create(), id, 10, c)).pH
  near(p('HCl', 1e-8), -Math.log10((1e-8 + Math.sqrt(1e-16 + 4e-14)) / 2))
  const ka = 1.75e-5
  near(p('CH3COOH', 0.1), -Math.log10((Math.sqrt(ka * ka + 4 * ka * 0.1) - ka) / 2))
  // Second dissociation in 0.1 M acid, x² + 0.112x − 0.0012 = 0.
  near(p('H2SO4', 0.1), -Math.log10(0.1 + (Math.sqrt(0.112 ** 2 + 0.0048) - 0.112) / 2))
  const v = add(create(), 'KNO3', 10, 0.2)
  add(v, 'H2O', 30)
  near(read(v).concentrations.KNO3, 0.05)
  near(v.amounts.KNO3, 2)
  assert.equal(measure('ph', { pH: 1.005 }), '1.01 pH')
  assert.equal(measure('ph', { pH: 1.0049 }), '1.00 pH')
  assert.equal(measure('ph', { pH: 14.1 }), 'OL')
})
test('Stock, vessel and animation solid tints agree, including coloured phosphates and hydrated copper salt', () => {
  for (const e of chemicals.filter((c) => c.phase === 's')) {
    const v = add(create(), e.id, 1)
    assert.equal(read(v).solidColor, appearance(e).color, e.id)
    assert.equal(solidTint(e.id), appearance(e).color, e.id)
  }
  const v = add(create(), 'CoCl2', 30, 0.1)
  const before = read(v)
  add(v, 'Na3PO4', 20, 0.1)
  assert.equal(read(v).solidColor, '#985890')
  assert.notEqual(read(v).color, before.color)
  assert.deepEqual(phenomena(before, v, 'add'), [{ kind: 'precipitate', id: 'Co3(PO4)2', n: 1 }])
})
