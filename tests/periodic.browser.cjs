const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_BIN })
  try {
    const page = await b.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('http://localhost:9811/**', (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/') return route.fulfill({ body: '<div id="popup"></div>', contentType: 'text/html' })
      return route.fulfill({ path: process.cwd() + path, contentType: 'text/javascript' })
    })
    await page.goto('http://localhost:9811/')
    for (const sheet of ['main', 'periodic'])
      await page.addStyleTag({ content: fs.readFileSync('src/' + sheet + '.css', 'utf8') })
    await page.evaluate(async () => {
      const { periodic } = await import('/src/periodic.js')
      const { chemicals } = await import('/src/engine.js')
      periodic(popup, {
        lang: 'zh',
        stocks: chemicals,
        close: () => popup.remove(),
        card: (stock) => {
          const b = document.createElement('button')
          b.textContent = stock.id
          b.draggable = true
          return b
        },
      })
    })
    const tap = (key) => page.tap('[data-pt="' + key + '"]')
    const atom = (symbol) => page.tap('[data-symbol="' + symbol + '"]')
    const count = async (n) => {
      await page.fill('.pt-count', String(n))
      await tap('set')
    }
    const input = page.locator('.pt-text')
    assert.equal(await page.locator('[data-symbol]').count(), 118)
    assert.equal(
      await page
        .locator('[data-symbol]')
        .evaluateAll((nodes) => new Set(nodes.map((n) => n.style.gridArea)).size),
      118,
    )
    await atom('Ca')
    await tap('open')
    await atom('O')
    await atom('H')
    await tap('end')
    await count(2)
    assert.equal(await input.inputValue(), 'Ca(OH)2')
    assert.equal(await page.locator('.pt-details [draggable=true]').innerText(), 'Ca(OH)2')
    await tap('clear')
    await atom('Cl')
    await atom('Na')
    await tap('left')
    assert.equal(await input.inputValue(), 'NaCl')
    await tap('undo')
    assert.equal(await input.inputValue(), 'ClNa')
    await input.fill('CuSO4')
    await tap('dot')
    await count(5)
    await atom('H')
    await count(2)
    await atom('O')
    assert.equal(await input.inputValue(), 'CuSO4·5H2O')
    assert.equal(await page.locator('.pt-details [draggable=true]').innerText(), 'CuSO4·5H2O')
    for (const [text, status] of [
      ['Mg(OH', 'invalid'],
      ['XeH17', 'unknown'],
      ['NH3', 'unsupported'],
      ['CO2', 'unsupported'],
    ]) {
      await input.fill(text)
      assert.equal(await page.locator('[data-status]').getAttribute('data-status'), status)
      assert.equal(await page.locator('.pt-details [draggable=true]').count(), 0)
    }
    await input.fill('C2H6O')
    await page.locator('.pt-options button').last().tap()
    assert.equal(await page.locator('.pt-details [draggable=true]').count(), 0)
    await page.locator('.pt-options button').first().tap()
    assert.equal(await page.locator('.pt-details [draggable=true]').innerText(), 'C2H5OH')
    await page.setViewportSize({ width: 375, height: 667 })
    await tap('compact')
    assert(await page.locator('.pt-details').isVisible())
    await tap('compact')
    await tap('clear')
    await atom('Og')
    assert.equal(await input.inputValue(), 'Og')
    await tap('close')
    assert.equal(await page.locator('#popup').count(), 0)
    assert.deepEqual(errors, [])
    console.log(
      'Periodic table touch: 118 distinct cells, group editing, hydrate, ambiguity, undo and compact viewport passed',
    )
  } finally {
    await b.close()
  }
})()
