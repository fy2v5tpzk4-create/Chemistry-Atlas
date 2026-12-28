import { icon, measure } from './canvas.js'
import { strip, band } from './tutorial.js'
import {
  gradeTrial,
  newTrial,
  numberOf,
  pipetteError,
  problems,
  simulate,
  startRecorded,
  step,
} from './titration.js'

const key = 'chemistry-atlas-public/challenge/titre-v1'
const letters = ['A', 'B']
const tidy = (n) => Number(n.toFixed(7))
const blank = () => ({ index: 0, sets: problems.map(() => ({ trial: newTrial(), history: [] })) })
function restore(raw) {
  if (raw === null) return blank()
  const data = JSON.parse(raw)
  if (![0, 1].includes(data.index) || data.sets.length !== problems.length) throw Error()
  data.sets.forEach(({ trial, history }, i) => {
    simulate(i, trial)
    if (trial.submitted && gradeTrial(i, trial).error) throw Error()
    if (
      !Array.isArray(history) ||
      history.some((row) => !Number.isFinite(row.end) || !Number.isFinite(row.pH))
    )
      throw Error()
  })
  return data
}
export function challenge(lang, menu, leave) {
  const t = (zh, en) => (lang === 'zh' ? zh : en)
  let stored = null,
    data
  try {
    stored = localStorage.getItem(key)
  } catch {}
  try {
    data = restore(stored)
  } catch {
    if (
      !confirm(
        t('无法读取挑战记录。要重置挑战存档吗？', 'Cannot read the challenge save. Reset this challenge?'),
      )
    )
      return
    data = blank()
  }
  leave()
  const dialog = document.createElement('dialog')
  dialog.id = 'titre'
  dialog.setAttribute('aria-labelledby', 'u-title')
  dialog.innerHTML = `<div class="g-head"><b id="u-title"></b><button id="u-lang"></button><button id="u-exit"></button></div>
 <div class="u-scroll"><div id="u-status" role="status"></div><div id="u-content"></div></div>`
  document.body.append(dialog)
  const $ = (s) => dialog.querySelector(s)
  const section = $('#u-content')
  function persist() {
    try {
      if (localStorage.getItem(key) !== stored) throw Error()
      const raw = JSON.stringify(data)
      localStorage.setItem(key, raw)
      stored = raw
      $('#u-status').textContent = ''
    } catch {
      $('#u-status').textContent = t(
        '未保存。请检查浏览器存储或其他标签页。',
        'Not saved. Check browser storage or other tabs.',
      )
    }
  }
  function exit() {
    if ($('#u-status').textContent && !confirm(t('进度尚未保存，仍然离开？', 'Leave without saving?'))) return
    dialog.close()
    dialog.remove()
    menu()
  }
  $('#u-exit').onclick = exit
  dialog.oncancel = (e) => {
    e.preventDefault()
    exit()
  }
  $('#u-lang').onclick = () => {
    lang = t('en', 'zh')
    render()
  }
  function hint(code) {
    const clues = {
      setup: [
        '先用移液管取出固定体积的样本并转入小烧杯。',
        'Draw the fixed sample with the pipette and transfer it to the beaker.',
      ],
      dose: [
        '记录初读数后，用滴定管加入已知浓度的溶液。',
        'Record the initial reading and dispense the known solution from the burette.',
      ],
      start: [
        '读数从刻度起点向下增加。先抄下滴加前的滴定管读数，不要默认从 0 开始。',
        'The scale increases downwards. Copy the initial burette reading before dispensing. It may be nonzero.',
      ],
      end: [
        '核对当前滴定管刻度。终读数和实际用量是两个数。',
        'Check the current burette scale. The final reading differs from the volume used.',
      ],
      difference: [
        '用终读数减初读数，保留到 0.1 cm³。',
        'Subtract the initial reading from the final reading. Report to 0.1 cm³.',
      ],
      baseV: [
        '把读数差除以 1000，将滴定液体积从 cm³ 换成 dm³。',
        'Convert the reading difference using 1 dm³ = 1000 cm³.',
      ],
      sampleV: [
        '未知样本的体积取自移液管。把这个固定体积从 cm³ 换成 dm³。',
        'Convert the fixed pipette volume from cm³ to dm³ for the unknown sample.',
      ],
      baseN: [
        '用已知 NaOH 浓度乘以它的用量（dm³），得到 mol。',
        'Multiply the known NaOH concentration by its delivered volume in dm³ to obtain mol.',
      ],
      ratio: [
        '按配平方程，先看酸的系数，再看 NaOH 的系数，注意顺序。',
        'Read the coefficients in the balanced equation, acid first and NaOH second.',
      ],
      acidN: [
        '用 n(NaOH) 乘以酸的系数，再除以 NaOH 的系数。',
        'Multiply n(NaOH) by the acid coefficient and divide by the NaOH coefficient.',
      ],
      result: [
        '用酸的物质的量除以原样本体积（dm³）。不要用混合后的总体积。',
        'Divide acid moles by the original sample volume in dm³, excluding the titrant.',
      ],
      increment: ['滴加量须为 0.1 cm³ 的正整数倍。', 'Use a positive multiple of 0.1 cm³.'],
      capacity: [
        '这次滴加会超过容器容量或滴定管余量。',
        'This dose exceeds flask capacity or remaining titrant.',
      ],
    }
    const el = $('#u-hint')
    el.textContent = t(...clues[code])
    el.dataset.code = code
    const input = $('#u-' + (code === 'difference' ? 'used' : code))
    if (input) input.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'nearest' })
  }
  function review(i, trial, run) {
    const p = problems[i],
      g = gradeTrial(i, trial)
    const error = (100 * (numberOf(trial.fields.result) - g.reference)) / g.reference
    const endpoint = run.endpoint
    return `<section class="u-review">
   <h3>${g.passed ? t('挑战完成', 'Challenge complete') : t('计算正确，建议重测', 'Calculation correct · repeat the measurement')}</h3>
   <p>${t('实际起止读数', 'Actual readings')}　${p.start.toFixed(1)} → ${run.reading.toFixed(1)} cm³　·　ΔV = ${g.used.toFixed(1)} cm³</p>
   <p>${t('首次观察到的变色终点', 'First observed colour endpoint')}　${endpoint ? strip(band(endpoint.pH), lang) + ' · ' + t('滴定管', 'Burette') + ' ' + endpoint.reading.toFixed(1) + ' cm³ · ΔV ' + (endpoint.reading - p.start).toFixed(1) + ' cm³' : t('尚未出现', 'Not observed')}</p>
   <p>${t('模型等量点', 'Model equivalence')}　ΔV = ${tidy(g.equivalent)} cm³　·　${t('体积偏差', 'Volume deviation')} ${tidy(g.used - g.equivalent)} cm³</p>
   <p><b>${t('按本次停止时的用量估算', 'Estimate from your stopping volume')}</b><br>n(NaOH) = ${p.known.toFixed(4)} × ${(g.used / 1000).toFixed(4)} = ${g.baseN.toFixed(6)} mol<br>
   n(${p.acid}) = ${g.baseN.toFixed(6)} × ${p.ratio} = ${g.acidN.toFixed(6)} mol<br>
   c = ${g.acidN.toFixed(6)} / ${(p.sample / 1000).toFixed(4)} = ${tidy(g.measured)} mol/dm³</p>
   <p><b>${t('你的结果', 'Your result')} ${numberOf(trial.fields.result)}　·　${t('模型参考浓度', 'Model reference')} ${g.reference.toFixed(4)} mol/dm³</b>　·　${t('相对偏差', 'Relative deviation')} ${error.toFixed(2)}%</p>
   <p>${t('合理范围', 'Accepted range')}　${g.low.toFixed(6)} – ${g.high.toFixed(6)} mol/dm³</p>
   <small>${t('两次读数各舍入至 ±0.05 cm³，用量允许 ±0.10 cm³。浓度区间同时计入移液管 ±', 'Two readings rounded to ±0.05 cm³ give ±0.10 cm³ for the titre. Concentration bounds also include pipette ±')}${pipetteError} cm³ ${t('和末位舍入 ±', 'and final rounding ±')}${g.rounding} mol/dm³${t('。需要观察到变色且用量和浓度均在范围内。', '. The colour change must be observed and both results must lie within tolerance.')}</small>
   ${g.passed ? '' : '<p>' + t('重新取样，在变色附近减小每次滴加量，比较两次用量。', 'Repeat with a fresh sample and use smaller additions near the colour change. Compare titres.') + '</p>'}
   </section>`
  }
  function render() {
    const i = data.index,
      { trial, history } = data.sets[i],
      p = problems[i],
      run = simulate(i, trial)
    const { phase, fields, submitted } = trial
    dialog.lang = lang
    $('#u-title').textContent = t('未知浓度', 'Unknown concentration')
    $('#u-lang').textContent = t('EN', '中文')
    $('#u-exit').textContent = t('返回主菜单', 'Main menu')
    const field = (id, label, unit = '') =>
      `<label>${label}<span><input id="u-${id}" type="number" step="any" inputmode="decimal" autocomplete="off">${unit}</span></label>`
    const acid = p.acid.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d])
    const controls = submitted
      ? ''
      : phase < 2
        ? `<button class="primary" id="u-sample">${phase ? t('转入小烧杯', 'Transfer to beaker') : t('移液管取样', 'Draw with pipette')} · ${p.sample} cm³</button>`
        : `<div class="u-dose">${field('increment', t('每次滴加', 'Dose'), 'cm³')}<button id="u-dose" class="primary">${t('滴加', 'Dispense')}</button></div>`
    section.innerHTML = `<div class="u-tabs">${letters.map((l, n) => '<button id="u-tab' + n + '" aria-pressed="' + (n === i) + '">' + l + ' · ' + problems[n].acid + '</button>').join('')}<button id="u-repeat">${t('重测', 'Repeat')}</button></div>
    <div class="u-info"><b>${p.equation}</b><span>${t('已知', 'Known')} NaOH · ${p.known.toFixed(4)} mol/dm³</span><span>${t('未知', 'Unknown')} ${acid} · ${p.sample.toFixed(2)} cm³</span></div>
    <div class="u-lab">
     <div class="u-art">${icon(phase === 1 ? 'pipette' : 'micro', phase === 1 ? { volume: run.load, color: '#b6e6f1' } : run.solution)}<small>${phase === 1 ? t('移液管', 'Pipette') : t('小烧杯', 'Beaker')}</small></div>
     <div class="u-art">${icon('burette', run.tube)}<small>${t('滴定管', 'Burette')}</small></div>
     <div><small>${t('滴定管读数', 'Burette reading')}</small><strong id="u-reading">${run.reading.toFixed(1)} cm³</strong><small>${t('分度', 'Division')} ${step} cm³</small></div>
     <div><small>${t('酸度计 · 试纸', 'Meter · strip')}</small><strong>pH ${phase === 2 ? measure('ph', run.solution).split(' ')[0] : '—'}</strong><span id="u-paper">${phase === 2 ? strip(band(run.solution.pH), lang) : '—'}</span></div>
    </div>
    <p class="u-note">${t('用 NaOH 测定酸的浓度。本题以试纸首次从酸性色区进入绿色或蓝色区作为观察终点。等量点由配平方程的物质的量关系确定。颜色和 pH 判据随体系而变。', 'Find the acid concentration with NaOH. For these samples, note the first shift from the acidic strip colours to green or blue. Equivalence follows the balanced mole ratio. Colour and pH criteria vary by system.')}</p>
    ${
      submitted
        ? review(i, trial, run)
        : `<div class="u-row">${field('start', t('初读数', 'Initial reading'), 'cm³')}${controls}${field('end', t('终读数', 'Final reading'), 'cm³')}</div>
    <div id="u-hint" role="status"></div>
    <div class="u-grid">
     ${field('used', 'ΔV · NaOH', 'cm³')}${field('baseV', 'V · NaOH', 'dm³')}${field('sampleV', 'V · ' + acid, 'dm³')}
     ${field('baseN', 'n · NaOH', 'mol')}
     <label>n(${acid}) ∶ n(NaOH)<select id="u-ratio"><option value="">—</option><option value="1">1 ∶ 1</option><option value="0.5">1 ∶ 2</option><option value="2">2 ∶ 1</option></select></label>
     ${field('acidN', 'n · ' + acid, 'mol')}
    </div><div class="u-final">${field('result', 'c · ' + acid, 'mol/dm³')}<small>n = cV　·　${t('mol 保留 6 位小数，浓度至少 4 位小数。', 'Use 6 decimals for mol and at least 4 for concentration.')}</small><button class="primary" id="u-submit">${t('提交', 'Submit')}</button></div>`
    }
    ${history.length ? `<details><summary>${t('此前测量', 'Earlier runs')} · ${history.length}</summary>${history.map((r, n) => '<p>#' + (n + 1) + '　' + p.start.toFixed(1) + ' → ' + r.end.toFixed(1) + ' cm³ · pH ' + r.pH.toFixed(2) + ' · ' + strip(band(r.pH), lang) + '</p>').join('')}</details>` : ''}
    <small class="u-foot">${t('仅限虚拟挑战 · 本地独立存档', 'Virtual challenge only · Separate local save')}</small>`
    const refresh = () => {
      persist()
      render()
    }
    for (const n of [0, 1])
      $('#u-tab' + n).onclick = () => {
        data.index = n
        refresh()
        $('.u-scroll').scrollTop = 0
      }
    $('#u-repeat').onclick = () => {
      if (trial.doses.length) history.push({ end: run.reading, pH: run.solution.pH })
      data.sets[i].trial = newTrial()
      refresh()
      $('.u-scroll').scrollTop = 0
    }
    if (submitted) return
    for (const input of section.querySelectorAll('input,select')) {
      const id = input.id.slice(2)
      input.value = fields[id] ?? (id === 'increment' ? '0.1' : '')
      input.oninput = () => {
        fields[id] = input.value
        persist()
      }
    }
    if (phase < 2)
      $('#u-sample').onclick = () => {
        trial.phase++
        refresh()
      }
    else
      $('#u-dose').onclick = () => {
        if (!startRecorded(i, trial)) return hint('start')
        const ml = numberOf($('#u-increment').value),
          ticks = Math.round(ml / step)
        if (!Number.isFinite(ml) || ticks < 1 || Math.abs(ml - ticks * step) > 1e-9) return hint('increment')
        try {
          simulate(i, { ...trial, doses: [...trial.doses, ticks] })
        } catch {
          return hint('capacity')
        }
        trial.doses.push(ticks)
        for (const id of ['end', 'used', 'baseV', 'baseN', 'acidN', 'result']) delete fields[id]
        refresh()
      }
    $('#u-submit').onclick = () => {
      if (trial.phase < 2) return hint('setup')
      if (!trial.doses.length) return hint('dose')
      const result = gradeTrial(i, trial)
      if (result.error) return hint(result.error)
      trial.submitted = true
      refresh()
      $('.u-scroll').scrollTop = 0
    }
  }
  render()
  persist()
  dialog.showModal()
}

// Read-only bridge. Import only observations, never answers or the private model reference.
export function challengeReadings(index) {
  const { trial, history } = restore(localStorage.getItem(key)).sets[index]
  const runs = history.slice()
  if (trial.doses.length) {
    const run = simulate(index, trial)
    runs.push({ end: run.reading, pH: run.solution.pH })
  }
  return runs.map(({ end, pH }) => ({
    start: problems[index].start,
    end,
    pH: pH.toFixed(2),
    rough: false,
    use: false,
  }))
}
