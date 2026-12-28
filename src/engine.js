import { solidTones, metalTones, white } from './tones.js'
// Amounts in mmol, liquid volume in mL, mass in g. Only serializable vessel state.
export const chemicals = [],
  rules = []
const db = new Map()
const weights = {
  H: 1.008,
  O: 15.999,
  C: 12.011,
  Na: 22.99,
  K: 39.098,
  Cl: 35.45,
  Br: 79.904,
  I: 126.904,
  N: 14.007,
  S: 32.06,
  Ca: 40.078,
  Mg: 24.305,
  Ba: 137.327,
  Cu: 63.546,
  Zn: 65.38,
  Fe: 55.845,
  Ag: 107.868,
  Mn: 54.938,
  Ni: 58.693,
  Co: 58.933,
  Al: 26.982,
  P: 30.974,
}
function composition(id) {
  // Only registered hydrate formulas reach the engine. Query parsing is separate.
  const flat = id
    .replace(/·(\d+)H2O$/, (_, n) => 'H2O'.repeat(+n))
    .replace(/\(([^)]+)\)(\d+)/g, (_, s, n) => s.repeat(+n))
  const atoms = {}
  for (const [, a, n] of flat.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    if (!weights[a]) throw Error(id)
    atoms[a] = (atoms[a] || 0) + (+n || 1)
  }
  return atoms
}
const entries = Object.entries
function register(id, zh, en, phase, category) {
  if (db.has(id)) return
  const atoms = composition(id)
  const M = entries(atoms).reduce((s, [a, n]) => s + weights[a] * n, 0)
  const chem = { id, zh, en, phase, category, M, atoms }
  db.set(id, chem)
  chemicals.push(chem)
}
function rule(type, reactants, products) {
  const audit = {}
  for (const [set, sign] of [
    [reactants, -1],
    [products, 1],
  ]) {
    for (const [id, n] of entries(set)) {
      for (const [a, k] of entries(db.get(id).atoms)) audit[a] = (audit[a] || 0) + sign * k * n
    }
  }
  if (Object.values(audit).some(Boolean)) throw Error(JSON.stringify({ reactants, products, audit }))
  rules.push({ reactants, products, type })
}
for (const [id, zh, en, phase, cat] of [
  ['H2O', '水', 'Water', 'l', '溶剂 · Solvent'],
  ['C2H5OH', '乙醇', 'Ethanol', 'aq', '有机 · Organic'],
  ['CH3COOC2H5', '乙酸乙酯', 'Ethyl ethanoate', 'aq', '有机 · Organic'],
  ['H2', '氢气', 'Hydrogen', 'g'],
  ['CO2', '二氧化碳', 'Carbon dioxide', 'g'],
  ['O2', '氧气', 'Oxygen', 'g'],
  ['KHCO3', '碳酸氢钾', 'Potassium hydrogencarbonate', 'aq', '盐 · Salts'],
  ['NaHCO3', '碳酸氢钠', 'Sodium hydrogencarbonate', 'aq', '盐 · Salts'],
  ['CuSO4·5H2O', '五水硫酸铜', 'Copper(II) sulfate pentahydrate', 's', '水合物 · Hydrates'],
])
  register(id, zh, en, phase, cat || '气体 · Gases')
const metals = {
  Na: ['钠', 'Sodium', 1],
  K: ['钾', 'Potassium', 1],
  Ca: ['钙', 'Calcium', 2],
  Mg: ['镁', 'Magnesium', 2],
  Zn: ['锌', 'Zinc', 2],
  Cu: ['铜', 'Copper(II)', 2],
  Fe: ['亚铁', 'Iron(II)', 2],
  Mn: ['锰', 'Manganese(II)', 2],
  Ni: ['镍', 'Nickel(II)', 2],
  Co: ['钴', 'Cobalt(II)', 2],
  Al: ['铝', 'Aluminium', 3],
  FeIII: ['铁', 'Iron(III)', 3],
  Ag: ['银', 'Silver', 1],
  Ba: ['钡', 'Barium', 2],
}
const acids = {
  Cl: ['HCl', '盐酸', 'Hydrochloric acid', '氯化', 'chloride', 1],
  NO3: ['HNO3', '硝酸', 'Nitric acid', '硝酸', 'nitrate', 1],
  SO4: ['H2SO4', '硫酸', 'Sulfuric acid', '硫酸', 'sulfate', 2],
  CH3COO: ['CH3COOH', '乙酸', 'Ethanoic acid', '乙酸', 'ethanoate', 1],
}
const anions = {
  ...acids,
  OH: [, , , '氢氧化', 'hydroxide', 1],
  CO3: [, , , '碳酸', 'carbonate', 2],
  O: [, , , '氧化', 'oxide', 2],
  Br: [, , , '溴化', 'bromide', 1],
  I: [, , , '碘化', 'iodide', 1],
  PO4: [, , , '磷酸', 'phosphate', 3],
}
for (const [id, zh, en] of Object.values(acids)) register(id, zh, en, 'aq', '酸 · Acids')
for (const id of ['Mg', 'Zn', 'Fe', 'Cu', 'Ag', 'Ni', 'Co'])
  register(id, id === 'Fe' ? '铁' : metals[id][0], metals[id][1].split('(')[0], 's', '金属 · Metals')
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const stoich = {}
function salt(m, a) {
  const [zh, en, z] = metals[m],
    [, , , prefix, suffix, w] = anions[a]
  const x = w / gcd(z, w),
    y = z / gcd(z, w)
  const cation = (m === 'FeIII' ? 'Fe' : m) + (x === 1 ? '' : x)
  const anion = y === 1 ? a : (a.match(/[A-Z]/g).length > 1 ? '(' + a + ')' : a) + y
  const id = a === 'CH3COO' && z === 1 ? a + cation : cation + anion
  const insoluble =
    a === 'O' ||
    (a === 'OH' && !['Na', 'K', 'Ca'].includes(m)) ||
    (['CO3', 'PO4'].includes(a) && !['Na', 'K'].includes(m)) ||
    (m === 'Ag' && a !== 'NO3') ||
    (a === 'SO4' && ['Ba', 'Ca'].includes(m))
  register(
    id,
    prefix + zh,
    en + ' ' + suffix,
    insoluble ? 's' : 'aq',
    a === 'OH' ? '碱 · Bases' : a === 'O' ? '氧化物 · Oxides' : '盐 · Salts',
  )
  stoich[id] = { m, a, x, y }
  return id
}
const alkalis = ['Na', 'K']
const divalent = ['Ca', 'Mg', 'Zn', 'Cu', 'Fe', 'Mn', 'Ni', 'Co']
for (const a of Object.keys(acids)) {
  const [acid, , , , , w] = acids[a]
  for (const [anion, ms] of [
    ['OH', [...alkalis, ...divalent, 'Al', 'FeIII']],
    ['CO3', [...alkalis, ...divalent, 'Ba']],
    ['O', ['Cu', 'Mg', 'Zn', 'Ca', 'FeIII', 'Al']],
  ]) {
    for (const m of ms) {
      const base = salt(m, anion),
        product = salt(m, a)
      if (anion === 'CO3' && alkalis.includes(m)) {
        rule('carbonate', { [acid]: 1, [base]: w }, { [product]: 1, [m + 'HCO3']: w })
        continue
      }
      const n = stoich[base].x,
        k = stoich[product].x
      const u = k / gcd(n, k),
        v = n / gcd(n, k)
      const water = u * stoich[base].y
      rule(
        anion === 'CO3' ? 'carbonate' : 'neutralisation',
        { [acid]: v * stoich[product].y, [base]: u },
        { [product]: v, H2O: water, ...(anion === 'CO3' ? { CO2: water } : {}) },
      )
    }
  }
  for (const m of alkalis)
    rule('carbonate', { [acid]: 1, [m + 'HCO3']: w }, { [salt(m, a)]: 1, CO2: w, H2O: w })
  if (['Cl', 'SO4'].includes(a))
    for (const m of ['Mg', 'Zn', 'Fe'])
      rule('metal-acid', { [acid]: 2 / w, [m]: 1 }, { [salt(m, a)]: 1, H2: 1 })
}
function precipitate(m, a, source, counter) {
  const one = salt(m, source),
    two = salt(counter, a),
    ppt = salt(m, a),
    side = salt(counter, source)
  if (db.get(one).phase === 's' || db.get(two).phase === 's') return
  const p = stoich[ppt],
    s = stoich[one],
    t = stoich[two]
  let k = 1
  while ((k * p.x) % s.x || (k * p.y) % t.y) k++
  const i = (k * p.x) / s.x,
    j = (k * p.y) / t.y
  rule('precipitation', { [one]: i, [two]: j }, { [ppt]: k, [side]: (i * s.y) / stoich[side].y })
}
// A soluble metal chloride also supplies chloride for the silver test.
// Exclude iron(II), whose competing silver reduction is not resolved here.
for (const m of ['Ca', 'Mg', 'Zn', 'Cu', 'Mn', 'Ni', 'Co', 'Al', 'FeIII', 'Ba'])
  precipitate('Ag', 'Cl', 'NO3', m)
for (const b of alkalis) {
  rule('neutralisation', { [b + 'HCO3']: 1, [b + 'OH']: 1 }, { [b + '2CO3']: 1, H2O: 1 })
  for (const a of ['Cl', 'Br', 'I', 'CO3', 'PO4']) precipitate('Ag', a, 'NO3', b)
  for (const m of [...divalent, 'Al', 'FeIII', 'Ba']) {
    for (const src of ['Cl', 'SO4', 'NO3']) {
      if (m !== 'Ca' && m !== 'Ba') precipitate(m, 'OH', src, b)
      if (m !== 'FeIII' && m !== 'Al') precipitate(m, 'CO3', src, b)
      precipitate(m, 'PO4', src, b)
    }
  }
}
for (const m of ['Ba', 'Ca'])
  for (const src of ['Cl', 'NO3']) {
    for (const b of [...alkalis, ...divalent, 'Al', 'FeIII']) precipitate(m, 'SO4', src, b)
    rule('precipitation', { [salt(m, src)]: 1, H2SO4: 1 }, { [salt(m, 'SO4')]: 1, [acids[src][0]]: 2 })
  }
for (const m of ['Mg', 'Zn', 'Fe', 'Cu']) {
  rule('displacement', { [m]: 1, AgNO3: 2 }, { [salt(m, 'NO3')]: 1, Ag: 2 })
  if (m !== 'Cu')
    for (const a of ['Cl', 'SO4', 'NO3'])
      rule('displacement', { [m]: 1, [salt('Cu', a)]: 1 }, { [salt(m, a)]: 1, Cu: 1 })
}
rule('precipitation', { AgNO3: 1, HCl: 1 }, { AgCl: 1, HNO3: 1 })
const electro = { reactants: { CuSO4: 2, H2O: 2 }, products: { Cu: 2, O2: 1, H2SO4: 2 } }
const ester = { reactants: { C2H5OH: 1, CH3COOH: 1 }, products: { CH3COOC2H5: 1, H2O: 1 } }
for (const [type, r] of [
  ['electrolysis', electro],
  ['equilibrium', ester],
])
  rule(type, r.reactants, r.products)
const fail = (msg) => {
  throw new RangeError(msg)
}
const eps = 1e-10
const sum = (obj, f) => entries(obj).reduce((s, [id, n]) => s + f(id, n), 0)
const mass = (x) => sum(x, (id, n) => (db.get(id).M * n) / 1000)
const isGas = (id) => db.get(id).phase === 'g'
const mw = db.get('H2O').M / 1000
const waterPerMl = 1 / mw
// The public snapshot has no source-cleared saturation tables.
const solubility = Object.freeze({})
function split(v) {
  const solids = {},
    liquid = {}
  for (const [id, n] of entries(v.amounts)) {
    if (isGas(id)) continue
    if (!v.volume) {
      solids[id] = n
      continue
    }
    let dissolved = db.get(id).phase === 's' ? 0 : n
    const table = solubility[id]
    if (table) {
      const i = Math.min(4, Math.floor(v.temp / 20))
      const g = table[i] + (table[i + 1] - table[i]) * (v.temp / 20 - i)
      dissolved = Math.min(n, (g * (v.amounts.H2O || 0) * mw * 10) / db.get(id).M)
    }
    if (n - dissolved > eps) solids[id] = n - dissolved
    if (dissolved > eps) liquid[id] = dissolved
  }
  return { solids, liquid }
}
export function create() {
  return { volume: 0, simulatedSeconds: 0, temp: 25, amounts: {}, note: '', events: [] }
}
function change(v, id, d) {
  const n = (v.amounts[id] || 0) + d
  if (n < -eps || !Number.isFinite(n)) fail('物料衡算 / Balance')
  if (n < eps) delete v.amounts[id]
  else v.amounts[id] = n
}
const equation = (side) =>
  entries(side)
    .map(([id, n]) => (n === 1 ? '' : n) + id)
    .join(' + ')
function apply(v, r, x) {
  const inputs = x > 0 ? r.reactants : r.products,
    outputs = x > 0 ? r.products : r.reactants
  const maxExtent = Math.min(...entries(inputs).map(([id, n]) => (v.amounts[id] || 0) / n))
  const limiting = entries(inputs)
    .filter(([id, n]) => Math.abs(v.amounts[id] / n - maxExtent) < eps)
    .map(([id]) => id)
  const gasMade = sum(outputs, (id, n) => (isGas(id) ? n * Math.abs(x) : 0))
  const productAmounts = Object.fromEntries(entries(outputs).map(([id, n]) => [id, n * Math.abs(x)]))
  for (const [id, n] of entries(r.reactants)) change(v, id, -n * x)
  for (const [id, n] of entries(r.products)) change(v, id, n * x)
  v.events.push({
    equation: equation(r.reactants) + (x > 0 ? ' → ' : ' ← ') + equation(r.products),
    extent: Math.abs(x),
    limiting,
    gasMade,
    productAmounts,
    // H+ is the aqueous proton shorthand for these strong acid/alkali pairs.
    ...(r.type === 'neutralisation' &&
    (inputs.HCl || inputs.HNO3 || inputs.H2SO4) &&
    (inputs.NaOH || inputs.KOH || inputs['Ca(OH)2'])
      ? { ionPairs: productAmounts.H2O }
      : {}),
    conversion: maxExtent ? (100 * Math.abs(x)) / maxExtent : 0,
  })
}
function react(v) {
  if (v.volume > 0) {
    const hydrate = v.amounts['CuSO4·5H2O']
    if (hydrate) {
      change(v, 'CuSO4·5H2O', -hydrate)
      change(v, 'CuSO4', hydrate)
      change(v, 'H2O', 5 * hydrate)
      v.volume += 5 * hydrate * mw
    }
    // Complete one limiting reactant at a time, re-checking for newly formed species.
    for (let step = 0; step < 128; step++) {
      const r = rules.find(
        (r) =>
          r.type !== 'electrolysis' &&
          r.type !== 'equilibrium' &&
          Object.keys(r.reactants).every((id) => v.amounts[id] > eps),
      )
      if (!r) break
      if (step === 127) fail('反应未收敛 / Nonconvergence')
      apply(v, r, Math.min(...entries(r.reactants).map(([id, n]) => v.amounts[id] / n)))
    }
  }
  v.note =
    v.events.map((e) => e.equation).join(' · ') ||
    (v.amounts.CH3COOH && v.amounts.C2H5OH && v.volume
      ? '酯化仅在推进时间时模拟 / Advance time to model esterification'
      : '') ||
    (Object.keys(v.amounts).filter((id) => id !== 'H2O' && !isGas(id)).length > 1
      ? '本步无匹配反应，仅作混合记账 / No supported reaction, mixing only'
      : '')
}
function wait(v, seconds) {
  const { C2H5OH: a = 0, CH3COOH: b = 0, CH3COOC2H5: c = 0, H2O: d = 0 } = v.amounts
  let lo = -Math.min(c, d),
    hi = Math.min(a, b)
  for (let i = 0; i < 65; i++) {
    const x = (lo + hi) / 2
    if ((c + x) * (d + x) > 4 * (a - x) * (b - x)) hi = x
    else lo = x
  }
  const x = ((lo + hi) / 2) * -Math.expm1(-0.01 * 2 ** ((v.temp - 25) / 10) * seconds)
  if (Math.abs(x) > eps) apply(v, ester, x)
}
function mixTemp(v, temp, ml) {
  if (ml > 0) v.temp = (v.temp * v.volume + temp * ml) / (v.volume + ml)
  v.volume += ml
}
function positive(x, max) {
  if (!Number.isFinite(x) || x <= 0 || x > max) fail('超出范围 / Out of range')
  return x
}
function operate(v, op, { id, c = 1, ml, seconds, temp }, d) {
  v.events = []
  if (op === 'add') {
    positive(ml, 1e6)
    if (!db.has(id) || isGas(id)) fail('试剂不支持 / Unsupported reagent')
    if (db.get(id).phase !== 's') {
      change(v, 'H2O', ml * waterPerMl)
      mixTemp(v, 25, ml)
    }
    if (id !== 'H2O') change(v, id, ml * positive(c, 20))
  } else if (['transfer', 'filter', 'distill'].includes(op)) {
    if (!d || !v.volume) fail('需要液体及接收容器 / Liquid and receiver required')
    positive(ml, v.volume + eps)
    ml = Math.min(ml, v.volume)
    d.events = []
    if (op === 'distill') {
      const water = ((v.amounts.H2O || 0) * ml) / v.volume
      if (water <= eps || ['HCl', 'HNO3', 'C2H5OH', 'CH3COOH', 'CH3COOC2H5'].some((id) => v.amounts[id]))
        fail('仅限非挥发溶质水溶液 / Nonvolatile solutes only')
      change(v, 'H2O', -water)
      change(d, 'H2O', water)
      v.temp = 100
    } else {
      const parts = op === 'filter' ? split(v).liquid : v.amounts
      for (const [key, n] of entries(parts)) {
        if (isGas(key)) continue
        const q = n * (ml / v.volume)
        change(v, key, -q)
        change(d, key, q)
      }
    }
    mixTemp(d, op === 'distill' ? 25 : v.temp, ml)
    v.volume -= ml
    react(d)
  } else if (op === 'heat' || op === 'cool') {
    if (!Number.isFinite(temp) || temp < 0 || temp > 100 || (op === 'heat' ? temp < v.temp : temp > v.temp))
      fail('温度或方向错误 / Check temperature and direction')
    v.temp = temp
  } else if (op === 'electrolyze') {
    const liquid = split(v).liquid
    if (!liquid.CuSO4 || Object.keys(liquid).some((id) => !['CuSO4', 'H2O', 'H2SO4'].includes(id)))
      fail('仅模拟硫酸铜惰性电极 / CuSO₄ with inert electrodes only')
    apply(
      v,
      electro,
      Math.min((positive(seconds, 1e7) * 1000) / 96485.33212 / 4, liquid.CuSO4 / 2, (liquid.H2O || 0) / 2),
    )
  } else if (op === 'wait') wait(v, positive(seconds, 1e7))
  else if (op !== 'stir') fail('操作不支持 / Unsupported operation')
  if (op === 'wait' || op === 'electrolyze') v.simulatedSeconds = (v.simulatedSeconds ?? 0) + seconds
  react(v)
}
// Stage both sides so that rejected operations leave no partial transfers.
export function act(v, op, opts = {}, dest) {
  if (v === dest) fail('需不同容器 / Different vessels required')
  const draft = { ...v, amounts: { ...v.amounts } }
  const d = dest && { ...dest, amounts: { ...dest.amounts } }
  operate(draft, op, opts, d)
  Object.assign(v, draft)
  if (d) Object.assign(dest, d)
  return v
}
function acidity(x, V) {
  if (!V) return null
  // Do not present a neutral reading for unsupported metal hydrolysis or phosphate buffers.
  if (
    Object.keys(x).some(
      (id) =>
        stoich[id]?.a === 'PO4' ||
        ['Al', 'FeIII', 'Fe', 'Zn', 'Cu', 'Ni', 'Co', 'Mn', 'Ag'].includes(stoich[id]?.m),
    )
  )
    return null
  const net =
    ((x.HCl || 0) +
      (x.HNO3 || 0) +
      2 * (x.H2SO4 || 0) -
      (x.NaOH || 0) -
      (x.KOH || 0) -
      2 * (x['Ca(OH)2'] || 0)) /
    V
  const sulfate = ((x.H2SO4 || 0) + sum(x, (id, n) => (stoich[id]?.a === 'SO4' ? n * stoich[id].y : 0))) / V
  const acetate = sum(x, (id, n) => (stoich[id]?.a === 'CH3COO' ? n * stoich[id].y : 0)) / V
  const ac = (x.CH3COOH || 0) / V + acetate
  const bicarbonate = ((x.NaHCO3 || 0) + (x.KHCO3 || 0)) / V
  const carbonate = ((x.Na2CO3 || 0) + (x.K2CO3 || 0)) / V
  let lo = -4,
    hi = 18
  for (let i = 0; i < 64; i++) {
    const p = (lo + hi) / 2,
      h = 10 ** -p
    const charge =
      h +
      (sulfate * h) / (h + 0.012) +
      acetate +
      bicarbonate +
      2 * carbonate -
      net -
      1e-14 / h -
      ac / (1 + h / 1.75e-5) -
      ((carbonate + bicarbonate) * (h + 2 * 4.7e-11)) / ((h * h) / 4.45e-7 + h + 4.7e-11)
    if (charge > 0) lo = p
    else hi = p
  }
  return (lo + hi) / 2
}
const hues = {
  Cu: [24, 133, 221],
  Fe: [100, 172, 121],
  FeIII: [222, 132, 28],
  Co: [234, 105, 153],
  Ni: [55, 177, 94],
  Mn: [243, 177, 194],
}
const solidsPalette = { ...solidTones, ...metalTones, CuSO4: solidTones['CuSO4·5H2O'] }
export function solidTint(id) {
  return (Object.hasOwn(solidsPalette, id) ? solidsPalette[id] : white)[0]
}
export function read(v) {
  const { solids, liquid } = split(v)
  const { volume, temp, amounts } = v
  // Solubility-controlled pH, oxide hydration and oxidising acid/metal pairs
  // cannot be inferred from the liquid-only charge balance.
  const unresolved = Object.keys(solids).some(
    (id) =>
      ['OH', 'CO3', 'O', 'PO4'].includes(stoich[id]?.a) || (liquid.HNO3 && Object.hasOwn(metalTones, id)),
  )
  const pH = unresolved ? null : acidity(liquid, volume)
  const omitted = ['KNO3', 'KCl', 'NaCl', 'CuSO4'].some(id => liquid[id])
  const note = [v.note, omitted ? '未应用溶解度表 / Saturation not modelled' : '', volume && pH === null ? '此体系 pH 未建模 / pH unavailable for this system' : '']
    .filter(Boolean)
    .join(' · ')
  const rgb = [224, 246, 251]
  for (const [id, n] of entries(liquid)) {
    const tint = hues[stoich[id]?.m]
    if (tint && volume) tint.forEach((k, i) => (rgb[i] *= (k / 255) ** (1 - Math.exp((-8 * n) / volume))))
  }
  const principal = entries(solids).sort(([a, x], [b, y]) => db.get(b).M * y - db.get(a).M * x)[0]?.[0]
  const solidColor = solidTint(principal)
  const gas = sum(amounts, (id, n) => (isGas(id) ? n : 0))
  const gasMass = sum(amounts, (id, n) => (isGas(id) ? (n * db.get(id).M) / 1000 : 0))
  return {
    volume,
    simulatedSeconds: v.simulatedSeconds ?? 0,
    temp,
    note,
    gasMade: (v.events || []).reduce((n, e) => n + (e.gasMade || 0), 0),
    solidColor,
    dissolved: { ...liquid },
    released: Object.fromEntries(entries(amounts).filter(([id]) => isGas(id))),
    mass: mass(amounts) - gasMass,
    gas,
    gasMass,
    pH,
    color: 'rgb(' + rgb.map(Math.round).join(',') + ')',
    solid: mass(solids),
    solids,
    amounts: { ...amounts },
    concentrations: Object.fromEntries(entries(liquid).map(([id, n]) => [id, volume ? n / volume : null])),
  }
}
