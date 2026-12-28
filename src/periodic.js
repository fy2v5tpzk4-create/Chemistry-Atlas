// Atomic numbers follow IUPAC's periodic table. The detached rows include La and Ac.
const names = `
H 氢 Hydrogen
He 氦 Helium
Li 锂 Lithium
Be 铍 Beryllium
B 硼 Boron
C 碳 Carbon
N 氮 Nitrogen
O 氧 Oxygen
F 氟 Fluorine
Ne 氖 Neon
Na 钠 Sodium
Mg 镁 Magnesium
Al 铝 Aluminium
Si 硅 Silicon
P 磷 Phosphorus
S 硫 Sulfur
Cl 氯 Chlorine
Ar 氩 Argon
K 钾 Potassium
Ca 钙 Calcium
Sc 钪 Scandium
Ti 钛 Titanium
V 钒 Vanadium
Cr 铬 Chromium
Mn 锰 Manganese
Fe 铁 Iron
Co 钴 Cobalt
Ni 镍 Nickel
Cu 铜 Copper
Zn 锌 Zinc
Ga 镓 Gallium
Ge 锗 Germanium
As 砷 Arsenic
Se 硒 Selenium
Br 溴 Bromine
Kr 氪 Krypton
Rb 铷 Rubidium
Sr 锶 Strontium
Y 钇 Yttrium
Zr 锆 Zirconium
Nb 铌 Niobium
Mo 钼 Molybdenum
Tc 锝 Technetium
Ru 钌 Ruthenium
Rh 铑 Rhodium
Pd 钯 Palladium
Ag 银 Silver
Cd 镉 Cadmium
In 铟 Indium
Sn 锡 Tin
Sb 锑 Antimony
Te 碲 Tellurium
I 碘 Iodine
Xe 氙 Xenon
Cs 铯 Caesium
Ba 钡 Barium
La 镧 Lanthanum
Ce 铈 Cerium
Pr 镨 Praseodymium
Nd 钕 Neodymium
Pm 钷 Promethium
Sm 钐 Samarium
Eu 铕 Europium
Gd 钆 Gadolinium
Tb 铽 Terbium
Dy 镝 Dysprosium
Ho 钬 Holmium
Er 铒 Erbium
Tm 铥 Thulium
Yb 镱 Ytterbium
Lu 镥 Lutetium
Hf 铪 Hafnium
Ta 钽 Tantalum
W 钨 Tungsten
Re 铼 Rhenium
Os 锇 Osmium
Ir 铱 Iridium
Pt 铂 Platinum
Au 金 Gold
Hg 汞 Mercury
Tl 铊 Thallium
Pb 铅 Lead
Bi 铋 Bismuth
Po 钋 Polonium
At 砹 Astatine
Rn 氡 Radon
Fr 钫 Francium
Ra 镭 Radium
Ac 锕 Actinium
Th 钍 Thorium
Pa 镤 Protactinium
U 铀 Uranium
Np 镎 Neptunium
Pu 钚 Plutonium
Am 镅 Americium
Cm 锔 Curium
Bk 锫 Berkelium
Cf 锎 Californium
Es 锿 Einsteinium
Fm 镄 Fermium
Md 钔 Mendelevium
No 锘 Nobelium
Lr 铹 Lawrencium
Rf 𬬻 Rutherfordium
Db 𬭊 Dubnium
Sg 𬭳 Seaborgium
Bh 𬭛 Bohrium
Hs 𬭶 Hassium
Mt 鿏 Meitnerium
Ds 𫟼 Darmstadtium
Rg 𬬭 Roentgenium
Cn 鿔 Copernicium
Nh 鿭 Nihonium
Fl 𫓧 Flerovium
Mc 镆 Moscovium
Lv 𫟷 Livermorium
Ts 鿬 Tennessine
Og 鿫 Oganesson`
export const elements = names
  .trim()
  .split('\n')
  .map((line, i) => {
    const [symbol, zh, en] = line.split(' ')
    return { symbol, zh, en, number: i + 1 }
  })
const symbols = new Set(elements.map((e) => e.symbol))
const normalize = (text) =>
  text
    .trim()
    .replace(/[₀-₉]/g, (s) => String(s.charCodeAt(0) - 8320))
    .replace(/[⋅∙]/g, '·')
    .replace(/\.(?=\d*H2O$)/, '·')
const invalid = () => {
  throw new SyntaxError('化学式格式错误 / Invalid formula')
}

// Only neutral formula units. Cap size before expanding nested group multipliers.
export function parseFormula(text) {
  if (typeof text !== 'string' || text.length > 160) invalid()
  const source = normalize(text)
  let i = 0
  function count() {
    const digits = source.slice(i).match(/^\d+/)?.[0]
    if (!digits) return 1
    if (digits[0] === '0' || digits.length > 4) invalid()
    i += digits.length
    return Number(digits)
  }
  function merge(out, part, multiple) {
    for (const [key, n] of Object.entries(part)) {
      const value = (out[key] || 0) + n * multiple
      if (value > 1e6) invalid()
      out[key] = value
    }
  }
  function group(depth) {
    if (depth > 12) invalid()
    const atoms = {}
    while (i < source.length) {
      const ch = source[i]
      if (ch === '(' || ch === '[') {
        i++
        const nested = group(depth + 1)
        if (source[i++] !== (ch === '(' ? ')' : ']')) invalid()
        merge(atoms, nested, count())
      } else {
        const token = source.slice(i).match(/^[A-Z][a-z]?/)?.[0]
        if (!token) break
        if (!symbols.has(token)) invalid()
        i += token.length
        merge(atoms, { [token]: 1 }, count())
      }
    }
    if (!Object.keys(atoms).length) invalid()
    return atoms
  }
  const result = group(0)
  while (i < source.length) {
    if (source[i++] !== '·') invalid()
    const n = count()
    merge(result, group(0), n)
  }
  return result
}

// Reference-only identities never reach the stock or reaction engine.
const references = [
  ['CH3OCH3', '二甲醚', 'Dimethyl ether'],
  ['HCOOCH3', '甲酸甲酯', 'Methyl methanoate'],
  ['CH3CH2CH2COOH', '丁酸', 'Butanoic acid'],
  ['NH3', '氨', 'Ammonia'],
  ['SiO2', '二氧化硅', 'Silicon dioxide'],
  ['N2', '氮气', 'Nitrogen'],
  ['C6H12O6', '葡萄糖', 'Glucose'],
  ['C6H12O6', '果糖', 'Fructose'],
  ['H2O2', '过氧化氢', 'Hydrogen peroxide'],
].map(([id, zh, en]) => ({ id, zh, en, reference: true }))
const canonical = (atoms) =>
  Object.keys(atoms)
    .sort()
    .map((k) => k + atoms[k])
    .join('/')
const indices = new WeakMap()
function index(stocks) {
  if (indices.has(stocks)) return indices.get(stocks)
  const db = new Map()
  for (const stock of [...stocks, ...references]) {
    if (stock.reference && stocks.some((s) => s.id === stock.id && s.en === stock.en)) continue
    const key = canonical(parseFormula(stock.id))
    if (!db.has(key)) db.set(key, [])
    db.get(key).push(stock)
  }
  indices.set(stocks, db)
  return db
}
const available = (c) => !c.reference && c.phase !== 'g' && c.supported !== false
export function lookupFormula(text, stocks) {
  let atoms
  try {
    atoms = parseFormula(text)
  } catch {
    return { status: 'invalid', matches: [] }
  }
  const matches = index(stocks).get(canonical(atoms)) || []
  const status =
    matches.length === 0
      ? 'unknown'
      : matches.length > 1
        ? 'choose'
        : available(matches[0])
          ? 'matched'
          : 'unsupported'
  return { status, atoms, matches }
}

function position(n) {
  const period = 1 + [2, 10, 18, 36, 54, 86].filter((last) => n > last).length
  if (n >= 57 && n <= 71) return [9, n - 54]
  if (n >= 89 && n <= 103) return [10, n - 86]
  let col = n - [0, 0, 2, 10, 18, 36, 54, 86][period]
  if (period === 1 && n === 2) col = 18
  if ((period === 2 || period === 3) && col > 2) col += 10
  if (period > 5 && col > 2) col -= 14
  return [period, col]
}
const tokenize = (text) => text.match(/(?:[A-Z][a-z]?|[)\]·])\d*|\d+|./gu) || []
const pretty = (token) =>
  token.startsWith('·') ? token : token.replace(/\d/g, (d) => String.fromCharCode(8320 + Number(d)))

export function periodic(el, { lang, stocks, card, close }) {
  const t = (a, b) => (lang === 'zh' ? a : b)
  el.classList.add('pt-popup')
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-label', t('元素周期表', 'Periodic table'))
  el.innerHTML = `
    <div class="pt-head">
      <strong>${t('元素周期表', 'Periodic table')}</strong>
      <small>118</small>
      <button data-pt="compact"></button><button data-pt="close" aria-label="${t('关闭', 'Close')}">×</button>
    </div>
    <div class="pt-builder">
      <div class="pt-line">
       <input class="pt-text" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="160" placeholder="Ca(OH)₂   ·   CuSO₄·5H₂O" aria-label="${t('化学式', 'Formula')}">
       <button data-pt="undo">${t('撤销', 'Undo')}</button><button data-pt="clear">${t('清空', 'Clear')}</button>
      </div>
      <div class="pt-tools">
        <div class="pt-tokens"></div>
        <div class="pt-line pt-buttons">
          <button data-pt="left">←</button><button data-pt="right">→</button><button data-pt="remove">⌫</button>
          <button data-pt="open">(</button><button data-pt="end">)</button><button data-pt="dot">·</button>
          <label>${t('下标', 'Index')} <input class="pt-count" inputmode="numeric" maxlength="4" value="1"></label>
          <button data-pt="set">${t('设置', 'Set')}</button>
        </div>
      </div>
    </div>
    <div class="pt-result" aria-live="polite"></div>
    <div class="pt-scroll"><div class="pt-grid">
      <div class="pt-info"></div>
      <small style="grid-row:6;grid-column:3">57–71</small>
      <small style="grid-row:7;grid-column:3">89–103</small>
    </div></div>
    <small class="pt-note">${t('仅查询已收录物质，不会合成或领取试剂。点击符号插入，选中上方片段后移动或改下标。选中 · 可设置结晶水系数。', 'Lookup only. Tap an element to insert it. Select a token to move it or set its index. Select · to set a hydrate coefficient.')}</small>`
  const $ = (q) => el.querySelector(q)
  const btn = (key) => $('[data-pt="' + key + '"]')
  const formula = $('.pt-text'),
    counter = $('.pt-count'),
    result = $('.pt-result'),
    info = $('.pt-info')
  const add = (parent, tag, text) => {
    const node = document.createElement(tag)
    node.textContent = text
    parent.append(node)
    return node
  }
  let selected = -1,
    tokens = [],
    history = [],
    compact = false
  const fullSize = () => {
    btn('compact').textContent = compact ? t('展开', 'Expand') : t('缩小', 'Compact')
    el.classList.toggle('pt-compact', compact)
  }
  fullSize()
  btn('compact').onclick = () => {
    compact = !compact
    fullSize()
  }
  btn('close').onclick = close
  const failure = {
    invalid: t(
      '格式错误，请检查元素符号大小写、括号和下标。',
      'Invalid formula. Check symbol case, brackets and indices.',
    ),
    unknown: t('数据库未收录该组成，无法确认物质。', 'Composition not catalogued. Identity unknown.'),
    unsupported: t('仅有物质资料，暂不支持模拟。', 'Reference only. Simulation unavailable.'),
  }
  function match() {
    result.replaceChildren()
    if (!formula.value.trim()) {
      result.dataset.status = 'empty'
      add(result, 'small', t('在上方输入化学式或点击元素查询。', 'Enter a formula or tap elements to search.'))
      return
    }
    const { matches, status } = lookupFormula(formula.value, stocks)
    result.dataset.status = status
    if (!matches.length) {
      add(result, 'small', failure[status])
      return
    }
    const choices = add(result, 'div', '')
    choices.className = 'pt-options'
    const details = add(result, 'div', '')
    details.className = 'pt-details'
    const pick = (c, button) => {
      for (const b of choices.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button))
      details.replaceChildren()
      if (!available(c)) {
        add(details, 'b', pretty(c.id) + ' · ' + c.zh + ' / ' + c.en)
        add(
          details,
          'small',
          c.phase === 'g'
            ? t('仅模拟产生的气体，不可直接领取。', 'Gas modelled as an output only.')
            : failure.unsupported,
        )
        return
      }
      const node = card(c)
      if (node) {
        node.addEventListener('dragstart', () => el.classList.add('pt-dragging'))
        node.addEventListener('dragend', () => el.classList.remove('pt-dragging'))
        details.append(node)
      } else {
        add(details, 'b', pretty(c.id) + ' · ' + c.zh + ' / ' + c.en)
        add(details, 'small', t('本任务不允许领取。', 'Restricted in this task.'))
      }
    }
    if (matches.length > 1) {
      add(choices, 'small', t('原子组成相同，请选择物质', 'Same composition. Choose a substance'))
      for (const c of matches) {
        const button = add(choices, 'button', c[lang] + ' · ' + pretty(c.id))
        button.onclick = () => pick(c, button)
      }
    } else pick(matches[0])
  }
  function draw() {
    const row = $('.pt-tokens')
    row.replaceChildren()
    tokens.forEach((token, i) => {
      const b = add(row, 'button', pretty(token))
      b.setAttribute('aria-pressed', String(i === selected))
      b.onclick = () => {
        selected = i
        draw()
      }
    })
    if (!tokens.length) add(row, 'small', t('选择元素', 'Choose elements'))
    const active = row.children[selected]
    if (active) row.scrollLeft = active.offsetLeft + active.offsetWidth / 2 - row.clientWidth / 2
    const token = tokens[selected] || ''
    const indexable = /^(?:[A-Z][a-z]?|[)\]·])\d*$/.test(token)
    counter.setCustomValidity('')
    counter.disabled = btn('set').disabled = !indexable
    counter.value = token.match(/\d+$/)?.[0] || '1'
    counter.setAttribute(
      'aria-label',
      token.startsWith('·') ? t('结晶水系数', 'Hydrate coefficient') : t('下标', 'Subscript'),
    )
    btn('left').disabled = selected < 1
    btn('right').disabled = selected < 0 || selected >= tokens.length - 1
    btn('clear').disabled = btn('remove').disabled = !tokens.length
    btn('undo').disabled = !history.length
    for (const b of el.querySelectorAll('[data-symbol]'))
      b.classList.toggle(
        'pt-used',
        tokens.some((token) => token.replace(/\d+$/, '') === b.dataset.symbol),
      )
  }
  function commit(next, index, record = true) {
    if (next.join('').length > 160) return
    if (record && tokens.join('') !== next.join('')) {
      history.push({ tokens, selected })
      if (history.length > 80) history.shift()
    }
    tokens = next
    selected = Math.min(index, tokens.length - 1)
    const value = tokens.join('')
    if (formula.value !== value) formula.value = value
    draw()
    match()
  }
  function insert(token) {
    const list = tokens.slice()
    list.splice(selected + 1, 0, token)
    commit(list, selected + 1)
  }
  function move(delta) {
    const i = selected + delta,
      list = tokens.slice()
    ;[list[selected], list[i]] = [list[i], list[selected]]
    commit(list, i)
  }
  formula.oninput = () => {
    const next = tokenize(normalize(formula.value))
    commit(next, next.length - 1)
  }
  btn('left').onclick = () => move(-1)
  btn('right').onclick = () => move(1)
  btn('undo').onclick = () => {
    const last = history.pop()
    if (last) commit(last.tokens, last.selected, false)
  }
  btn('clear').onclick = () => commit([], -1)
  btn('remove').onclick = () =>
    commit(
      tokens.filter((_, i) => i !== selected),
      Math.max(0, selected - 1),
    )
  btn('open').onclick = () => insert('(')
  btn('end').onclick = () => insert(')')
  btn('dot').onclick = () => insert('·')
  btn('set').onclick = () => {
    if (!/^[1-9]\d{0,3}$/.test(counter.value)) {
      counter.setCustomValidity(t('请输入 1 到 9999 的整数。', 'Use an integer from 1 to 9999.'))
      counter.reportValidity()
      return
    }
    const list = tokens.slice()
    list[selected] = list[selected].replace(/\d+$/, '') + (counter.value === '1' ? '' : counter.value)
    commit(list, selected)
  }
  counter.oninput = () => counter.setCustomValidity('')
  counter.onkeydown = (e) => {
    if (e.key === 'Enter') btn('set').click()
  }
  counter.onfocus = () => counter.select()
  for (const [key, zh, en] of [
    ['left', '左移', 'Move left'],
    ['right', '右移', 'Move right'],
    ['remove', '移除片段', 'Remove token'],
    ['dot', '结晶水分隔符', 'Hydrate separator'],
  ]) {
    btn(key).title = t(zh, en)
    btn(key).setAttribute('aria-label', t(zh, en))
  }
  info.textContent = t('点击元素 · 组合查询', 'Tap an element to build a formula')
  for (const element of elements) {
    const { number, symbol, zh, en } = element
    const [row, col] = position(number)
    const b = add($('.pt-grid'), 'button', '')
    b.dataset.symbol = symbol
    b.style.gridArea = row + ' / ' + col
    const block = row >= 9 ? 'f' : col <= 2 || number === 2 ? 's' : col <= 12 ? 'd' : 'p'
    b.dataset.block = block
    b.title = number + ' · ' + symbol + ' · ' + zh + ' / ' + en
    b.setAttribute('aria-label', b.title)
    add(b, 'small', number)
    add(b, 'b', symbol)
    const describe = () => {
      info.textContent = b.title
    }
    b.onfocus = describe
    b.onpointerenter = describe
    b.onclick = () => {
      describe()
      insert(symbol)
    }
  }
  commit([], -1)
}
