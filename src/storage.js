// Each autosave commits a tiny pointer after writing an immutable revision.
// A crash or a simultaneous writer can leave an unreferenced revision. Such
// revisions are exposed as recovery slots instead of guessing which to delete.
const base = 'chemistry-atlas-public/'
const head = base + 'auto'
const revision = base + 'revision/'
const slot = base + 'slot/'
const orphan = '↺ '
const id = () =>
  Date.now().toString(36) +
  '-' +
  Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => n.toString(36)).join('-')
const warning = '保存失败，请检查浏览器存储权限及剩余空间。Save failed. Check storage permissions and free space.'
const conflict = '检测到其他标签页的更改，后续进度另存为 / Another tab changed this save. Continuing in '
const damaged = '存档损坏或版本不兼容 / Damaged or incompatible save'

function checksum(text) {
  let hash = 2166136261
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619)
  return hash >>> 0
}

function validate(state) {
  if (
    !state ||
    !Array.isArray(state.items) ||
    !state.items.every((item) => item && typeof item === 'object') ||
    ['links', 'selected', 'history', 'samples', 'actions'].some((k) => !Array.isArray(state[k]))
  ) {
    throw Error(damaged)
  }
  return state
}

function encode(state) {
  const json = JSON.stringify(validate(state), (_, value) => {
    if (typeof value === 'number' && !Number.isFinite(value)) throw Error(damaged)
    return value
  })
  return '{"version":2,"hash":' + checksum(json) + ',"state":' + json + '}'
}

function decode(raw) {
  if (!raw) return null
  const data = JSON.parse(raw)
  if (data.version === 2 && checksum(JSON.stringify(data.state)) === data.hash) return validate(data.state)
  // v1 used a single inline state, without revision metadata.
  if (data.version === 1 || (data.version == null && Array.isArray(data.items))) {
    const state = data.state ?? data
    return validate({
      links: [],
      selected: [],
      history: [],
      samples: [],
      actions: [],
      view: { x: 0, y: 0, scale: 1 },
      mode: 'sandbox',
      ...state,
    })
  }
  throw Error(damaged)
}

function pointers(raw) {
  if (raw == null) return {}
  const obj = JSON.parse(raw)
  if (
    obj.version === 2 &&
    typeof obj.current === 'string' &&
    (obj.previous == null || typeof obj.previous === 'string')
  )
    return obj
  return { legacy: decode(raw) }
}

function nameOf(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 100 || /[\u0000-\u001f]/.test(value))
    throw Error('无效名称 / Invalid save name')
  return value.trim()
}

export function openStore(onConflict = () => {}, storage) {
  const warn = (msg) => {
    try {
      onConflict(msg)
    } catch {}
  }
  try {
    storage ??= globalThis.localStorage
  } catch {}
  const read = (key) => storage.getItem(key)
  const write = (key, raw) => storage.setItem(key, raw)
  const forget = (key) => storage.removeItem(key)
  let observed = null,
    branch = null,
    valid = null,
    failed = false
  const seen = new Map()
  const keys = () => Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(Boolean)
  function inspect() {
    try {
      return pointers(read(head))
    } catch {
      return {}
    }
  }
  function dataAt(token) {
    try {
      return token ? decode(read(revision + token)) : null
    } catch {
      return null
    }
  }
  function recover() {
    const { previous } = inspect()
    return dataAt(previous)
  }
  function load() {
    branch = valid = null
    try {
      observed = read(head)
      const { current, previous, legacy } = pointers(observed)
      if (!current) return legacy ?? null
      const state = dataAt(current)
      if (state) {
        valid = current
        return state
      }
      const backup = dataAt(previous)
      if (backup) {
        valid = previous
        warn('已恢复上次存档 / Recovered previous autosave')
        return backup
      }
      throw Error(damaged)
    } catch {
      // Unsupported versions must never be overwritten on startup.
      observed = undefined
      warn(storage ? damaged : warning)
      return null
    }
  }
  function slots() {
    try {
      const { current, previous } = inspect()
      const names = []
      for (const key of keys()) {
        if (key.startsWith(slot)) {
          names.push(key.slice(slot.length))
          seen.set(key, checksum(read(key) ?? ''))
        }
        if (key.startsWith(revision)) {
          const token = key.slice(revision.length)
          if (token !== current && token !== previous && dataAt(token)) names.push(orphan + token)
        }
      }
      return names.sort()
    } catch {
      warn(warning)
      return []
    }
  }
  function keyFor(name) {
    name = nameOf(name)
    if (!name.startsWith(orphan)) return slot + name
    const token = name.slice(orphan.length)
    const { current, previous } = inspect()
    if ([current, previous].includes(token)) throw Error(damaged)
    return revision + token
  }
  function get(name) {
    const key = keyFor(name)
    const raw = read(key)
    seen.set(key, checksum(raw ?? ''))
    return decode(raw)
  }
  function unchanged(key) {
    const raw = read(key)
    return seen.has(key) ? seen.get(key) === checksum(raw ?? '') : raw == null
  }
  function remove(name) {
    const key = keyFor(name)
    if (key.startsWith(slot) && !unchanged(key)) throw Error('存档已更改 / Save changed')
    forget(key)
    seen.delete(key)
  }
  function putRaw(name, raw) {
    if (name.startsWith(orphan) || !unchanged(slot + name)) {
      name = 'Copy ' + id()
      write(slot + name, raw)
      warn(conflict + name)
    } else write(slot + name, raw)
    seen.set(slot + name, checksum(raw))
    return name
  }
  function put(name, state) {
    return putRaw(nameOf(name), encode(state))
  }
  function fork(raw) {
    const name = putRaw('Tab ' + id(), raw)
    branch = name
    warn(conflict + name)
  }
  function commit(raw) {
    if (branch) {
      branch = putRaw(branch, raw)
      return
    }
    if (read(head) !== observed) return fork(raw)
    const { legacy, previous } = pointers(observed)
    if (legacy) {
      valid = id()
      write(revision + valid, encode(legacy))
    }
    if (valid && read(revision + valid) === raw) return
    const current = id()
    const next = JSON.stringify({ version: 2, current, previous: valid })
    write(revision + current, raw)
    try {
      if (read(head) !== observed) {
        fork(raw)
        forget(revision + current)
        return
      }
      write(head, next)
    } catch (error) {
      forget(revision + current)
      throw error
    }
    observed = next
    // Only retire an older backup, never the last known good revision.
    if (previous && previous !== valid) forget(revision + previous)
    valid = current
  }
  function save(state) {
    try {
      commit(encode(state))
      failed = false
      return true
    } catch {
      if (!failed) warn(warning)
      failed = true
      return false
    }
  }
  return { load, save, slots, get, put, remove, recover }
}
