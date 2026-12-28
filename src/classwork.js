// Classroom views of existing lessons and challenge samples. No new reaction rules.
import { chemicals, rules } from './engine.js'
import { problems, numberOf, step } from './titration.js'
import { apparatus } from './tutorial.js'

export const scaleMax = apparatus('burette').capacity
const fixed = (n) => Number(n.toPrecision(12))
const formula = (side) =>
  Object.entries(side)
    .map(([id, n]) => (n === 1 ? '' : n) + id)
    .join(' + ')
function template(id, acid, base, values, index) {
  const rule = rules.find((r) => r.type === 'neutralisation' && r.reactants[acid] && r.reactants[base])
  const ratio = [rule.reactants[acid], rule.reactants[base]]
  const titre = index !== undefined
  const M = fixed(chemicals.find((c) => c.id === base).M)
  return {
    id,
    acid,
    base,
    values,
    index,
    titre,
    ratio,
    M,
    equation: titre ? problems[index].equation : formula(rule.reactants) + ' → ' + formula(rule.products),
  }
}
export const templates = [
  ...problems.map((p, i) =>
    template(i ? 'B' : 'A', p.acid, 'NaOH', { volume: p.sample, concentration: p.known }, i),
  ),
  // Givens shown on the student worksheet, without the lesson or reference routes.
  template('L06', 'HCl', 'NaOH', { volume: 0.020, concentration: 0.1, mass: 0.0199985 }),
  template('L07', 'H2SO4', 'KOH', { volume: 10, concentration: 0.1, mass: 0.11221 }),
]
export function worksheet(p) {
  // No prefilled readings are distributed.
  const rows = []
  return {
    values: { ...p.values },
    rows,
    min: 2,
    spread: 0.2,
    tolerance: 0.5,
    points: { setup: 2, units: 2, amount: 2, compare: 2, result: 2, notes: 2 },
  }
}
export function checkTable(w) {
  const rows = w.rows.map((row) => {
    const a = numberOf(row.start),
      b = numberOf(row.end)
    let issue = ''
    if ([row.start, row.end].some((v) => !String(v ?? '').trim())) issue = 'blank'
    else if (![a, b].every((v) => Number.isFinite(v) && v >= 0 && v <= scaleMax)) issue = 'range'
    else if (b <= a) issue = 'order'
    else if ([a, b].some((v) => Math.abs(v / step - Math.round(v / step)) > 1e-8)) issue = 'division'
    return { issue: issue || (row.rough ? 'rough' : ''), delta: issue ? null : fixed(b - a), use: row.use }
  })
  const picked = rows.filter((r) => r.use)
  const used = picked.map((r) => r.delta)
  const error =
    picked.find((r) => r.issue)?.issue ||
    (picked.length < numberOf(w.min)
      ? 'few'
      : Math.max(...used) - Math.min(...used) > numberOf(w.spread) + 1e-10
        ? 'spread'
        : '')
  return { rows, error, mean: error ? null : fixed(used.reduce((a, b) => a + b, 0) / used.length) }
}
// Check for a valid subset without changing the student selection.
export function exampleSelection(w) {
  const valid = checkTable(w)
    .rows.map((r, i) => ({ ...r, i }))
    .filter((r) => !r.issue)
    .sort((a, b) => a.delta - b.delta)
  const n = numberOf(w.min)
  for (let i = 0; i + n <= valid.length; i++) {
    const subset = valid.slice(i, i + n)
    if (subset.at(-1).delta - subset[0].delta <= numberOf(w.spread) + 1e-10) return subset.map((r) => r.i)
  }
  return []
}
export function validateSheet(p, w, checkRows = true) {
  const within = (x, min, max, integer = false) => {
    const v = numberOf(x)
    return v >= min && v <= max && (!integer || Number.isInteger(v))
  }
  if (Object.keys(p.values).some((k) => !within(w.values[k], 0.000001, 1000))) return 'given'
  if (!within(w.tolerance, 0.0001, 10)) return 'tolerance'
  if (
    !Object.values(w.points).every((x) => within(x, 0, 100, true)) ||
    !Object.values(w.points).some((x) => numberOf(x) > 0)
  )
    return 'points'
  if (p.titre) {
    if (!within(w.min, 2, 20, true) || !within(w.spread, 0, scaleMax)) return 'rule'
    if (!checkRows) return ''
    const issue = checkTable(w).rows.find((r) => r.delta === null)?.issue
    if (issue) return issue
    if (!exampleSelection(w).length) return 'subset'
  }
  return ''
}
export function steps(p, w, t) {
  const {
    acid: a,
    base: b,
    titre,
    ratio: [x, y],
  } = p
  const v = numberOf(w.values.volume),
    c = numberOf(w.values.concentration),
    mass = numberOf(w.values.mass)
  const reverse = p.id === 'L06'
  const V = reverse ? v : v / 1000
  const mean = titre ? checkTable(w).mean : null
  const nb = titre ? (mean === null ? null : (c * mean) / 1000) : mass / p.M
  const na = titre ? (nb === null ? null : (nb * x) / y) : c * V
  const limit = titre
    ? null
    : Math.abs(na / x - nb / y) <= 1e-12 * Math.max(na / x, nb / y)
      ? 'tie'
      : na / x < nb / y
        ? a
        : b
  const mol = 'mol',
    conc = 'mol/dm³',
    cm = 'cm³',
    dm = 'dm³'
  const f = (key, label, value, unit, method = '') => ({ key, label, value, unit, method })
  return [
    {
      id: 'setup',
      name: t('已知量与摩尔比', 'Givens and mole ratio'),
      fields: [
        f('volume', 'V · ' + a, v, reverse ? dm : cm),
        f('concentration', 'c · ' + (titre ? b : a), c, conc),
        ...(!titre ? [f('mass', 'm · ' + b, mass, 'g'), f('molar', 'M · ' + b, p.M, 'g/mol')] : []),
        f(
          'ratio',
          'n(' + a + ') ∶ n(' + b + ')',
          [x, y],
          'ratio',
          t('读配平系数，按题示顺序', 'Read coefficients in the given order'),
        ),
      ],
    },
    {
      id: 'units',
      name: t('体积换算', 'Volume conversion'),
      fields: [
        f(
          'converted',
          'V · ' + a,
          reverse ? v * 1000 : V,
          reverse ? cm : dm,
          reverse ? 'V × 1000' : 'V ÷ 1000',
        ),
        ...(titre
          ? [
              f(
                'titreV',
                t('平均用量', 'Mean titre') + ' · ' + b,
                mean === null ? null : mean / 1000,
                dm,
                t('所选 ΔV 的均值 ÷ 1000', 'Mean of selected ΔV ÷ 1000'),
              ),
            ]
          : []),
      ],
    },
    {
      id: 'amount',
      name: t('物质的量', 'Amount of substance'),
      fields: [
        f('nb', 'n · ' + b, nb, mol, titre ? 'c × V̄ (dm³)' : 'm ÷ M'),
        ...(!titre ? [f('na', 'n · ' + a, na, mol, 'c × V (dm³)')] : []),
      ],
    },
    {
      id: 'compare',
      name: t('应用配平系数', 'Apply coefficients'),
      fields: titre
        ? [f('na', 'n · ' + a, na, mol, 'n(' + b + ') × ν(' + a + ') ÷ ν(' + b + ')')]
        : [
            f('acidExtent', a + ' · n/ν', na / x, mol, 'n(' + a + ') ÷ ν(' + a + ')'),
            f('baseExtent', b + ' · n/ν', nb / y, mol, 'n(' + b + ') ÷ ν(' + b + ')'),
          ],
    },
    {
      id: 'result',
      name: t('判断与结果', 'Result'),
      fields: [
        titre
          ? f('result', 'c · ' + a, na === null ? null : na / V, conc, 'n(' + a + ') ÷ V(' + a + ', dm³)')
          : f(
              'result',
              t('限量试剂', 'Limiting reactant'),
              limit,
              'choice',
              t(
                '比较 n/ν，取较小者。相等则恰好反应。',
                'Compare n/ν. The smaller value limits. Equal values mean exact proportions.',
              ),
            ),
      ],
    },
    { id: 'notes', name: t('观察与结论', 'Observations and conclusion'), fields: [] },
  ]
}
export function checkStep(p, w, answers, i, t) {
  const stage = steps(p, w, t)[i]
  if (i > 0 && p.titre && checkTable(w).error) return { code: 'table' }
  for (const f of stage.fields) {
    const { key, unit, value } = f
    const fail = (code) => ({ code, key, label: f.label, method: f.method })
    const input = answers[key]
    if (!String(input ?? '').trim()) return fail('missing')
    if (unit === 'choice') {
      if (input !== value) return fail('choice')
    } else if (unit === 'ratio') {
      if (!String(answers.right ?? '').trim()) return fail('missing')
      const l = numberOf(input),
        r = numberOf(answers.right)
      if (![l, r].every((n) => Number.isSafeInteger(n) && n > 0) || l * value[1] !== r * value[0])
        return fail('ratio')
    } else {
      if (!answers[key + 'Unit']) return fail('missingUnit')
      if (answers[key + 'Unit'] !== unit) return fail('unit')
      const n = numberOf(input)
      if (!(n > 0 && Number.isFinite(n))) return fail('positive')
      const tol = i === 0 ? 0 : numberOf(w.tolerance) / 100
      if (Math.abs(n - value) > Math.abs(value) * (tol + 1e-12)) return fail(i === 0 ? 'copy' : 'math')
    }
  }
  return null
}
