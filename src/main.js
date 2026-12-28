import { challengeAvailable } from './titration.js'
import { classroom } from './classroom.js'
import { challenge } from './challenge.js'
import { practice, hasPractice } from './practice.js'
import { tutorial } from './tutorial.js'
import { phenomena, particleLayer } from './particles.js'
import { appearance, stockIcon } from './art.js'
import { warehouse } from './warehouse.js'
import {
  issue,
  stockInfo,
  unseal,
  tools,
  defaultTool,
  withdraw,
  deliver,
  returnRemoved,
  restock,
  capacityOf,
} from './inventory.js'
import { chemicals, create, act, read } from './engine.js'
import { equipment, mount, icon } from './canvas.js'
import { lessons, exams, puzzles } from './content.js'
import { openStore } from './storage.js'
import { score, evaluateGoal } from './score.js'
import { race, progress } from './race.js'
import { report, editor } from './report.js'

const $ = (s) => document.querySelector(s),
  panel = $('#modal'),
  body = $('article')
const clone = (x) => JSON.parse(JSON.stringify(x))
const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
let timer
function toast(msg) {
  if (panel.open) {
    let el = $('#warning') || document.createElement('p')
    el.id = 'warning'
    el.style.color = '#ad4523'
    el.textContent = msg
    body.prepend(el)
    panel.scrollTop = 0
    return
  }
  $('#toast').textContent = msg
  clearTimeout(timer)
  timer = setTimeout(() => ($('#toast').textContent = ''), 4000)
}
const safe =
  (fn) =>
  (...a) => {
    try {
      return fn(...a)
    } catch (e) {
      toast(e.message)
    }
  }
const on = (s, fn) => ($(s).onclick = safe(fn))
let preview
function close() {
  preview?.destroy()
  panel.close()
  body.replaceChildren()
}
on('#close', close)
panel.oncancel = close
function modal(title, html = '') {
  preview?.destroy()
  preview = null
  $('#heading').textContent = title
  body.innerHTML = html
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
  return body
}
const store = openStore(toast)
function fresh() {
  return {
    mode: 'sandbox',
    reserves: {},
    items: [],
    links: [],
    selected: [],
    view: { x: 0, y: 0, scale: 1 },
    history: [],
    samples: [],
    actions: [],
    started: Date.now(),
    paused: 0,
  }
}
function pref(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem('public.' + key))
    return Array.isArray(v) ? v : fallback
  } catch {
    return fallback
  }
}
function setPref(k, v) {
  try {
    localStorage.setItem('public.' + k, JSON.stringify(v))
  } catch {}
}
let s = { ...fresh(), ...store.load() },
  lang = pref('atlasLang', ['zh'])[0],
  stars = pref('atlasStars', []),
  undo = [],
  fold = pref('atlasFold', innerWidth < 760 ? [true, true] : [false, false]),
  result
const t = (a, b) => (lang === 'zh' ? a : b),
  L = (x) => (Array.isArray(x) ? t(...x) : x),
  elapsed = () => Math.max(0, (s.paused || Date.now()) - s.started)
const eq = (id) => equipment.find((e) => e.id === id),
  chem = (id) => chemicals.find((e) => e.id === id),
  item = (id) => s.items.find((e) => e.id === id),
  current = () => item(s.selected[0])
const modes = {
  sandbox: ['自由沙盒', 'Sandbox'],
  lessons: ['标准教学', 'Lessons'],
  exams: ['实验考核', 'Exams'],
  puzzles: ['化学解谜', 'Puzzles'],
}
const catalog = { lessons, exams, puzzles }
const uid = () => Math.random().toString(36).slice(2, 11)
function make(type, x, y) {
  return { type, x, y, id: uid(), rotation: 0, v: create() }
}
function snapshot() {
  let { items, links, view, selected } = s
  return clone({ items, links, view, selected })
}
function change(fn, label = t('调整器材', 'Apparatus'), action) {
  if (s.paused) return toast(t('已暂停', 'Paused'))
  const view = s.view
  const before = {
    ...snapshot(),
    reserves: clone(s.reserves),
    samples: s.samples.slice(),
    actions: s.actions.slice(),
    history: s.history.slice(),
  }
  try {
    const delta = fn(s)
    returnRemoved(s, before.items)
    if (s.view !== view && !action) {
      canvas.render()
      scheduleViewSave()
      return
    }
    if (s.task && !item(s.main)) throw Error(t('需保留任务容器', 'Keep the task vessel'))
    if (action) s.actions.push({ ...action, t: elapsed() })
    const effects = action && Array.isArray(delta) ? delta : []
    s.history = [...s.history.slice(-79), { ...snapshot(), t: elapsed(), label, effects }]
    for (const { id, events } of effects) motion.play(id, events)
    undo.push(before)
    if (undo.length > 40) undo.shift()
    result = null
    if (s.mode === 'exams' && action) progress(s.seed, s.actions)
  } catch (e) {
    Object.assign(s, before)
    toast(e.message)
  }
  render()
}
const motion = particleLayer($('#canvas'), () => lang)
const canvas = mount($('#canvas'), {
  motion,
  create,
  renderStock,
  renderLoad,
  get: () => s,
  lang: () => lang,
  read,
  change,
  select: (ids) => {
    s.selected = ids
    render()
  },
  drop: safe(drop),
})
function drop(kind, id, x, y, target) {
  if (kind === 'chemical') return placeStock(id, x, y, target)
  if (!eq(id) || (s.task?.equipment?.length && !s.task.equipment.includes(id))) return
  const a = make(id, x, y)
  change(() => {
    s.items.push(a)
    s.selected = [a.id]
  }, eq(id)[lang])
}
const paths = [
  'M3 4h18v16H3zM9 4v16',
  'M3 4h18v16H3zM15 4v16',
  'M4 4h16v16H4zM8 8h8M8 12h8M8 16h5',
  'M4 4v16h16M7 15l5-6 4 3 5-8',
  'M4 3h12l5 5v13H4zM8 3v6h8V3M8 20v-7h9v7',
  'M4 11a8 8 0 1 1 2 7M4 4v7h7',
  'M10 6l-6 6 6 6M4 12h10q6 0 6 7',
  'M8 5v14M16 5v14',
  'M6 4l13 8-13 8z',
  'M6 4h12v5a6 6 0 0 1-12 0zM6 6H2q0 6 5 6M18 6h4q0 6-5 6M12 15v5M7 20h10',
]
function top() {
  const btn = (id, i, zh, en, hide = false) => {
    let a = t(zh, en)
    return (
      '<button id="' +
      id +
      '" title="' +
      a +
      '" aria-label="' +
      a +
      '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="' +
      paths[i] +
      '"/></svg>' +
      (hide ? '' : '<span class="optional">' + a + '</span>') +
      '</button>'
    )
  }
  $('#bar').innerHTML =
    btn('left', 0, '器材', 'Equipment', true) +
    '<div class="brand"><b>Ch</b><span>Chemistry Atlas</span></div><button class="primary" id="mode">' +
    L(modes[s.mode]) +
    ' ▾</button><div class="spacer"></div>' +
    btn('sample', 2, '记录', 'Sample') +
    btn('report', 3, '分析', 'Analysis') +
    btn('save', 4, '保存', 'Save') +
    btn('undo', 6, '撤销', 'Undo') +
    btn('pause', s.paused ? 8 : 7, s.paused ? '继续' : '暂停', s.paused ? 'Resume' : 'Pause') +
    btn('reset', 5, '重置', 'Reset') +
    btn('race', 9, '竞技', 'Race') +
    '<button id="language">' +
    t('EN', '中') +
    '</button>' +
    btn('right', 1, '试剂', 'Reagents', true)
  on('#mode', choose)
  if (exams.length) on('#race', races)
  else $('#race').remove()
  on('#save', saveMenu)
  on('#language', () => {
    lang = t('en', 'zh')
    setPref('atlasLang', [lang])
    init()
  })
  on('#undo', () => {
    if (undo.length && !s.paused && s.mode !== 'exams') {
      motion.stop()
      Object.assign(s, undo.pop())
      render()
    }
  })
  $('#undo').disabled = !undo.length || s.mode === 'exams' || !!s.paused
  on('#pause', () => {
    if (s.paused) {
      s.started += Date.now() - s.paused
      s.paused = 0
    } else s.paused = Date.now()
    render()
  })
  $('#pause').disabled = s.mode === 'exams'
  on('#reset', () => {
    modal(
      t('重新开始？', 'Restart?'),
      '<button id="yes">' + t('保存快照并重置', 'Snapshot and reset') + '</button>',
    )
    on('#yes', () => start(s.task, undefined, s.mode))
  })
  on('#sample', () => operate('sample'))
  on('#report', () => report(modal(t('实验报告', 'Report')), { state: s, lang, read, replay }))
  ;['equipment', 'chemical'].forEach((kind, i) => {
    $('#' + kind).hidden = fold[i]
    const thisButton = $(i ? '#right' : '#left')
    thisButton.setAttribute('aria-expanded', String(!fold[i]))
    thisButton.onclick = () => {
      fold[i] = !fold[i]
      setPref('atlasFold', fold)
      // Let ResizeObserver recenter the view. Do not rebuild pending operation inputs.
      $('#' + kind).hidden = fold[i]
      thisButton.setAttribute('aria-expanded', String(!fold[i]))
    }
  })
}
function equipmentWarehouse() {
  const kind = 'equipment',
    el = $('#equipment'),
    list = equipment
  const cats = {
    vessel: ['容器', 'Vessel'],
    tool: ['工具', 'Tool'],
    measure: ['测量', 'Measure'],
    support: ['支架', 'Support'],
  }
  el.innerHTML =
    '<div class="row"><strong>' +
    t('器材', 'Equipment') +
    '</strong><div class="spacer"></div><small>' +
    list.length +
    '</small></div><input type="search" placeholder="' +
    t('搜索…', 'Search…') +
    '"><div class="row"><select><option value="">' +
    t('所有分类', 'All groups') +
    '</option>' +
    [...new Set(list.map((e) => e.category))]
      .map((c) => '<option value="' + esc(c) + '">' + esc(L(cats[c] || c)) + '</option>')
      .join('') +
    '</select><button aria-label="Favorites">☆</button></div><div class="list"></div>'
  const search = el.querySelector('input'),
    cat = el.querySelector('select'),
    fav = el.querySelector('button'),
    box = el.querySelector('.list')
  function fill() {
    box.replaceChildren()
    for (const e of list) {
      const k = kind + ':' + e.id,
        star = stars.includes(k)
      if (
        (cat.value && cat.value !== String(e.category)) ||
        (fav.classList.contains('active') && !star) ||
        ![e.zh, e.en, e.id].join(' ').toLowerCase().includes(search.value.toLowerCase())
      )
        continue
      if (s.task?.equipment?.length && !s.task.equipment.includes(e.id)) continue
      const tile = document.createElement('div')
      tile.className = 'tile'
      tile.innerHTML =
        '<button draggable="true">' +
        icon(e.id) +
        esc(e[lang]) +
        '<small>' +
        (e.capacity ? e.capacity + ' mL' : '') +
        '</small></button><button class="star ' +
        (star ? 'active' : '') +
        '">' +
        (star ? '★' : '☆') +
        '</button>'
      tile.firstChild.ondragstart = (ev) => ev.dataTransfer.setData('text/plain', k)
      tile.firstChild.onclick = safe(() => {
        let { x, y } = canvas.center()
        let i = 0,
          px,
          py
        do {
          px = x + [0, 125, -125][i % 3]
          py = y + Math.ceil(Math.floor(i / 3) / 2) * 155 * (Math.floor(i / 3) % 2 ? -1 : 1)
          i++
        } while (s.items.some((a) => Math.abs(px - a.x) < 100 && Math.abs(py - a.y) < 125))
        drop(kind, e.id, px, py)
        if (i > 3) canvas.fit()
      })
      tile.lastChild.onclick = () => {
        stars = star ? stars.filter((x) => x !== k) : [...stars, k]
        setPref('atlasStars', stars)
        fill()
      }
      box.append(tile)
    }
    el.querySelector('small').textContent = box.children.length
  }
  search.oninput = cat.onchange = fill
  fav.onclick = () => {
    fav.classList.toggle('active')
    fill()
  }
  fill()
}
const labels = {
  add: ['加入', 'Add'],
  transfer: ['转移 / 滴定', 'Transfer / titrate'],
  filter: ['过滤', 'Filter'],
  distill: ['蒸馏', 'Distill'],
  heat: ['加热', 'Heat'],
  cool: ['冷却', 'Cool'],
  electrolyze: ['电解', 'Electrolyze'],
  wait: ['推进时间', 'Advance time'],
  stir: ['搅拌', 'Stir'],
  crystallize: ['结晶', 'Crystallize'],
  sample: ['采样', 'Sample'],
}
const num = (n) => (Number.isFinite(n) ? Number(n.toPrecision(5)) : '—')
const vessel = (a) => a && !a.stock && !a.load && eq(a.type)?.capacity
const linked = (a) =>
  a
    ? s.links
        .filter((p) => p.includes(a.id))
        .flat()
        .map(item)
        .filter((b) => b !== a && vessel(b))
    : []
const source = () => (vessel(current()) ? current() : linked(current())[0])
const name = (a) => eq(a.type)[lang] + ' ' + (s.items.indexOf(a) + 1)
function capacity(a) {
  if (read(a.v).volume > vessel(a) + 1e-7) throw Error(t('超过容量', 'Capacity exceeded'))
}
let stockPanel
const units = (e) => (e.phase === 's' ? ' mmol' : ' mL')
function renderStock(a) {
  const { id, open, remaining, capacity, c } = a.stock
  const e = chem(id)
  return {
    svg: stockIcon(e, { open, fraction: remaining / capacity, c }),
    label: id + ' · ' + num(remaining) + units(e) + (open ? t(' · 开', ' · Open') : ''),
  }
}
function renderLoad(a) {
  const e = chem(a.load.id)
  const color = a.load.solid
    ? appearance(e).color
    : read({ volume: 1, temp: 25, amounts: { H2O: 1000 / 18.015, [e.id]: a.load.c } }).color
  return { color, label: e.id + ' · ' + num(a.load.ml) + units(e) }
}
function freePosition() {
  const center = canvas.center()
  for (let i = 0; ; i++) {
    const x = center.x + [0, 132, -132][i % 3]
    const y = center.y + Math.ceil(Math.floor(i / 3) / 2) * 162 * (Math.floor(i / 3) % 2 ? -1 : 1)
    if (!s.items.some((a) => Math.abs(x - a.x) < 110 && Math.abs(y - a.y) < 130)) return { x, y }
  }
}
function placeStock(id, x, y, target) {
  const e = chem(id)
  if (!e || s.paused) return
  const info = stockInfo(s, e, lang)
  if (!info.allowed) return toast(info.reason)
  const existing = s.items.find((a) => a.stock?.id === id)
  const receiver = item(target) || source()
  const position = x == null ? null : { x, y }
  change(
    () => {
      let bottle = existing
      if (!bottle) {
        const p = position || freePosition()
        bottle = make('reagent', p.x, p.y)
        bottle.stock = issue(s, id)
        s.items.push(bottle)
      } else if (position) Object.assign(bottle, position)
      if (vessel(receiver)) bottle.receiver = receiver.id
      s.selected = [bottle.id]
    },
    id + ' · ' + t('领取试剂瓶', 'Select stock'),
  )
  stockPanel.used(id)
  if (!position) canvas.fit()
}
function stockInspector(el, a) {
  const batch = a.stock,
    e = chem(batch.id),
    meta = appearance(e)
  const title =
    '<div class="row"><b>' +
    e.id +
    ' · ' +
    esc(e[lang]) +
    '</b> ' +
    num(batch.remaining) +
    ' / ' +
    batch.capacity +
    units(e) +
    ' · ' +
    L(meta.form) +
    (e.phase === 'aq' ? ' · ' + batch.c + ' M' : '') +
    '</div>'
  if (!batch.open) {
    el.innerHTML =
      title +
      '<div class="row">' +
      (e.phase === 'aq' && batch.remaining === batch.capacity
        ? '<input id="conc" type="number" min="0.000001" max="20" step="any" value="' + batch.c + '"> mol/L'
        : '') +
      '<button class="primary" id="openStock">' +
      t('开瓶', 'Open bottle') +
      '</button>' +
      (s.mode === 'sandbox' && batch.remaining < batch.capacity
        ? '<button id="refill">' + t('补货', 'Refill') + '</button>'
        : '') +
      '</div><small>' +
      L(meta.container) +
      ' · ' +
      L(meta.tone) +
      ' · ' +
      t('仅限虚拟教学，禁止照做', 'Simulation only. Do not perform in real life.') +
      '</small>'
    on('#openStock', () =>
      change(() => unseal(a, +($('#conc')?.value ?? batch.c)), e.id + t(' 开瓶', ' Open')),
    )
    if ($('#refill')) on('#refill', () => change(() => restock(s, a), e.id + t(' 补货', ' Refill')))
    return
  }
  const first = defaultTool(e)
  const available = s.items.filter(
    (i) => tools.includes(i.type) && !i.load && !Object.keys(i.v.amounts).length,
  )
  const options = available.map((i) => '<option value="' + i.id + '">' + name(i) + '</option>')
  const freshTools = tools
    .filter((k) => !available.some((i) => i.type === k))
    .map((k) => '<option value="new-' + k + '">＋ ' + eq(k)[lang] + '</option>')
  el.innerHTML =
    title +
    '<div class="row"><button id="closeStock">' +
    t('关瓶', 'Close') +
    '</button><select id="tool" aria-label="Tool">' +
    [...options, ...freshTools].join('') +
    '</select><input id="ml" type="number" step="any" min="0.000001" value="' +
    Math.min(batch.remaining, e.phase === 's' ? 1 : 10) +
    '">' +
    units(e) +
    '<button class="primary" id="draw">' +
    t('取样', 'Draw') +
    '</button></div><small>' +
    t('适用工具', 'Compatible tools') +
    ' · ' +
    meta.tools.map((k) => eq(k)[lang]).join(' / ') +
    '</small>'
  const select = $('#tool')
  select.value = available.find((i) => i.type === first)?.id || 'new-' + first
  select.onchange = () => {
    const type = item(select.value)?.type || select.value.slice(4)
    if (!meta.tools.includes(type))
      toast(t('工具不匹配，请使用', 'Use') + ' ' + meta.tools.map((k) => eq(k)[lang]).join(' / '))
    if (type === 'dropper') $('#ml').value = Math.min(1, batch.remaining)
  }
  on('#closeStock', () =>
    change(
      () => {
        batch.open = false
      },
      e.id + t(' 关瓶', ' Close'),
    ),
  )
  on('#draw', () => {
    const ml = +$('#ml').value
    const prev = item(select.value)
    const { x, y } = freePosition()
    const tool = prev || make(select.value.slice(4), x, y)
    change(
      () => {
        withdraw(a, tool, ml)
        if (!prev) s.items.push(tool)
        tool.receiver = s.task ? s.main : a.receiver
        tool.batch = a.id
        s.selected = [tool.id]
      },
      e.id + ' · ' + eq(tool.type)[lang] + ' ' + ml + units(e),
    )
    if (current()?.load) {
      stockPanel.used(e.id)
      canvas.fit()
    }
  })
}
function loadedInspector(el, tool) {
  const { id, c, ml } = tool.load
  const e = chem(id)
  const receivers = s.items.filter((i) => vessel(i) && (!s.task || i.id === s.main))
  el.innerHTML =
    '<div class="row"><b>' +
    name(tool) +
    ' · ' +
    id +
    '</b> ' +
    num(ml) +
    units(e) +
    (e.phase === 'aq' ? ' × ' + c + ' M' : '') +
    '</div><div class="row">' +
    (receivers.length
      ? '<select id="receiver">' +
        receivers.map((i) => '<option value="' + i.id + '">' + name(i) + '</option>').join('') +
        '</select><button class="primary" id="add">' +
        t('全部转入', 'Dispense all') +
        '</button>'
      : '<button id="newReceiver">＋ ' + t('添加烧杯', 'Add beaker') + '</button>') +
    '<button id="returnLoad">' +
    t('取消取样', 'Cancel draw') +
    '</button></div>'
  if ($('#newReceiver'))
    on('#newReceiver', () =>
      change(() => {
        const { x, y } = freePosition(),
          a = make('beaker', x, y)
        s.items.push(a)
        tool.receiver = a.id
      }),
    )
  if ($('#receiver')) {
    if (receivers.some((i) => i.id === tool.receiver)) $('#receiver').value = tool.receiver
    on('#add', () =>
      operate('add', { id, c, ml, tool: tool.type }, item($('#receiver').value), undefined, tool),
    )
  }
  on('#returnLoad', () =>
    change(
      () => {
        const b = item(tool.batch)?.stock || s.items.find((i) => i.stock?.id === id)?.stock || s.reserves[id]
        if (!b || b.c !== c || b.remaining + ml > capacityOf(e, s.task) + 1e-9)
          throw Error(
            t('原批次已更换或补满，请转入其他容器', 'Batch replaced or full. Dispense into a vessel.'),
          )
        b.remaining = Math.min(capacityOf(e, s.task), b.remaining + ml)
        delete tool.load
        s.selected = [s.items.find((i) => i.stock === b)?.id || tool.id]
      },
      id + t(' 取消取样', ' Cancel draw'),
    ),
  )
}
function operate(op, opts = {}, a = source(), dest, dosingTool) {
  if (!a) return toast(t('先选择容器或连接仪器', 'Select a vessel or link an instrument'))
  if (s.task && (a.id !== s.main || dest))
    return toast(t('任务只使用指定容器', 'Use only the assigned task vessel'))
  if (
    s.mode === 'exams' &&
    (opts.ml < 1e-6 || opts.ml > 100000 || opts.c < 1e-12 || opts.seconds > 86400 || s.actions.length >= 1000)
  )
    return toast(t('超过考核回放范围', 'Outside assessment replay range'))
  const label =
    L(labels[op]) +
    ' · ' +
    name(a) +
    ' ' +
    (opts.id || '') +
    ' ' +
    (opts.ml ?? opts.seconds ?? opts.temp ?? '') +
    (opts.ml
      ? chem(opts.id)?.phase === 's'
        ? ' mmol'
        : ' mL' + (opts.c && opts.id !== 'H2O' ? ' × ' + opts.c + ' mol/L' : '')
      : opts.seconds
        ? ' s'
        : opts.temp != null
          ? ' °C'
          : '') +
    (dest ? ' → ' + name(dest) : '')
  change(
    () => {
      const vessels = dest ? [a, dest] : [a]
      const previous = vessels.map((i) => read(i.v))
      if (op === 'sample') {
        s.samples.push({
          ...read(a.v),
          name: name(a),
          vesselId: a.id,
          t: elapsed() / 1000,
          error: eq(a.type).precision,
        })
      } else {
        if (op === 'add' && s.task) {
          const ids = new Set(s.actions.filter((x) => x.op === 'add').map((x) => x.id))
          if (
            ids.add(opts.id).size > s.task.limit ||
            (s.task.allowed?.length && !s.task.allowed.includes(opts.id))
          )
            throw Error(t('超出试剂限制', 'Reagent restriction'))
        }
        if (op === 'add') deliver(dosingTool, a)
        else act(a.v, op, opts, dest?.v)
        capacity(a)
        if (dest) capacity(dest)
      }
      s.selected = [a.id]
      if (op !== 'sample')
        return vessels.map((v, i) => ({
          id: v.id,
          events: phenomena(previous[i], v.v, op),
        }))
    },
    label,
    { op, ...opts },
  )
}
function inspector() {
  const el = $('#inspect'),
    a = source(),
    tool = current()
  if (s.selected.length === 1 && tool?.stock) return stockInspector(el, tool)
  if (s.selected.length === 1 && tool?.load) return loadedInspector(el, tool)
  if (['spoon', 'tweezers'].includes(tool?.type)) {
    el.textContent = t('请选中试剂瓶，开瓶后选择此工具取样', 'Open a stock bottle and select this tool.')
    return
  }
  if (!a || s.selected.length !== 1) {
    el.innerHTML =
      tool && s.selected.length === 1 ? name(tool) + ' · ' + t('连接到容器使用', 'Link to a vessel') : ''
    return
  }
  const r = read(a.v),
    spec = eq(a.type),
    connected = new Set([...linked(a), ...linked(tool)]),
    peers = s.items
      .filter((b) => b !== a && vessel(b))
      .sort((b, c) => Number(connected.has(c)) - Number(connected.has(b)))
  const ops = (tool === a ? spec : eq(tool.type)).ops.filter(
    (o) =>
      o !== 'add' &&
      (!['transfer', 'filter', 'distill'].includes(o) || (!s.task && peers.length)) &&
      !(s.mode === 'exams' && !s.task.id.startsWith('custom-')),
  )
  el.innerHTML =
    '<div class="row"><b>' +
    name(a) +
    '</b> ' +
    num(r.volume) +
    ' / ' +
    spec.capacity +
    ' mL ±' +
    spec.precision +
    ' · ' +
    num(r.temp) +
    ' °C · pH ' +
    num(r.pH) +
    ' (25 °C) · ' +
    num(r.mass) +
    ' g · Σ↑ ' +
    num(r.gas) +
    ' mmol · ↓ ' +
    num(r.solid) +
    ' g<button id="details">' +
    t('成分', 'Contents') +
    '</button></div><div class="row"><select id="operation">' +
    [...ops, 'sample'].map((o) => '<option value="' + o + '">' + L(labels[o]) + '</option>').join('') +
    '</select><span id="args"></span><button id="apply" class="primary">' +
    t('执行', 'Apply') +
    '</button></div><small>' +
    (r.simulatedSeconds ? t('模拟时间 ', 'Simulated time ') + num(r.simulatedSeconds) + ' s · ' : '') +
    esc(r.note) +
    '</small>'
  const recent = s.history
    .slice()
    .reverse()
    .flatMap((step) => step.effects || [])
    .find((d) => d.id === a.id)
  if (recent?.events.length) {
    const button = document.createElement('button')
    button.id = 'playEffect'
    button.textContent = t('重播粒子', 'Replay particles')
    button.onclick = () => {
      motion.play(a.id, recent.events, true)
      canvas.render()
    }
    $('#apply').after(button)
  }
  on('#details', () => {
    const events = (a.v.events || []).filter((e) => e.productAmounts)
    const rows = Object.entries(r.amounts)
      .map(([k, n]) => {
        const phases = []
        if (r.dissolved[k])
          phases.push(
            t('液相', 'Liquid') +
              ' ' +
              num(r.dissolved[k]) +
              ' mmol · ' +
              num(r.concentrations[k]) +
              ' mol/L',
          )
        if (r.solids[k]) phases.push(t('固相', 'Solid') + ' ' + num(r.solids[k]) + ' mmol')
        if (r.released[k]) phases.push(t('累计逸出', 'Released') + ' ' + num(r.released[k]) + ' mmol')
        return '<p><b>' + esc(k) + ' · ' + num(n) + ' mmol</b><br>' + phases.join('<br>') + '</p>'
      })
      .join('')
    const products = events.flatMap((e) =>
      Object.entries(e.productAmounts)
        .filter(([k]) => k !== 'H2O')
        .map(([k, n]) => ({ k, n })),
    )
    const summary = events
      .map(
        (e) =>
          '<p><b>' +
          esc(e.equation) +
          '</b><br>' +
          t('计量限制物', 'Stoichiometric limit') +
          ' · ' +
          esc(e.limiting.join(', ')) +
          ' · ' +
          t('转化', 'Conversion') +
          ' ' +
          num(e.conversion) +
          '%<br>' +
          Object.entries(e.productAmounts)
            .map(([k, n]) => esc(k) + ' ' + num(n) + ' mmol')
            .join(' · ') +
          '</p>',
      )
      .join('')
    const form = products.length
      ? '<p>' +
        t('按本步生成量计算回收率，输入实收质量', 'Recovery relative to this step. Enter recovered mass') +
        '</p><div class="row"><select id="product">' +
        products
          .map(
            ({ k, n }, i) =>
              '<option value="' + i + '">' + esc(k) + ' · ' + num(n * chem(k).M) + ' mg</option>',
          )
          .join('') +
        '</select><input type="number" id="actual" min="0" placeholder="mg"><output id="yield"></output></div>'
      : ''
    modal(name(a), summary + form + rows)
    if (products.length)
      $('#product').onchange = $('#actual').oninput = () => {
        const { k, n } = products[+$('#product').value],
          value = $('#actual').valueAsNumber
        $('#yield').textContent = value >= 0 ? num((100 * value) / (n * chem(k).M)) + ' %' : '—'
      }
  })
  const sel = $('#operation')
  const recommended = s.task?.solution?.[s.actions.filter((a) => a.op !== 'sample').length]?.op
  if (ops.includes(recommended)) sel.value = recommended
  else if (ops.includes(lastOp)) sel.value = lastOp
  sel.onchange = () => {
    const o = (lastOp = sel.value),
      flow = ['transfer', 'filter', 'distill'].includes(o),
      temp = ['heat', 'cool'].includes(o)
    $('#args').innerHTML =
      (flow
        ? '<select id="dest">' +
          peers
            .map(
              (b) =>
                '<option value="' + b.id + '">' + (connected.has(b) ? '↔ ' : '') + name(b) + '</option>',
            )
            .join('') +
          '</select>'
        : '') +
      (flow || temp || ['wait', 'electrolyze'].includes(o)
        ? '<input id="amount" type="number" step="any" value="' +
          (flow ? (a.type === 'burette' ? 0.1 : 10) : temp ? (o === 'heat' ? 60 : 5) : 60) +
          '"> ' +
          (flow ? 'mL' : temp ? '°C' : 's')
        : '')
  }
  sel.onchange()
  on('#apply', () => {
    const o = sel.value,
      n = $('#amount')?.valueAsNumber,
      d = item($('#dest')?.value)
    if ($('#dest') && !d) throw Error(t('请放置接收容器', 'Add a receiving vessel'))
    operate(
      o,
      d ? { ml: n } : ['heat', 'cool'].includes(o) ? { temp: n } : $('#amount') ? { seconds: n } : {},
      a,
      d,
    )
    // Keep the chosen receiver and increment for repeated aliquots, even after a rejected pour.
    if (d && $('#operation')?.value === o && $('#dest')) {
      $('#dest').value = d.id
      $('#amount').value = String(n)
    }
  })
}
let lastOp = 'transfer'
function choose() {
  modal(
    t('实验模式', 'Lab mode'),
    '<div class="row"><button id="tutorial" class="primary">' +
      t('新手教程', 'Beginner tutorial') +
      ' · 5–8 min</button><button id="challenge">' +
      t('未知浓度', 'Unknown concentration') +
      '</button><button id="classroom">' +
      t('化学课堂工具包', 'Classroom toolkit') +
      '</button>' +
      (hasPractice()
        ? '<button id="resumePractice">' +
          t('独立练习 · 打开存档', 'Independent practice · Open save') +
          '</button>'
        : '') +
      Object.keys(modes).filter(k => k === 'sandbox' || catalog[k]?.length)
        .map((k) => '<button id="' + k + '">' + L(modes[k]) + '</button>')
        .join('') +
      '<button id="edit">＋ ' +
      t('编辑模板', 'Templates') +
      '</button></div><div id="choices"></div>',
  )
  if (challengeAvailable) on('#challenge', () => challenge(lang, choose, close))
  else $('#challenge').remove()
  on('#classroom', () => classroom(modal(t('化学课堂工具包', 'Classroom toolkit')), lang, choose))
  on('#tutorial', () => {
    close()
    tutorial(lang, choose, (language, exit) => practice(language, choose, exit, true))
  })
  if ($('#resumePractice')) on('#resumePractice', () => practice(lang, choose, close))
  on('#sandbox', () => start())
  on('#edit', () =>
    editor(modal(t('实验编辑器', 'Editor')), {
      lang,
      start: (task) => start(task, undefined, task.mode),
      equipment,
      chemicals,
    }),
  )
  for (const [k, list] of Object.entries(catalog))
    if (list.length) on('#' + k, () => {
      const badges = new Map(pref('atlasProgress', []).map((x) => [x.id, x.stars]))
      $('#choices').innerHTML = list
        .map(
          (a, i) =>
            '<button class="choice" data-index="' +
            i +
            '">' +
            a.id +
            '　' +
            esc(L(a.title)) +
            ' <small>' +
            esc(a.topic) +
            ' ' +
            '★'.repeat(badges.get(a.id) || 0) +
            '</small></button>',
        )
        .join('')
      $('#choices').onclick = safe((e) => {
        let a = list[e.target.closest('button')?.dataset.index]
        if (a) start(a, undefined, k)
      })
    })
}
function start(task, seed, mode = task ? 'exams' : 'sandbox') {
  const next = fresh()
  if (task) {
    const type = task.equipment?.length ? task.equipment.find((k) => eq(k)?.capacity) : 'beaker'
    if (!type) throw Error(t('需要容器', 'A vessel is required'))
    const a = make(type, 0, 0)
    for (const d of task.initial) {
      act(a.v, 'add', d)
      capacity(a)
    }
    Object.assign(next, { task, seed: seed ?? uid(), mode, main: a.id, items: [a], selected: [a.id] })
  }
  if (s.items.length) {
    try {
      store.put('Auto · ' + s.mode, s)
    } catch (err) {
      if (!confirm(t('无法保存当前实验。仍要离开吗？', 'Unable to save the current session. Leave anyway?')))
        return
    }
  }
  close()
  motion.stop()
  s = next
  undo = []
  result = null
  init()
  store.save(s)
  if (task) brief()
}
function taskbar() {
  const a = s.task,
    el = $('#task')
  if (!a) {
    el.replaceChildren()
    return
  }
  el.innerHTML =
    '<button id="brief">' +
    esc(L(a.title)) +
    '</button><small id="clock"></small><button class="primary" id="grade">' +
    t('核验', 'Check') +
    '</button>'
  on('#brief', brief)
  on('#grade', grade)
}
setInterval(() => {
  if ($('#clock')) $('#clock').textContent = Math.floor(elapsed() / 1000) + 's'
}, 500)
function brief() {
  const a = s.task,
    g = a.goal
  modal(
    L(a.title),
    '<small>' +
      t(
        '仅限虚拟教学。颜色、气体与反应条件为简化示意，请勿据此操作真实化学品。',
        'Virtual only. Colours, gases and conditions are simplified. Do not use as real laboratory instructions.',
      ) +
      '</small><p>' +
      t('起始', 'Start') +
      ' · ' +
      a.initial
        .map(
          (x) =>
            esc(x.id) +
            ' ' +
            (chem(x.id).phase === 's'
              ? num(x.ml * x.c) + ' mmol'
              : x.ml + ' mL' + (x.id === 'H2O' ? '' : ' × ' + x.c + ' mol/L')),
        )
        .join(' + ') +
      '</p><b>' +
      esc(g.key) +
      ' → ' +
      g.target +
      ' ± ' +
      num(g.tolerance) +
      ' ' +
      ({ volume: 'mL', temp: '°C', solid: 'g', mass: 'g', pH: '' }[g.key] ?? 'mmol') +
      '</b><p>' +
      t('可追加种类', 'Distinct additions') +
      ' ≤ ' +
      a.limit +
      ' · ' +
      esc(a.allowed.join(', ')) +
      '</p>' +
      (a.id === 'L05'
        ? '<p>' +
          t('同时核对混合后的浓度，容差 ±2.5%。', 'Also check the final concentration within ±2.5%.') +
          '</p>'
        : '') +
      (a.id === 'L17'
        ? '<p>' +
          t('同时核对剩余氧化物的量，容差 ±2.5%。', 'Also check the residual oxide within ±2.5%.') +
          '</p>'
        : '') +
      (s.mode === 'lessons' && a.solution?.length > 1
        ? '<p>' +
          t(
            '核验包含各段操作条件。可分次完成每一段。',
            'Checks include each stage and its conditions. Smaller portions are welcome.',
          ) +
          '</p>'
        : '') +
      ['principle', 'steps', 'variables', 'measurement', 'analysis', 'quiz']
        .map((k) => '<p>' + esc(L(a[k])) + '</p>')
        .join('') +
      (a.id.startsWith('custom-') && a.seconds && s.mode !== 'exams'
        ? '<p>' + t('时限', 'Time limit') + ' ' + a.seconds + ' s</p>'
        : '') +
      (s.mode === 'exams'
        ? '<p>' +
          t('操作前后各记录一次。速度分时限', 'Sample before and after. Speed window') +
          ' ' +
          a.seconds +
          ' s</p>'
        : '') +
      '<button class="primary" id="go">' +
      t('开始操作', 'Continue') +
      '</button>',
  )
  on('#go', close)
}
function grade() {
  const a = s.task,
    g = a.goal,
    r = read(item(s.main).v),
    { value: v, success, gap } = evaluateGoal(a, s.actions, r)
  const timedOut = a.id.startsWith('custom-') && a.seconds > 0 && elapsed() > a.seconds * 1000
  const ok = !(timedOut && s.mode !== 'exams') && success
  const puzzle = s.mode === 'puzzles'
  modal(
    L(a.title),
    '<b>' +
      esc(g.key) +
      ' · ' +
      num(v) +
      ' / ' +
      g.target +
      ' ± ' +
      num(g.tolerance) +
      '</b><p>' +
      (ok
        ? t('达标', 'Target met')
        : t('未达标，检查操作、限量试剂及偏差', 'Review operations, limiting reagent and deviation') +
          ' Δ ' +
          num(v === null ? null : v - g.target)) +
      '</p>',
  )
  if (gap) {
    const hint = {
      concentration: ['核对混合总体积和最终浓度。', 'Check total volume and final concentration.'],
      excess: ['检查剩余固体的量。', 'Check how much solid remains.'],
      increments: [
        '检查各段累计体积和题设浓度。',
        'Check cumulative volumes and the specified concentration.',
      ],
      duration: ['按题卡分段推进时间并比较增量。', 'Use the stated time intervals and compare increments.'],
      temperature: ['检查计时期间的温度。', 'Check the temperature during the timed interval.'],
      sequence: ['检查题卡操作的顺序和各段条件。', 'Check the order and conditions of each stage.'],
    }
    body.innerHTML += '<p id="procedureGap">' + L(hint[gap]) + '</p>'
  }
  if (timedOut && s.mode !== 'exams')
    body.innerHTML += '<p>' + t('已超过模板时限', 'Template time exceeded') + '</p>'
  if (puzzle) {
    const steps = s.actions.filter((x) => x.op !== 'sample').length
    const used = new Set(s.actions.filter((x) => x.op === 'add').map((x) => x.id))
    if (!ok) {
      const why = !steps
        ? t('尚未操作', 'No action yet')
        : v > g.target
          ? t('超过目标，撤销并减小末次用量', 'Overshoot. Undo and reduce the last dose.')
          : used.size >= a.limit && v === 0
            ? t(
                '试剂名额已用完，未检出目标。请检查反应路径。',
                'No target detected and no new stock types left. Review the reaction path.',
              )
            : t('低于目标，核对剩余物质与计量比。', 'Below target. Check remaining amounts and ratios.')
      body.innerHTML +=
        '<p>' +
        why +
        '</p><p>' +
        (r.simulatedSeconds ? t('模拟时间 ', 'Simulated time ') + num(r.simulatedSeconds) + ' s · ' : '') +
        esc(r.note) +
        '</p><p>' +
        Object.entries(r.amounts)
          .map(([k, n]) => esc(k) + ' ' + num(n) + ' mmol')
          .join(' · ') +
        '</p>'
    }
    const stars = ok
      ? 1 +
        Number(steps <= (a.solution?.length || a.limit) + 1) +
        Number(Math.abs(v - g.target) <= g.tolerance / 2)
      : 0
    if (ok) {
      const record = pref('atlasProgress', [])
      const index = record.findIndex((x) => x.id === a.id)
      if (index < 0) record.push({ id: a.id, stars })
      else record[index].stars = Math.max(record[index].stars, stars)
      setPref('atlasProgress', record)
    }
    body.innerHTML +=
      '<h2>' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</h2><p>' + esc(L(a.analysis)) + '</p>'
    return
  }
  if (!a.answer?.some(x => x.trim()) && s.mode === 'lessons') return
  body.innerHTML +=
    '<p>' +
    esc(L(a.quiz)) +
    '</p><div class="row"><input id="answer"><button id="submit">' +
    t('提交', 'Submit') +
    '</button></div><div id="points"></div>'
  on('#submit', () => {
    const answer = $('#answer').value
    if (s.mode === 'lessons') {
      const norm = (x) => x.normalize('NFKC').trim().toLowerCase().replace(/∶/g, ':').replace(/\s+/g, '')
      const hit =
        answer.trim() &&
        a.answer.some((x) => norm(x) === norm(answer) || (Number.isFinite(+x) && +x === +answer))
      $('#points').textContent =
        (hit ? '✓ ' : t('核对作答 · ', 'Compare · ')) +
        t('参考答案', 'Reference answer') +
        ' · ' +
        L(a.answer)
      return
    }
    const time = elapsed() / 1000,
      b = score(a, s.actions, time, answer)
    result = { taskId: a.id, seed: s.seed, actions: clone(s.actions), elapsed: time, answer }
    $('#points').innerHTML =
      '<p>' +
      t('练习评分，非官方', 'Practice score, unofficial') +
      ' · ' +
      b.total +
      '</p>' +
      t('准确度 / 操作 / 分析 / 速度', 'Accuracy / Procedure / Analysis / Speed') +
      ' · ' +
      [b.accuracy, b.procedure, b.analysis, b.speed].join(' / ') +
      ' <button id="ranking">' +
      t('竞技榜', 'Rankings') +
      '</button>'
    if (exams.length) on('#ranking', races)
    else $('#ranking').remove()
  })
}
function races() {
  modal(t('竞技', 'Competition'), '<div id="races"></div>')
  race($('#races'), { lang, start, result })
}
function saveMenu() {
  const slots = store.slots()
  modal(
    t('独立存档', 'Sessions'),
    '<div class="row"><input id="slot" value="' +
      new Date().toISOString().slice(0, 19) +
      '"><button id="put">' +
      t('保存', 'Save') +
      '</button><button id="recover">' +
      t('恢复上个自动存档', 'Previous autosave') +
      '</button></div>' +
      slots
        .map(
          (k, i) =>
            '<div class="row"><button id="get' +
            i +
            '">' +
            esc(k) +
            '</button><button id="remove' +
            i +
            '">×</button></div>',
        )
        .join(''),
  )
  const load = (x) => {
    if (!x) throw Error(t('未找到', 'Not found'))
    motion.stop()
    s = { ...fresh(), ...x }
    result = null
    undo = []
    close()
    init()
    store.save(s)
  }
  on('#recover', () => load(store.recover()))
  on('#put', () => {
    const k = $('#slot').value
    if (!slots.includes(k) || confirm(t('覆盖？', 'Overwrite?'))) {
      store.put(k, s)
      saveMenu()
    }
  })
  slots.forEach((k, i) => {
    on('#get' + i, () => load(store.get(k)))
    on('#remove' + i, () => {
      if (confirm(t('删除？', 'Delete?'))) {
        store.remove(k)
        saveMenu()
      }
    })
  })
}
function replay(index) {
  const h = s.history[index]
  if (!h) return
  modal(
    h.label,
    '<div id="preview" style="height:55vh;position:relative;pointer-events:none"></div><input id="scrub" type="range" min="0" max="' +
      (s.history.length - 1) +
      '" value="' +
      index +
      '" style="width:100%"><button id="back">' +
      t('返回报告', 'Report') +
      '</button>',
  )
  const replayMotion = particleLayer($('#preview'), () => lang)
  for (const { id, events } of h.effects || []) replayMotion.play(id, events)
  const p = (preview = mount($('#preview'), {
    motion: replayMotion,
    renderStock,
    renderLoad,
    get: () => h,
    read,
    lang: () => lang,
    create,
    select: () => {},
    change: () => {},
    drop: () => {},
  }))
  p.render()
  $('#scrub').onchange = (e) => replay(+e.target.value)
  on('#back', () => $('#report').click())
}
let viewTimer
function scheduleViewSave() {
  clearTimeout(viewTimer)
  viewTimer = setTimeout(() => {
    viewTimer = 0
    store.save(s)
  }, 220)
}
window.addEventListener('pagehide', () => {
  if (viewTimer) store.save(s)
})
function render(save = true) {
  top()
  canvas.render()
  inspector()
  taskbar()
  if (save) stockPanel?.refresh()
  if (save) store.save(s)
}
function init() {
  document.documentElement.lang = lang
  equipmentWarehouse()
  stockPanel?.destroy()
  stockPanel = warehouse($('#chemical'), {
    lang,
    stocks: chemicals,
    info: (e) => stockInfo(s, e, lang),
    place: safe((id, cx, cy) => {
      const p = cx == null ? null : canvas.clientToWorld(cx, cy)
      placeStock(id, p?.x, p?.y)
    }),
  })
  render(false)
}
init()
if (
  document.querySelector('script[type=module]') &&
  location.protocol !== 'file:' &&
  'serviceWorker' in navigator
)
  navigator.serviceWorker
    .register('./sw.js')
    .catch(() => toast(t('离线缓存未启用', 'Offline cache unavailable')))
