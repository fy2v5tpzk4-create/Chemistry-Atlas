import {
  templates,
  worksheet,
  checkTable,
  checkStep,
  validateSheet,
  steps,
  scaleMax,
} from './classwork.js'
import { step } from './titration.js'
import { esc, save } from './report.js'

const storageKey = 'chemistry-atlas-public/classroom/v1'
const fmt = (n) => (n == null ? '—' : Number(n.toPrecision(10)))
const translate = (lang) => (zh, en) => (lang === 'zh' ? zh : en)
const title = (p, t) =>
  p.id +
  ' · ' +
  (p.titre ? t('虚拟滴定', 'Virtual titration') : t('限量试剂', 'Limiting reactant')) +
  ' / ' +
  p.acid
const task = (p, t) =>
  p.titre
    ? t('根据所选读数的平均用量估算酸的浓度。', 'Estimate the acid concentration from your mean titre.')
    : t(
        '根据溶质质量与酸的用量，判断哪一方先耗尽。',
        'Identify the limiting reactant using solute mass and the acid sample.',
      )
const given = (p, w, t) =>
  steps(p, w, t)[0]
    .fields.slice(0, -1)
    .map((f) => f.label + ' = ' + f.value + ' ' + f.unit)
    .join('　 · 　')
const total = (w) => Object.values(w.points).reduce((n, s) => n + Number(s), 0)
const rule = (w, t) =>
  t(
    `至少选 ${esc(w.min)} 次非粗滴定，所选用量的极差 ≤ ${esc(w.spread)} cm³。`,
    `Select at least ${esc(w.min)} non-rough titres with a range ≤ ${esc(w.spread)} cm³.`,
  )
const tolerance = (w, t) =>
  t(
    `计算值允许相对误差 ±${esc(w.tolerance)}%。已知量、单位、比例与判断须正确。`,
    `Allow ±${esc(w.tolerance)}% relative error for calculated values. Givens, units, ratios and decisions must be correct.`,
  )
const notesGuide = (p, t) =>
  p.titre
    ? t(
        '说明选取或排除读数的依据，并用平均用量支持浓度估计。',
        'Justify your choice of readings and support the estimate with your mean titre.',
      )
    : t(
        '用两方的 n/ν 解释你的判断。ν 表示配平系数。',
        'Support your conclusion with both n/ν values. ν is the balanced coefficient.',
      )
const display = (s, t) => (s === 'tie' ? t('恰好反应', 'Exact proportions') : esc(s || '—'))
function message(code, t) {
  const messages = {
    blank: ['补全初、末读数。', 'Enter both readings.'],
    range: [`读数须在 0–${scaleMax} cm³ 之间。`, `Readings must be within 0–${scaleMax} cm³.`],
    division: [`按 ${step} cm³ 的分度记录。`, `Use ${step} cm³ divisions.`],
    order: ['末读数须大于初读数。', 'Final reading must exceed initial.'],
    rough: ['粗滴定只做参考，请取消勾选该行。', 'Rough runs are for reference. Deselect the row.'],
    few: ['所选次数不足，按题目规则勾选。', 'Select enough eligible readings.'],
    spread: [
      '所选用量极差过大。比较最大与最小用量，再调整选择。',
      'Spread too large. Compare the largest and smallest titres and revise your selection.',
    ],
    subset: ['没有满足规则的组合。请检查读数和极差。', 'No valid subset. Review readings and spread.'],
    given: ['给定值须为 0.000001–1000 范围内的数。', 'Givens must be numbers from 0.000001 to 1000.'],
    points: [
      '各步分值须为 0–100 的整数，总分须大于零。',
      'Use whole marks from 0 to 100 with a positive total.',
    ],
    tolerance: ['相对误差须在 0.0001%–10% 之间。', 'Relative tolerance must be between 0.0001% and 10%.'],
    rule: [
      '最少次数为 2–20 的整数，极差上限为 0–50 cm³。',
      'Use a whole minimum of 2–20 and a range of 0–50 cm³.',
    ],
    missing: ['还没有填完这一项。', 'Complete this field.'],
    missingUnit: ['请选择单位。', 'Select a unit.'],
    unit: [
      '单位不匹配。核对物理量和本步要求的单位。',
      'Check the quantity and the unit requested in this step.',
    ],
    ratio: [
      '按酸与碱的顺序，输入配平方程中两项系数的正整数比。',
      'Enter the positive integer ratio of coefficients, acid first.',
    ],
    copy: ['请核对题目给出的数值，暂不换算。', 'Copy the given value before converting.'],
    positive: ['请输入有限的正数。', 'Enter a finite positive number.'],
    math: ['重新计算，注意单位和舍入。', 'Recalculate and check units and rounding.'],
    choice: ['再比较两方的 n/ν。', 'Compare both n/ν values again.'],
    table: ['先到滴定记录表选出满足规则的一组数据。', 'Select a valid group in the titration table first.'],
  }
  return code ? t(...messages[code]) : ''
}
function answerText(f, answers, t) {
  if (f.unit === 'ratio') return esc(answers.ratio || '—') + ' ∶ ' + esc(answers.right || '—')
  if (f.unit === 'choice') return display(answers[f.key], t)
  return esc(answers[f.key] || '—') + ' ' + esc(answers[f.key + 'Unit'] || '—')
}
function label(f) {
  return f.label + (['dm³', 'cm³'].includes(f.unit) && f.method ? ' → ' + f.unit : '')
}
function readingsHTML(w, t, kind) {
  const check = checkTable(w),
    student = kind === 'student',
    report = kind === 'report'
  const yes = t('是', 'Yes'),
    no = t('否', 'No')
  const tr = (cells, tag = 'td') =>
    '<tr>' + cells.map((c) => '<' + tag + '>' + c + '</' + tag + '>').join('') + '</tr>'
  return `<h2>${t('滴定记录', 'Titration record')} · cm³</h2><p>${rule(w, t)}</p><table>${tr(['#', t('初', 'Start'), t('末', 'End'), t('粗滴定', 'Rough'), 'ΔV', t('选入', 'Use'), ...(report ? [t('标记 / 观察', 'Status / Notes')] : [])], 'th')}
 ${w.rows
   .map((r, i) => {
     const row = check.rows[i]
     return tr([
       i + 1,
       esc(r.start),
       esc(r.end),
       r.rough ? yes : no,
       student ? '______' : (row.delta?.toFixed(1) ?? '—'),
       student ? '□' : r.use ? yes : no,
       ...(report
         ? [
             esc(
               [
                 row.issue ? message(row.issue, t) : '',
                 r.pH ? t('挑战', 'Challenge') + ' · pH ' + r.pH : '',
                 r.note,
               ]
                 .filter(Boolean)
                 .join(' · '),
             ),
           ]
         : []),
     ])
   })
   .join(
     '',
   )}</table><p>${t('平均用量', 'Mean titre')}　${student ? '________ cm³' : check.error ? message(check.error, t) : fmt(check.mean) + ' cm³'}</p>`
}
// Printable files are constructed from explicit fields. No app state, scripts or hidden key in a student sheet.
export function paper(p, source, kind, lang, work) {
  if (!['report', 'student'].includes(kind)) throw Error('Unavailable export')
  const t = translate(lang),
    report = kind === 'report'
  const w = structuredClone(source)
  const name = report
    ? t('我的课堂报告', 'My class report')
      : t('学生题单', 'Student worksheet')
  const stages = steps(p, w, t)
  const rows = stages
    .map((s, i) => {
      const fields = s.fields
        .map((f) => {
          const response = report
            ? (i < work.done && f.method ? f.method + ' → ' : '') + answerText(f, work.answers, t)
              : '________________'
          return `<div>${label(f)}　${response}</div>`
        })
        .join('')
      const extra =
        i === 5
          ? `<p>${notesGuide(p, t)}</p>${report ? `<p>${t('观察', 'Observations')}　${esc(work.observation)}</p><p>${t('结论', 'Conclusion')}　${esc(work.conclusion)}</p>` : '<p>________________________________________________</p><p>________________________________________________</p>'}`
          : ''
      const mark = report
        ? i === 5
          ? t('自述', 'Reflection')
          : i < work.done
            ? '✓'
            : t('未核对', 'Unchecked')
        : w.points[s.id] + t(' 分', ' marks')
      return `<section><h3>${i + 1} · ${s.name}　<small>${esc(mark)}</small></h3>${fields}${extra}</section>`
    })
    .join('')
  return `<!doctype html><html lang="${lang === 'zh' ? 'zh' : 'en'}"><meta charset="utf-8"><title>Chemistry Atlas · ${name}</title><style>
 body{max-width:760px;margin:5% auto;padding:0 4%;font:15px/1.6 system-ui;color:#163d41;overflow-wrap:anywhere}h1,h2,h3,p{margin:8px 0}h1{font-size:24px}h2{font-size:18px}h3{font-size:16px;color:#00665d}small{float:right}section{break-inside:avoid;border-top:1px solid #abc;margin-top:10px}p,td{white-space:pre-wrap}table{width:100%;border-collapse:collapse}th,td{border:1px solid #abc;padding:4px;text-align:center}@media print{body{font-size:10pt;margin:0;padding:0}tr{break-inside:avoid}h1,h2,h3{break-after:avoid}}
 </style><body><b>CHEMISTRY ATLAS　 /　${t('仅限虚拟课堂', 'Virtual classroom only')}</b><h1>${name} · ${title(p, t)}</h1>${report ? '' : `<p>${t('姓名', 'Name')} _______________　${t('总分', 'Total')} ${total(w)}</p>`}
 <h2>${p.equation}</h2><p>${given(p, w, t)}</p><b>${task(p, t)}</b><p>${t('写明各量的单位，列出计算过程。', 'Show your work and units.')} ${tolerance(w, t)}</p>
 ${p.titre ? readingsHTML(w, t, kind) : ''}${rows}</body></html>`
}

const fresh = (w) => ({ sheet: w, answers: {}, done: 0, observation: '', conclusion: '' })
const blank = () => ({
  index: 0,
  books: templates.map((p) => ({ student: fresh(worksheet(p)), teacher: worksheet(p) })),
})
export function classroom(el, lang, menu) {
  const t = translate(lang)
  let data,
    stored = null,
    page = 'board'
  try {
    stored = localStorage.getItem(storageKey)
    data = stored ? JSON.parse(stored) : blank()
    if (!templates[data.index] || data.books.length !== templates.length) throw Error()
    data.books.forEach(({ student, teacher }, i) => {
      if (
        validateSheet(templates[i], student.sheet, false) ||
        !Number.isInteger(student.done) ||
        student.done < 0 ||
        student.done > 5
      )
        throw Error()
      for (const w of [student.sheet, teacher]) {
        checkTable(w)
        steps(templates[i], w, t)
        total(w)
      }
    })
  } catch {
    if (
      stored &&
      !confirm(t('课堂记录无法读取。重置课堂工具包？', 'Cannot read the toolkit. Reset classroom data?'))
    )
      return menu()
    data = blank()
  }
  const $ = (q) => el.querySelector(q)
  const on = (id, fn) => ($('#cw-' + id).onclick = fn)
  function persist() {
    try {
      if (localStorage.getItem(storageKey) !== stored) throw Error()
      const next = JSON.stringify(data)
      localStorage.setItem(storageKey, next)
      stored = next
      $('#cw-save').textContent = t('已单独保存', 'Saved separately')
    } catch {
      $('#cw-save').textContent = t('未保存，请检查存储或其他标签页', 'Unsaved. Check storage or other tabs.')
    }
  }
  function render() {
    const p = templates[data.index],
      book = data.books[data.index],
      work = book.student
    const teacher = page === 'teacher',
      table = page === 'table'
    const w = teacher ? book.teacher : work.sheet
    const stages = steps(p, w, t),
      a = work.answers
    const btn = (id, text, primary = false) =>
      `<button id="cw-${id}" class="${primary ? 'primary' : ''}">${text}</button>`
    const input = (id, value, label, attrs = '') =>
      `<input id="cw-${id}" aria-label="${esc(label)}" maxlength="32" value="${esc(value)}" inputmode="decimal" autocomplete="off" ${attrs}>`
    const tabs = [
      ['board', t('计算草稿板', 'Scratchpad')],
      ...(p.titre ? [['table', t('滴定记录表', 'Titres')]] : []),
      ['report', t('我的报告', 'Report')],
      ['teacher', t('教师出题', 'Teacher')],
    ]
    const summary = `<section class="cw-brief"><strong>${p.equation}</strong><div>${task(p, t)}</div><div>${given(p, w, t)}</div></section>`
    const feedback = '<div id="cw-hint" role="status"></div>'
    function control(f) {
      const k = f.key
      if (f.unit === 'ratio')
        return `<div class="cw-pair">${input(k, a.ratio, p.acid + ' ν')} ∶ ${input('right', a.right, p.base + ' ν')}</div>`
      const choice = f.unit === 'choice'
      const units = choice
        ? [p.acid, p.base, 'tie']
        : ['g', 'g/mol', 'mol', 'cm³', 'dm³', 'mol/dm³', 'mmol', 'mL']
      const name = choice ? k : k + 'Unit'
      return `<div class="cw-pair">${choice ? '' : input(k, a[k], f.label)}<select id="cw-${name}" aria-label="${f.label} ${choice ? '' : t('单位', 'unit')}"><option value="">${choice ? t('请选择', 'Choose') : t('单位', 'Unit')}</option>${units.map((u) => `<option value="${u}" ${a[name] === u ? 'selected' : ''}>${display(u, t)}</option>`).join('')}</select></div>`
    }
    function board() {
      const i = work.done,
        stage = stages[i]
      const verified = stages
        .slice(0, i)
        .map(
          (s, n) =>
            `<div class="cw-past"><b>✓ ${s.name}</b><div>${s.fields.map((f) => f.label + ' = ' + answerText(f, a, t)).join('　')}</div>${btn('edit' + n, t('修改', 'Edit'))}</div>`,
        )
        .join('')
      const check = p.titre ? checkTable(w) : null
      const needsTable = i > 0 && check?.error
      return (
        summary +
        `<div class="cw-route">${stages
          .slice(0, 5)
          .map(
            (s, n) =>
              `<span class="${n < i ? 'ok' : n === i ? 'now' : ''}">${n < i ? '✓' : n + 1} ${s.name}</span>`,
          )
          .join('')}</div>${verified}
    ${check && i > 0 ? `<div class="cw-actions">${btn('records', t('选择滴定读数', 'Choose readings'), !!needsTable)} ${check.error ? message(check.error, t) : t('所选平均用量', 'Selected mean') + ' ' + fmt(check.mean) + ' cm³'}</div>` : ''}
    ${
      i === 5
        ? `<h3>✓ ${t('五步已核对，补充观察与结论。', 'Five steps checked. Add observations and a conclusion.')}</h3>${btn('finish', t('整理报告', 'Prepare report'), true)}`
        : needsTable
          ? rule(w, t)
          : `<h3>0${i + 1}　${stage.name}</h3>
    <p>${[t('按题目原单位抄录。再从方程读取酸与碱的系数比。', 'Copy each value in its original unit. Read the acid to base ratio from the equation.'), '1 dm³ = 1000 cm³', p.titre ? 'n = cV' : 'n = m/M　 · 　n = cV', t('ν 代表配平系数。', 'ν denotes a balanced coefficient.'), p.titre ? 'c = n/V' : t('比较两方 n/ν。', 'Compare both n/ν values.')][i]}</p>
    <div class="cw-grid">${stage.fields.map((f) => `<div><label for="cw-${f.key}">${label(f)}</label>${control(f)}</div>`).join('')}</div>
    ${feedback}<div class="cw-actions">${btn('check', t('核对这一步', 'Check step'), true)}<small>${tolerance(w, t)}</small></div>`
    }`
      )
    }
    function ledger() {
      const check = (id, flag, text) =>
        `<input id="cw-${id}" aria-label="${text}" type="checkbox" ${flag ? 'checked' : ''}>`
      const start = t('初读数', 'Initial'),
        end = t('末读数', 'Final'),
        rough = t('粗滴定', 'Rough'),
        use = t('选入', 'Use')
      const note = t('观察', 'Notes')
      return `<div class="cw-ledger"><div class="cw-line cw-cols"><span>#</span><span>${start}</span><span>${end}</span><span>ΔV</span><span>${rough}</span>${teacher ? '' : `<span>${use}</span><span>${note}</span>`}<span></span></div>
    ${w.rows
      .map(
        (
          r,
          i,
        ) => `<div class="cw-line"><b>${i + 1}</b>${input('start' + i, r.start, start + ' ' + (i + 1))}${input('end' + i, r.end, end + ' ' + (i + 1))}<output id="cw-delta${i}"></output>${check('rough' + i, r.rough, rough + ' ' + (i + 1))}
    ${teacher ? '' : `${check('use' + i, r.use, use + ' ' + (i + 1))}<input id="cw-note${i}" aria-label="${note} ${i + 1}" placeholder="${note}" maxlength="240" value="${esc(r.note)}">`}
    <button id="cw-delete${i}" aria-label="${t('删除行', 'Remove row')} ${i + 1}">×</button><small id="cw-status${i}"></small></div>`,
      )
      .join('')}</div>
    <div class="cw-actions">${btn('add', t('＋ 添加记录', '＋ Add reading'))}</div>`
    }
    function studentTable() {
      return `<h3>${p.equation}　·　cm³</h3><p>${rule(w, t)} ${t('勾选「选入」才参与平均。误选会暂停计算。', 'Only checked rows count. Invalid selections block the mean.')}</p>
   <p>${t('请添加自己的虚拟读数，可修改或逐行删除。', 'Add your virtual readings. You can edit or remove individual rows.')}</p>
   ${ledger()}${feedback}<div class="cw-summary"><div><b>${t('平均用量', 'Mean titre')}</b>　<strong id="cw-mean"></strong><div id="cw-selection" role="status"></div></div>${btn('return', t('回到计算', 'Back to work'), true)}</div>`
    }
    function teacherPanel() {
      const number = (k, v, name) => `<label>${name}${input(k, v, name)}</label>`
      return `<h3>${p.equation}</h3>${task(p, t)}<p>${t('教师草稿与学生记录分开。修改题设不会改动虚拟模型。', 'Teacher drafts are separate from student records. Edits affect the worksheet only.')}</p>
   <div class="cw-grid">${stages[0].fields
     .filter((f) => f.key in p.values)
     .map((f) => number(f.key, w.values[f.key], f.label + ' / ' + f.unit))
     .join('')}
   ${number('tolerance', w.tolerance, t('计算相对误差 ± %', 'Relative error ± %'))}
   ${p.titre ? number('min', w.min, t('最少次数', 'Minimum count')) + number('spread', w.spread, t('最大极差 / cm³', 'Max range / cm³')) : ''}</div>
   ${p.titre ? `<h3>${t('题给读数', 'Given readings')} · cm³</h3>${ledger()}` : '<p>M · ' + p.base + ' = ' + p.M + ' g/mol</p>'}
   <h3>${t('分步得分点', 'Mark allocation')}　·　<span id="cw-total"></span></h3><div class="cw-grid cw-marks">${stages.map((s) => number('pts-' + s.id, w.points[s.id], s.name)).join('')}</div>
   ${feedback}<div class="cw-actions">${btn('student', t('导出无答案学生版', 'Student sheet'), true)}${btn('apply', t('用此题练习', 'Practise this sheet'))}</div>`
    }
    function reportPanel() {
      return (
        summary +
        `<h3>${t('计算核对进度', 'Steps checked')}　${work.done} / 5</h3>
   <p>${notesGuide(p, t)}</p>${['observation', 'conclusion'].map((k, i) => `<label>${i ? t('结论', 'Conclusion') : t('观察与记录', 'Observations')}<textarea id="cw-${k}" rows="3" maxlength="4000">${esc(work[k])}</textarea></label>`).join('')}
   <div class="cw-actions">${btn('download', t('导出课堂报告', 'Download report'), true)}<small>${t('含全部记录、选择、草稿和结论，未核对的步骤保留标记。', 'Includes all rows, selections, work and conclusion. Unchecked steps are marked.')}</small></div>`
      )
    }
    el.innerHTML = `<div class="cw ${teacher ? 'cw-teaching' : ''}">
   <div class="cw-top">${btn('back', t('‹ 菜单', '‹ Menu'))}<select aria-label="${t('题目', 'Task')}" id="cw-task">${templates.map((q, n) => `<option value="${n}" ${n === data.index ? 'selected' : ''}>${title(q, t)}</option>`).join('')}</select><small id="cw-save"></small></div>
   <nav>${tabs.map(([id, name]) => `<button id="cw-tab-${id}" aria-pressed="${page === id}">${name}</button>`).join('')}</nav>
   ${teacher ? teacherPanel() : table ? studentTable() : page === 'report' ? reportPanel() : board()}</div>`

    function go(id) {
      page = id
      render()
      el.closest('dialog').scrollTop = 0
    }
    on('back', menu)
    $('#cw-task').onchange = (e) => {
      data.index = Number(e.target.value)
      go(teacher ? 'teacher' : 'board')
    }
    for (const [id] of tabs) on('tab-' + id, () => go(id))
    const bind = (id, obj, k = id, callback = () => {}) => {
      const field = $('#cw-' + id)
      field.oninput = () => {
        obj[k] = field.type === 'checkbox' ? field.checked : field.value
        callback()
        persist()
      }
    }
    const download = (kind) =>
      save(paper(p, w, kind, lang, work), 'text/html;charset=utf-8', 'Atlas-' + p.id + '-' + kind + '.html')
    function refreshTable() {
      const { rows, error, mean } = checkTable(w)
      rows.forEach((r, i) => {
        $('#cw-delta' + i).textContent = r.delta?.toFixed(1) ?? '—'
        const status = $('#cw-status' + i)
        status.textContent = [
          w.rows[i].pH ? t('挑战', 'Challenge') + ' · pH ' + w.rows[i].pH : '',
          r.issue === 'rough' && (teacher || !r.use)
            ? t('粗滴定，仅供参考', 'Rough · reference only')
            : message(r.issue, t),
        ]
          .filter(Boolean)
          .join(' · ')
        status.classList.toggle('cw-error', !!r.issue && r.use)
      })
      if (!teacher) {
        $('#cw-mean').textContent = mean === null ? '—' : fmt(mean) + ' cm³'
        const selected = rows.map((r, i) => (r.use ? '#' + (i + 1) : '')).filter(Boolean)
        $('#cw-selection').textContent =
          selected.join(' · ') + ' ' + (message(error, t) || t('符合题目规则', 'Valid selection'))
        $('#cw-selection').classList.toggle('cw-error', !!error && selected.length > 0)
      }
    }
    function validate() {
      const err = validateSheet(p, w)
      $('#cw-total').textContent = Number.isFinite(total(w)) ? total(w) : '—'
      $('#cw-hint').textContent = message(err, t)
      for (const k of ['student', 'apply']) $('#cw-' + k).disabled = !!err
    }
    if ((teacher || table) && p.titre) {
      function changed(affectsMean) {
        if (teacher) validate()
        else if (affectsMean) work.done = Math.min(work.done, 1)
        refreshTable()
      }
      w.rows.forEach((r, i) => {
        for (const k of teacher ? ['start', 'end', 'rough'] : ['start', 'end', 'rough', 'use', 'note'])
          bind(k + i, r, k, () => {
            if (k === 'note') return
            if (k === 'start' || k === 'end') delete r.pH
            changed(k === 'use' || r.use)
          })
        on('delete' + i, () => {
          if (!confirm(t('删除第 ', 'Remove row ') + (i + 1) + '?')) return
          if (!teacher && r.use) work.done = Math.min(work.done, 1)
          w.rows.splice(i, 1)
          render()
        })
      })
      on('add', () => {
        w.rows.push({ start: '', end: '', use: false, rough: false })
        render()
        $('#cw-start' + (w.rows.length - 1)).focus()
      })
      refreshTable()
      if (table) {
        on('return', () => go('board'))
      }
    }
    if (teacher) {
      for (const k of Object.keys(p.values)) bind(k, w.values, k, validate)
      for (const k of p.titre ? ['tolerance', 'min', 'spread'] : ['tolerance']) bind(k, w, k, validate)
      for (const s of stages) bind('pts-' + s.id, w.points, s.id, validate)
      on('student', () => download('student'))
      on('apply', () => {
        if (
          !confirm(
            t(
              '替换本题学生草稿及记录？需要保留时请先导出报告。',
              'Replace student work and readings for this task? Export first to keep a copy.',
            ),
          )
        )
          return
        book.student = fresh(structuredClone(w))
        go('board')
      })
      validate()
    } else if (page === 'report') {
      bind('observation', work)
      bind('conclusion', work)
      on('download', () => download('report'))
    } else if (page === 'board') {
      if ($('#cw-records')) on('records', () => go('table'))
      for (let n = 0; n < work.done; n++)
        on('edit' + n, () => {
          work.done = n
          render()
        })
      if (work.done === 5) on('finish', () => go('report'))
      if ($('#cw-check')) {
        for (const f of stages[work.done].fields) {
          const keys = f.unit === 'choice' ? [f.key] : [f.key, f.unit === 'ratio' ? 'right' : f.key + 'Unit']
          for (const k of keys) bind(k, a, k, () => ($('#cw-hint').textContent = ''))
        }
        on('check', () => {
          const err = checkStep(p, w, a, work.done, t)
          if (err) {
            $('#cw-hint').textContent = [err.label, message(err.code, t), err.method]
              .filter(Boolean)
              .join(' · ')
            const target =
              err.code === 'missingUnit' || err.code === 'unit'
                ? err.key + 'Unit'
                : err.key === 'ratio' && a.ratio
                  ? 'right'
                  : err.key
            $('#cw-' + target)?.focus()
            return
          }
          work.done++
          render()
          const focus = $('#cw-check') || $('#cw-records') || $('#cw-finish')
          focus?.scrollIntoView({ block: 'nearest' })
        })
      }
    }
    persist()
  }
  render()
}
