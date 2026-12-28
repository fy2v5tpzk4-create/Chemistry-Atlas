const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_BIN })
  try {
    const page = await b.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true })
    await page.route('http://localhost:9801/', (r) =>
      r.fulfill({ path: 'dist/Chemistry-Atlas.html', contentType: 'text/html' }),
    )
    await page.goto('http://localhost:9801/')
    const results = await page.evaluate(() => {
      const times = [],
        button = document.querySelector('#equipment .tile button')
      for (let i = 0; i < 48; i++) {
        const t = performance.now()
        button.click()
        document.querySelector('.ca-item:last-child').getBoundingClientRect()
        times.push(performance.now() - t)
      }
      const items = document.querySelectorAll('.ca-item').length
      const start = performance.now()
      for (let i = 0; i < 32; i++) document.querySelector('#sample').click()
      const sampleMean = (performance.now() - start) / 32
      const base = 'chemistry-atlas-public/'
      const head = JSON.parse(localStorage.getItem(base + 'auto'))
      if (!head?.current) throw Error('Missing current public autosave pointer')
      const raw = localStorage.getItem(base + 'revision/' + head.current)
      if (!raw) throw Error('Missing public autosave revision')
      const saved = JSON.parse(raw).state
      return {
        items,
        addP95: times.sort((a, b) => a - b)[45],
        sampleMean,
        saved: saved.samples.length,
        bytes: new Blob([raw]).size,
        warning: document.querySelector('#toast').textContent,
      }
    })
    console.log('Chromium ms', results)
    assert.equal(results.items, 48)
    assert.equal(results.saved, 32)
    assert.equal(results.warning, '')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
