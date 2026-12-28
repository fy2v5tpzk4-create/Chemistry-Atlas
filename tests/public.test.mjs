import test from 'node:test'
import assert from 'node:assert/strict'
import { lessons, exams, puzzles } from '../src/content.js'
import { challengeAvailable, newTrial, simulate } from '../src/titration.js'
import { templates, worksheet, checkTable } from '../src/classwork.js'
import { paper } from '../src/classroom.js'
import { create, act, read } from '../src/engine.js'
test('Bundled assessments and confidential presets are unavailable', () => {
  assert.deepEqual([lessons, exams, puzzles], [[], [], []])
  assert.equal(challengeAvailable, false)
  assert.throws(() => simulate(0, newTrial()), /unavailable/)
})
test('Public worksheets have blank ledgers, explicit exports and no marking output', () => {
  for (const p of templates) {
    const w = worksheet(p)
    assert.deepEqual(w.rows, [])
    assert.throws(() => paper(p, w, 'key', 'en'), /Unavailable/)
    for (const lang of ['zh', 'en']) {
      assert.match(paper(p, w, 'student', lang), /________________/)
    }
  }
})
test('Synthetic records require a valid selection and reject a selected rough run', () => {
  const w = worksheet(templates[0])
  w.rows = ['4.0', '4.2'].map(end => ({ start: '1', end, use: true }))
  assert.equal(checkTable(w).mean, 3.1)
  w.rows[0].rough = true
  assert.equal(checkTable(w).mean, null)
  assert.equal(checkTable(w).error, 'rough')
})
test('No table-dependent crystallization is reported', () => {
  const cup = create()
  act(cup, 'add', {id:'KNO3', ml:10, c:0.1})
  assert.match(read(cup).note, /Saturation not modelled/)
  assert.throws(() => act(cup, 'crystallize'))
})
