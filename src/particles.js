// Animation time is illustrative. Only changes in the computed inventory create effects.
import { read, solidTint } from './engine.js'

const eps = 1e-9
const labels = {
  gas: ['气泡上升', 'Bubbling'],
  precipitate: ['沉淀形成', 'Precipitation'],
  crystal: ['晶体生长', 'Crystallisation'],
  dissolve: ['晶体溶解', 'Dissolution'],
  metal: ['金属析出', 'Metal deposition'],
  neutral: ['中和示意', 'Neutralisation'],
}
export function phenomena(previous, vessel, op) {
  const after = read(vessel),
    effects = []
  for (const [id, n] of Object.entries(after.released)) {
    const delta = n - (previous.released[id] || 0)
    if (delta > eps) effects.push({ kind: 'gas', id, n: delta })
  }
  // A transfer of existing solids is not precipitation. Product quantities must
  // be supported by a reaction event and still be present after subsequent reactions.
  const products = new Map()
  let water = 0
  for (const event of vessel.events) {
    if (event.ionPairs) water += event.ionPairs
    for (const [id, n] of Object.entries(event.productAmounts)) {
      if (!after.solids[id]) continue
      products.set(id, (products.get(id) || 0) + n)
    }
  }
  for (const [id, amount] of products) {
    const n = Math.min(amount, after.solids[id] - (previous.solids[id] || 0))
    if (n > eps) effects.push({ kind: ['Cu', 'Ag'].includes(id) ? 'metal' : 'precipitate', id, n })
  }
  for (const id of ['KNO3', 'NaCl', 'KCl', 'CuSO4']) {
    if (products.has(id)) continue
    const delta = (after.solids[id] || 0) - (previous.solids[id] || 0)
    if (delta > eps && ['cool', 'distill', 'crystallize'].includes(op))
      effects.push({ kind: 'crystal', id, n: delta })
    if (delta < -eps && ['heat', 'add'].includes(op) && after.dissolved[id] > (previous.dissolved[id] || 0))
      effects.push({ kind: 'dissolve', id, n: -delta })
  }
  if (water > eps) effects.push({ kind: 'neutral', id: 'H₂O', n: water })
  return effects
}

const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const ns = 'http://www.w3.org/2000/svg'
function svg(parent, tag, attrs) {
  const el = document.createElementNS(ns, tag)
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value)
  parent.append(el)
  return el
}
const circle = (parent, cx, cy, r, fill, stroke = 'none', width = 0) =>
  svg(parent, 'circle', { cx, cy, r, fill, stroke, 'stroke-width': width })
function bead(parent, x, color, text) {
  circle(parent, x, 0, 7, color, 'white', 1)
  const label = svg(parent, 'text', {
    x,
    y: 2.5,
    fill: 'white',
    'text-anchor': 'middle',
    'font-size': 7,
    'font-weight': 700,
  })
  label.textContent = text
}
function glyph(parent, kind, color) {
  const g = svg(parent, 'g', { 'data-particle': kind, opacity: 0 })
  if (kind === 'gas') {
    const bubble = svg(g, 'g', {})
    circle(bubble, 0, 0, 4.2, '#ffffff85', '#317d92', 0.85)
    circle(bubble, -1.4, -1.65, 1.25, 'white')
    svg(bubble, 'path', { d: 'M0 2.9 Q2 3 3 0', stroke: '#80b6c7', 'stroke-width': 0.8, fill: 'none' })
    svg(g, 'ellipse', { cx: 0, cy: 0, rx: 5, ry: 1.5, fill: 'none', stroke: '#4c9fae', 'stroke-width': 0.8 })
  } else if (kind === 'neutral') {
    const ions = svg(g, 'g', {})
    bead(ions, -11, '#c64a3d', 'H⁺')
    bead(ions, 11, '#226ba8', 'OH⁻')
    const molecule = svg(g, 'g', {})
    bead(molecule, 0, '#13796f', 'H₂O')
  } else if (kind === 'crystal' || kind === 'dissolve' || kind === 'metal') {
    svg(g, 'path', { d: 'M-4 0L-2 -7L2 -9L5 -3L4 2L0 4Z', fill: color, stroke: '#315768', 'stroke-width': 0.65 })
    svg(g, 'path', { d: 'M-4 0L-2 -7L2 -9L0 -2Z', fill: '#ffffff85' })
    svg(g, 'path', { d: 'M0 -2L5 -3L4 2L0 4Z', fill: '#20385745' })
  } else {
    for (const [x, y, r] of [
      [-2, 0, 2.3],
      [1, -2, 2.5],
      [2, 1, 2.1],
      [0, 1, 2.8],
    ])
      circle(g, x, y, r, color, '#25495a65', 0.5)
    circle(g, -1, -1, 1, '#ffffffb0')
  }
  return g
}
// Seeded layout makes a replay use the same trajectories as the original event.
function seed(key) {
  let n = 12345
  for (const c of key) n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
function particles(parent, event, bounds) {
  const { kind, n, id } = event
  const random = seed(id + kind + n)
  const { x, y, w, h, lens } = bounds
  if (!lens && kind === 'neutral') return []
  const count =
    kind === 'neutral'
      ? Math.min(7, Math.ceil(2 + 2 * Math.sqrt(n)))
      : Math.min(lens ? 42 : 22, Math.ceil((lens ? 5 : 3) + Math.sqrt(n) * (lens ? 14 : 8)))
  return Array.from({ length: count }, (_, i) => {
    const group = glyph(parent, kind, solidTint(id))
    const size = (0.55 + 0.62 * random()) * (lens ? 1 : Math.min(0.52, h / 12, w / 32))
    const u = (i + 0.5) / count
    const base = x + w * (0.09 + 0.82 * (kind === 'neutral' ? u : random()))
    const phase = random() * Math.PI * 2
    const level = random()
    const tilt = 120 * random() - 60
    const delay = kind === 'gas' ? 0.54 * random() : 0.36 * random()
    const duration = (kind === 'gas' ? 0.22 : 0.42) + 0.19 * random()
    return (time) => {
      const p = clamp((time - delay) / duration)
      let dx = 0,
        py = 0,
        scale = size,
        angle = 0,
        opacity = smooth(10 * p)
      const wobble = Math.sin(phase + 7 * p) * Math.min(6, w * 0.06)
      if (kind === 'gas') {
        // Larger bubbles travel faster and expand slightly on ascent.
        const progress = p * (1.12 + 0.15 * size)
        const rise = clamp(progress) ** 1.15
        dx = wobble
        py = 1 - rise
        scale *= 0.6 + 0.55 * rise
        const pop = clamp((progress - 1) * 9)
        const [bubble, ring] = group.children
        bubble.setAttribute('opacity', 1 - smooth((rise - 0.91) / 0.09))
        ring.setAttribute('opacity', smooth((rise - 0.94) / 0.06) * (1 - pop))
        ring.setAttribute('rx', 4 + 5 * pop)
      } else if (kind === 'precipitate') {
        dx = wobble * (1 - p)
        const start = 0.07 + 0.68 * level
        py = start + (0.95 - start) * p ** 1.5
        scale *= 0.25 + 0.8 * Math.sqrt(p)
        angle = tilt * p
      } else if (kind === 'neutral') {
        py = 0.24 + 0.25 * (i % 3)
        const approach = smooth(p * 1.6)
        const [ions, water] = group.children
        ions.children[0].setAttribute('cx', -11 + 6 * approach)
        ions.children[1].setAttribute('x', -11 + 6 * approach)
        ions.children[2].setAttribute('cx', 11 - 6 * approach)
        ions.children[3].setAttribute('x', 11 - 6 * approach)
        ions.setAttribute('opacity', 1 - smooth((p - 0.49) * 7))
        water.setAttribute('opacity', smooth((p - 0.53) * 7))
        scale = 0.9
      } else {
        const growth = kind === 'dissolve' ? 1 - smooth(p) : smooth(p)
        py = 0.98 - 0.1 * level
        scale *= growth
        angle = tilt
        if (kind === 'dissolve') {
          py -= p * 0.35
          dx = wobble * p
        }
      }
      group.setAttribute(
        'transform',
        'translate(' + (base + dx) + ' ' + (y + py * h) + ') rotate(' + angle + ') scale(' + scale + ')',
      )
      group.setAttribute(
        'opacity',
        opacity * (lens ? 1 - smooth((time - 0.9) * 10) : 1 - 0.85 * smooth((time - 0.75) * 4)),
      )
    }
  })
}

export function particleLayer(root, lang) {
  const active = new Map()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0,
    last = 0,
    paused = false,
    lens,
    focus,
    zoom = []
  const duration = 4200
  function removeLens() {
    lens?.remove()
    lens = null
    focus = null
    zoom = []
  }
  function showLens(entry) {
    removeLens()
    if (!entry) return
    focus = entry
    lens = document.createElement('div')
    lens.className = 'ca-lens'
    const heading = document.createElement('strong')
    heading.textContent = (lang() === 'zh' ? '粒子示意' : 'Particle view') + ' · ' + entry.name
    lens.append(heading)
    const view = svg(lens, 'svg', { viewBox: '0 0 200 96', 'aria-hidden': 'true' })
    svg(view, 'rect', { x: 0, y: 12, width: 200, height: 84, fill: entry.color })
    svg(view, 'path', { d: 'M0 12H200', stroke: '#488d99', 'stroke-width': 1 })
    const text = document.createElement('div')
    text.textContent = entry.events
      .map(
        (e) => labels[e.kind][lang() === 'zh' ? 0 : 1] + ' · ' + e.id + ' ' + Number(e.n.toPrecision(4)) + ' mmol',
      )
      .join(' / ')
    lens.append(text)
    root.append(lens)
    zoom = entry.events.flatMap((e) => particles(view, e, { x: 0, y: 12, w: 200, h: 80, lens: true }))
  }
  function paint(entry) {
    const t = entry.age / duration
    for (const draw of entry.draws) draw(t)
    if (focus === entry) for (const draw of zoom) draw(t)
    if (entry.bed) entry.bed.style.opacity = String(0.18 + 0.82 * smooth((t - 0.35) * 1.6))
  }
  function finish(entry) {
    entry.group?.replaceChildren()
    if (entry.bed) entry.bed.style.opacity = ''
    if (entry === focus) removeLens()
  }
  function tick(now) {
    frame = 0
    if (paused || !root.isConnected) return
    const dt = last ? Math.min(100, now - last) : 0
    last = now
    for (const [key, entry] of active) {
      entry.age += dt
      if (entry.age >= duration) {
        finish(entry)
        active.delete(key)
      } else paint(entry)
    }
    if (active.size) frame = requestAnimationFrame(tick)
    else last = 0
  }
  function stop() {
    cancelAnimationFrame(frame)
    last = frame = 0
    for (const e of active.values()) finish(e)
    active.clear()
    removeLens()
  }
  function bind(items, frozen) {
    paused = !!frozen
    if (paused) {
      cancelAnimationFrame(frame)
      last = frame = 0
    }
    for (const [key, entry] of active) {
      const i = items.findIndex((a) => a.id === key)
      const node = root.querySelector('.ca-item[data-index="' + i + '"]')
      const group = node?.querySelector('.ca-particles')
      if (!group) {
        finish(entry)
        active.delete(key)
        continue
      }
      if (entry.group !== group) {
        entry.group = group
        const { top, bottom, width, color } = group.dataset
        const h = Math.max(1, +bottom - Number(top))
        entry.color = color
        entry.name = node.querySelector('span').textContent.split(' · ')[0]
        entry.draws = entry.events.flatMap((e) =>
          particles(group, e, { x: 50 - width / 2, y: +top, w: +width, h }),
        )
        entry.bed = entry.events.some((e) => ['precipitate', 'crystal', 'metal'].includes(e.kind))
          ? node.querySelector('.ca-bed')
          : null
      }
      if (!focus && entry === Array.from(active.values()).at(-1)) showLens(entry)
      paint(entry)
    }
    if (!frame && !paused && active.size) frame = requestAnimationFrame(tick)
  }
  function play(id, effects, manual = false) {
    const old = active.get(id)
    if (old) {
      finish(old)
      active.delete(id)
    }
    const events = effects.filter((e) => Object.hasOwn(labels, e.kind) && Number.isFinite(e.n) && e.n > 0)
    if (!events.length || (reduced.matches && !manual)) return
    removeLens()
    active.set(id, { events, age: 0, draws: [] })
  }
  return { play, bind, stop }
}
