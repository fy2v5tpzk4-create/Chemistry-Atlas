const { chromium } = require('playwright'),
  fs = require('fs'),
  assert = require('assert')
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_BIN })
  try {
    const page = await b.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent(
      '<style>' +
        fs.readFileSync('src/canvas.css') +
        '</style><div style="position:absolute;inset:0" id="test"></div>',
    )
    await page.addScriptTag({
      content:
        fs.readFileSync('src/canvas.js', 'utf8').replaceAll('export ', '') +
        `
 const s=window.s={items:[{id:1,type:'beaker',x:0,y:0,v:{volume:120}}],view:{x:0,y:0,scale:1},selected:[1],links:[]}
 const c=window.canvas=mount(document.querySelector('#test'),{renderStock:item=>({svg:icon('bottle'),label:item.stock.id+' '+item.stock.remaining+' mL'}),renderLoad:item=>({label:item.load.id+' '+item.load.ml+' mmol',solidColor:'#fa1122'}),get:()=>s,change:fn=>{fn(s);c.render()},select:a=>{s.selected=a;c.render()},read:v=>v,create:()=>({volume:0}),lang:()=>'en'})
 c.render()`,
    })
    const btn = (label) => page.getByRole('button', { name: label }).tap()
    await btn('Copy empty apparatus')
    assert.equal(await page.evaluate(() => s.items[1].v.volume), 0)
    await btn('Multi-select')
    await page.touchscreen.tap(512, 344)
    await btn('Connect or detach')
    assert.equal(await page.evaluate(() => s.links.length), 1)
    await btn('Rotate')
    await page.mouse.move(512, 344)
    await page.mouse.down()
    await page.mouse.move(120, 100)
    await page.mouse.up()
    assert.equal(await page.evaluate(() => s.items[1].x), -272)
    await btn('Zoom in')
    await btn('Fit all')
    const send = await page.context().newCDPSession(page)
    const touches = (type, xs) =>
      send.send('Input.dispatchTouchEvent', { type, touchPoints: xs.map((x, id) => ({ x, y: 300, id })) })
    const before = await page.evaluate(() => s.view.scale)
    await touches('touchStart', [300, 450])
    await touches('touchMove', [240, 510])
    await touches('touchEnd', [])
    assert.ok((await page.evaluate(() => s.view.scale)) > before)
    await btn('Delete')
    assert.equal(await page.evaluate(() => s.items.length), 0)
    assert.equal(await page.evaluate(() => s.links.length), 0)
    await page.evaluate(() => {
      s.view = { x: 0, y: 0, scale: 1 }
      s.items.push(
        { id: 3, type: 'reagent', x: -130, y: 0, stock: { id: 'H2O', remaining: 80 } },
        { id: 4, type: 'spoon', x: 0, y: 0, load: { id: 'CuO', ml: 2, c: 1, solid: true } },
        { id: 5, type: 'beaker', x: 130, y: 0, v: { volume: 0 } },
      )
      s.selected = [3]
      window.canvas.render()
    })
    const bottle = page.locator('.ca-stock')
    const loaded = page.locator('.ca-loaded')
    assert.equal(await bottle.textContent(), 'H2O 80 mL')
    assert.match(await loaded.textContent(), /CuO 2 mmol/)
    assert.equal(await loaded.locator('path[fill="#fa1122"]').count(), 1)
    const cannotDuplicate = async () => {
      for (const name of ['Copy empty apparatus', 'Connect or detach'])
        assert.ok(await page.getByRole('button', { name }).isDisabled())
    }
    await cannotDuplicate()
    await btn('Rotate')
    assert.equal(await page.evaluate(() => s.items[0].rotation), 15)
    const position = await page.evaluate(() => window.canvas.clientToWorld(252, 289))
    await touches('touchStart', [382])
    await touches('touchMove', [252])
    await touches('touchEnd', [])
    assert.equal(await page.evaluate(() => s.items[0].x), position.x)
    assert.equal(await page.evaluate(() => s.items[0].stock.remaining), 80)
    await loaded.tap()
    await cannotDuplicate()
    await page.evaluate(() => {
      s.selected = [5]
      window.canvas.render()
    })
    for (const target of [bottle, loaded]) {
      await btn('Connect or detach')
      await target.tap()
      assert.equal(await page.evaluate(() => s.links.length), 0)
    }
    await btn('Multi-select')
    await bottle.tap()
    await cannotDuplicate()
    assert.deepEqual(await page.evaluate(() => s.selected), [5, 3])
    // Remote world positions survive camera changes, and a stand does not mask a sensor's vessel.
    await page.evaluate(() => {
      s.items.push(
        { id: 6, type: 'ph', x: 200000, y: -300000 },
        { id: 7, type: 'stand', x: 200160, y: -300000 },
      )
      const vessel = s.items.find((i) => i.id === 5)
      Object.assign(vessel, { x: 199850, y: -300000, v: { volume: 20, pH: 4.756 } })
      s.links = [
        [6, 7],
        [6, 5],
      ]
      s.view = { scale: 1, x: -200000, y: 300000 }
      window.canvas.render()
    })
    const center = await page.evaluate(() => window.canvas.clientToWorld(512, 344))
    assert.deepEqual(center, { x: 200000, y: -300000 })
    assert.match(await page.locator('[data-type=ph]').textContent(), /4\.76 pH/)
    await page.evaluate(() => {
      s.items.find((i) => i.id === 5).v.pH = null
      window.canvas.render()
    })
    assert.match(await page.locator('[data-type=ph]').textContent(), /—/)
    assert.deepEqual(errors, [])
    console.log('Touch gestures, stock drag, tool payload, mixed selection and copy/link restrictions passed')
  } finally {
    await b.close()
  }
})()
