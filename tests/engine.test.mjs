import test from 'node:test'
import assert from 'node:assert/strict'
import { create, act, read, rules, chemicals } from '../src/engine.js'
const close = (a, b, t = 1e-8) => assert.ok(Math.abs(a - b) < t, `${a} versus ${b}`)
const add = (v, id, ml, c = 1) => act(v, 'add', { id, ml, c })
const total = (v) => read(v).mass + read(v).gasMass
test('catalogue and every spontaneous reaction in both mixing orders', () => {
  assert.ok(chemicals.length >= 100 && rules.length >= 150)
  assert.equal(new Set(rules.map((r) => JSON.stringify(Object.entries(r.reactants).sort()))).size, rules.length)
  for (const r of rules) {
    if (['electrolysis', 'equilibrium'].includes(r.type)) continue
    for (const order of [Object.entries(r.reactants), Object.entries(r.reactants).reverse()]) {
      const v = add(create(), 'H2O', 20)
      let expected = 20
      for (const [id, n] of order) {
        expected += total(add(create(), id, n))
        add(v, id, n)
      }
      close(total(v), expected)
      for (const [id, n] of Object.entries(r.products)) if (id !== 'H2O') close(v.amounts[id], n)
      for (const id of Object.keys(r.reactants)) assert.equal(v.amounts[id], undefined)
    }
  }
})
test('titration and buffer calculations by hand', () => {
  const v = add(create(), 'HCl', 25, 0.1)
  add(v, 'NaOH', 20, 0.1)
  close(read(v).pH, Math.log10(90))
  add(v, 'NaOH', 5, 0.1)
  close(read(v).pH, 7)
  add(v, 'NaOH', 5, 0.1)
  close(read(v).pH, 14 - Math.log10(110))
  const b = add(create(), 'CH3COOH', 20, 0.1)
  add(b, 'NaOH', 10, 0.1)
  close(read(b).pH, 4.757, 0.002)
})
test('gravimetry, filtrate, distillation and rollback', () => {
  const v = add(create(), 'AgNO3', 20, 0.1),
    d = create(),
    e = create()
  add(v, 'NaCl', 30, 0.1)
  close(read(v).solid, 0.28664, 0.00001)
  const expected = total(v)
  act(v, 'filter', { ml: 50 }, d)
  close(read(v).mass, 0.28664, 0.00001)
  close(read(d).concentrations.NaCl, 0.02)
  act(d, 'distill', { ml: 25 }, e)
  close(read(d).concentrations.NaCl, 0.04)
  close(total(v) + total(d) + total(e), expected)
  const before = JSON.stringify([d, e])
  assert.throws(() => act(d, 'transfer', { ml: 26 }, e))
  assert.equal(JSON.stringify([d, e]), before)
})
test('limiting zinc, escaped gas and Faraday law', () => {
  const v = add(create(), 'HCl', 10, 0.2)
  add(v, 'Zn', 3)
  close(read(v).gas, 1)
  close(read(v).gasMass, 0.002016)
  close(v.amounts.Zn, 2)
  const b = add(create(), 'CuSO4', 10, 0.5),
    expected = total(b)
  act(b, 'electrolyze', { seconds: 193 })
  close(read(b).solid, 0.06356, 0.00002)
  close(read(b).gas, 0.5, 0.001)
  close(total(b), expected)
})
test('reversible reaction approaches target quotient and conserves mass', () => {
  const v = add(create(), 'C2H5OH', 10)
  add(v, 'CH3COOH', 10)
  const b = structuredClone(v),
    expected = total(v)
  act(b, 'heat', { temp: 35 })
  for (const x of [b, v]) act(x, 'wait', { seconds: 20 })
  assert.ok(b.amounts.CH3COOC2H5 > v.amounts.CH3COOC2H5)
  act(v, 'wait', { seconds: 5000 })
  const x = v.amounts
  close((x.CH3COOC2H5 * x.H2O) / x.C2H5OH / x.CH3COOH, 4)
  close(total(v), expected)
})
test('carbonate titration resolves both endpoints', () => {
  const v = add(create(), 'K2CO3', 10, 0.1)
  add(v, 'HCl', 10, 0.1)
  close(read(v).gas, 0)
  close(read(v).pH, 8.34, 0.02)
  add(v, 'HCl', 10, 0.1)
  close(read(v).gas, 1)
  close(read(v).amounts.KCl, 2)
})
test('unsupported hydrolysis, acid chloride and complete solvent removal', () => {
  assert.equal(read(add(create(), 'FeCl3', 10, 0.1)).pH, null)
  const x = add(create(), 'HCl', 10, 0.1)
  add(x, 'AgNO3', 10, 0.1)
  close(read(x).solid, 0.14332, 0.00001)
  close(read(x).pH, -Math.log10(0.05))
  const v = add(create(), 'NaOH', 10, 0.1),
    d = create()
  add(v, 'HCl', 10, 0.1)
  const initial = total(v)
  act(v, 'distill', { ml: 20 }, d)
  close(total(v) + total(d), initial)
  close(read(v).solid, 0.05844, 0.00001)
  close(read(d).mass, 20.018015)
})
test('event markers, limiting reagent, yield and decay of last-step gas indication', () => {
  const v = add(create(), 'HCl', 30, 0.1)
  add(v, 'CaCO3', 1)
  const [e] = v.events
  assert.deepEqual(e.limiting, ['CaCO3'])
  close(e.conversion, 100)
  close(e.productAmounts.CaCl2, 1)
  close(read(v).gasMade, 1)
  act(v, 'stir')
  close(read(v).gasMade, 0)
  close(read(v).gas, 1)
})
test('chloride stoichiometry, filtrate tint and phase-resolved concentrations', () => {
  const v = add(create(), 'CuCl2', 10, 0.1)
  add(v, 'AgNO3', 20, 0.1)
  const r = read(v)
  close(r.solids.AgCl, 2)
  close(r.solid, 0.28664, 0.00001)
  close(r.dissolved['Cu(NO3)2'], 1)
  close(r.concentrations['Cu(NO3)2'], 1 / 30)
  assert.equal(r.pH, null)
  const d = create()
  act(v, 'filter', { ml: 30 }, d)
  assert.equal(read(d).color, r.color)
  assert.equal(read(d).solid, 0)
  assert.deepEqual(read(v).dissolved, {})
  close(total(v) + total(d), r.mass)
})
test('hydrogencarbonate half-conversion is a carbonate buffer', () => {
  const v = add(create(), 'NaHCO3', 20, 0.1)
  add(v, 'NaOH', 10, 0.1)
  const r = read(v)
  close(r.pH, -Math.log10(4.7e-11), 0.01)
  close(r.amounts.NaHCO3, 1)
  close(r.amounts.Na2CO3, 1)
  close(r.gas, 0)
})
test('vessel clocks and vented gas stay with the original vessel', () => {
  const v = add(create(), 'CuSO4', 20, 0.1)
  const d = create()
  act(v, 'electrolyze', { seconds: 96.48533212 })
  close(read(v).released.O2, 0.25)
  act(v, 'wait', { seconds: 3.51466788 })
  act(v, 'transfer', { ml: 10 }, d)
  close(read(v).simulatedSeconds, 100)
  close(read(d).simulatedSeconds, 0)
  close(read(v).released.O2, 0.25)
  close(read(d).gas, 0)
  assert.throws(() => act(d, 'wait', { seconds: -1 }))
  close(read(d).simulatedSeconds, 0)
})
