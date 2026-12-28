import test from 'node:test'
import assert from 'node:assert/strict'
import { create, act, read } from '../src/engine.js'
import { phenomena } from '../src/particles.js'
const add = (v, id, ml, c = 1) => act(v, 'add', { id, ml, c })
function step(v, op, opts) {
  const before = read(v)
  act(v, op, opts)
  return phenomena(before, v, op)
}
test('gas is a per-step delta and stirring cannot replay it', () => {
  const v = add(create(), 'HCl', 10)
  for (const ml of [1, 2]) {
    assert.deepEqual(step(v, 'add', { id: 'Na2CO3', ml }), [{ kind: 'gas', id: 'CO2', n: ml }])
    assert.deepEqual(step(v, 'stir'), [])
  }
})
test('transfer distinguishes precipitation in the receiver from moved solids', () => {
  const a = add(create(), 'AgNO3', 4),
    b = add(create(), 'NaCl', 4),
    c = create()
  const prior = read(b)
  act(a, 'transfer', { ml: 4 }, b)
  assert.deepEqual(phenomena(prior, b, 'transfer'), [{ kind: 'precipitate', id: 'AgCl', n: 4 }])
  const empty = read(c)
  act(b, 'transfer', { ml: 4 }, c)
  assert.ok(read(c).solids.AgCl > 0)
  assert.deepEqual(phenomena(empty, c, 'transfer'), [])
})
test('ion pairing follows neutralised equivalents and ignores excess base', () => {
  const v = add(create(), 'H2SO4', 1)
  assert.deepEqual(step(v, 'add', { id: 'NaOH', ml: 4 }), [{ kind: 'neutral', id: 'H₂O', n: 2 }])
  assert.deepEqual(step(v, 'add', { id: 'NaOH', ml: 4 }), [])
})
