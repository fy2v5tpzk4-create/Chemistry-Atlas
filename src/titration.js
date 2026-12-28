// Parameter sets for existing neutralisation rules. Internal volumes use cm³.
import { act, create, read, rules } from './engine.js'
import { issue, unseal, withdraw, deliver } from './inventory.js'
import { apparatus, band } from './tutorial.js'

const burette = apparatus('burette')
export const step = burette.precision
export const pipetteError = apparatus('pipette').precision
const parameters = [
  { acid: 'HCl', sample: 20, known: 0.1, start: 1.3 },
  { acid: 'H2SO4', sample: 15, known: 0.08, start: 2.4 },
]
// Public worksheet givens only. No hidden sample concentrations.
export const challengeAvailable = parameters.every(p => Number.isFinite(p.unknown))
export const problems = parameters.map(({ acid, sample, known, start }) => {
  const rule = rules.find((r) => r.type === 'neutralisation' && r.reactants[acid] && r.reactants.NaOH)
  const side = (terms) =>
    Object.entries(terms)
      .map(([id, n]) => (n === 1 ? '' : n) + id.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]))
      .join(' + ')
  return {
    acid,
    sample,
    known,
    start,
    ratio: rule.reactants[acid] / rule.reactants.NaOH,
    equation: side(rule.reactants) + ' → ' + side(rule.products),
  }
})
const valid = (ok, reason = 'invalid') => {
  if (!ok) throw Error(reason)
}
export function newTrial() {
  return { phase: 0, doses: [], fields: {}, submitted: false }
}
export function simulate(index, trial) {
  valid(challengeAvailable, 'unavailable')
  const p = problems[index]
  valid(
    p &&
      [0, 1, 2].includes(trial.phase) &&
      Array.isArray(trial.doses) &&
      trial.doses.length <= burette.capacity / step,
  )
  valid(
    trial.fields &&
      typeof trial.fields === 'object' &&
      !Array.isArray(trial.fields) &&
      typeof trial.submitted === 'boolean',
  )
  const pipette = { type: 'pipette', v: create() },
    cup = { type: 'micro', v: create() },
    tube = create()
  act(tube, 'add', { id: 'NaOH', c: p.known, ml: burette.capacity - p.start })
  if (trial.phase) {
    const bottle = { stock: issue({ items: [], reserves: {}, actions: [] }, p.acid) }
    unseal(bottle, parameters[index].unknown)
    withdraw(bottle, pipette, p.sample)
    if (trial.phase === 2) deliver(pipette, cup)
  }
  let endpoint = null
  const scale = () => Number((burette.capacity - read(tube).volume).toFixed(1))
  for (const ticks of trial.doses) {
    valid(trial.phase === 2 && Number.isInteger(ticks) && ticks > 0)
    const ml = ticks * step
    valid(ml <= tube.volume + 1e-8 && ml + cup.v.volume <= apparatus(cup.type).capacity + 1e-8, 'capacity')
    act(tube, 'transfer', { ml }, cup.v)
    const r = read(cup.v)
    // Only these two parameter sets use the strip's first green/blue observation.
    // This is deliberately independent of the stoichiometric calculation.
    if (!endpoint && band(r.pH) >= 4) endpoint = { reading: scale(), pH: r.pH }
  }
  return { reading: scale(), solution: read(cup.v), tube: read(tube), load: pipette.load?.ml || 0, endpoint }
}
const near = (x, y, tol) => Number.isFinite(x) && Math.abs(x - y) <= tol + 1e-12
export function numberOf(input) {
  const s = String(input ?? '').trim()
  return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s) ? Number(s) : NaN
}
export function startRecorded(index, trial) {
  return near(numberOf(trial.fields.start), problems[index].start, step / 2)
}
export function gradeTrial(index, trial) {
  const p = problems[index],
    run = simulate(index, trial)
  const value = (id) => numberOf(trial.fields[id])
  const fail = (error) => ({ error })
  if (!startRecorded(index, trial)) return fail('start')
  if (!trial.doses.length || !near(value('end'), run.reading, step / 2)) return fail('end')
  const used = Number((run.reading - p.start).toFixed(1))
  if (!near(value('used'), used, step / 2) || !near(value('used'), value('end') - value('start'), step / 2))
    return fail('difference')
  if (!near(value('baseV'), used / 1000, step / 2000)) return fail('baseV')
  if (!near(value('sampleV'), p.sample / 1000, 0.005 / 1000)) return fail('sampleV')
  const baseN = (p.known * used) / 1000,
    acidN = baseN * p.ratio
  // Each nominal titre tick gives an integral number of micromoles here.
  if (!near(value('baseN'), baseN, 0.5e-6)) return fail('baseN')
  if (value('ratio') !== p.ratio) return fail('ratio')
  if (!near(value('acidN'), acidN, 0.5e-6)) return fail('acidN')
  const measured = acidN / (p.sample / 1000)
  const rounding = 0.00005
  if (!near(value('result'), measured, rounding)) return fail('result')
  const reference = parameters[index].unknown
  const equivalent = (reference * p.sample) / (p.known * p.ratio)
  // Worst-case difference of two readings rounded to the nearest 0.1 cm³.
  const volumeError = 2 * (step / 2)
  const low = (p.known * p.ratio * (equivalent - volumeError)) / (p.sample + pipetteError) - rounding
  const high = (p.known * p.ratio * (equivalent + volumeError)) / (p.sample - pipetteError) + rounding
  const passed =
    !!run.endpoint &&
    near(used, equivalent, volumeError) &&
    value('result') >= low - 1e-12 &&
    value('result') <= high + 1e-12
  return { passed, used, measured, baseN, acidN, reference, equivalent, low, high, volumeError, rounding }
}
