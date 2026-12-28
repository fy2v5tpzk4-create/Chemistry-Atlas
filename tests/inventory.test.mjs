import test from 'node:test'
import assert from 'node:assert/strict'
import { chemicals, create, read, act } from '../src/engine.js'
import { appearance } from '../src/art.js'
import {
  issue,
  stockInfo,
  returnRemoved,
  restock,
  unseal,
  tools,
  withdraw,
  deliver,
  defaultTool,
} from '../src/inventory.js'
import { replay } from '../src/score.js'
const sandbox = () => ({ reserves: {}, mode: 'sandbox', actions: [], items: [] })
const item = (type) => ({ type, v: create() })
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' vs ' + b)
test('full catalogue, all five tools, model mass and inventory balances', () => {
  for (const e of chemicals) {
    const s = sandbox()
    if (e.phase === 'g') {
      assert.throws(() => issue(s, e.id))
      continue
    }
    const bottle = { stock: issue(s, e.id) }
    unseal(bottle, bottle.stock.c)
    for (const type of tools) {
      const tool = item(type),
        d = item('beaker')
      const before = bottle.stock.remaining
      if (!appearance(e).tools.includes(type)) {
        assert.throws(() => withdraw(bottle, tool, 1))
        assert.equal(bottle.stock.remaining, before)
        continue
      }
      withdraw(bottle, tool, 1)
      close(bottle.stock.remaining + tool.load.ml, before)
      deliver(tool, d)
      assert.equal(tool.load, undefined)
      const expected = e.phase === 's' ? e.M / 1000 : e.id === 'H2O' ? 1 : 1 + (e.M * bottle.stock.c) / 1000
      close(read(d.v).mass, expected)
      assert.throws(() => deliver(tool, d))
    }
  }
})
test('a failed draw or delivery does not consume inventory or overwrite the sample', () => {
  const s = sandbox(),
    b = { stock: issue(s, 'HCl') },
    tool = item('pipette'),
    d = item('watch')
  assert.throws(() => withdraw(b, tool, 1))
  unseal(b, 0.2)
  assert.throws(() => withdraw(b, tool, 26))
  withdraw(b, tool, 10)
  assert.throws(() => withdraw(b, tool, 1))
  assert.throws(() => deliver(tool, d))
  close(read(d.v).volume, 0)
  close(tool.load.ml, 10)
  close(b.stock.remaining, 240)
  assert.throws(() => returnRemoved(s, [{ id: 'pending', ...tool }]))
  const saved = JSON.parse(JSON.stringify(tool))
  const receiver = item('beaker')
  deliver(saved, receiver)
  close(read(receiver.v).amounts.HCl, 2)
  close(read(receiver.v).pH, -Math.log10(0.2))
  assert.throws(() => restock(s, b))
  b.stock.open = false
  assert.throws(() => unseal(b, 0.3))
  restock(s, b)
  close(b.stock.remaining, 250)
})
test('returning and reissuing a bottle cannot reset task limits, batch or quantity', () => {
  const task = { limit: 1, allowed: ['NaOH', 'KOH'] }
  const s = { ...sandbox(), task, mode: 'puzzles' }
  assert.throws(() => issue(s, 'NaCl'))
  const b = { id: 'one', stock: issue(s, 'NaOH') }
  s.items.push(b)
  assert.throws(() => issue(s, 'NaOH'))
  unseal(b, 0.2)
  const tool = item('cylinder')
  withdraw(b, tool, 85)
  assert.throws(() => withdraw(b, item('cylinder'), 16))
  s.items = []
  returnRemoved(s, [b])
  const saved = JSON.parse(JSON.stringify(s))
  assert.throws(() => issue(saved, 'KOH'))
  const next = issue(saved, 'NaOH')
  assert.equal(next.remaining, 15)
  assert.equal(next.c, 0.2)
  assert.equal(next.open, false)
  assert.throws(() => restock(saved, { stock: next }))
  assert.equal(
    stockInfo(
      { ...s, task: { limit: 0 } },
      chemicals.find((c) => c.id === 'KOH'),
    ).allowed,
    false,
  )
})
test('hydrated crystal keeps dry identity and releases five water equivalents upon dissolution', () => {
  const e = chemicals.find((c) => c.id === 'CuSO4·5H2O')
  const t = item(defaultTool(e)),
    b = { stock: issue(sandbox(), e.id) }
  unseal(b, 1)
  const d = item('beaker')
  withdraw(b, t, 1)
  deliver(t, d)
  const dry = read(d.v)
  close(dry.solids[e.id], 1)
  close(dry.mass, 0.249677)
  act(d.v, 'add', { id: 'H2O', ml: 20 })
  const wet = read(d.v)
  close(wet.mass, 20 + dry.mass)
  close(wet.volume, 20.090075)
  close(wet.amounts.CuSO4, 1)
  close(wet.amounts.H2O, 20000 / 18.015 + 5)
  close(wet.solid, 0)
  assert.equal(wet.amounts[e.id], undefined)
})
test('ranked replay checks cumulative dose, tool, concentration and type restrictions', () => {
  const task = { limit: 1, allowed: ['HCl', 'HNO3'], initial: [] }
  const a = { op: 'add', id: 'HCl', ml: 55, c: 0.1, tool: 'cylinder', t: 100 }
  const run = (b) => replay(task, [a, { ...a, ...b }], 1, true)
  close(run({ ml: 45 }).reading.volume, 100)
  for (const bad of [
    { ml: 46 },
    { tool: 'dropper', ml: 3 },
    { tool: 'tweezers', ml: 1 },
    { id: 'HNO3', ml: 1 },
    { c: 0.2, ml: 1 },
  ])
    assert.throws(() => run(bad))
})
test('salts without interpolation data restrict dispensing to the public default', () => {
  const b = { stock: issue(sandbox(), 'CuSO4') }
  assert.throws(() => unseal(b, 3))
  assert.equal(b.stock.open, false)
  unseal(b, 0.1)
  assert.equal(b.stock.c, 0.1)
})
