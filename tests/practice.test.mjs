import test from 'node:test'
import assert from 'node:assert/strict'
import { replayPractice } from '../src/practice.js'
import { read } from '../src/engine.js'
const record = { op: 'record' },
  open = { op: 'open' },
  add = { op: 'add' }
const draw = (ml, type = 'pipette') => ({ op: 'draw', type, ml })
const attempt = (actions, why = '') => ({ actions, selected: '', ml: '', why, finished: !!why })
test('practice restores a pending transfer and derives observations from the vessel', () => {
  const save = attempt([record, open, draw(10)])
  const { tool, bottle, cup } = replayPractice(save)
  assert.equal(bottle.stock.remaining, 90)
  assert.equal(tool.load.ml, 10)
  assert.equal(read(cup.v).volume, 10)
  save.actions.push(add, record)
  const finished = replayPractice({ ...save, finished: true, why: '酸被中和了。', observations: [{ pH: 123 }] })
  assert.deepEqual(
    finished.observations.map((r) => [r.ml, r.pH, r.tone]),
    [
      [0, 1, 0],
      [10, 7, 4],
    ],
  )
  assert.equal(finished.tool.load, undefined)
})
test('practice rejects invalid equipment, unfilled pours, duplicate readings and missing evidence', () => {
  for (const steps of [
    [draw(1)],
    [open, add],
    [open, draw(3, 'dropper')],
    [open, draw(1, 'spoon')],
    [open, draw(1), draw(2)],
    [record, open, record],
    [open, draw(1), add, record, record],
  ])
    assert.throws(() => replayPractice(attempt(steps)))
  assert.throws(() => replayPractice(attempt([open, draw(9), add, record], '没有第二次记录')), /observations/)
  assert.throws(() => replayPractice(attempt([open, record, draw(9), add, record], '  ')), /explanation/)
})
test('practice accepts two post-transfer readings, different volumes and original phrasing', () => {
  const user = attempt(
    [open, draw(7, 'cylinder'), add, record, draw(2, 'dropper'), add, record],
    'A smaller proton concentration drives the reading upward.',
  )
  const result = replayPractice(user)
  assert.equal(result.observations.length, 2)
  assert.equal(result.observations[1].pH, 2.28)
  assert.equal(result.bottle.stock.remaining, 91)
})
