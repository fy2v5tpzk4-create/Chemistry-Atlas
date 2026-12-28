// All user text passes through XML/HTML escaping, including import and export paths.
export const esc = (value) =>
  String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c])
const fmt = (n) => (Number.isFinite(n) ? String(Number(n.toPrecision(6))) : '—')
const css = `
.atlas-doc{font:14px/1.5 system-ui,sans-serif;color:#183f40;background:white;overflow-wrap:anywhere}
.atlas-doc h2,.atlas-doc h3{margin:.6em 0;color:#135954}
.atlas-doc small{font-size:12px;color:#506869}
.atlas-doc .flow{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin:10px 0}
.atlas-doc :is(select,input,textarea,button){box-sizing:border-box;max-width:100%;min-height:38px;border-radius:9px;border:1px solid #bdd3ce;background:#fff;color:inherit;padding:7px 10px;font:inherit}
.atlas-doc button{cursor:pointer;font-weight:600;color:#076b65}
.atlas-doc button:hover,.atlas-doc .accent{background:#086e67;color:white}
.atlas-doc label{display:grid;gap:3px;max-width:100%;font-size:13px}
.atlas-doc summary{cursor:pointer;font-weight:600;padding:.6em 0}
.atlas-doc details{border-top:1px solid #d8e8e6;margin-top:12px}
.atlas-doc .fields{display:grid;gap:.6em;grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr))}
.atlas-doc .sheet{overflow:auto;max-height:300px}
.atlas-doc table{font-size:12px;border-collapse:collapse;width:100%;white-space:nowrap;font-variant-numeric:tabular-nums}
.atlas-doc th,.atlas-doc td{padding:7px;border-bottom:1px solid #d8e8e6;text-align:right}
.atlas-doc th{background:#ebf6f4;position:sticky;top:0}
.atlas-doc svg{width:100%;height:auto;max-width:780px;display:block;margin:auto}
.atlas-doc [role=alert]{color:#a43b17}
@media print{.atlas-doc .sheet{overflow:visible;max-height:none}.atlas-doc th{position:static}.atlas-doc table{font-size:8pt;white-space:normal}.atlas-doc svg{break-inside:avoid}}
`
export function save(data, type, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
export function csv(rows) {
  return (
    '\ufeff' +
    rows
      .map((row) =>
        row
          .map((value) => {
            let s = String(value ?? '')
            if (typeof value === 'string' && /^\s*[=+@-]/.test(s)) s = "'" + s
            return '"' + s.replaceAll('"', '""') + '"'
          })
          .join(','),
      )
      .join('\r\n')
  )
}
export function linear(points) {
  if (points.length < 2) return null
  const sum = (fn) => points.reduce((s, p) => s + fn(p), 0)
  const mx = sum((p) => p.x) / points.length,
    my = sum((p) => p.y) / points.length
  const xx = sum((p) => (p.x - mx) ** 2),
    yy = sum((p) => (p.y - my) ** 2)
  if (!xx) return null
  const xy = sum((p) => (p.x - mx) * (p.y - my))
  return { slope: xy / xx, intercept: my - (mx * xy) / xx, r2: yy ? Math.min(1, (xy * xy) / (xx * yy)) : null }
}
function chart(points, xLabel, yLabel, L) {
  if (!points.length)
    return {
      svg: '',
      detail: L('暂无有效采样，请选中容器并采样。', 'Select a vessel and sample it to collect valid data.'),
    }
  const fit = linear(points)
  function axis(k, start, end) {
    let lo = Infinity,
      hi = -Infinity
    for (const p of points) {
      lo = Math.min(lo, p[k] - p[k + 'e'])
      hi = Math.max(hi, p[k] + p[k + 'e'])
    }
    const pad = (hi - lo || Math.abs(lo) || 1) * 0.1
    lo -= pad
    hi += pad
    return { lo, hi, at: (n) => start + ((n - lo) / (hi - lo)) * (end - start) }
  }
  const X = axis('x', 90, 625),
    Y = axis('y', 234, 40),
    x = X.at,
    y = Y.at
  const ticks = Array.from({ length: 5 }, (_, i) => {
    const a = X.lo + ((X.hi - X.lo) * i) / 4,
      b = Y.lo + ((Y.hi - Y.lo) * i) / 4
    return `<path stroke="#d4e6e2" d="M90 ${y(b)}H625M${x(a)} 40V234"/><text x="${x(a)}" y="254">${fmt(a)}</text><text text-anchor="end" x="83" y="${y(b) + 4}">${fmt(b)}</text>`
  }).join('')
  const line = fit
    ? `<path clip-path="url(#fitClip)" stroke="#cf6034" stroke-width="2" stroke-dasharray="7 4" d="M90 ${y(fit.slope * X.lo + fit.intercept)}L625 ${y(fit.slope * X.hi + fit.intercept)}"/>`
    : ''
  const dots = points
    .map((p) => {
      const a = x(p.x),
        b = y(p.y),
        l = x(p.x - p.xe),
        r = x(p.x + p.xe),
        u = y(p.y + p.ye),
        d = y(p.y - p.ye)
      return `<path stroke="#123c44" d="${p.xe ? 'M' + l + ' ' + b + 'H' + r + 'M' + l + ' ' + (b - 4) + 'v8M' + r + ' ' + (b - 4) + 'v8' : ''}${p.ye ? 'M' + a + ' ' + u + 'V' + d + 'M' + (a - 4) + ' ' + u + 'h8M' + (a - 4) + ' ' + d + 'h8' : ''}"/><circle cx="${a}" cy="${b}" r="3.5" fill="#007b70"><title>${fmt(p.x)}, ${fmt(p.y)}</title></circle>`
    })
    .join('')
  const detail =
    `n = ${points.length} · ` +
    (fit
      ? `${L('线性拟合', 'Linear fit')}   y = ${fmt(fit.slope)}x ${fit.intercept < 0 ? '−' : '+'} ${fmt(Math.abs(fit.intercept))}    R² = ${fmt(fit.r2)}`
      : L('至少需要两个不同的横坐标', 'Two distinct x values required'))
  return {
    detail,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="660" height="290" viewBox="0 0 660 290" font-family="sans-serif" font-size="13" text-anchor="middle" fill="#20484a"><defs><clipPath id="fitClip"><rect x="90" y="40" width="535" height="194"/></clipPath></defs><text x="90" y="20" text-anchor="start">${esc(yLabel)}</text><text x="355" y="282">${esc(xLabel)}</text>${ticks}<polyline fill="none" stroke="#68bdb2" stroke-width="2" points="${points.map((p) => x(p.x) + ',' + y(p.y)).join(' ')}"/>${line}${dots}</svg>`,
  }
}
// Minimal standards-based uncompressed ZIP for offline Word documents.
function archive(files) {
  const enc = new TextEncoder(),
    body = [],
    directory = []
  const fields = (...numbers) =>
    new Uint8Array(
      numbers.flatMap((n) =>
        Array.isArray(n)
          ? [n[0] & 255, (n[0] >>> 8) & 255, (n[0] >>> 16) & 255, n[0] >>> 24]
          : [n & 255, (n >>> 8) & 255],
      ),
    )
  let offset = 0,
    size = 0
  for (const [name, data] of Object.entries(files)) {
    const id = enc.encode(name),
      raw = typeof data === 'string' ? enc.encode(data) : data
    let crc = -1
    for (const byte of raw) {
      crc ^= byte
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
    const header = [20, 0, 0, 0, 33, [~crc], [raw.length], [raw.length], id.length, 0]
    const local = fields([0x04034b50], ...header)
    const central = fields([0x02014b50], 20, ...header, 0, 0, 0, [0], [offset])
    body.push(local, id, raw)
    directory.push(central, id)
    offset += local.length + id.length + raw.length
    size += central.length + id.length
  }
  const n = Object.keys(files).length
  return new Blob([...body, ...directory, fields([0x06054b50], 0, 0, n, n, [size], [offset], 0)])
}
async function chartPng(svg) {
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  await img.decode()
  const c = document.createElement('canvas')
  c.width = 1320
  c.height = 580
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  const png = await new Promise((resolve) => c.toBlob(resolve))
  return new Uint8Array(await png.arrayBuffer())
}
export function word(title, detail, rows, events, png) {
  const picture = png
    ? `<w:p><w:r><w:drawing>
    <wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
      <wp:extent cx="6286500" cy="2762250"/>
      <wp:docPr id="1" name="Chart"/>
      <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
        <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
          <pic:nvPicPr><pic:cNvPr id="1" name="chart.png"/><pic:cNvPicPr/></pic:nvPicPr>
          <pic:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
          <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="6286500" cy="2762250"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>
        </pic:pic>
      </a:graphicData></a:graphic>
    </wp:inline>
  </w:drawing></w:r></w:p>`
    : ''

  const p = (s) => '<w:p><w:r><w:t>' + esc(s) + '</w:t></w:r></w:p>'
  const table = rows
    .map((row) => '<w:tr>' + row.map((v) => '<w:tc>' + p(v) + '</w:tc>').join('') + '</w:tr>')
    .join('')
  return archive({
    ...(png
      ? {
          'word/media/chart.png': png,
          'word/_rels/document.xml.rels':
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/chart.png"/></Relationships>',
        }
      : {}),
    '[Content_Types].xml':
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="png" ContentType="image/png"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels':
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${p(title) + p(detail) + picture}<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/></w:tblPr><w:tblGrid>${rows[0].map(() => '<w:gridCol w:w="1400"/>').join('')}</w:tblGrid>${table}</w:tbl>${events.map(p).join('')}<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/></w:sectPr></w:body></w:document>`,
  })
}
const locale = (lang) => (zh, en) => (lang === 'zh' ? zh : en)
const option = (id, label) => `<option value="${esc(id)}">${esc(label)}</option>`
export function report(el, { state, lang, replay }) {
  const L = locale(lang),
    samples = state.samples ?? [],
    history = state.history ?? []
  const title =
    L('实验报告', 'Lab report') + ' · ' + (state.task?.title?.[lang === 'zh' ? 0 : 1] || 'Chemistry Atlas')
  const events = history.map((a, i) => `#${i + 1} · ${fmt(a.t / 1000)} s · ${a.label}`)
  const identity = (s) => s.vesselId ?? s.name
  const vessels = new Map(samples.map((s) => [identity(s), s]))
  const ids = [...vessels.keys()]
  const vesselLabel = (s) =>
    vessels.get(identity(s)).name + (s.vesselId ? ' · ' + String(s.vesselId).slice(0, 5) : '')
  const names = [...vessels.values()].map(vesselLabel)
  const labels = {
    t: L('实际用时', 'Elapsed time') + ' (s)',
    simulatedSeconds: L('容器模拟时间', 'Vessel simulation time') + ' (s)',
    volume: L('体积', 'Volume') + ' (mL)',
    pH: 'pH',
    temp: 'T (°C)',
    mass: 'm (g)',
    gas: L('气体', 'Gas') + ' (mmol)',
    solid: L('固体', 'Solid') + ' (g)',
  }
  const species = [...new Set(samples.flatMap((s) => Object.keys(s.amounts || {})))]
  for (const id of species) {
    labels['n.' + id] = id + ' (mmol)'
    if (samples.some((s) => s.concentrations?.[id] != null)) labels['c.' + id] = id + ' (mol/L)'
    if (samples.some((s) => s.solids?.[id] != null)) labels['s.' + id] = id + L(' 固相', ' solid') + ' (mmol)'
  }
  const opts = Object.entries(labels)
    .map(([k, v]) => option(k, v))
    .join('')
  el.innerHTML = `<style>${css}</style><div class="atlas-doc"><h2>${esc(title)}</h2><div class="flow"><label>${L('容器', 'Vessel')}<select data-name>${names.map((n, i) => option(i, n)).join('')}${option('*', L('全部', 'All'))}</select></label><label>X<select data-x>${opts}</select></label><label>Y<select data-y>${opts}</select></label></div><div data-plot></div><div class="flow">${['CSV', 'JSON', 'HTML', 'Word', L('打印 / PDF', 'Print / PDF')].map((s, i) => `<button data-export="${i}">${s}</button>`).join('')}</div><h3>${L('操作回放', 'Replay')} (${events.length})</h3><div class="flow"><select aria-label="Step">${events.map((e, i) => option(i, e)).join('')}</select><button class="accent" ${events.length ? '' : 'disabled'}>${L('查看此步', 'View step')}</button></div></div>`
  const $ = (s) => el.querySelector(s)
  $('[data-y]').value = 'volume'
  $('.accent').onclick = () => replay(Number($('.accent').previousElementSibling.value))
  function update() {
    const key = $('[data-name]').value,
      x = $('[data-x]').value,
      y = $('[data-y]').value
    const subset = samples.filter((s) => key === '*' || identity(s) === ids[+key])
    const value = (s, k) => {
      const id = k.slice(2)
      if (k.startsWith('n.')) return s.amounts ? (s.amounts[id] ?? 0) : null
      if (k.startsWith('s.')) return s.solids ? (s.solids[id] ?? 0) : null
      if (k.startsWith('c.')) return s.volume && s.concentrations ? (s.concentrations[id] ?? 0) : null
      return s[k]
    }
    const err = (s, k) => (k === 'volume' ? Math.abs(s.error || 0) : 0)
    const points = subset
      .map((s) => ({ x: value(s, x), y: value(s, y), xe: err(s, x), ye: err(s, y) }))
      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    const { svg, detail } = chart(points, labels[x], labels[y], L)
    const note = L(
      '误差棒仅表示体积读数的 ± 仪器误差。按采样顺序连线，虚线为最小二乘拟合。',
      'Bars show ± instrument error on volume only. Lines follow sampling order. Dashes show least squares.',
    )
    const keys = [...new Set(['t', 'volume', 'pH', 'temp', 'mass', 'gas', 'solid', x, y])]
    const rows = [
      [L('容器', 'Vessel'), ...keys.map((k) => labels[k]), '± mL'],
      ...subset.map((s) => [vesselLabel(s), ...keys.map((k) => value(s, k)), s.error]),
    ]
    const visible = rows.map((r) => r.map((v) => (typeof v === 'number' ? fmt(v) : (v ?? '—'))))
    const table = visible
      .map((r, i) => {
        const tag = i ? 'td' : 'th'
        return '<tr>' + r.map((v) => `<${tag}>${esc(v)}</${tag}>`).join('') + '</tr>'
      })
      .join('')
    const plot = $('[data-plot]')
    plot.innerHTML =
      svg +
      '<strong>' +
      esc(detail) +
      '</strong><p><small>' +
      esc(note) +
      '</small></p><div class="sheet"><table>' +
      table +
      '</table></div>'
    const html = `<!DOCTYPE html><html lang="${lang}"><meta charset="utf-8"><title>${esc(title)}</title><style>${css}</style><main class="atlas-doc"><h2>${esc(title)}</h2>${plot.innerHTML}<h3>${L('记录', 'Log')}</h3>${events.map((e) => '<p>' + esc(e) + '</p>').join('')}</main></html>`
    const png = svg ? chartPng(svg).catch(() => null) : null
    const actions = [
      () => save(csv(rows), 'text/csv;charset=utf-8', 'atlas.csv'),
      () =>
        save(
          JSON.stringify({ title, x, y, detail, samples: subset, history }, null, 2),
          'application/json',
          'atlas.json',
        ),
      () => save(html, 'text/html', 'atlas.html'),
      async () =>
        save(
          word(title, `X = ${labels[x]}, Y = ${labels[y]} · ${detail} · ${note}`, visible, events, await png),
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'atlas.docx',
        ),
      () => {
        const win = window.open('', '_blank')
        if (win) {
          win.document.write(html)
          win.document.close()
          win.focus()
          win.print()
        } else window.print()
      },
    ]
    el.querySelectorAll('[data-export]').forEach((b, i) => (b.onclick = actions[i]))
  }
  el.querySelectorAll('select[data-x],select[data-y],select[data-name]').forEach((s) => (s.onchange = update))
  update()
}

const bilingual = ['title', 'principle', 'steps', 'variables', 'measurement', 'analysis', 'quiz', 'answer']
const modes = ['lessons', 'exams', 'puzzles']
const metrics = ['volume', 'mass', 'pH', 'gas', 'solid', 'temp']
const defaults = {
  mode: 'lessons',
  title: ['稀释', 'Dilution'],
  principle: ['溶质的量保持不变', 'Solute amount is conserved'],
  steps: ['加水至总体积 50 mL', 'Add water to reach 50 mL'],
  variables: ['加水体积', 'Water added'],
  measurement: ['体积 (mL)', 'Volume (mL)'],
  analysis: ['计算最终浓度', 'Calculate final concentration'],
  quiz: ['', ''],
  answer: ['', ''],
  initial: [{ id: 'NaCl', ml: 10, c: 0.1 }],
  allowed: ['H2O'],
  equipment: ['beaker'],
  limit: 1,
  seconds: 180,
  goal: { key: 'volume', target: 50, tolerance: 0.5 },
  weights: [40, 25, 20, 15],
}
export function validateTemplate(obj, chemicals, equipment, lang = 'en') {
  const L = locale(lang)
  const check = (ok, field) => {
    if (!ok) throw Error(L('请检查字段 ', 'Check field ') + field)
  }
  const inRange = (n, min, max) => Number.isFinite(n) && n >= min && n <= max
  const ids = chemicals.filter((c) => c.phase !== 'g').map((c) => c.id)
  check(modes.includes(obj?.mode), 'mode')
  const out = { mode: obj.mode, id: 'custom-' + Date.now() }
  for (const k of bilingual) {
    const pair = obj[k]
    check(
      Array.isArray(pair) && pair.length === 2 && pair.every((s) => typeof s === 'string' && s.length <= 2000),
      k,
    )
    check(k !== 'title' || pair.some((s) => s.trim()), k)
    out[k] = pair.map((s) => s.trim() || pair.find((t) => t.trim())?.trim() || '')
  }
  for (const [k, all] of [
    ['allowed', ids],
    ['equipment', equipment.map((e) => e.id)],
  ]) {
    check(Array.isArray(obj[k]) && obj[k].length <= all.length && obj[k].every((id) => all.includes(id)), k)
    out[k] = [...new Set(obj[k])]
  }
  check(
    !out.equipment.length || equipment.some((e) => out.equipment.includes(e.id) && e.capacity > 0),
    'equipment',
  )
  check(Array.isArray(obj.initial) && obj.initial.length <= 100, 'initial')
  out.initial = obj.initial.map((d) => {
    check(ids.includes(d?.id) && inRange(d.ml, 0.000001, 100000) && inRange(d.c, 0.000001, 20), 'initial')
    return { id: d.id, ml: d.ml, c: d.c }
  })
  const { key, target, tolerance } = obj.goal ?? {}
  check(metrics.includes(key) || chemicals.some((c) => c.id === key), 'goal.key')
  check(inRange(target, -1e9, 1e9) && inRange(tolerance, 0, 1e9), 'goal')
  out.goal = { key, target, tolerance }
  for (const [k, max] of [
    ['seconds', 86400],
    ['limit', 1000],
  ]) {
    check(Number.isInteger(obj[k]) && inRange(obj[k], k === 'limit' ? 1 : 0, max), k)
    out[k] = obj[k]
  }
  check(
    Array.isArray(obj.weights) &&
      obj.weights.length === 4 &&
      obj.weights.every((n) => inRange(n, 0, 100)) &&
      Math.abs(obj.weights.reduce((a, b) => a + b, 0) - 100) < 1e-8,
    'weights = 100',
  )
  out.weights = obj.weights.slice()
  return out
}
export function editor(el, { lang, start, chemicals, equipment }) {
  const L = locale(lang)
  const labels = L(
    ['标题', '原理', '步骤', '变量', '测量', '分析', '测验', '答案'],
    ['Title', 'Principle', 'Steps', 'Variables', 'Measurement', 'Analysis', 'Quiz', 'Answer'],
  )
  function render(task) {
    const numeric = (k, title, v) =>
      `<label>${title}<input type="number" step="any" required name="${k}" value="${v}"></label>`
    const list = (k, label, items) =>
      `<details><summary>${label} · ${L('留空不限', 'Empty allows all')}</summary><div class="fields" style="max-height:210px;overflow:auto">${items.map((i) => `<label style="display:flex;align-items:center"><input type="checkbox" name="${k}" value="${esc(i.id)}" ${task[k].includes(i.id) ? 'checked' : ''}>${esc(i.id + ' · ' + i[lang])}</label>`).join('')}</div></details>`
    const stocks = chemicals.filter((c) => c.phase !== 'g')
    el.innerHTML = `<style>${css}</style><form class="atlas-doc">
    <h2>${L('设计实验', 'Design a lab')}</h2>
    <div class="flow"><label>${L('模式', 'Mode')}<select name="mode">${modes.map((m, i) => option(m, L(['教学', '考核', '解谜'], ['Lesson', 'Exam', 'Puzzle'])[i])).join('')}</select></label>
    <label>${L('导入配置', 'Import template')}<input type="file" accept=".json" name="file"></label></div>
    ${bilingual.map((k, i) => `<div class="fields">${[0, 1].map((j) => `<label>${labels[i]} · ${j ? 'EN' : '中文'}<textarea name="${k + j}" maxlength="2000" rows="${i === 2 ? 3 : 1}">${esc(task[k][j])}</textarea></label>`).join('')}</div>`).join('')}
    <h3>${L('初始材料', 'Initial materials')}</h3>
    <small>${L('溶液单位为 mL 和 mol/L。固体以两数乘积表示 mmol。', 'Solutions use mL and mol/L. For solids, the product gives mmol.')}</small>
    <div data-stock></div><button type="button" data-add>+ ${L('添加材料', 'Add material')}</button>
    ${list('allowed', L('允许领取', 'Allowed reagents'), stocks)}
    ${list('equipment', L('器材', 'Equipment'), equipment)}
    <h3>${L('目标与限制', 'Goal and limits')}</h3>
    <div class="fields">
    <label>${L('测量值', 'Metric')}<select name="key">${metrics.map((k, i) => option(k, k + ' ' + ['mL', 'g', '', 'mmol', 'g', '°C'][i])).join('') + chemicals.map((c) => option(c.id, c.id + ' mmol')).join('')}</select></label>
    ${numeric('target', L('目标', 'Target'), task.goal.target)}
    ${numeric('tolerance', L('允许误差', 'Tolerance'), task.goal.tolerance)}
    ${numeric('limit', L('最多领取种数', 'Max distinct reagents'), task.limit)}
    ${numeric('seconds', L('时间 (s)', 'Time (s)'), task.seconds)}</div>
    <h3>${L('分值合计须为 100', 'Weights must total 100')}</h3>
    <div class="fields">${task.weights.map((n, i) => numeric('w' + i, L(['准确度', '规范', '分析', '速度'], ['Accuracy', 'Procedure', 'Analysis', 'Speed'])[i], n)).join('')}</div>
    <p role="alert"></p><div class="flow"><button type="button" data-save>${L('导出配置', 'Export JSON')}</button><button type="submit" class="accent">${L('开始实验', 'Start lab')}</button></div></form>`
    const form = el.querySelector('form'),
      field = (k) => form.elements.namedItem(k)
    field('mode').value = task.mode
    field('key').value = task.goal.key
    function dose(d) {
      const row = document.createElement('div')
      row.className = 'flow'
      row.innerHTML = `<select aria-label="ID" name="stock">${stocks.map((c) => option(c.id, c.id + ' · ' + c[lang])).join('')}</select>${numeric('ml', 'mL', d.ml)}${numeric('c', 'mol/L', d.c)}<button type="button" aria-label="${L('删除', 'Remove')}">×</button>`
      row.querySelector('select').value = d.id
      row.querySelector('button').onclick = () => row.remove()
      form.querySelector('[data-stock]').append(row)
    }
    task.initial.forEach(dose)
    form.querySelector('[data-add]').onclick = () => dose({ id: 'H2O', ml: 10, c: 1 })
    const error = (e) => (form.querySelector('[role=alert]').textContent = e.message)
    const validate = (t) => validateTemplate(t, chemicals, equipment, lang)
    field('file').onchange = async (e) => {
      const file = e.target.files[0]
      if (!file) return
      try {
        if (file.size > 200000) throw Error('JSON > 200 kB')
        render(validate(JSON.parse(await file.text())))
      } catch (err) {
        error(err)
      }
    }
    function collect(fn) {
      if (!form.reportValidity()) return
      const data = new FormData(form),
        num = (k) => Number(data.get(k))
      const t = {
        mode: data.get('mode'),
        seconds: num('seconds'),
        limit: num('limit'),
        equipment: data.getAll('equipment'),
        allowed: data.getAll('allowed'),
        goal: { key: data.get('key'), target: num('target'), tolerance: num('tolerance') },
        weights: [0, 1, 2, 3].map((i) => num('w' + i)),
        initial: data.getAll('stock').map((id, i) => ({ id, ml: +data.getAll('ml')[i], c: +data.getAll('c')[i] })),
      }
      for (const k of bilingual) t[k] = [data.get(k + 0), data.get(k + 1)]
      try {
        fn(validate(t))
      } catch (err) {
        error(err)
      }
    }
    form.onsubmit = (e) => {
      e.preventDefault()
      collect(start)
    }
    form.querySelector('[data-save]').onclick = () =>
      collect((t) => save(JSON.stringify(t, null, 2), 'application/json', 'atlas-template.json'))
  }
  render(defaults)
}
