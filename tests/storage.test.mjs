import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore } from '../src/storage.js'

class Memory {
  items = new Map()
  get length() {
    return this.items.size
  }
  key(i) {
    return [...this.items.keys()][i]
  }
  getItem(key) {
    return this.items.get(key) ?? null
  }
  setItem(key, value) {
    if (this.deny?.(key)) throw Error('quota')
    this.items.set(key, String(value))
  }
  removeItem(key) {
    this.items.delete(key)
  }
}
const head = 'chemistry-atlas-public/auto'
const rev = 'chemistry-atlas-public/revision/'
const state = (n) => ({
  items: [{ id: n }],
  mode: 'sandbox',
  links: [],
  view: { x: 0, y: 0, scale: 1 },
  selected: [],
  history: [],
  samples: [],
  actions: [],
})

test('autosave retains two revisions and avoids duplicate commits', () => {
  const db = new Memory(),
    s = openStore(null, db)
  assert.equal(s.load(), null)
  for (let i = 0; i < 25; i++) assert.ok(s.save(state(i)))
  assert.ok(s.save(state(24)))
  assert.equal(db.length, 3)
  assert.deepEqual(s.load(), state(24))
  assert.deepEqual(s.recover(), state(23))
  assert.deepEqual(s.slots(), [])
})

test('corrupt current body falls back, preserving backup through the next save', () => {
  const db = new Memory(),
    messages = [],
    s = openStore((m) => messages.push(m), db)
  s.save(state(1))
  s.save(state(2))
  const key = rev + JSON.parse(db.getItem(head)).current
  db.setItem(key, db.getItem(key).replace('sandbox', 'exam'))
  assert.deepEqual(s.load(), state(1))
  assert.equal(messages.length, 1)
  assert.ok(s.save(state(3)))
  assert.deepEqual(s.recover(), state(1))
  assert.deepEqual(s.load(), state(3))
})

test('multi-tab stale auto writes fork and continue in one named slot', () => {
  const db = new Memory(),
    messages = []
  const a = openStore(null, db),
    b = openStore((m) => messages.push(m), db)
  a.save(state(0))
  b.load()
  a.save(state(1))
  b.save(state(2))
  b.save(state(3))
  assert.equal(messages.length, 1)
  assert.deepEqual(a.load(), state(1))
  assert.equal(a.slots().length, 1)
  assert.deepEqual(a.get(a.slots()[0]), state(3))
})

test('slot stale writes and removals preserve newer saves', () => {
  const db = new Memory(),
    a = openStore(null, db),
    b = openStore(null, db)
  a.put('A', state(1))
  b.slots()
  a.put('A', state(2))
  assert.throws(() => b.remove('A'))
  const name = b.put('A', state(3))
  assert.notEqual(name, 'A')
  assert.deepEqual(a.get(name), state(3))
  assert.deepEqual(a.get('A'), state(2))
  a.remove(name)
  assert.deepEqual(a.slots(), ['A'])
})

test('denied quota on payload or pointer never destroys good versions; later saves work', () => {
  const db = new Memory(),
    s = openStore(null, db)
  s.save(state(1))
  s.save(state(2))
  for (const deny of [(k) => k === head, (k) => k.startsWith(rev)]) {
    db.deny = deny
    assert.equal(s.save(state(3)), false)
    assert.deepEqual(s.load(), state(2))
    assert.deepEqual(s.recover(), state(1))
    assert.equal(db.length, 3)
  }
  db.deny = null
  assert.equal(s.save(state(Infinity)), false)
  assert.ok(s.save(state(4)))
  assert.deepEqual(s.load(), state(4))
})

test('interruption between writes leaves recoverable standalone record', () => {
  const db = new Memory(),
    s = openStore(null, db)
  s.save(state(1))
  const key = rev + JSON.parse(db.getItem(head)).current
  db.setItem(rev + 'interrupted', db.getItem(key))
  const [slot] = s.slots()
  assert.deepEqual(s.get(slot), state(1))
  s.remove(slot)
  assert.deepEqual(s.load(), state(1))
})

test('legacy migration adds missing fields, incompatible versions remain untouched', () => {
  const db = new Memory(),
    s = openStore(null, db)
  db.setItem(head, JSON.stringify({ version: 1, state: { items: [{ id: 1 }] } }))
  assert.deepEqual(s.load(), state(1))
  assert.ok(s.save(state(2)))
  assert.deepEqual(s.recover(), state(1))
  const unknown = JSON.stringify({ version: 3, state: state(9) })
  db.setItem(head, unknown)
  assert.equal(s.load(), null)
  assert.ok(s.save(state(3)))
  assert.equal(db.getItem(head), unknown)
  assert.ok(s.slots().some((name) => s.get(name).items[0].id === 3))
})

test('overlapping commits keep both sessions even if a write lands after the final head read', () => {
  const db = new Memory(),
    a = openStore(null, db),
    b = openStore(null, db)
  a.save(state(0))
  b.load()
  db.deny = (key) => {
    if (key === head) {
      db.deny = null
      assert.ok(b.save(state(2)))
    }
    return false
  }
  assert.ok(a.save(state(1)))
  assert.deepEqual(a.load(), state(1))
  assert.ok(a.slots().some((name) => a.get(name).items[0].id === 2))
  assert.ok(b.save(state(3)))
  assert.ok(a.slots().some((name) => a.get(name).items[0].id === 3))
})
