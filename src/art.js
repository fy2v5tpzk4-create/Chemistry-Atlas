// Original vector artwork. All geometry and materials are local (MIT, see LICENSE).
// Depictions refer to a particular stock form, not necessarily the pure compound.
import { metalTones, white, clear, solidTones } from './tones.js'
// Reference hues of reasonably dilute solutions. See engine.js for the tint law.
const aqueousTones = {
  Cu: ['#1885dd', '蓝色', 'Blue'],
  Fe: ['#64ac79', '浅绿色', 'Pale green'],
  FeIII: ['#de841c', '黄褐色', 'Yellow-brown'],
  Ni: ['#37b15e', '绿色', 'Green'],
  Mn: ['#f3b1c2', '极淡粉色', 'Faint pink'],
  Co: ['#ea6999', '粉红色', 'Pink'],
}
function aqueousHue(id) {
  if (['FeCl3', 'Fe(NO3)3', 'Fe2(SO4)3', 'Fe(CH3COO)3'].includes(id)) return aqueousTones.FeIII
  return aqueousTones[id.slice(0, 2)] || clear
}

export function appearance({ id, phase }) {
  const gas = phase === 'g'
  const solid = phase === 's'
  const hydrate = id.includes('·')
  const metal = solid && Object.hasOwn(metalTones, id)
  const coarse = metal && ['Zn', 'Ag'].includes(id)
  const strip = metal && !coarse
  const precipitate = solid && !hydrate && !metal && (/\(OH\)|PO4|^Ag/.test(id) || id === 'CuCO3')
  const amber = (id.startsWith('Ag') && id !== 'Ag') || ['KI', 'NaI', 'HNO3'].includes(id)
  const plastic = ['NaOH', 'KOH', 'Ca(OH)2'].includes(id)
  const [color, zh, en] = metal
    ? metalTones[id]
    : solid
      ? solidTones[id] || white
      : phase === 'aq'
        ? aqueousHue(id)
        : clear
  const container = gas
    ? ['气体样品管', 'Gas sample tube']
    : amber
      ? solid
        ? ['棕色广口瓶', 'Amber jar']
        : ['棕色试剂瓶', 'Amber bottle']
      : solid
        ? ['广口瓶', 'Wide-mouth jar']
        : plastic
          ? ['塑料试剂瓶', 'Polymer bottle']
          : ['玻璃试剂瓶', 'Glass bottle']
  const kind =
    phase === 'aq'
      ? ['水溶液', 'Aqueous solution']
      : hydrate
        ? ['水合物', 'Hydrate']
        : precipitate
          ? ['沉淀样品', 'Precipitate sample']
          : ['纯物质', 'Pure substance']
  const form = gas
    ? ['气体', 'Gas']
    : !solid
      ? ['液体', 'Liquid']
      : hydrate
        ? ['晶体', 'Crystals']
        : coarse
          ? ['金属颗粒', 'Metal granules']
          : strip
            ? ['金属片', 'Metal strips']
            : precipitate
              ? ['沉淀', 'Precipitate']
              : ['粉末', 'Powder']
  const tools = gas
    ? []
    : !solid
      ? ['dropper', 'pipette', 'cylinder']
      : strip
        ? ['tweezers']
        : coarse
          ? ['spoon', 'tweezers']
          : ['spoon']
  return { color, tone: [zh, en], kind, form, container, tools, amber, plastic, strip, coarse, hydrate }
}

const bounded = (value, upper) => (Number.isFinite(value) ? Math.min(upper, Math.max(0, value)) : 0)
const channels = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
function tint(hex, c) {
  if (hex === clear[0]) return hex
  const strength = 1 - Math.exp(-8 * bounded(c, 20))
  const rgb = channels(hex).map((n, i) => Math.round([224, 246, 251][i] * (n / 255) ** strength))
  return 'rgb(' + rgb.join(',') + ')'
}

function repeat(n, make) {
  return Array.from({ length: n }, (_, i) => make(i)).join('')
}
function gradient(id, stops, vertical = false) {
  return (
    '<linearGradient id="' +
    id +
    '"' +
    (vertical ? ' x2="0" y2="100%"' : '') +
    '>' +
    stops
      .map(
        ([offset, fill, opacity = 1]) =>
          '<stop offset="' + offset + '" stop-color="' + fill + '" stop-opacity="' + opacity + '"/>',
      )
      .join('') +
    '</linearGradient>'
  )
}

// Texture marks are stable across redraws. The clipping region follows inventory.
function texture(style, color) {
  if (style.strip) {
    return repeat(12, (i) => {
      const x = 22 + (i % 3) * 19,
        y = 100 - Math.floor(i / 3) * 16 - (i % 2) * 5
      return `<g transform="translate(${x} ${y}) rotate(${((i * 47) % 120) - 60})"><rect x="-9" y="-4" width="22" height="8" rx=".6" fill="${color}" stroke="#18272c" stroke-opacity=".5" stroke-width=".9"/><path d="M-9 3L-5-4H2L-1 3Z" fill="#fff" opacity=".42"/><path d="M-8-3H12" stroke="#fff" stroke-width="1" opacity=".65"/></g>`
    })
  }
  if (style.coarse || style.hydrate) {
    return repeat(32, (i) => {
      const x = 16 + (i % 8) * 9 + 3 * (Math.floor(i / 8) % 2),
        y = 101 - Math.floor(i / 8) * 13 - (i % 3) * 2
      return `<g transform="translate(${x} ${y}) rotate(${(i * 73) % 180})"><path d="M-6-2L-1-7L6-4L5 3L0 6L-5 2Z" fill="${color}" stroke="#1c3444" stroke-opacity=".35" stroke-width=".8"/><path d="M-6-2L-1-7L6-4L0 0Z" fill="#fff" opacity=".58"/><path d="M6-4L5 3L0 6L0 0Z" fill="#172233" opacity=".23"/></g>`
    })
  }
  return (
    `<path d="M14 91Q27 98 46 92T86 91V108H14Z" fill="#172f32" opacity=".07"/>` +
    repeat(
      54,
      (i) =>
        `<circle cx="${16 + ((i * 37) % 68)}" cy="${48 + ((i * 23) % 57)}" r="${(i % 3) * 0.4 + 0.4}" fill="${i % 3 ? '#273636' : '#ffffff'}" opacity="${i % 3 ? '.15' : '.72'}"/>`,
    )
  )
}

let serial = 0
export function stockIcon(chemical, { open = false, fraction = 1, c = 0.1 } = {}) {
  const { id, phase } = chemical
  if (!['s', 'l', 'aq', 'g'].includes(phase)) return ''
  const style = appearance(chemical)
  const { amber, plastic } = style
  const gas = phase === 'g',
    solid = phase === 's',
    left = solid ? 14 : gas ? 31 : 20
  const edge = amber ? '#75401e' : plastic ? '#758a95' : '#41696e'
  const glass = amber ? '#cb772e' : plastic ? '#ecf1f4' : '#dce9eb'
  const cap = amber ? '#503f39' : plastic ? '#33748f' : solid ? '#386861' : '#285361'
  const prefix = 'ars' + ++serial
  const url = (suffix) => 'url(#' + prefix + suffix + ')'
  const n = solid ? 29 : gas ? 11 : 14,
    neckY = solid ? 33 : 23
  const shape = solid
    ? 'M22 31H78V37Q86 40 86 46V98Q86 106 78 106H22Q14 106 14 98V46Q14 40 22 37Z'
    : gas
      ? 'M40 21H60V29Q69 32 69 42V88A19 19 0 0 1 31 88V42Q31 32 40 29Z'
      : plastic
        ? 'M37 20H63V29L78 42Q80 44 80 49V99Q80 106 73 106H27Q20 106 20 99V49Q20 44 22 42L37 29Z'
        : 'M37 20H63V29Q63 32 68 34Q80 38 80 50V98Q80 106 72 106H28Q20 106 20 98V50Q20 38 32 34Q37 32 37 29Z'
  const fill = bounded(fraction, 1)
  const y = +(103 - (solid ? 52 : 58) * fill).toFixed(2)
  const level = solid
    ? `M10 ${y + 3}Q25 ${y - 5} 33 ${y - 1}T52 ${y}Q70 ${y - 4} 90 ${y + 4}V108H10Z`
    : `M10 ${y}Q50 ${y + 5} 90 ${y}V108H10Z`
  const material = solid ? style.color : tint(style.color, c)
  const label = id.replace(/[^A-Za-z0-9·().]/g, '')
  const font = Math.min(
    13,
    Math.round(((gas ? 26 : solid ? 62 : 50) / Math.max(label.length, 1)) * 1.55 * 10) / 10,
  )
  const title = label.replace(/[0-9]/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[+d]).replace('·₅', '·5')
  const description = [...style.kind, ...style.form, ...style.tone, ...style.container].join(' · ')
  const shade = gradient(prefix + 'a', [
    [0, edge, 0.35],
    [0.1, '#fff', 0.15],
    [0.45, glass, 0.03],
    [0.75, edge, 0.09],
    [0.95, edge, 0.38],
    [1, '#fff', 0.28],
  ])
  const lid = gradient(prefix + 'b', [
    [0, '#102e3b'],
    [0.16, cap],
    [0.23, '#639b9b'],
    [0.33, cap],
    [0.78, cap],
    [1, '#142e39'],
  ])
  const fillArt =
    gas || !fill
      ? ''
      : `<g clip-path="${url('d')}"><rect x="10" y="31" width="80" height="78" fill="${material}"/>${solid ? texture(style, material) : ''}</g>
    ${solid ? '' : `<path d="M10 ${y}Q50 ${y + 5} 90 ${y}" stroke="${edge}" opacity=".72" stroke-width="1.1" fill="none"/>`}`
  const mouth =
    open && !gas
      ? `<g stroke="${edge}" stroke-width="1"><path d="M${51 - n} ${neckY - 4}h${n * 2 - 2}v11h-${n * 2 - 2}Z" fill="${glass}"/><path d="M${50 - n} ${neckY + 2}h${n * 2}M${50 - n} ${neckY + 5}h${n * 2}"/><ellipse cx="50" cy="${neckY - 4}" rx="${n}" ry="4.4" fill="${glass}"/><ellipse cx="50" cy="${neckY - 4}" rx="${n - 3}" ry="2.5" fill="${edge}"/></g>`
      : `<g transform="translate(${49 - n} ${neckY - 16})">
    <rect width="${n * 2 + 2}" height="16" rx="3" fill="${url('b')}" stroke="#18373f" stroke-width="1.2"/>
    <path d="${repeat(Math.floor((n * 2) / 3), (i) => 'M' + (3 + i * 3) + ' 3v10')}" stroke="#ffffff" stroke-width="1.1" opacity=".24"/>
    <rect y="13" width="${n * 2 + 2}" height="2.6" rx="1" fill="#162b32" opacity=".52"/>
    <rect x="2" y="17" width="${n * 2 - 2}" height="2.4" rx="1" fill="${cap}"/></g>`
  const w = 100 - left * 2 - 8
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 116" role="img" aria-label="${label} (${phase})" style="pointer-events:none" stroke="none">
  <title>${label} · ${description}</title>
  <defs>${shade}${lid}<clipPath id="${prefix}c"><path d="${shape}"/></clipPath><clipPath id="${prefix}d"><path d="${level}"/></clipPath></defs>
  <ellipse cx="51" cy="106" rx="${52 - left}" ry="4.2" fill="#334950" opacity=".14"/>
  <path d="${shape}" fill="${glass}" fill-opacity="${plastic ? 0.94 : amber ? 0.77 : 0.61}"/>
  <g clip-path="${url('c')}">${fillArt}
  ${amber ? `<path d="${shape}" fill="#ae5b11" opacity=".29"/>` : ''}
  <path d="${shape}" fill="${url('a')}"/>
  <path d="M${left + 6} 43V96" stroke="white" stroke-opacity=".67" stroke-width="4.3" stroke-linecap="round"/>
  <path d="M${97 - left} 44V95" stroke="white" stroke-opacity=".66" stroke-width="1.2"/>
  <path d="M${left + 2} 100Q50 106 ${98 - left} 100" stroke="${edge}" stroke-width="2.5" opacity=".35" fill="none"/>
  <path d="M${left + 10} 41Q${left + 13} 37 ${50 - n - 1} ${neckY + 10}" fill="none" stroke="white" stroke-linecap="round" stroke-width="4" opacity=".65"/>
  </g><path d="${shape}" stroke="${edge}" fill="none" stroke-width="1.6"/>
  ${mouth}
  <g transform="translate(${left + 4} 59)">
  <rect width="${w}" height="27" rx="3" fill="#fffcf2" stroke="#526462" stroke-width=".55"/>
  <path d="M3 4H${w - 3}" stroke="${cap}" stroke-width="2.4" opacity=".78"/>
  <text x="${w / 2}" y="17" fill="#122f34" font-family="system-ui,sans-serif" text-anchor="middle" font-size="${font}" font-weight="700">${title}</text>
  <text x="${w / 2}" y="24" fill="#406161" font-family="system-ui,sans-serif" text-anchor="middle" font-size="7">(${phase})</text>
  </g></svg>`
}
