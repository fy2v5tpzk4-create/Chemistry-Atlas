// Dimensions in screen-independent world units. Nominal vessel readings are in mL.
export const equipment = []
function catalog(role, rows) {
  for (const [id, zh, en, shape, capacity, precision, ops, metric, range, unit] of rows) {
    equipment.push({
      id,
      zh,
      en,
      shape,
      role,
      category: role,
      capacity,
      precision,
      ops: [...(capacity ? ['add', 'transfer'] : []), ...ops.split(' ').filter(op => op && op !== 'crystallize')],
      metric,
      range: range || [0, capacity],
      unit: unit || 'mL',
    })
  }
}
catalog('vessel', [
  ['beaker', '烧杯', 'Beaker', 'beaker', 250, 10, 'heat cool stir wait crystallize electrolyze filter'],
  ['micro', '小烧杯', 'Small beaker', 'beaker', 50, 5, 'heat cool stir wait crystallize'],
  ['tall', '高型烧杯', 'Tall beaker', 'tall', 600, 25, 'heat cool stir wait electrolyze'],
  [
    'large',
    '大烧杯',
    'Large beaker',
    'beaker',
    1000,
    50,
    'heat cool stir wait crystallize electrolyze filter',
  ],
  ['conical', '锥形瓶', 'Conical flask', 'cone', 250, 10, 'heat cool stir wait filter'],
  ['erlenmeyer', '小锥形瓶', 'Small conical flask', 'cone', 100, 5, 'heat cool stir wait'],
  ['tube', '试管', 'Test tube', 'tube', 20, 1, 'heat cool stir wait'],
  ['boiling', '沸腾管', 'Boiling tube', 'tube', 50, 2, 'heat cool stir wait'],
  ['round', '圆底烧瓶', 'Round flask', 'round', 250, 25, 'heat cool stir distill wait'],
  ['distilling', '蒸馏烧瓶', 'Distilling flask', 'side', 500, 25, 'heat cool stir distill wait'],
  ['filterflask', '抽滤瓶', 'Filter flask', 'vac', 500, 25, 'filter stir wait'],
  ['dish', '结晶皿', 'Crystallizing dish', 'dish', 150, 15, 'cool wait crystallize'],
  ['basin', '蒸发皿', 'Evaporating dish', 'bowl', 80, 10, 'heat cool crystallize wait'],
  ['watch', '表面皿', 'Watch glass', 'watch', 5, 1, 'crystallize wait'],
  ['cell', '电解槽', 'Electrolytic cell', 'cell', 300, 10, 'electrolyze stir wait'],
  ['bottle', '试剂瓶', 'Reagent bottle', 'bottle', 500, 50, 'stir wait'],
  ['vial', '样品瓶', 'Sample vial', 'bottle', 10, 1, 'stir wait'],
  ['bath', '水浴槽', 'Water bath', 'dish', 2000, 100, 'heat cool wait'],
  ['cup', '量热杯', 'Calorimeter', 'cup', 200, 10, 'stir wait'],
])
catalog('measure', [
  ['cylinder', '量筒', 'Graduated cylinder', 'cylinder', 100, 1, ''],
  ['cyl10', '小量筒', 'Micro cylinder', 'cylinder', 10, 0.2, ''],
  ['cyl250', '大量筒', 'Large cylinder', 'cylinder', 250, 2, ''],
  ['flask', '容量瓶', 'Volumetric flask', 'pear', 250, 0.15, 'stir'],
  ['flask100', '小容量瓶', 'Small volumetric flask', 'pear', 100, 0.1, 'stir'],
  ['pipette', '移液管', 'Pipette', 'pipette', 25, 0.03, ''],
  ['pip10', '小移液管', 'Small pipette', 'pipette', 10, 0.02, ''],
  ['burette', '滴定管', 'Burette', 'burette', 50, 0.1, ''],
  ['dropper', '滴管', 'Dropper', 'dropper', 2, 0.05, ''],
  ['syringe', '注射器', 'Syringe', 'syringe', 20, 0.5, ''],
  ['thermometer', '温度计', 'Thermometer', 'thermo', 0, 0.5, '', 'temp', [-10, 110], '°C'],
  ['probe', '温度探头', 'Thermal probe', 'probe', 0, 0.1, '', 'temp', [-40, 250], '°C'],
  ['ph', '酸度计', 'pH meter', 'probe', 0, 0.01, '', 'pH', [0, 14], 'pH'],
  ['paper', 'pH 试纸', 'pH strip', 'paper', 0, 1, '', 'pH', [0, 14], 'pH'],
  ['balance', '电子天平', 'Balance', 'balance', 0, 0.01, '', 'mass', [0, 500], 'g'],
  ['scale', '台秤', 'Bench scale', 'balance', 0, 0.1, '', 'mass', [0, 5000], 'g'],
  ['gas', '气体计量器', 'Gas meter', 'probe', 0, 0.1, '', 'gas', [0, 100], 'mmol'],
  ['level', '体积传感器', 'Volume sensor', 'probe', 0, 0.5, '', 'volume', [0, 1000], 'mL'],
])
catalog('tool', [
  ['spoon', '药匙', 'Spatula', 'spoon', 0, 0, 'dose'],
  ['tweezers', '镊子', 'Tweezers', 'tweezers', 0, 0, 'dose'],
  ['rod', '玻璃棒', 'Glass rod', 'rod', 0, 0, 'stir'],
  ['stirrer', '磁力搅拌器', 'Magnetic stirrer', 'plate', 0, 0, 'stir'],
  ['hotplate', '加热板', 'Hot plate', 'plate', 0, 0, 'heat'],
  ['ice', '冷却器', 'Chiller', 'plate', 0, 0, 'cool'],
  ['funnel', '过滤漏斗', 'Filter funnel', 'funnel', 0, 0, 'filter'],
  ['condenser', '冷凝管', 'Condenser', 'condenser', 0, 0, 'distill'],
  ['electrode', '电极对', 'Electrodes', 'electrode', 0, 0, 'electrolyze'],
  ['power', '电源', 'Power supply', 'power', 0, 0, 'electrolyze'],
])
catalog('support', [
  ['stand', '铁架台', 'Retort stand', 'stand', 0, 0, ''],
  ['rack', '试管架', 'Tube rack', 'rack', 0, 0, ''],
  ['hose', '导管', 'Delivery tube', 'hose', 0, 0, ''],
])
const byType = new Map(equipment.map((e) => [e.id, e]))
export function canLink(a, b) {
  let A = byType.get(a),
    B = byType.get(b)
  if (!A || !B) return false
  if (B.capacity > A.capacity) [A, B] = [B, A]
  if (a === 'rack' || b === 'rack') return A.shape === 'tube'
  if (a === 'stand' || b === 'stand') return a !== b
  if (a === 'hose' || b === 'hose')
    return !!A.capacity || [a, b].some((t) => ['gas', 'condenser', 'hose'].includes(t))
  if (A.capacity)
    return (
      !!B.capacity ||
      !!B.metric ||
      B.ops.some((op) => A.ops.includes(op)) ||
      ['funnel', 'condenser'].includes(B.id)
    )
  return [a, b].includes('power') && [a, b].includes('electrode')
}
const profiles = {
  beaker: 'M14 26H89L84 35V102Q84 107 78 107H22Q16 107 16 102V35L10 26Z',
  tall: 'M21 11H82L77 18V104H23V18L18 11Z',
  cone: 'M37 10H63V44L90 97Q94 107 84 107H16Q6 107 10 97L37 44Z',
  tube: 'M36 8H64L62 14V96A12 12 0 0 1 38 96V14Z',
  round: 'M38 8H62V39A36 36 0 1 1 38 39Z',
  pear: 'M43 6H57V50C57 68 99 99 73 108H27C1 99 43 68 43 50Z',
  dish: 'M5 67H95V106H5Z',
  bowl: 'M4 72H96Q88 102 65 107H35Q12 102 4 72Z',
  watch: 'M3 91Q50 103 97 91Q50 124 3 91Z',
  bottle: 'M33 20H67V34Q85 35 85 50V107H15V50Q15 35 33 34Z',
  cup: 'M14 25H86L77 106H23Z',
  cylinder: 'M32 8H67L63 14V104H37V14Z',
  pipette: 'M46 6H54V42Q69 55 54 69V104L50 113L46 104V69Q31 55 46 42Z',
  burette: 'M42 4H58V88L53 92V111H47V92L42 88Z',
  dropper: 'M41 38H59V91L50 110L41 91Z',
  syringe: 'M34 28H66V92H54V108H46V92H34Z',
}
profiles.side = profiles.round
profiles.vac = profiles.cone
profiles.cell = profiles.beaker
const path = (d, fill = 'none', color = 'currentColor') => `<path d="${d}" stroke="${color}" fill="${fill}"/>`
const dark = '#275858',
  sea = '#48b5a3',
  orange = '#ed8159',
  light = '#e3f2ee'
const box = (x, y, w, h, c = sea, r = 3) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
// Stainless spoon and forceps shown in plan view. A payload is rendered only when
// the tool actually holds a dose. A sketch indicates the material, labels carry amounts.
function dosingTool(shape, reading) {
  const color = pigment(reading?.solidColor, '#d5ded9')
  if (shape === 'spoon') {
    const handle =
      path('M44 13Q50 2 56 13L54 74H46Z', '#95b2b7') +
      path('M48 14L48 72', 'none', '#edfaff') +
      box(44, 21, 12, 28, dark, 4) +
      path('M47 25V42', 'none', '#78cdbd')
    const head =
      path('M46 69C35 76 30 91 36 101C43 114 59 114 65 101C70 88 63 76 54 69Z', '#bdcfd2') +
      path('M50 75C40 79 36 97 44 102C56 110 70 90 50 75Z', '#839ea4', '#e6f2ef')
    const grains =
      path('M38 95L41 85L48 79L53 82L57 81L62 92L57 100L47 101Z', color) +
      path('M42 90L48 84M51 96L57 91', 'none', '#ffffffaa') +
      path('M44 95L47 93M52 87L54 88', 'none', '#1b454950')
    return '<g transform="rotate(24 50 58)">' + handle + head + (reading?.solid ? grains : '') + '</g>'
  }
  if (shape === 'tweezers') {
    const tips = reading?.solid ? 6 : 11
    const arm =
      path(
        'M50 10Q45 7 43 13L31 72L' + (46 - tips) + ' 104L' + (50 - tips) + ' 106L39 72L50 25Z',
        '#b4cbd0',
      ) +
      path('M45 21L36 67', 'none', '#f0f9ff') +
      path('M39 44L43 45M38 49L42 50M37 54L41 55M36 59L40 60', 'none', '#5b8086')
    const flake =
      path('M44 101L50 97L56 101L55 109L47 111L44 107Z', color) +
      path('M46 103L51 100L54 103Z', '#ffffff77', 'none')
    return (
      '<g transform="rotate(22 50 58)">' +
      arm +
      '<g transform="translate(100 0) scale(-1 1)">' +
      arm +
      '</g>' +
      path('M43 14Q50 2 57 14L54 24L46 24Z', dark) +
      box(47, 12, 6, 5, sea) +
      (reading?.solid ? flake : '') +
      '</g>'
    )
  }
  return ''
}
const details = {
  cylinder: box(24, 104, 52, 7, dark),
  bottle: box(30, 11, 40, 13, dark) + box(21, 58, 58, 27, '#fffbee'),
  side: path('M62 25L94 42M62 31L92 48'),
  vac: path('M63 24L93 19M63 31L94 26'),
  cell: box(28, 11, 8, 67, dark) + box(65, 11, 8, 67, dark) + path('M32 11V6H69V11', 'none', orange),
  dropper: box(36, 4, 28, 37, orange, 13),
  burette: box(34, 89, 32, 6, orange),
  syringe: box(47, 6, 6, 28, dark) + box(30, 4, 40, 6, dark) + box(36, 29, 28, 8, dark),
  pear: path('M42 30H58', 'none', orange),
  cup: box(10, 21, 80, 7, dark),
  thermo: box(44, 8, 12, 87, light) + box(40, 87, 20, 20, orange, 10),
  probe:
    path('M58 66V89C58 109 87 108 87 85V46') +
    box(22, 15, 50, 59, dark) +
    box(28, 23, 38, 21, light) +
    box(38, 53, 17, 10, orange) +
    box(83, 27, 8, 46, sea),
  paper: box(39, 11, 22, 96, '#f2d081') + box(39, 75, 22, 32, sea),
  balance:
    box(11, 65, 78, 41, dark) +
    box(4, 58, 92, 10, sea) +
    box(21, 77, 37, 17, light) +
    box(67, 78, 12, 12, orange, 6),
  rod: path('M63 9L71 11L36 107L28 105Z', light),
  plate:
    box(7, 68, 86, 38, dark) +
    box(3, 60, 94, 11, light) +
    box(16, 81, 34, 11, sea) +
    box(63, 78, 18, 18, orange, 9),
  funnel: path('M6 14H94L54 61V100L46 108V61Z', light) + path('M20 22H80L50 54Z', '#fff'),
  condenser:
    box(44, 4, 12, 110, light) +
    path('M35 79L15 88M65 36L86 26') +
    box(34, 20, 32, 76, '#c6e8ed') +
    path('M50 20V96'),
  electrode: path('M29 32V12H71V32', 'none', orange) + box(22, 25, 14, 69, dark) + box(64, 25, 14, 69, dark),
  power:
    box(6, 31, 88, 68, dark) +
    box(14, 40, 72, 27, light) +
    box(18, 74, 17, 17, orange, 9) +
    box(65, 74, 17, 17, sea, 9),
  stand:
    box(8, 100, 84, 10, dark) +
    box(16, 5, 6, 98, dark) +
    box(10, 35, 58, 6, sea) +
    path('M77 26Q54 37 77 52'),
  rack:
    box(6, 60, 88, 8, sea) + box(10, 68, 5, 32, dark) + box(85, 68, 5, 32, dark) + box(6, 100, 88, 8, sea),
  hose: path('M12 90V41C12 8 78 8 78 41V90H88V41C88 -4 2 -4 2 41V90Z', light),
}
// Approximate rotationally symmetric cavities by integrating slices from
// the bottom. These drawings do not replace a calibrated glassware reading.
const radii = {
  cone: (y) => 13 + Math.max(0, y - 44) * 0.45,
  round: (y) => (y < 39 ? 12 : Math.sqrt(Math.max(0, 36 ** 2 - (y - 73) ** 2))),
  pear: (y) => (y < 50 ? 7 : 7 + Math.min(24, (y - 50) * 0.56)),
  bowl: (y) => Math.sqrt(Math.max(0, 46 ** 2 - ((y - 72) * 1.22) ** 2)),
  cup: (y) => 36 - (y - 25) * 0.11,
  pipette: (y) => 4 + Math.max(0, 1 - ((y - 55) / 14) ** 2) * 7,
  dropper: (y) => Math.min(9, (110 - y) / 2),
  syringe: (y) => (y > 92 ? 4 : 16),
  burette: (y) => (y > 88 ? 3 : 8),
  bottle: (y) => (y < 34 ? 17 : 35),
  tube: (y) => (y < 96 ? 12 : Math.sqrt(Math.max(0, 144 - (y - 96) ** 2))),
}
radii.vac = radii.cone
radii.side = radii.round
const levels = new Map()
export function surface(shape, top, bottom, fraction) {
  const radius = radii[shape]
  if (!radius) return bottom - (bottom - top) * fraction
  const key = shape + '-' + top + '-' + bottom
  if (!levels.has(key)) {
    const table = [0]
    for (let y = bottom - 0.25; y > top; y -= 0.5) table.push(table.at(-1) + radius(y) ** 2)
    levels.set(key, table)
  }
  const table = levels.get(key),
    total = table.at(-1) * fraction
  const i = table.findIndex((n) => n >= total)
  return i <= 0 ? bottom : bottom - 0.5 * (i - 1 + (total - table[i - 1]) / (table[i] - table[i - 1]))
}
const pigment = (value, fallback) =>
  /^(#[\da-f]{3,8}|rgba?\([\d., %]+\)|[a-z]+)$/i.test(value || '') ? value : fallback
let serial = 0
export function icon(type, reading) {
  const e = byType.get(type)
  if (!e) return ''
  const s = e.shape,
    d = profiles[s],
    clip = 'caShape' + serial++
  let body = dosingTool(s, reading)
  if (d) {
    const low =
      { watch: 91, bowl: 72, dish: 67, beaker: 26, cell: 26, cup: 25, dropper: 38, syringe: 28, bottle: 20 }[
        s
      ] || 10
    const bottom =
      {
        cylinder: 104,
        tall: 104,
        dish: 106,
        watch: 107,
        tube: 108,
        round: 109,
        side: 109,
        syringe: 108,
        dropper: 110,
        pipette: 113,
        burette: 111,
      }[s] || 107
    const y = surface(s, low, bottom, Math.min(1, Math.max(0, (reading?.volume || 0) / e.capacity)))
    const color = pigment(reading?.color, '#94dace')
    let fill = ''
    if (reading?.volume > 0)
      fill = box(0, y, 100, 115 - y, color, 0) + path('M0 ' + y + 'H100', 'none', '#528884')
    if (reading?.solid > 0)
      fill +=
        '<g class="ca-bed">' +
        box(0, bottom - Math.min(14, 3 + reading.solid), 100, 20, pigment(reading.solidColor, '#b19874')) +
        '</g>'
    if (reading?.volume > 0 || reading?.solid > 0) {
      const width = Math.max(
        5,
        Math.min(66, 2 * (radii[s]?.((bottom + y) / 2) ?? (s === 'cylinder' ? 12 : 31))),
      )
      fill += `<g class="ca-particles" data-top="${y}" data-bottom="${bottom}" data-width="${width}" data-color="${color}" pointer-events="none"></g>`
    }
    const ticks = ['beaker', 'cell', 'tall', 'cylinder', 'syringe', 'tube', 'cone', 'burette'].includes(s)
      ? Array.from({ length: 12 }, (_, i) => {
          const x = { beaker: 84, cell: 84, tall: 77, syringe: 66, cone: 82 - i * 2.3, burette: 58 }[s] || 62
          return 'M' + x + ' ' + (low + ((107 - low) * (13 - i)) / 15) + 'h-' + (i % 3 ? 5 : 11)
        }).join(' ')
      : ''
    body = `<clipPath id="${clip}"><path d="${d}"/></clipPath>${path(d, '#d7f0ed88')}<g clip-path="url(#${clip})">${fill}${box(23, 0, 5, 112, '#ffffffaa')}${box(41, 0, 3, 112, '#ffffff88')}<g stroke-width="1.3">${path(ticks)}</g></g>${path(d)}`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 116" aria-hidden="true" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color:${dark}">${body}${details[s] || ''}</svg>`
}

export function measure(type, reading) {
  const e = byType.get(type),
    n = reading?.[e?.metric]
  if (!e?.metric || !Number.isFinite(n)) return '—'
  if (n < e.range[0] || n > e.range[1]) return 'OL'
  const ticks = n / e.precision
  // Correct binary roundoff at a half division before rounding to the nearest tick.
  const nearest = Math.round(ticks + Number.EPSILON * Math.abs(ticks))
  return (nearest * e.precision).toFixed(Math.max(0, Math.ceil(-Math.log10(e.precision)))) + ' ' + e.unit
}
export function mount(
  el,
  { get, change, select, drop, read, lang, create, renderStock, renderLoad, motion },
) {
  el.classList.add('ca-surface')
  el.innerHTML = '<div class="ca-world"></div><div class="ca-controls"></div><div class="ca-help"></div>'
  const [world, bar, help] = el.children
  let multi = false,
    link = false,
    gesture,
    preview,
    notice = ''
  const pointers = new Map()
  const t = (zh, en) => (lang() === 'zh' ? zh : en)
  const origin = () => [el.clientWidth / 2, Math.max(95, el.clientHeight / 2 - 40)]
  function toWorld([x, y], v = preview || get().view) {
    const [cx, cy] = origin()
    return { x: (x - cx - v.x) / v.scale, y: (y - cy - v.y) / v.scale }
  }
  const center = () => toWorld(origin())
  const coords = (e) => {
    const r = el.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  function apply(v) {
    const [x, y] = origin()
    world.style.transform = 'translate(' + (x + v.x) + 'px,' + (y + v.y) + 'px) scale(' + v.scale + ')'
    const grid = 24 * v.scale * (v.scale < 0.65 ? 2 : 1)
    el.style.backgroundSize = grid + 'px ' + grid + 'px'
    el.style.backgroundPosition = x + v.x - grid / 2 + 'px ' + (y + v.y - grid / 2) + 'px'
  }
  function zoom(v, factor, from, to = from) {
    const [x, y] = origin(),
      p = toWorld(from, v),
      scale = Math.min(4, Math.max(0.15, v.scale * factor))
    return { scale, x: to[0] - x - p.x * scale, y: to[1] - y - p.y * scale }
  }
  function fit() {
    const a = get().items
    let view = { x: 0, y: 0, scale: 1 }
    if (a.length) {
      const xs = a.map((i) => i.x),
        ys = a.map((i) => i.y)
      const l = Math.min(...xs),
        r = Math.max(...xs),
        u = Math.min(...ys),
        b = Math.max(...ys)
      const scale = Math.max(
        0.15,
        Math.min(1.4, (el.clientWidth - 32) / (r - l + 140), (el.clientHeight - 260) / (b - u + 170)),
      )
      view = { x: (-(l + r) * scale) / 2, y: (-(u + b) * scale) / 2, scale }
    }
    change((s) => (s.view = view))
  }
  function drawLinks(items, links) {
    const positions = new Map(items.map((i) => [i.id, i]))
    world.firstChild.innerHTML = links
      .map(([a, b]) => {
        const p = positions.get(a),
          q = positions.get(b)
        if (!p || !q) return ''
        return path(
          'M' +
            p.x +
            ' ' +
            p.y +
            ' Q' +
            (p.x + q.x) / 2 +
            ' ' +
            (Math.max(p.y, q.y) + 60) +
            ' ' +
            q.x +
            ' ' +
            q.y,
          'none',
          '#46877e',
        )
      })
      .join('')
  }
  function place(node, i) {
    node.style.transform = 'translate(' + i.x + 'px,' + i.y + 'px)'
  }
  function render() {
    const { items, selected, links, view } = get()
    apply(view)
    if (!selected.length) link = false
    world.innerHTML =
      '<svg width="1" height="1" style="position:absolute;overflow:visible" stroke-width="4" stroke-dasharray="9 4"></svg>'
    drawLinks(items, links)
    items.forEach((item, index) => {
      const e = byType.get(item.type)
      const stock = item.type === 'reagent'
      const bottle = stock && renderStock?.(item)
      const loaded = item.load && renderLoad?.(item)
      const node = document.createElement('div')
      node.dataset.index = index
      node.className = 'ca-item' + (selected.includes(item.id) ? ' ca-on' : '')
      node.dataset.type = item.type
      node.classList.toggle('ca-stock', stock)
      node.classList.toggle('ca-loaded', !!item.load)
      const r = item.load
        ? {
            volume: item.load.solid ? 0 : item.load.ml,
            solid: !!item.load.solid,
            color: loaded?.color,
            solidColor: loaded?.solidColor || loaded?.color,
          }
        : e?.capacity
          ? read(item.v)
          : null
      node.innerHTML = ((stock ? bottle?.svg : icon(item.type, r)) || icon('bottle')) + '<span></span>'
      node.firstElementChild.style.transform = 'rotate(' + (item.rotation || 0) + 'deg)'
      let value = ''
      if (item.load) {
        value = loaded?.label || item.load.id + ' · ' + item.load.ml + (item.load.solid ? ' mmol' : ' mL')
      } else if (e?.metric) {
        // A support connection can precede the actual vessel. Use the same
        // first vessel as the inspector, skipping stands and other accessories.
        const target = links
          .filter((l) => l.includes(item.id))
          .map((pair) => items.find((i) => i.id !== item.id && pair.includes(i.id)))
          .find((i) => byType.get(i?.type)?.capacity && !i.load)
        value = measure(item.type, target && read(target.v))
      } else if (r) {
        value = +r.volume.toFixed(2) + ' / ' + e.capacity + ' mL'
        if (r.gas > 0) value += ' · ↑ ' + Number(r.gas.toPrecision(3)) + ' mmol'
      }
      node.lastChild.textContent = stock
        ? bottle?.label || item.stock?.id || t('试剂', 'Reagent')
        : (e?.[lang()] || item.type) + ' ' + (index + 1) + (value ? ' · ' + value : '')
      node.setAttribute('aria-label', node.lastChild.textContent)
      place(node, item)
      world.append(node)
    })
    motion?.bind(items, get().paused)
    bar.innerHTML = ''
    const button = (symbol, label, fn, on = false, disabled = false) => {
      const b = document.createElement('button')
      b.disabled = disabled
      b.title = label
      b.setAttribute('aria-label', label)
      b.textContent = symbol
      b.classList.toggle('active', on)
      b.onclick = fn
      bar.append(b)
    }
    const step = (f) => change((s) => (s.view = zoom(s.view, f, origin())))
    button('−', t('缩小', 'Zoom out'), () => step(0.8))
    button(Math.round(view.scale * 100) + '%', t('适应画布', 'Fit all'), fit)
    button('+', t('放大', 'Zoom in'), () => step(1.25))
    button(
      t('多选', 'Select'),
      t('多选', 'Multi-select'),
      () => {
        multi = !multi
        link = false
        render()
      },
      multi,
    )
    if (selected.length) {
      const protectedSelection = items.some(
        (i) => selected.includes(i.id) && (i.type === 'reagent' || i.load),
      )
      const each = (fn) => change((s) => s.items.filter((i) => s.selected.includes(i.id)).forEach(fn))
      button('↻', t('旋转', 'Rotate'), () => each((i) => (i.rotation = ((i.rotation || 0) + 15) % 360)))
      button(
        '⧉',
        t('复制空器材', 'Copy empty apparatus'),
        () =>
          change((s) => {
            const ids = new Map()
            for (const i of s.items.slice())
              if (s.selected.includes(i.id)) {
                const id = globalThis.crypto?.randomUUID?.() || 'copy' + Date.now() + '-' + Math.random()
                ids.set(i.id, id)
                s.items.push({ ...i, id, x: i.x + 120, y: i.y + 15, v: create() })
              }
            s.links.push(
              ...s.links
                .filter(([a, b]) => ids.has(a) && ids.has(b))
                .map(([a, b]) => [ids.get(a), ids.get(b)]),
            )
            s.selected = [...ids.values()]
          }),
        false,
        protectedSelection,
      )
      button(
        t('连接', 'Link'),
        t('连接或断开', 'Connect or detach'),
        () => {
          if (selected.length === 2) connect(...selected)
          else {
            link = !link
            multi = false
            render()
          }
        },
        link,
        protectedSelection,
      )
      button('×', t('删除', 'Delete'), () =>
        change((s) => {
          s.items = s.items.filter((i) => !s.selected.includes(i.id))
          s.links = s.links.filter((l) => !l.some((id) => s.selected.includes(id)))
          s.selected = []
        }),
      )
    }
    help.textContent =
      notice ||
      (link
        ? t('点击另一件器材', 'Tap another item')
        : multi
          ? t('逐件点选', 'Tap to select multiple')
          : !items.length
            ? t('点击或拖入器材开始实验', 'Tap or drag apparatus to begin')
            : '')
    help.classList.toggle('ca-center', !items.length)
  }
  function connect(a, b) {
    link = false
    const find = (id) => get().items.find((i) => i.id === id)
    const type = (id) => find(id)?.type
    if (a === b || find(a)?.load || find(b)?.load || !canLink(type(a), type(b))) {
      notice = t('无法连接', 'Incompatible connection')
      render()
      return
    }
    change((s) => {
      const idx = s.links.findIndex((l) => l.includes(a) && l.includes(b))
      if (idx >= 0) s.links.splice(idx, 1)
      else {
        s.links = s.links.filter((l) => ![a, b].some((id) => byType.get(type(id)).metric && l.includes(id)))
        s.links.push([a, b])
      }
    })
  }
  const pinch = () => {
    const [[x, y], [u, v]] = [...pointers.values()]
    return { p: [(x + u) / 2, (y + v) / 2], d: Math.max(1, Math.hypot(x - u, y - v)) }
  }
  const indexOf = (e) => e.target.closest('.ca-item')?.dataset.index
  el.onpointerdown = (e) => {
    if (bar.contains(e.target) || e.button !== 0 || get().paused) return
    notice = ''
    el.setPointerCapture(e.pointerId)
    const p = coords(e),
      s = get(),
      item = s.items[indexOf(e)]
    pointers.set(e.pointerId, p)
    if (pointers.size >= 2) {
      render()
      gesture = { ...pinch(), v: s.view }
      return
    }
    const ids = item && s.selected.includes(item.id) ? s.selected : [item?.id]
    gesture = { p, v: s.view, item, ids, add: e.shiftKey || multi }
  }
  el.onpointermove = (e) => {
    if (!gesture || !pointers.has(e.pointerId)) return
    const p = coords(e),
      g = gesture
    pointers.set(e.pointerId, p)
    if (g.d) {
      const q = pinch()
      apply((preview = zoom(g.v, q.d / g.d, g.p, q.p)))
      return
    }
    const dx = p[0] - g.p[0],
      dy = p[1] - g.p[1]
    if (!g.move && Math.hypot(dx, dy) < 4) return
    if (!g.item) {
      g.move = true
      apply((preview = { ...g.v, x: g.v.x + dx, y: g.v.y + dy }))
      return
    }
    g.move = (i) => ({ ...i, x: i.x + dx / g.v.scale, y: i.y + dy / g.v.scale })
    const { items, links } = get()
    const next = items.map((i, k) => {
      if (!g.ids.includes(i.id)) return i
      const updated = g.move(i)
      place(world.children[k + 1], updated)
      return updated
    })
    drawLinks(next, links)
  }
  el.onpointercancel = () => {
    gesture = preview = null
    pointers.clear()
    render()
  }
  el.onpointerup = (e) => {
    if (!gesture || !pointers.has(e.pointerId)) return
    const g = gesture,
      v = preview,
      s = get()
    gesture = preview = null
    pointers.clear()
    if (v) {
      change((state) => (state.view = v))
      return
    }
    if (g.d) return
    if (!g.item) {
      link = false
      select([])
      return
    }
    const id = g.item.id
    if (g.move)
      change((state) => {
        state.items = state.items.map((i) => (g.ids.includes(i.id) ? g.move(i) : i))
        state.selected = g.ids
      })
    else if (link) connect(s.selected[0], id)
    else
      select(
        !g.add ? [id] : s.selected.includes(id) ? s.selected.filter((i) => i !== id) : [...s.selected, id],
      )
  }
  el.onwheel = (e) => {
    e.preventDefault()
    change((s) => (s.view = zoom(s.view, Math.exp(-0.0015 * e.deltaY), coords(e))))
  }
  el.ondragover = (e) => e.preventDefault()
  el.ondrop = (e) => {
    e.preventDefault()
    const [kind, id] = e.dataTransfer.getData('text/plain').split(':')
    const { x, y } = toWorld(coords(e))
    if (['equipment', 'chemical'].includes(kind)) drop(kind, id, x, y, get().items[indexOf(e)]?.id)
  }
  const observer = new ResizeObserver(() => apply(get().view))
  observer.observe(el)
  const clientToWorld = (clientX, clientY) => toWorld(coords({ clientX, clientY }))
  return {
    center,
    render,
    fit,
    clientToWorld,
    destroy: () => {
      observer.disconnect()
      motion?.stop()
    },
  }
}
