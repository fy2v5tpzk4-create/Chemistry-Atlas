import { challengeAvailable } from './titration.js'
import { challenge } from './challenge.js'
import { lesson, initialCup, paintBench, apparatus, guideTools, band, strip, round } from './tutorial.js'
import { create, read } from './engine.js'
import { issue, unseal, withdraw, deliver } from './inventory.js'
import { particleLayer, phenomena } from './particles.js'

// Separate from the lab's autosave pointer, revisions and named slots.
const key = 'chemistry-atlas-public/practice/L14-v1'
export function hasPractice() {
  try {
    return localStorage.getItem(key) !== null
  } catch {
    return false
  }
}
const empty = () => ({ actions: [], why: '', finished: false, selected: '', ml: '' })
const check = (condition, msg = 'invalid') => {
  if (!condition) throw Error(msg)
}

// Store only player actions and draft fields. Rebuild readings, inventory,
// loaded tools and the review from the same actions on resume or undo.
export function replayPractice(save) {
  check(Array.isArray(save.actions) && typeof save.why === 'string' && typeof save.finished === 'boolean')
  check((save.selected === '' || guideTools.includes(save.selected)) && typeof save.ml === 'string')
  const cup = initialCup()
  const start = read(cup.v).volume
  const bottle = { stock: issue({ task: lesson, reserves: {}, items: [], actions: [] }, lesson.allowed[0]) }
  const rows = [],
    observations = []
  let tool
  for (const a of save.actions) {
    const row = { op: a.op }
    if (a.op === 'open') {
      check(!bottle.stock.open)
      unseal(bottle, lesson.portions[0].c)
    } else if (a.op === 'draw') {
      check(!tool?.load && guideTools.includes(a.type), 'tool')
      tool = { type: a.type, v: create() }
      withdraw(bottle, tool, a.ml)
      Object.assign(row, { type: a.type, ml: a.ml })
    } else if (a.op === 'add') {
      check(tool?.load)
      Object.assign(row, { type: tool.type, ml: tool.load.ml })
      deliver(tool, cup)
    } else if (a.op === 'record') {
      const { pH, volume } = read(cup.v)
      const tone = band(pH)
      check(!observations.some((o) => o.pH === round(pH) && o.tone === tone), 'duplicate')
      Object.assign(row, { pH: round(pH), tone, ml: round(volume - start) })
      observations.push(row)
    } else throw Error('invalid')
    rows.push(row)
  }
  if (save.finished) {
    check(
      rows.some((r) => r.op === 'add'),
      'transfer',
    )
    check(observations.length >= 2, 'observations')
    check((save.why.match(/\p{L}/gu) || []).length >= 3, 'explanation')
  }
  return { cup, bottle, tool, rows, observations }
}

export function practice(lang, menu, leave, fresh = false) {
  const t = (zh, en) => (lang === 'zh' ? zh : en)
  let stored = null,
    save = empty(),
    lab
  try {
    stored = localStorage.getItem(key)
  } catch {}
  if (
    stored &&
    fresh &&
    !confirm(
      t('新练习将替换上次独立练习。要继续吗？', 'Replace your previous independent practice with a new attempt?'),
    )
  )
    return
  try {
    if (!fresh && stored) save = JSON.parse(stored)
    lab = replayPractice(save)
  } catch {
    if (!confirm(t('练习存档无法读取。要重新开始吗？', 'Cannot read the practice save. Start over?'))) return
    save = empty()
    lab = replayPractice(save)
  }
  leave()
  const dialog = document.createElement('dialog')
  dialog.id = 'guide'
  dialog.className = 'practice'
  dialog.setAttribute('aria-labelledby', 'p-title')
  dialog.innerHTML = `<div class="g-head"><b id="p-title"></b><button id="p-language"></button><button id="p-exit"></button></div>
 <div class="g-scroll"><div id="p-status" role="status"></div>
 <div id="p-goal"></div><div id="p-clue" role="status"></div><div class="g-stage"><div id="g-bench"></div><div id="g-reading"></div></div>
 <div id="p-area"></div><div id="g-feedback" role="status"></div><div id="g-notes"></div>
 <div id="p-end"></div></div>`
  document.body.append(dialog)
  const $ = (s) => dialog.querySelector(s)
  const bench = $('#g-bench')
  const motion = particleLayer(bench, () => lang)
  let clue = 0
  function persist() {
    try {
      if (localStorage.getItem(key) !== stored) throw Error()
      const value = JSON.stringify(save)
      localStorage.setItem(key, value)
      stored = value
      $('#p-status').textContent = ''
    } catch {
      $('#p-status').textContent = t(
        '进度未保存。请检查浏览器存储空间、权限或其他标签页。',
        'Progress not saved. Check storage, permissions and other tabs.',
      )
    }
  }
  function close() {
    motion.stop()
    dialog.close()
    dialog.remove()
  }
  function exit() {
    if (
      $('#p-status').textContent &&
      !confirm(t('进度尚未保存，仍要退出吗？', 'Progress is unsaved. Leave anyway?'))
    )
      return
    close()
    menu()
  }
  $('#p-exit').onclick = exit
  dialog.oncancel = (e) => {
    e.preventDefault()
    exit()
  }
  $('#p-language').onclick = () => {
    lang = t('en', 'zh')
    render()
  }
  const feedback = (message) => {
    $('#g-feedback').textContent = message
  }
  function commit(next, op) {
    try {
      const updated = replayPractice(next)
      if (op === 'add') {
        const events = phenomena(read(lab.cup.v), updated.cup.v, 'add')
        motion.play(updated.cup.id, events)
      } else if (op === 'undo' || next.finished) motion.stop()
      save = next
      lab = updated
    } catch (err) {
      const messages = {
        tool: t('请选择工具。', 'Choose a tool.'),
        duplicate: t('这个 pH 和颜色已记录。', 'This pH and colour are already recorded.'),
        transfer: t('还没有完成有效转移。', 'No successful transfer yet.'),
        observations: t('还没有两组不同的读数。', 'Two different readings are required.'),
        explanation: t('请用自己的话写一句解释。', 'Write a sentence in your own words.'),
      }
      feedback(messages[err.message] || err.message)
      return
    }
    clue = 0
    persist()
    render()
    if (save.finished) $('.g-scroll').scrollTop = 0
  }
  function run(op) {
    const a = op === 'draw' ? { op, type: save.selected, ml: Number(save.ml) } : { op }
    commit({ ...save, actions: [...save.actions, a] }, op)
  }
  function hint() {
    const { bottle, tool, observations, cup } = lab
    const current = read(cup.v)
    const captured = observations.some((o) => o.pH === round(current.pH) && o.tone === band(current.pH))
    const choices = []
    if (!captured)
      choices.push(
        t('当前的 pH 和试纸颜色可以组成一条记录。', 'The current pH and strip colour form one observation.'),
      )
    if (observations.length >= 2) {
      choices.push(
        t(
          '比较两次记录，想想是什么消耗了溶液中的氢离子。',
          'Compare two readings. What used up hydrogen ions in the solution?',
        ),
      )
      choices.push(
        t('用自己记录的数字说明变化方向。', 'Use your own readings to describe the direction of change.'),
      )
    } else if (current.volume >= apparatus(cup.type).capacity) {
      choices.push(t('烧杯已满，可以撤销上一次转入。', 'The beaker is full. You can undo a transfer.'))
    } else if (tool?.load) {
      choices.push(
        t(
          '样品还在工具里，烧杯读数为什么没变？',
          'The sample is still in the tool. Why is the beaker reading unchanged?',
        ),
      )
    } else {
      if (!bottle.stock.open) choices.push(t('看一看试剂瓶的瓶盖。', 'Look at the reagent bottle cap.'))
      choices.push(t('想一想，哪些工具能量取水溶液？', 'An aqueous solution needs a tool that measures liquid.'))
      choices.push(t('比较取样体积与工具的量程。', 'Compare the sample volume with the tool capacity.'))
      choices.push(
        t(
          '两种溶液浓度相同，等体积时会发生什么？',
          'The solutions have equal concentrations. What might happen at equal volumes?',
        ),
      )
    }
    $('#p-clue').textContent = choices[clue++ % choices.length]
  }
  function describe(row) {
    if (row.op === 'open') return t('开瓶', 'Opened bottle') + ' · NaOH'
    if (row.op === 'record')
      return t('记录', 'Recorded') + ' · pH ' + row.pH.toFixed(2) + ' · ' + strip(row.tone, lang)
    return (
      (row.op === 'draw' ? t('取样', 'Drew') : t('转入小烧杯', 'Dispensed into beaker')) +
      ' · ' +
      apparatus(row.type)[lang] +
      ' · ' +
      row.ml +
      ' mL'
    )
  }
  function render() {
    const { cup, bottle, tool, rows, observations } = lab
    dialog.lang = lang
    $('#p-title').textContent = t('独立练习', 'Independent practice') + ' · L14'
    $('#p-language').textContent = t('EN', '中文')
    $('#p-exit').textContent = t('返回主菜单', 'Main menu')
    feedback('')
    paintBench(bench, $('#g-reading'), cup, bottle, tool, lang)
    motion.bind([cup], false)
    const acid = lesson.initial[0]
    const label = document.createElement('small')
    label.className = 'p-reagents'
    label.textContent =
      t('起始', 'Initial') +
      ' · ' +
      acid.id +
      ' ' +
      acid.ml +
      ' mL × ' +
      acid.c +
      ' M　·　NaOH ' +
      bottle.stock.c +
      ' M'
    bench.append(label)
    $('#p-goal').innerHTML = save.finished
      ? '<h2>' + t('练习回顾', 'Your review') + '</h2>'
      : `<div><b>${t('目标', 'Goal')}</b>　${t('选对工具，记录至少两组不同的 pH 和试纸颜色，用一句话解释变化。', 'Choose a suitable tool, record at least two distinct pH and strip colour readings, and explain the change in one sentence.')}</div><button id="p-hint">${t('提示', 'Hint')}</button>`
    $('#g-notes').innerHTML =
      `<table><thead><tr><th>${t('观察', 'Observation')} · ${observations.length}</th><th>NaOH ∑ mL</th><th>pH</th><th>${t('试纸', 'Strip')}</th></tr></thead><tbody>${observations.map((o, i) => '<tr><td>' + (i + 1) + '</td><td>' + o.ml + '</td><td>' + o.pH.toFixed(2) + '</td><td>' + strip(o.tone, lang) + '</td></tr>').join('')}</tbody></table>`
    const area = $('#p-area'),
      end = $('#p-end')
    $('#p-clue').textContent = ''
    if (save.finished) {
      const first = observations[0],
        last = observations.at(-1)
      area.innerHTML = `<h3>pH ${first.pH.toFixed(2)} → ${last.pH.toFixed(2)}　${strip(first.tone, lang)} → ${strip(last.tone, lang)}</h3><blockquote></blockquote>`
      area.querySelector('blockquote').textContent = save.why
      end.innerHTML = `<h3>${t('我的操作', 'My actions')}</h3><ol>${rows.map((r) => '<li>' + describe(r) + '</li>').join('')}</ol><button id="p-challenge" class="primary">${t('未知浓度', 'Unknown concentration')}</button> <button id="p-again">${t('再练一次', 'Practice again')}</button>`
      if (!challengeAvailable) $('#p-challenge').remove()
      else $('#p-challenge').onclick = () => challenge(lang, menu, close)
      $('#p-again').onclick = () => practice(lang, menu, close, true)
    } else {
      area.innerHTML = `
     <div class="p-row"><button id="p-open">${bottle.stock.open ? t('已开瓶', 'Open ✓') : t('开瓶', 'Open bottle')}</button>
     <select id="p-tool" aria-label="${t('工具', 'Tool')}"><option value="">${t('选择工具', 'Choose tool')}</option>${guideTools.map((id) => '<option value="' + id + '">' + apparatus(id)[lang] + (apparatus(id).capacity ? ' · ' + apparatus(id).capacity + ' mL' : '') + '</option>').join('')}</select>
     <label><input id="p-ml" aria-label="mL" type="number" min="0" step="any" inputmode="decimal"> mL</label>
     <button id="p-draw">${t('取样', 'Draw')}</button><button id="p-add">${t('转入小烧杯', 'Dispense into beaker')}</button>
     <button id="p-record">${t('记录观察', 'Record observation')}</button><button id="p-undo">${t('撤销', 'Undo')}</button></div>`
      end.innerHTML = `<div class="p-row"><textarea rows="2" maxlength="300" id="p-why" aria-label="${t('一句话解释', 'One-sentence explanation')}" placeholder="${t('我的一句话解释', 'My explanation in one sentence')}"></textarea><button id="p-finish">${t('结束练习', 'Finish practice')}</button></div>`
      $('#p-hint').onclick = hint
      $('#p-open').disabled = bottle.stock.open
      $('#p-add').disabled = !tool?.load
      $('#p-draw').disabled = !bottle.stock.open || !!tool?.load
      $('#p-undo').disabled = !rows.length
      for (const op of ['open', 'draw', 'add', 'record']) $('#p-' + op).onclick = () => run(op)
      $('#p-undo').onclick = () => commit({ ...save, actions: save.actions.slice(0, -1) }, 'undo')
      $('#p-finish').onclick = () => commit({ ...save, finished: true })
      for (const [id, field] of [
        ['tool', 'selected'],
        ['ml', 'ml'],
        ['why', 'why'],
      ]) {
        const el = $('#p-' + id)
        el.disabled = field !== 'why' && !!tool?.load
        el.value = el.disabled ? (field === 'selected' ? tool.type : tool.load.ml) : save[field]
        el.oninput = () => {
          save[field] = el.value
          persist()
        }
      }
    }
    end.insertAdjacentHTML(
      'beforeend',
      '<p>' +
        t(
          '仅限虚拟实验。试纸颜色与粒子动画为教学示意，动画不代表真实反应速率。',
          'Simulation only. Strip colours and particles are illustrative. Animation does not represent real reaction rates.',
        ) +
        '</p>',
    )
  }
  render()
  persist()
  dialog.showModal()
}
