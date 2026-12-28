import { equipment } from './canvas.js'
import { validateDraw, capacityOf } from './inventory.js'
import { chemicals, act, create, read } from './engine.js'

const validNumber = (value, min, max) => Number.isFinite(value) && value >= min && value <= max
const fail = () => {
  throw Error('无效实验回放 / Invalid experiment replay')
}

// Only copy arguments belonging to each operation. Never trust a client snapshot.
export function replay(task, actions, elapsed, ranked = false) {
  if (!Array.isArray(actions) || actions.length > 1000 || !validNumber(elapsed, 0, 1e9)) fail()
  const v = create(),
    used = new Set()
  const capacity = ranked
    ? 250
    : (task.equipment?.map((id) => equipment.find((x) => x.id === id)?.capacity).find(Boolean) ?? 250)
  for (const dose of task.initial || []) act(v, 'add', { id: dose.id, ml: dose.ml, c: dose.c })
  const draws = new Map()
  let last = 0,
    changes = 0
  if (v.volume > capacity + 1e-9) fail()
  const clean = actions.map((a) => {
    const { op, id, ml, c, temp, seconds } = a
    const t = ranked ? a.t : (a.t ?? last)
    if (!validNumber(t, last, elapsed * 1000 + (ranked ? 0 : 1000))) fail()
    last = t
    if (op === 'sample') return { op, t }
    let opts = {}
    if (op === 'add') {
      if (typeof id !== 'string' || (task.allowed?.length && !task.allowed.includes(id))) fail()
      if (used.add(id).size > (task.limit ?? Infinity)) fail()
      if (!validNumber(ml, 1e-6, 1e5) || !validNumber(c, 1e-12, 20)) fail()
      opts = { id, ml, c }
      if (a.tool != null) {
        validateDraw(id, a.tool, ml, c)
        const previous = draws.get(id)
        const total = (previous?.total ?? 0) + ml
        if (
          (previous && previous.c !== c) ||
          total >
            capacityOf(
              chemicals.find((e) => e.id === id),
              task,
            ) +
              1e-9
        )
          fail()
        draws.set(id, { total, c })
        opts.tool = a.tool
      }
    } else if (ranked) fail()
    else if (op === 'heat' || op === 'cool') {
      if (!validNumber(temp, -273, 2000)) fail()
      opts = { temp }
    } else if (op === 'wait' || op === 'electrolyze') {
      if (!validNumber(seconds, 0, 86400)) fail()
      opts = { seconds }
    } else if (!['stir', 'crystallize'].includes(op)) fail()
    act(v, op, opts)
    if (v.volume > capacity + 1e-9) fail()
    changes++
    return { op, ...opts, t }
  })
  return { reading: read(v), actions: clean, changes }
}

function matches(expected, given) {
  const norm = (x) => String(x).normalize('NFKC').trim().toLowerCase().replace(/\s+/g, '')
  const numeric = (x) => /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(x)
  const input = norm(given)
  return (
    input !== '' &&
    [expected].flat().some((x) => {
      const ref = norm(x)
      return input === ref || (numeric(ref) && numeric(input) && +ref === +input)
    })
  )
}

// Guided comparisons require the stated observation points. Portion sizes can
// be subdivided, provided the cumulative reading actually reaches each point.
function lessonGap(task, actions, reading) {
  if (!/^L\d+$/.test(task.id) || !task.solution?.length) return ''
  const first = task.solution[0]
  if (task.id === 'L05') {
    const finalVolume = task.initial[0].ml + first.ml
    const actual = reading.concentrations[task.goal.key] ?? 0
    if (Math.abs(actual - task.goal.target / finalVolume) > task.goal.tolerance / finalVolume + 1e-9)
      return 'concentration'
  }
  if (task.id === 'L17') {
    // Each mmol of the target zinc salt consumes one mmol of the oxide.
    const excess = first.ml * first.c - task.goal.target
    if (Math.abs((reading.solids[first.id] ?? 0) - excess) > 0.025 * excess + 1e-9) return 'excess'
  }
  if (task.solution.length < 2) return ''
  let i = 0,
    subtotal = 0,
    temp = 25
  const near = (a, b) => Math.abs(a - b) <= 1e-8
  for (const action of actions) {
    if (['sample', 'stir', 'crystallize'].includes(action.op)) continue
    const expected = task.solution[i]
    if (['heat', 'cool'].includes(action.op)) {
      temp = action.temp
      if (expected?.op === action.op && near(temp, expected.temp)) i++
      continue
    }
    if (!expected) return 'sequence'
    if (expected.id) {
      if (action.op !== 'add' || action.id !== expected.id || !near(action.c, expected.c)) return 'increments'
      subtotal += action.ml
      if (subtotal > expected.ml + 1e-8) return 'increments'
      if (!near(subtotal, expected.ml)) continue
    } else {
      if (expected.op !== action.op) return 'sequence'
      const requiredTemp = task.solution.find((d) => d.temp != null)?.temp ?? 25
      if (!near(temp, requiredTemp)) return 'temperature'
      subtotal += action.seconds
      if (subtotal > expected.seconds + 1e-8) return 'duration'
      if (!near(subtotal, expected.seconds)) continue
    }
    i++
    subtotal = 0
  }
  return i === task.solution.length ? '' : 'sequence'
}

export function evaluateGoal(task, actions, reading) {
  const { key, target, tolerance } = task.goal
  const value = Object.hasOwn(reading, key) ? reading[key] : (reading.amounts[key] ?? 0)
  const error = Number.isFinite(value) ? Math.abs(target - value) : Infinity
  const gap = lessonGap(task, actions, reading)
  const success = !gap && actions.some((a) => a.op !== 'sample') && error <= tolerance + 1e-9
  return { value, error, success, gap }
}

export function score(task, actions, elapsed, answer = '', ranked = false) {
  const { reading, changes, actions: clean } = replay(task, actions, elapsed, ranked)
  const { tolerance } = task.goal
  const { value, error, success, gap } = evaluateGoal(task, clean, reading)
  if (!Number.isFinite(error) || typeof answer !== 'string' || answer.length > 2000) fail()
  const weights = task.weights ?? [40, 25, 20, 15]
  const points = (i, fraction) => Math.round(weights[i] * fraction * 100) / 100
  const accuracy = points(0, changes ? Math.max(0, 1 - error / Math.max(5 * tolerance, 1e-8)) : 0)
  const procedure = points(
    1,
    changes && !gap
      ? (actions[0]?.op === 'sample' ? 0.4 : 0) + (actions.at(-1)?.op === 'sample' ? 0.4 : 0) + 0.2
      : 0,
  )
  const analysis = points(2, changes && matches(task.answer, answer) ? 1 : 0)
  const speed = points(3, success && task.seconds > 0 ? Math.max(0, 1 - elapsed / task.seconds) : 0)
  const total = Math.round((accuracy + procedure + analysis + speed) * 100) / 100
  return { accuracy, procedure, analysis, speed, total, success, value, error }
}

export function compare(metric) {
  return (a, b) =>
    Number(b.success) - Number(a.success) ||
    (metric === 'speed'
      ? a.elapsed - b.elapsed
      : metric === 'accuracy'
        ? a.error - b.error
        : b.total - a.total) ||
    a.error - b.error ||
    a.elapsed - b.elapsed
}
