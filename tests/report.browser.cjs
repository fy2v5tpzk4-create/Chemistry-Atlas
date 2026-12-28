const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN })
  try {
    const page = await browser.newPage({ hasTouch: true, viewport: { width: 768, height: 1024 } })
    await page.route('http://localhost:9187/**', (route) => {
      const path = new URL(route.request().url()).pathname
      return path.startsWith('/src/')
        ? route.fulfill({ path: process.cwd() + path, contentType: 'text/javascript' })
        : route.fulfill({ body: '<div id="doc"></div>', contentType: 'text/html' })
    })
    await page.goto('http://localhost:9187/')
    await page.evaluate(async () => {
      const { report, editor } = await import('/src/report.js')
      const { chemicals } = await import('/src/engine.js')
      const { equipment } = await import('/src/canvas.js')
      window.draw = () =>
        report(doc, {
          state: {
            samples: [
              {
                t: 1,
                simulatedSeconds: 0,
                amounts: { KNO3: 30 },
                concentrations: { KNO3: 3 },
                solids: {},
                volume: 10,
                name: 'Test',
                error: 1,
                vesselId: 'A',
              },
              {
                t: 2,
                simulatedSeconds: 20,
                amounts: { KNO3: 30 },
                concentrations: { KNO3: 1 },
                solids: { KNO3: 10 },
                volume: 20,
                name: '烧杯',
                error: 1,
                vesselId: 'A',
              },
              { t: 3, volume: 25, name: 'Test', error: 1, vesselId: 'B' },
            ],
            history: [{ label: 'Start', t: 0 }],
          },
          lang: 'en',
          replay: (i) => (window.index = i),
        })
      editor(doc, { lang: 'zh', start: (t) => (window.t = t), chemicals, equipment })
    })
    await page.fill('[name="title0"]', '离线实验')
    const event = page.waitForEvent('download')
    await page.tap('[data-save]')
    const file = await (await event).path()
    await page.fill('[name="title0"]', 'reset')
    await page.setInputFiles('[name="file"]', file)
    await page.waitForFunction(() => document.querySelector('[name=title0]').value === '离线实验')
    await page.tap('.accent')
    assert.equal(await page.evaluate(() => window.t.title[0]), '离线实验')
    await page.evaluate(() => window.draw())
    assert.match(await page.locator('strong').textContent(), /n = 2 .*10x .*R² = 1/)
    await page.selectOption('[data-x]', 'simulatedSeconds')
    await page.selectOption('[data-y]', 'c.KNO3')
    assert.match(await page.locator('strong').textContent(), /-0.1x/)
    await page.selectOption('[data-y]', 's.KNO3')
    assert.match(await page.locator('strong').textContent(), /0.5x/)
    await page.tap('.accent')
    assert.equal(await page.evaluate(() => window.index), 0)
    for (const [i, ext] of ['csv', 'json', 'html', 'docx'].entries()) {
      const event = page.waitForEvent('download')
      await page.tap('[data-export="' + i + '"]')
      const d = await event
      assert.equal(d.suggestedFilename(), 'atlas.' + ext)
      assert.equal(await d.failure(), null)
      if (ext === 'docx')
        execFileSync('python3', [
          '-c',
          `
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import sys
with ZipFile(sys.argv[1]) as z:
 assert z.testzip() is None
 assert z.read('word/media/chart.png')[1:4]==b'PNG'
 for f in z.namelist():
  if not f.endswith('.png'):ET.fromstring(z.read(f))
`,
          await d.path(),
        ])
    }
    await page.evaluate(() => {
      window.open = () => ({
        document: { write: (html) => (window.printHtml = html), close() {} },
        focus() {},
        print() {
          window.requested = true
        },
      })
    })
    await page.tap('[data-export="4"]')
    assert.ok(await page.evaluate(() => window.requested && window.printHtml.includes('<svg')))
    const printPreview = await browser.newPage()
    await printPreview.setContent(await page.evaluate(() => window.printHtml))
    const pdf = await printPreview.pdf({ format: 'A4', landscape: true })
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
    assert.ok(pdf.length > 1000)
    console.log('Template round trip, vessel grouping, replay, downloads and print request passed')
  } finally {
    await browser.close()
  }
})()
