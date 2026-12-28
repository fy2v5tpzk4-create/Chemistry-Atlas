// Device presets exercise WebKit layout and synthesized taps. Physical validation is separate.
const { webkit, devices } = require('playwright')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
;(async () => {
  const b = await webkit.launch()
  try {
    for (const preset of ['iPad Pro 11', 'iPad Pro 11 landscape']) {
      const page = await b.newPage({ ...devices[preset], offline: true })
      const errors = [],
        external = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (r) => {
        if (/^https?:/.test(r.url())) external.push(r.url())
      })
      page.setDefaultTimeout(6000)
      await page.goto(pathToFileURL(process.argv[2] || 'dist/Chemistry-Atlas.html').href)
      const tap = (selector) => page.locator(selector).first().tap()
      await tap('#equipment .tile button')
      await tap('#left')
      assert.equal(await page.isVisible('#equipment'), false)
      await tap('#chemical .tile[data-id="HCl"] .w-bottle')
      await tap('#openStock')
      await tap('#draw')
      await tap('#add')
      assert.match(await page.innerText('#inspect'), /pH 1\b/)
      await tap('#right')
      assert.equal(await page.isVisible('#chemical'), false)
      await tap('#language')
      await tap('#mode')
      await tap('#classroom')
      await tap('#cw-tab-table')
      await tap('#cw-add')
      assert.equal(await page.inputValue('#cw-start0'), '')
      await tap('#cw-back')
      await tap('#tutorial')
      await tap('#g-start')
      await page.waitForSelector('#g-ph')
      assert.deepEqual(errors, [])
      assert.deepEqual(external, [])
      console.log(
        'Linux WebKit',
        b.version(),
        preset,
        'emulation passed. Local HTML, offline taps, drawers, transfer, language, classroom and tutorial.',
      )
      await page.close()
    }
  } finally {
    await b.close()
  }
})()
