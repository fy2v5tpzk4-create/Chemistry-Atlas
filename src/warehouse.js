import { appearance, stockIcon } from './art.js'
import { periodic, elements } from './periodic.js'

const phases = {
  aq: ['水溶液', 'Aqueous'],
  l: ['液体', 'Liquid'],
  s: ['固体', 'Solid'],
  g: ['气体', 'Gas'],
}
const plain = (s) => String(s).normalize('NFKC').trim().toLowerCase()
const elementNames = new Map()
for (const { symbol, zh, en } of elements) {
  for (const key of [symbol, zh, en]) elementNames.set(plain(key), symbol)
}
const inventory = (e) => e.atoms || Object.fromEntries((e.id.match(/[A-Z][a-z]?/g) || []).map((s) => [s, 1]))
// Exact symbols distinguish cobalt (Co) from C and O. Multiple element words imply intersection.
export function matchesStock(e, query) {
  const atoms = inventory(e)
  const a = appearance(e)
  const text = plain(
    [e.en, e.zh, e.id, e.category, ...phases[e.phase], ...a.tone, ...a.kind, ...a.form, ...a.container].join(' '),
  )
  return query
    .normalize('NFKC')
    .split(/[\s,，、+]+/)
    .every((word) => {
      if (!word) return true
      const token = plain(word)
      const symbol = elementNames.get(token)
      if (symbol && (word === symbol || token !== plain(symbol))) return Boolean(atoms[symbol])
      if (['aq', 's', 'g', 'l'].includes(token) && word === token) return token === e.phase
      return text.includes(token) || (symbol && Boolean(atoms[symbol]))
    })
}

function readList(key, fallback = []) {
  try {
    const values = JSON.parse(localStorage.getItem('public.' + key))
    if (Array.isArray(values)) return values.filter((v) => typeof v === 'string')
  } catch {}
  return fallback
}
function writeList(key, list) {
  try {
    localStorage.setItem('public.' + key, JSON.stringify(list))
  } catch {}
}
const node = (tag, cls, label) => {
  const el = document.createElement(tag)
  el.className = cls
  if (label != null) el.textContent = label
  return el
}
const digits = (n) => (Number.isFinite(n) ? String(+n.toPrecision(6)) : '—')

export function warehouse(el, { lang, stocks, info, place }) {
  const L = (zh, en) => (lang === 'zh' ? zh : en)
  const fKey = 'atlasStockFavorites'
  const old = readList('atlasStars')
    .filter((s) => s.startsWith('chemical:'))
    .map((s) => s.slice(9))
  let favorites = new Set(readList(fKey, old)),
    recent = readList('atlasRecentStocks')
  const panel = node('div', 'w-head')
  const title = node('strong', '', L('试剂', 'Reagents'))
  const count = node('small', 'w-count')
  const open = node('button', 'w-open', L('周期表', 'Elements'))
  open.id = 'open-periodic'
  open.setAttribute('aria-expanded', 'false')
  panel.append(title, count, open)
  const search = node('input', 'w-query')
  search.type = 'search'
  search.placeholder = L('名称、化学式、元素…', 'Name, formula, elements…')
  search.setAttribute('aria-label', search.placeholder)
  const filters = node('div', 'w-controls')
  const category = node('select', 'w-cat')
  const state = node('select', 'w-state')
  const addOption = (control, key, text) => control.add(new Option(text, key))
  category.setAttribute('aria-label', L('分类', 'Category'))
  state.setAttribute('aria-label', L('状态', 'Phase'))
  addOption(category, '', L('分类', 'Group'))
  for (const cat of new Set(stocks.map((e) => e.category).filter(Boolean))) {
    const [zh, en] = cat.split(' · ')
    addOption(category, cat, L(zh, en || zh))
  }
  addOption(state, '', L('状态', 'Phase'))
  for (const [key, pair] of Object.entries(phases)) addOption(state, key, L(...pair))
  const group = node('div', 'w-tabs')
  const tabs = [L('全部', 'All'), L('★ 收藏', '★ Saved'), L('最近', 'Recent')].map((text, i) => {
    const b = node('button', '', text)
    b.onclick = () => {
      mode = i
      refresh()
    }
    group.append(b)
    return b
  })
  filters.append(category, state)
  const box = node('div', 'w-list')
  const empty = node('small', 'w-empty', L('暂无匹配的试剂', 'No matching reagents'))
  el.replaceChildren(panel, search, filters, group, box)
  let mode = 0,
    popup = null,
    active = null
  const cache = new Map()
  function close() {
    popup?.remove()
    popup = null
    open.setAttribute('aria-expanded', 'false')
  }
  function outside(event) {
    if (popup && !popup.contains(event.target) && !open.contains(event.target)) close()
  }
  function escape(event) {
    if (event.key === 'Escape') close()
  }
  document.addEventListener('pointerdown', outside)
  document.addEventListener('keydown', escape)
  const hideDuringDrag = () => popup?.classList.add('w-dragging')
  function cancel() {
    active?.preview?.remove()
    active = null
    popup?.classList.remove('w-dragging')
  }
  function bindDrag(button, e) {
    let suppressUntil = 0
    button.onclick = () => {
      if (performance.now() < suppressUntil) return
      close()
      place(e.id)
    }
    button.ondragstart = (ev) => {
      if (active || button.disabled) return ev.preventDefault()
      ev.dataTransfer.setData('text/plain', 'chemical:' + e.id)
      ev.dataTransfer.effectAllowed = 'copy'
      const sourcePopup = popup
      requestAnimationFrame(() => {
        if (sourcePopup === popup) hideDuringDrag()
      })
    }
    button.ondragend = close
    button.onpointerdown = (ev) => {
      if (ev.pointerType === 'mouse' || active || button.disabled || !ev.isPrimary) return
      active = { pointer: ev.pointerId, x: ev.clientX, y: ev.clientY }
      button.setPointerCapture(ev.pointerId)
    }
    button.onpointermove = (ev) => {
      if (active?.pointer !== ev.pointerId) return
      if (!active.preview) {
        if (Math.hypot(ev.clientX - active.x, ev.clientY - active.y) < 9) return
        hideDuringDrag()
        active.preview = node('div', 'w-preview')
        active.preview.append(button.querySelector('svg').cloneNode(true))
        document.body.append(active.preview)
      }
      active.preview.style.transform = 'translate(' + (ev.clientX - 42) + 'px,' + (ev.clientY - 68) + 'px)'
    }
    button.onpointercancel = button.onlostpointercapture = (ev) => {
      if (active?.pointer === ev.pointerId) cancel()
    }
    button.onpointerup = (ev) => {
      if (active?.pointer !== ev.pointerId) return
      const dragged = Boolean(active.preview)
      cancel()
      if (!dragged) return
      suppressUntil = performance.now() + 450
      const { clientX: x, clientY: y } = ev
      const bounds = document.getElementById('canvas').getBoundingClientRect()
      if (x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom) {
        close()
        place(e.id, x, y)
      }
    }
  }
  function card(e) {
    const tile = node('div', 'tile w-stock')
    tile.dataset.id = e.id
    const b = node('button', 'w-bottle')
    const image = node('span', 'w-illustration')
    const formula = node('b', 'w-formula')
    for (const token of e.id.split(/(\d+)/)) {
      if (!token) continue
      if (/^\d/.test(token) && !formula.textContent.endsWith('·')) formula.append(node('sub', '', token))
      else formula.append(token)
    }
    const text = node('span', 'w-copy')
    const details = node('small', 'w-details')
    const amount = node('small', 'w-amount')
    const star = node('button', 'w-star')
    const a = appearance(e)
    const form = L(...a.form)
    const kind = L(...a.kind)
    text.append(formula, node('span', 'w-name', L(e.zh, e.en)), node('small', 'w-alt', L(e.en, e.zh)))
    b.append(image, text, details, amount)
    tile.append(b, star)
    bindDrag(b, e)
    let previous
    tile.update = () => {
      const { remaining, capacity, c, allowed, reason, deployed } = info(e)
      const favorite = favorites.has(e.id)
      const stamp = [remaining, capacity, c, allowed, reason, deployed, favorite].join('|')
      if (previous === stamp) return
      previous = stamp
      b.disabled = !allowed
      b.draggable = allowed
      b.title = allowed ? L('点击或拖动至画布', 'Tap or drag onto canvas') : reason || ''
      star.setAttribute('aria-label', L('收藏 ', 'Save ') + e.id)
      star.setAttribute('aria-pressed', String(favorite))
      star.textContent = favorite ? '★' : '☆'
      image.innerHTML = stockIcon(e, { fraction: capacity ? remaining / capacity : 1, c })
      const concentration = e.phase === 'aq' ? digits(c) + ' mol/L' : ''
      details.textContent = [...new Set([kind, form, concentration].filter(Boolean))].join(' · ')
      amount.textContent =
        e.phase === 'g'
          ? L('仅模拟产物', 'Product only')
          : !allowed && reason
            ? reason
            : (deployed ? L('画布', 'Canvas') : L('库存', 'Stock')) +
              '  ' +
              digits(remaining) +
              ' / ' +
              digits(capacity) +
              (e.phase === 's' ? ' mmol' : ' mL')
    }
    tile.update()
    star.onclick = () => {
      if (favorites.has(e.id)) favorites.delete(e.id)
      else favorites.add(e.id)
      writeList(fKey, [...favorites])
      tile.update()
      refresh()
    }
    return tile
  }
  open.onclick = () => {
    if (popup) return close()
    popup = node('div', 'w-popup')
    document.body.append(popup)
    open.setAttribute('aria-expanded', 'true')
    periodic(popup, { lang, stocks, card, close })
  }
  function refresh() {
    const list = stocks.filter((e) => {
      const access = info(e)
      return (
        (access.allowed || (e.phase === 'g' && access.visible)) &&
        (!category.value || category.value === e.category) &&
        (!state.value || state.value === e.phase) &&
        (!mode || (mode === 1 ? favorites.has(e.id) : recent.includes(e.id))) &&
        (!search.value || matchesStock(e, search.value))
      )
    })
    if (mode === 2) list.sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id))
    tabs.forEach((t, i) => t.setAttribute('aria-pressed', String(i === mode)))
    count.textContent = String(list.length)
    const next = list.map((e) => {
      if (!cache.has(e.id)) cache.set(e.id, card(e))
      const t = cache.get(e.id)
      t.update()
      return t
    })
    if (!next.length) next.push(empty)
    if (box.childElementCount !== next.length || next.some((t, i) => box.children[i] !== t))
      box.replaceChildren(...next)
    popup?.querySelectorAll('.w-stock').forEach((tile) => tile.update?.())
  }
  const observer = new MutationObserver(() => {
    if (el.hidden) close()
  })
  observer.observe(el, { attributes: true, attributeFilter: ['hidden'] })
  search.oninput = category.onchange = state.onchange = refresh
  refresh()
  return {
    refresh,
    used(id) {
      recent = [id, ...recent.filter((k) => k !== id)].slice(0, 24)
      writeList('atlasRecentStocks', recent)
      if (mode === 2) refresh()
    },
    destroy() {
      cancel()
      close()
      observer.disconnect()
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    },
  }
}
