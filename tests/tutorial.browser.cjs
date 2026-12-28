const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN })
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true, offline: true })
    p.setDefaultTimeout(3000)
    const errors = []
    p.on('pageerror', (e) => {
      console.error(e)
      errors.push(e.message)
    })
    await p.route('http://localhost:9864/', (r) =>
      r.fulfill({ path: 'dist/Chemistry-Atlas.html', contentType: 'text/html' }),
    )
    await p.goto('http://localhost:9864/')
    const click = (s) => p.locator(s).first().click()
    const tap = (s) => p.locator(s).first().tap()
    const state = () => p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))
    const capture = async (name) => {
      if (process.env.CAPTURE) await p.screenshot({ path: require('node:path').join(require('node:os').tmpdir(), 'guide-' + name + '.png') })
    }
    await click('#equipment .tile button')
    await click('#chemical .tile[data-id="HCl"] > button')
    await click('#openStock')
    await click('#draw')
    await click('#add')
    await click('#sample')
    await p.waitForTimeout(400)
    const before = await state()
    assert.match(before, /HCl/)
    const unchanged = async () => {
      assert.equal(await state(), before)
      assert.match(await p.innerText('#inspect'), /pH 1\b/)
    }
    const enter = async () => {
      await tap('#mode')
      await tap('#tutorial')
      await p.waitForSelector('#g-start')
    }
    const record = async (ph, tone) => {
      await p.fill('#g-ph', String(ph))
      await p.selectOption('#g-tone', String(tone))
      await click('#g-record')
    }
    const search = async () => {
      await click('#g-start')
      await record(7, 4)
      assert.equal(await p.locator('#g-search').count(), 0)
      await record(1, 0)
      await p.fill('#g-search', 'Na')
    }
    await enter()
    await click('#g-exit')
    await unchanged()
    await enter()
    await search()
    await capture('shelf')
    const drag = (id) => p.dragAndDrop('#g-stock-' + id, '#g-bench')
    await drag('NaCl')
    assert.match(await p.innerText('#g-feedback'), /OH/)
    await click('#g-stock-NaOH')
    assert.equal(await p.locator('#g-open').count(), 0)
    await drag('NaOH')
    await click('#g-open')
    await click('#g-spoon')
    assert.match(await p.innerText('#g-feedback'), /固体/)
    await click('#g-dropper')
    assert.match(await p.innerText('#g-feedback'), /2 mL/)
    assert.match(await p.innerText('#g-bench'), /100 mL/)
    await capture('tools')
    for (const [i, [v, tool, ph, tone]] of [
      [9, 'pipette', 2.28, 1],
      [0.9, 'dropper', 3.3, 2],
      [0.1, 'dropper', 7, 4],
    ].entries()) {
      await click('#g-' + tool)
      if (!i) {
        await p.fill('#g-ml', '8')
        await click('#g-draw')
        assert.match(await p.innerText('#g-bench'), /100 mL/)
      }
      await p.fill('#g-ml', String(v))
      await click('#g-draw')
      assert.equal(await p.locator('#g-add').count(), 0)
      assert.equal(await p.locator('#g-notes tbody tr').count(), i + 1)
      await click('#g-guess-' + [0, 2, 3][i])
      assert.equal(await p.locator('#g-add').count(), 0)
      await click('#g-expect-' + (i ? tone : 0))
      await click('#g-add')
      assert.match(await p.innerText('#g-reading'), new RegExp(ph.toFixed(2)))
      assert.equal(await p.locator('#guide .g-active').count(), 1)
      assert.equal(
        await p.locator('#guide .g-scale .here').evaluate((e) => e.style.backgroundColor),
        await p.locator('#g-reading div:nth-of-type(2) i').evaluate((e) => e.style.backgroundColor),
      )
      await p.waitForSelector('#guide .ca-lens [data-particle="neutral"]', { state: 'attached' })
      if (i === 0) {
        await p.waitForTimeout(750)
        await capture('motion')
        await click('#g-play')
        await click('#g-lang')
        assert.match(await p.innerText('#g-work'), /Lower/)
      }
      await record(ph, tone)
    }
    await click('#g-finish')
    assert.equal(await p.locator('#g-return').count(), 0)
    await p.fill('#g-why', 'The base neutralised the acid, so pH reached 7 and the strip turned green.')
    await click('#g-finish')
    await p.waitForSelector('#g-return')
    assert.equal(await p.locator('#g-notes tbody tr').count(), 4)
    await capture('done')
    await click('#g-restart')
    assert.equal(await p.locator('#g-notes tbody tr').count(), 0)
    assert.match(await p.innerText('#g-reading'), /1.00/)
    await unchanged()
    await p.setViewportSize({ width: 390, height: 844 })
    await search()
    await capture('mobile')
    const from = await p.locator('#g-stock-NaOH').boundingBox(),
      to = await p.locator('#g-bench').boundingBox()
    const session = await p.context().newCDPSession(p)
    for (let i = 0; i <= 10; i++) {
      const x = from.x + from.width / 2,
        y = from.y + from.height / 2
      await session.send('Input.dispatchTouchEvent', {
        type: i === 0 ? 'touchStart' : 'touchMove',
        touchPoints: [
          { x: x + ((to.x + to.width / 2 - x) * i) / 10, y: y + ((to.y + to.height / 2 - y) * i) / 10 },
        ],
      })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await p.waitForSelector('#g-open')
    await tap('#g-open')
    await tap('#g-cylinder')
    await p.fill('#g-ml', '9')
    await tap('#g-draw')
    await tap('#g-exit')
    await unchanged()
    await enter()
    await p.keyboard.press('Escape')
    await unchanged()
    await enter()
    await click('#g-start')
    await p.reload()
    await p.waitForSelector('#mode')
    await unchanged()
    assert.deepEqual(errors, [])
    console.log(
      'Offline tutorial passed: menu, skip, wrong reagent and tool, three transfers, predictions, readings, explanation, replay, touch, exit, Escape and reload with unchanged sandbox',
    )
  } finally {
    await browser.close()
  }
})()
