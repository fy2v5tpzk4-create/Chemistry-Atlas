import test from 'node:test'
import assert from 'node:assert/strict'
import { chemicals } from '../src/engine.js'
import { matchesStock } from '../src/warehouse.js'

const hits = (query) => chemicals.filter((e) => matchesStock(e, query)).map((e) => e.id)

test('warehouse indexes names, formulas with subscripts, form and category', () => {
  assert.deepEqual(hits('sodium chloride'), ['NaCl'])
  assert.deepEqual(hits('氯化钠'), ['NaCl'])
  assert.deepEqual(hits('Fe(OH)₃'), ['Fe(OH)3'])
  assert.deepEqual(hits('CuSO₄ 水溶液'), ['CuSO4'])
  assert.deepEqual(hits('CuSO4 hydrate'), ['CuSO4·5H2O'])
  assert.ok(hits('盐 蓝色').includes('CuSO4'))
})
test('element composition uses exact symbols and whole names', () => {
  assert.deepEqual(hits('Cu S O'), hits('铜、硫、氧'))
  assert.deepEqual(hits('copper sulfur oxygen'), hits('Cu S O'))
  assert.ok(hits('Co').includes('CoCl2'))
  assert.ok(!hits('Co').includes('CO2'))
  assert.ok(hits('C O').includes('CO2'))
  assert.ok(!hits('C O').includes('CoCl2'))
})
