const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN })
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true })
    p.setDefaultTimeout(5000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('http://localhost:9123/**', (r) => {
      const path = new URL(r.request().url()).pathname
      return path.startsWith('/src/')
        ? r.fulfill({
            path: process.cwd() + path,
            contentType: path.endsWith('css') ? 'text/css' : 'text/javascript',
          })
        : r.fulfill({
            body:
              '<meta charset="utf-8">' +
              ['main', 'warehouse', 'periodic']
                .map((name) => '<link rel="stylesheet" href="/src/' + name + '.css">')
                .join('') +
              '<main><section id="lab"><div id="canvas"></div></section><aside id="chemical"></aside></main>',
            contentType: 'text/html',
          })
    })
    await p.goto('http://localhost:9123/')
    await p.evaluate(async () => {
      const { warehouse } = await import('/src/warehouse.js')
      const { chemicals } = await import('/src/engine.js')
      window.moves = []
      window.stock = warehouse(document.querySelector('#chemical'), {
        lang: 'zh',
        stocks: chemicals,
        info: (e) => ({ allowed: e.phase !== 'g', remaining: 50, capacity: 100, c: 0.1 }),
        place: (...args) => {
          window.moves.push(args)
          window.stock.used(args[0])
        },
      })
      const canvas = document.querySelector('#canvas')
      canvas.ondragover = (e) => e.preventDefault()
      canvas.ondrop = (e) => {
        e.preventDefault()
        window.moves.push(e.dataTransfer.getData('text/plain'))
      }
    })
    await p.fill('#chemical input', 'Cu S O')
    await p.selectOption('.w-state', 'aq')
    assert.equal(await p.locator('.w-stock').count(), 1)
    const bottle = p.locator('.w-bottle')
    assert.match(await bottle.textContent(), /硫酸铜.*Copper/)
    await p.tap('.w-star')
    await p.tap('.w-tabs button:nth-child(2)')
    await bottle.dragTo(p.locator('#canvas'))
    assert.equal((await p.evaluate(() => moves))[0], 'chemical:CuSO4')
    const img = await p.locator('.w-illustration').boundingBox()
    const session = await p.context().newCDPSession(p)
    const touch = (type, x, y) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
    await touch('touchStart', img.x + 20, img.y + 25)
    await touch('touchMove', 640, 300)
    await touch('touchMove', 430, 321)
    await touch('touchEnd')
    await p.waitForTimeout(100)
    assert.deepEqual(await p.evaluate(() => moves), ['chemical:CuSO4', ['CuSO4', 430, 321]])
    await p.tap('.w-tabs button:nth-child(3)')
    assert.equal(await p.locator('.w-stock').count(), 1)
    await p.tap('#open-periodic')
    assert.ok(await p.locator('.pt-popup').isVisible())
    await p.keyboard.press('Escape')
    assert.equal(await p.locator('.pt-popup').count(), 0)
    assert.deepEqual(errors, [])
    console.log('Warehouse search, favorites, recent, mouse and touch drag passed')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
