import test from 'node:test'
import assert from 'node:assert/strict'
import { score, compare } from '../src/score.js'
import { competition, server } from '../server.mjs'
import { exams } from '../src/content.js'
// Temporary water-only fixture. This value tests a string comparison.
exams.push({
  id: 'synthetic', allowed: ['H2O'], initial: [], limit: 1,
  seconds: 100, goal: {key: 'volume', target: 17, tolerance: 0.1},
  answer: ['fixture', 'fixture'],
})

const task = {
  allowed: ['NaOH'],
  initial: [{ id: 'HCl', ml: 10, c: 0.1 }],
  limit: 1,
  goal: { key: 'pH', target: 7, tolerance: 0.01 },
  seconds: 100,
  answer: ['1', '1'],
}
const actions = [
  { op: 'sample', t: 1 },
  { op: 'add', id: 'NaOH', ml: 10, c: 0.1, t: 2 },
  { op: 'sample', t: 3 },
]
test('equal equivalents neutralize; elapsed 20% costs three speed points', () => {
  assert.deepEqual(score(task, actions, 20, '1.0', true), {
    accuracy: 40,
    procedure: 25,
    analysis: 20,
    speed: 12,
    total: 97,
    success: true,
    value: 7,
    error: 0,
  })
  assert.equal(score({ ...task, weights: [25, 25, 25, 25] }, actions, 20, '1').total, 95)
  const poor = score(task, [{ ...actions[1], ml: 5 }], 1, '???')
  assert.equal(poor.speed, 0)
  assert.equal(poor.analysis, 0)
  assert.equal(poor.success, false)
  const good = score(task, actions, 20, '1.0')
  for (const metric of ['total', 'accuracy', 'speed']) assert(compare(metric)(good, poor) < 0)
})
test('reject forged, out-of-order, overflow and unauthorized actions', () => {
  for (const patch of [
    { ml: NaN },
    { ml: 0 },
    { ml: 241 },
    { id: 'NaCl' },
    { t: 20001 },
    { t: 0 },
    { op: 'wait', seconds: 2 },
  ]) {
    assert.throws(() => score(task, [actions[0], { ...actions[1], ...patch }], 20, '1', true))
  }
  assert.throws(() => score({ ...task, initial: [] }, [], 20, '1', true))
})
test('private race uses common seed, server time, one submission, append-only replay and expiry', () => {
  let clock = 1000
  const api = competition(() => clock)
  const e = exams[0]
  const a = api({ method: 'create', taskId: e.id })
  const b = api({ method: 'join', code: a.code })
  assert.equal(a.seed, b.seed)
  assert.notEqual(a.token, b.token)
  assert(!JSON.stringify(b).includes(a.token))
  assert.throws(() => api({ ...b, method: 'start' }))
  assert.throws(() => api({ ...b, token: '', method: 'poll' }))
  const r = api({ ...a, method: 'start' })
  const finish = {
    ...b,
    method: 'finish',
    actions: [{ op: 'add', id: 'H2O', ml: 17, c: 1, tool: 'cylinder', t: 1 }],
    answer: e.answer[0],
    elapsed: 0,
    total: 999,
  }
  assert.throws(() => api(finish))
  assert.throws(() => api({ method: 'join', code: a.code }))
  clock = r.start + 3000
  for (const tool of [undefined, 'spoon', 'dropper'])
    assert.throws(() => api({ ...finish, actions: finish.actions.map((a) => ({ ...a, tool })) }))
  api({ ...finish, method: 'progress' })
  assert.throws(() => api({ ...finish, actions: [] }))
  const grade = api(finish).players[1].result
  assert.equal(grade.elapsed, 3)
  assert(grade.success && grade.total <= 100)
  assert.throws(() => api(finish))
  clock += 3600000
  assert.throws(() => api({ ...a, method: 'poll' }))
})
test('static server and JSON route reject unintended files and non-JSON', async (t) => {
  const s = server()
  await new Promise((resolve) => s.listen(0, '127.0.0.1', resolve))
  t.after(() => s.close())
  const url = 'http://127.0.0.1:' + s.address().port
  assert.equal((await fetch(url + '/')).status, 200)
  assert.equal((await fetch(url + '/server.mjs')).status, 400)
  assert.equal((await fetch(url + '/api/race', { method: 'POST', body: '{}' })).status, 400)
  assert.equal(
    (
      await fetch(url + '/api/race', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: 'create', taskId: exams[0].id }),
      })
    ).status,
    200,
  )
})
test('Room keeps unfinished seats private, removes free text and enforces capacity', () => {
  let now = 100
  const api = competition(() => now)
  const host = api({ method: 'create', taskId: exams[0].id })
  const guest = api({ method: 'join', code: host.code })
  for (let n = 2; n < 40; n++) api({ method: 'join', code: host.code })
  assert.throws(() => api({ method: 'join', code: host.code }))
  const start = api({ ...host, method: 'start' })
  now = start.start + 10000
  const answer = 'private synthetic answer'
  const actions = [
    { op: 'sample', t: 0 },
    { op: 'add', id: 'H2O', tool: 'cylinder', c: 1, ml: 17, t: 10 },
    { op: 'sample', t: 11 },
  ]
  const done = api({ ...host, method: 'finish', actions, answer })
  assert.ok(done.players[0].result.success)
  assert.equal(done.players[0].result.analysis, 0)
  assert.ok(!JSON.stringify(done).includes(answer))
  const masked = api({ ...guest, method: 'poll' })
  assert.equal(masked.players[0].result.actions, undefined)
  assert.ok(!JSON.stringify(masked).includes(host.token))
  const shared = api({ ...guest, method: 'finish', actions, answer: 'fixture' })
  assert.deepEqual(shared.players[0].result.actions, actions)
  assert.equal(shared.players[1].result.analysis, 20)
})
