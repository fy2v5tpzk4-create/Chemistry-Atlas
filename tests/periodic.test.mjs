import test from 'node:test'
import assert from 'node:assert/strict'
import { elements, parseFormula, lookupFormula } from '../src/periodic.js'
import { chemicals } from '../src/engine.js'

test('118 elements in atomic-number order, with unique symbols and bilingual names', () => {
  assert.equal(elements.length, 118)
  for (const key of ['zh', 'en', 'symbol']) assert.equal(new Set(elements.map((e) => e[key])).size, 118)
  for (const [i, e] of elements.entries()) {
    assert.equal(e.number, i + 1)
    assert.deepEqual(parseFormula(e.symbol), { [e.symbol]: 1 })
  }
  assert.equal(
    [1, 2, 6, 8, 13, 26, 29, 47, 57, 71, 79, 82, 89, 92, 103, 118].map((n) => elements[n - 1].symbol).join(' '),
    'H He C O Al Fe Cu Ag La Lu Au Pb Ac U Lr Og',
  )
})

test('formulae preserve stoichiometry, nested groups, subscripts and hydrate coefficients', () => {
  assert.deepEqual(parseFormula('Al₂(SO₄)₃'), { Al: 2, S: 3, O: 12 })
  assert.deepEqual(parseFormula('K4[Fe(CN)6]'), { K: 4, Fe: 1, C: 6, N: 6 })
  assert.deepEqual(parseFormula('CuSO4·5H2O'), { Cu: 1, S: 1, O: 9, H: 10 })
  assert.deepEqual(parseFormula('CuSO4.5H2O'), { Cu: 1, S: 1, O: 9, H: 10 })
  assert.deepEqual(parseFormula('Co'), { Co: 1 })
  assert.deepEqual(parseFormula('CO'), { C: 1, O: 1 })
  for (const c of chemicals) {
    assert.deepEqual(parseFormula(c.id), c.atoms, c.id)
    assert(lookupFormula(c.id, chemicals).matches.includes(c), c.id)
  }
})

test('invalid grammar, missing catalog data, unsupported and ambiguous identities stay distinct', () => {
  for (const input of [
    '',
    null,
    'Xx2',
    'nacl',
    'NH4+',
    '2H2O',
    'Mg()2',
    '([OH)]',
    'H0',
    'H02',
    'CuSO4·',
    'CuSO4·0H2O',
    '(OH',
    'NaCl)',
    'H1.5O',
    'H9999999',
    '((H9999)9999)9999',
    '('.repeat(14) + 'O' + ')'.repeat(14),
    'H'.repeat(161),
  ]) {
    assert.throws(() => parseFormula(input), SyntaxError)
    assert.equal(lookupFormula(input, chemicals).status, 'invalid')
  }
  assert.equal(lookupFormula('H17Xe', chemicals).status, 'unknown')
  for (const input of ['CO2', 'N2', 'NH3']) assert.equal(lookupFormula(input, chemicals).status, 'unsupported')
  const result = lookupFormula('C2H6O', chemicals)
  assert.equal(result.status, 'choose')
  assert.deepEqual(
    result.matches.map((c) => c.id),
    ['C2H5OH', 'CH3OCH3'],
  )
  assert.equal(lookupFormula('C6H12O6', chemicals).matches.length, 2)
  assert.equal(lookupFormula('ClNa', chemicals).matches[0].id, 'NaCl')
  assert.equal(lookupFormula('CaOH2', chemicals).status, 'unknown')
})
