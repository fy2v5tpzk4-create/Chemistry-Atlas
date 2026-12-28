import { chemicals, act, read } from './engine.js'
import { appearance } from './art.js'
import { equipment } from './canvas.js'

const catalog = new Map(chemicals.map((e) => [e.id, e]))
const fail = (message) => {
  throw new RangeError(message)
}
const known = (id) => catalog.get(id) || fail('未收录 / Unknown stock')
const limits = { spoon: 5, tweezers: 5, cylinder: 100, pipette: 25, dropper: 2 }
export const tools = Object.keys(limits)
export function defaultTool(e) {
  return e.phase === 's' ? appearance(e).tools[0] : 'cylinder'
}
export function capacityOf(e, task) {
  if (e.phase === 'g') return 0
  if (task) return e.phase === 's' ? 10 : 100
  return e.phase === 's' ? 25 : 250
}
export function stockInfo(state, e, lang = 'zh') {
  const deployed = state.items.find((x) => x.stock?.id === e.id)
  const record = deployed?.stock || state.reserves?.[e.id]
  const task = state.task,
    capacity = capacityOf(e, task)
  let reason = ''
  const text = (a, b) => (lang === 'zh' ? a : b)
  if (!capacity) reason = text('仅模拟产物', 'Product only')
  else if (task) {
    const ids = new Set([
      ...Object.keys(state.reserves || {}),
      ...state.items.filter((x) => x.stock).map((x) => x.stock.id),
      ...state.actions.filter((x) => x.op === 'add').map((x) => x.id),
    ])
    if (task.allowed?.length && !task.allowed.includes(e.id))
      reason = text('本任务未授权', 'Not allowed in this task')
    else if (!ids.has(e.id) && ids.size >= task.limit) reason = text('已达到领取上限', 'Stock type limit reached')
  }
  return {
    id: e.id,
    capacity,
    remaining: record?.remaining ?? capacity,
    c: record?.c ?? (e.id === 'Ca(OH)2' ? 0.01 : e.phase === 'aq' ? 0.1 : 1),
    allowed: !reason,
    reason,
    deployed: Boolean(deployed),
    visible: !task,
  }
}
export function issue(state, id) {
  const info = stockInfo(state, known(id))
  if (!info.allowed || info.deployed) fail('无法领取 / Cannot issue this bottle')
  const { capacity, remaining, c } = info
  delete state.reserves[id]
  return { id, capacity, remaining, c, open: false }
}
// Called inside the same transaction as a delete, so closing a bottle never issues fresh stock.
export function returnRemoved(state, previous) {
  for (const old of previous) {
    if ((!old.stock && !old.load) || state.items.some((x) => x.id === old.id)) continue
    if (old.load) fail('请先转移工具中的样品 / Dispense the sample first')
    state.reserves[old.stock.id] = { remaining: old.stock.remaining, c: old.stock.c }
  }
}
export function restock(state, bottle) {
  if (state.mode !== 'sandbox' || state.task || bottle.stock.open)
    fail('仅沙盒关瓶后可补货 / Close the bottle in sandbox to restock')
  bottle.stock.remaining = bottle.stock.capacity
}
function checkConcentration(e, c) {
  if (!Number.isFinite(c) || c < 1e-6 || c > 20 || (e.phase !== 'aq' && c !== 1))
    fail('无效浓度 / Invalid concentration')
  if (e.phase === 'aq') {
    // The saturation check for these salts needs the excluded tables.
    if (['NaCl', 'KCl', 'CuSO4', 'KNO3'].includes(e.id) && c !== 0.1)
      fail('公开快照仅支持此盐的默认库存浓度 / Default stock concentration only for this salt')
    // Apply the vessel's solubility model to a nominal 1 mL stock sample at 25 °C.
    const solids = read({ volume: 1, temp: 25, amounts: { [e.id]: c, H2O: 1000 / 18.015 } }).solid
    if (solids > 1e-9 || (e.id === 'Ca(OH)2' && c > 0.02))
      fail('超出 25 °C 溶液范围 / Above the 25 °C stock limit')
  }
}
export function unseal(bottle, c) {
  const stock = bottle.stock,
    e = known(stock.id)
  if (e.phase === 'aq') {
    checkConcentration(e, c)
    if (stock.remaining !== stock.capacity && stock.c !== c)
      fail('已启用的试剂不可更改浓度 / Batch concentration locked')
    stock.c = c
  }
  stock.open = true
}
export function validateDraw(id, tool, ml, c) {
  const e = known(id)
  if (!appearance(e).tools.includes(tool)) fail('工具不匹配 / Incompatible tool')
  if (!Number.isFinite(ml) || ml < 1e-6 || ml > limits[tool])
    fail('工具量程 / Tool range ≤ ' + limits[tool] + (e.phase === 's' ? ' mmol' : ' mL'))
  checkConcentration(e, c)
}
export function withdraw(bottle, tool, ml) {
  const stock = bottle.stock
  if (!stock.open) fail('请先开瓶 / Open the bottle first')
  const { id, c } = stock
  validateDraw(id, tool.type, ml, c)
  if (tool.load || Object.keys(tool.v.amounts).length) fail('请使用空工具 / Use an empty tool')
  if (stock.remaining + 1e-10 < ml) fail('库存不足 / Insufficient stock')
  tool.load = { id, c, ml, solid: known(id).phase === 's' }
  stock.remaining = Math.max(0, stock.remaining - ml)
}
export function deliver(tool, target) {
  const payload = tool.load
  if (!payload) fail('工具为空 / Empty tool')
  const { id, ml, c } = payload
  validateDraw(id, tool.type, ml, c)
  const capacity = equipment.find((e) => e.id === target?.type)?.capacity
  if (!capacity || tool === target || target.load) fail('请选择接收容器 / Choose a receiver')
  const trial = { ...target.v, amounts: { ...target.v.amounts } }
  act(trial, 'add', { id, ml, c })
  if (read(trial).volume > capacity + 1e-9) fail('超过容量 / Capacity exceeded')
  target.v = trial
  delete tool.load
}
