import { chemicals, create, act, read } from './engine.js'
import { equipment, icon } from './canvas.js'
import { stockIcon } from './art.js'
import { matchesStock } from './warehouse.js'
import { issue, unseal, withdraw, deliver, validateDraw } from './inventory.js'
import { particleLayer, phenomena } from './particles.js'

// L14 is run entirely in memory. The surrounding lab, its undo stack and
// persistence never receive tutorial actions, including on Escape or reload.
// Visible inputs and portions used by the interactive guide.
export const lesson = {
  initial: [{ id: 'HCl', ml: 10, c: 0.1 }],
  allowed: ['NaOH'],
  limit: 1,
  portions: [9, 0.9, 0.1].map(ml => ({ id: 'NaOH', ml, c: 0.1 })),
  goal: { target: 7, tolerance: 0.12 },
}
const shelf = ['NaCl', 'NaOH', 'Na2CO3'].map((id) => chemicals.find((c) => c.id === id))
export const apparatus = (id) => equipment.find((e) => e.id === id)
const bands = [
  [2, '#ce393c', '红', 'Red'],
  [3, '#ed602c', '橙红', 'Vermilion'],
  [4, '#f49423', '橙', 'Orange'],
  [6.5, '#e4c42f', '黄', 'Yellow'],
  [7.5, '#439861', '绿', 'Green'],
  [Infinity, '#446ab8', '蓝', 'Blue'],
]
export const band = (pH) => bands.findIndex(([limit]) => pH < limit)
const near = (a, b) => Math.abs(a - b) < 1e-7
export const round = (n) => Number(n.toFixed(2))
export const guideTools = ['spoon', 'pipette', 'dropper', 'cylinder']
export function strip(i, lang) {
  return '<i style="background:' + bands[i][1] + '"></i>' + bands[i][lang === 'zh' ? 2 : 3]
}
export function initialCup() {
  const cup = { id: 'cup', type: 'micro', v: create() }
  for (const d of lesson.initial) act(cup.v, 'add', d)
  return cup
}
export function paintBench(bench, meter, cup, bottle, tool, lang) {
  const r = read(cup.v)
  const t = (zh, en) => (lang === 'zh' ? zh : en)
  const lens = bench.querySelector('.ca-lens')
  const tone = band(r.pH)
  meter.innerHTML = `<div>${t('酸度计', 'pH meter')} · 25 °C</div><strong>pH ${r.pH.toFixed(2)}</strong><div>${apparatus('paper')[lang]} · ${strip(tone, lang)}</div><div class="g-scale">${bands.map(([, c], i) => '<i class="' + (i === tone ? 'here' : '') + '" style="background:' + c + '"></i>').join('')}</div><small>${t('酸性　　中性　碱性', 'Acid · Neutral · Base')}</small>`
  const stock = bottle?.stock
  bench.innerHTML = `<div class="ca-item" data-index="0">${icon(cup.type, r)}<span>${apparatus(cup.type)[lang]} · ${round(r.volume)} mL</span></div>`
  if (stock)
    bench.innerHTML += `<div>${stockIcon(
      shelf.find((c) => c.id === stock.id),
      { open: stock.open, fraction: stock.remaining / stock.capacity, c: stock.c },
    )}<span>NaOH · ${round(stock.remaining)} mL</span></div>`
  if (tool)
    bench.innerHTML += `<div>${icon(tool.type, { volume: tool.load?.ml || 0, color: '#a5dcea' })}<span>${apparatus(tool.type)[lang]} · ${tool.load?.ml || 0} mL</span></div>`
  if (lens) bench.append(lens)
}
export function tutorial(lang, menu, practice) {
  const dialog = document.createElement('dialog')
  dialog.id = 'guide'
  dialog.setAttribute('aria-labelledby', 'g-title')
  document.body.append(dialog)
  const $ = (q) => dialog.querySelector(q)
  const t = (zh, en) => (lang === 'zh' ? zh : en)
  const color = (i) => bands[i][lang === 'zh' ? 2 : 3]
  const swatch = (i) => strip(i, lang)
  const lab = { task: lesson, reserves: {}, items: [], actions: [] }
  const cup = initialCup()
  lab.items.push(cup)
  const initial = read(cup.v)
  const records = [],
    guesses = [],
    stripGuesses = []
  let started = false,
    bottle,
    tool,
    explanation = '',
    events = [],
    query = '',
    ghost
  const doses = lesson.portions
  const total = (n) => round(doses.slice(0, n).reduce((v, d) => v + d.ml, 0))
  const predictions = () => [
    t('下降，更酸', 'Lower · more acidic'),
    t('几乎不变', 'Little change'),
    t('升高，仍呈酸性', 'Higher · still acidic'),
    t('升至中性', 'Up to neutral'),
    t('升至碱性', 'Up into alkaline range'),
  ]
  const prediction = (i) => predictions()[guesses[i]] + ' · ' + color(stripGuesses[i])
  dialog.innerHTML = `<div class="g-head"><b id="g-title"></b><button id="g-lang"></button><button id="g-restart"></button><button id="g-exit"></button></div>
 <div class="g-scroll"><div class="g-stage"><div id="g-bench"></div><div id="g-reading"></div></div>
 <section id="g-work"><small></small><h2></h2><p></p><div id="g-controls"></div><div id="g-feedback" role="status"></div></section>
 <div id="g-notes"></div></div>`
  const bench = $('#g-bench'),
    controls = $('#g-controls')
  const motion = particleLayer(bench, () => lang)
  const tell = (msg) => {
    $('#g-feedback').textContent = msg
  }
  const exit = () => {
    motion.stop()
    dialog.close()
    dialog.remove()
  }
  $('#g-exit').onclick = exit
  $('#g-restart').onclick = () => {
    exit()
    tutorial(lang, menu, practice)
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    exit()
  }
  $('#g-lang').onclick = () => {
    const fields = [...controls.querySelectorAll('input,textarea,select')].map((el) => [el.id, el.value])
    lang = t('en', 'zh')
    render()
    for (const [id, v] of fields) if ($('#' + id)) $('#' + id).value = v
  }
  const action = (id, label, fn, parent = controls) => {
    const b = document.createElement('button')
    b.id = 'g-' + id
    b.type = 'button'
    b.textContent = label
    b.onclick = () => {
      if (b.isConnected) fn()
    }
    parent.append(b)
    return b
  }
  function observe() {
    paintBench(bench, $('#g-reading'), cup, bottle, tool, lang)
    motion.bind([cup], false)
  }
  function notes() {
    $('#g-notes').innerHTML =
      (records.length
        ? `<table><thead><tr><th>NaOH ∑ mL</th><th>${t('预测', 'Prediction')}</th><th>pH</th><th>${t('试纸', 'Strip')}</th></tr></thead><tbody>${records.map(({ pH, volume }, i) => `<tr><td>${round(volume - initial.volume)}</td><td>${i ? prediction(i - 1) : '—'}</td><td>${pH.toFixed(2)}</td><td>${swatch(band(pH))}</td></tr>`).join('')}</tbody></table>`
        : '') +
      '<p>' +
      t(
        '仅限虚拟实验。试纸颜色与粒子动画为教学示意，动画不代表真实反应速率。',
        'Simulation only. Strip colours and particles are illustrative. Animation does not represent real reaction rates.',
      ) +
      '</p>'
  }
  function search() {
    controls.innerHTML = `<input id="g-search" type="search" autocomplete="off" placeholder="${t('名称或化学式', 'Name or formula')}" aria-label="${t('搜索试剂', 'Search reagents')}"><div id="g-results"></div>`
    const input = $('#g-search'),
      results = $('#g-results')
    input.value = query
    function filter() {
      query = input.value
      results.replaceChildren()
      const matches = query.trim() ? shelf.filter((c) => matchesStock(c, query)) : []
      const found = matches.some((c) => c.id === doses[0].id)
      input.classList.toggle('g-active', !found)
      results.classList.toggle('g-active', found)
      bench.classList.toggle('g-target', found)
      tell(query && !found ? t('还没找到目标，试试 Na。', 'No match for the target yet. Try Na.') : '')
      for (const c of matches) {
        const btn = action(
          'stock-' + c.id,
          c[lang],
          () => tell(t('请按住整瓶拖到点阵画布。', 'Hold the bottle and drag it onto the dotted bench.')),
          results,
        )
        btn.insertAdjacentHTML('afterbegin', stockIcon(c))
        btn.draggable = true
        const place = () => {
          if (bottle || !btn.isConnected) return
          if (c.id !== doses[0].id)
            return tell(
              t('请核对瓶签。目标是含 OH 的氢氧化钠。', 'Check the label. Sodium hydroxide contains OH.'),
            )
          bottle = { stock: issue(lab, c.id) }
          lab.items.push(bottle)
          render()
        }
        btn.ondragstart = (e) => {
          e.dataTransfer.setData('text/plain', c.id)
          bench.ondrop = (ev) => {
            ev.preventDefault()
            if (ev.dataTransfer.getData('text/plain') === c.id) place()
          }
        }
        btn.ondragend = () => {
          bench.ondrop = null
        }
        btn.addEventListener('touchstart', (ev) => ev.preventDefault(), { passive: false })
        btn.onpointerdown = (e) => {
          if (e.pointerType === 'mouse' || !e.isPrimary) return
          e.preventDefault()
          btn.setPointerCapture(e.pointerId)
          const clear = () => {
            ghost?.remove()
            ghost = null
            btn.onpointermove = btn.onpointerup = null
          }
          btn.onpointercancel = btn.onlostpointercapture = clear
          btn.onpointermove = (ev) => {
            if (!ghost) {
              ghost = document.createElement('div')
              ghost.className = 'g-ghost'
              ghost.innerHTML = stockIcon(c)
              dialog.append(ghost)
            }
            ghost.style.left = ev.clientX + 'px'
            ghost.style.top = ev.clientY + 'px'
          }
          btn.onpointerup = (ev) => {
            const hit = ghost && bench.contains(document.elementFromPoint(ev.clientX, ev.clientY))
            clear()
            if (hit) requestAnimationFrame(place)
            else tell(t('拖到点阵区域后再松手。', 'Release over the dotted area.'))
          }
        }
      }
    }
    bench.ondragover = (e) => e.preventDefault()
    input.oninput = filter
    filter()
  }
  function render() {
    const r = read(cup.v)
    // One volume uniquely identifies each prefix of the fixed L14 doses.
    const n = doses.findIndex((_, i) => near(r.volume, initial.volume + total(i)))
    const done =
      n < 0 &&
      near(r.volume, initial.volume + total(doses.length)) &&
      Math.abs(r.pH - lesson.goal.target) <= lesson.goal.tolerance
    const index = done ? doses.length : n
    const dose = doses[index]
    const heading = (stage, title, body) => {
      $('#g-work small').textContent =
        stage +
        ' / 6 · ' +
        t('滴定终点', 'Titration endpoint') +
        (stage === 4 ? ' · ' + records.length + '/3' : '')
      $('#g-work h2').textContent = title
      $('#g-work p').textContent = body
    }
    dialog.lang = lang
    $('#g-title').textContent = t('新手教程', 'Beginner tutorial') + ' · 5–8 min'
    $('#g-lang').textContent = t('EN', '中文')
    $('#g-restart').textContent = t('重玩', 'Restart')
    $('#g-exit').textContent = !started ? t('跳过', 'Skip') : t('退出', 'Exit')

    $('#g-play')?.remove()
    controls.replaceChildren()
    controls.className = 'g-active'
    bench.classList.remove('g-target')
    tell('')
    observe()
    notes()
    if (!started) {
      heading(
        1,
        t('最后一滴能改变什么？', 'What can the last drop change?'),
        t(
          '小烧杯中已有 10 mL 虚拟盐酸。你将分三次加入等浓度的碱，比较试纸颜色与酸度计读数。全程约 5–8 分钟，可随时退出。练习记录只在本次教程中保留。',
          'The beaker holds 10 mL of virtual hydrochloric acid. Add a base of equal concentration in three portions and compare the test strip with the pH meter. Allow 5–8 minutes. You can leave anytime. Practice notes last only for this session.',
        ),
      )
      action('start', t('开始观察', 'Begin'), () => {
        started = true
        render()
      })
    } else if (records.length === index) {
      const before = records.at(-1)
      const result = r.pH < 6.95 ? 2 : r.pH < 7.05 ? 3 : 4
      const feedback = before
        ? t('你的预测为「', 'You predicted “') +
          prediction(index - 1) +
          t('」。实测 ', '”. Measured ') +
          before.pH.toFixed(2) +
          ' → ' +
          r.pH.toFixed(2) +
          ' · ' +
          predictions()[result] +
          ' · ' +
          color(band(r.pH)) +
          t('。改变颜色的是试纸。', '. The strip changes colour.')
        : t(
            '先记录起点。试纸用颜色估计酸碱性，酸度计给出数值。请读出两项并填入记录。',
            'Record the starting point. The strip estimates acidity by colour. The meter gives a number. Enter both readings.',
          )
      heading(
        before ? 4 : 2,
        before ? t('核对预测，记录变化', 'Compare and record') : t('读懂两种指示', 'Read the strip and meter'),
        feedback,
      )
      controls.innerHTML = `<label>pH <input id="g-ph" type="number" min="0" max="14" step="0.01" inputmode="decimal"></label><select id="g-tone" aria-label="${t('试纸颜色', 'Strip colour')}"><option value="">${t('选试纸颜色', 'Strip colour')}</option>${bands.map((_, i) => '<option value="' + i + '">' + color(i) + '</option>').join('')}</select>`
      action('record', t('记录', 'Record'), () => {
        const value = $('#g-ph').valueAsNumber
        if (!near(value, round(r.pH)) || $('#g-tone').value !== String(band(r.pH)))
          return tell(
            t(
              '再看一次酸度计数字和试纸色块，记录当前读数。',
              'Check the current meter value and the labelled strip colour again.',
            ),
          )
        records.push(read(cup.v))
        motion.stop()
        tool = null
        render()
      })
      if (events.length) {
        const replay = action(
          'play',
          t('重播粒子', 'Replay particles'),
          () => {
            motion.play(cup.id, events, true)
            motion.bind([cup], false)
          },
          $('#g-work'),
        )
        replay.className = 'g-replay'
      }
    } else if (!bottle) {
      heading(
        3,
        t('找到氢氧化钠水溶液', 'Find aqueous sodium hydroxide'),
        t(
          '在试剂架搜索 Na，核对名称和化学式 NaOH。按住整瓶，拖到上方的点阵画布。',
          'Search the shelf for Na. Match the name and formula NaOH. Drag the whole bottle onto the dotted bench above.',
        ),
      )
      controls.className = ''
      search()
    } else if (!bottle.stock.open) {
      heading(
        3,
        t('确认瓶签再开瓶', 'Check the label and open'),
        t(
          '确认试剂为 NaOH 水溶液，浓度 0.1 mol/L，与烧杯中的 HCl 相同。开瓶不会自动加样。',
          'Check that NaOH is aqueous and 0.1 mol/L, the same concentration as the HCl. Opening the bottle leaves the beaker unchanged.',
        ),
      )
      action('open', t('开瓶', 'Open bottle'), () => {
        unseal(bottle, dose.c)
        render()
      })
    } else if (done) {
      if (!explanation) {
        heading(
          5,
          t('用一句话解释', 'Explain in one sentence'),
          t(
            '比较表中最后两行。为什么只增加 0.1 mL，pH 就升到 7？请联系酸碱中和与试纸的颜色变化。',
            'Compare the last two rows. Why did just 0.1 mL bring the pH to 7? Connect neutralisation with the strip colour in one sentence.',
          ),
        )
        controls.innerHTML = `<textarea rows="2" maxlength="260" id="g-why" aria-label="${t('一句话解释', 'One-sentence explanation')}"></textarea>`
        action('finish', t('提交解释', 'Submit explanation'), () => {
          const text = $('#g-why').value.trim()
          if (
            (text.match(/[\p{L}]/gu) || []).length < 5 ||
            !/(酸|碱|中和|离子|试纸|氢|绿|acid|base|alkali|neutral|ion|strip|green|pH|OH)/i.test(text)
          )
            return tell(
              t(
                '写出原因和观察到的结果，例如酸碱如何影响 pH。',
                'Give a reason and an observation, such as how the acid and base affect pH.',
              ),
            )
          explanation = text
          render()
        })
      } else {
        heading(
          6,
          t('完成了！对照你的解释', 'Complete! Review your explanation'),
          t(
            '最后 0.1 mL 碱恰好中和剩余的酸。25 °C 时溶液接近中性，pH 为 7，试纸变绿。对照这段解释自行检查。',
            'The last 0.1 mL of base neutralises the remaining acid. At 25 °C the solution is neutral at pH 7, so the strip turns green. Compare this with your own reasoning.',
          ),
        )
        const quote = document.createElement('blockquote')
        quote.textContent = explanation
        controls.append(quote)
        action('practice', t('独立再做一次', 'Try it independently'), () => practice(lang, exit))
        action('return', t('返回主菜单', 'Main menu'), () => {
          exit()
          menu()
        })
      }
    } else if (!tool) {
      heading(
        4,
        t('选工具量取 ', 'Choose a tool for ') + dose.ml + ' mL',
        t(
          '这次要一次取足。先看物态，再看量程。选错可以重试，试剂不会损失。',
          'Use one draw. Check the physical state and capacity. You can retry without losing stock.',
        ),
      )
      for (const type of guideTools) {
        const info = apparatus(type)
        const button = action(type, info[lang], () => {
          try {
            validateDraw(bottle.stock.id, type, dose.ml, bottle.stock.c)
          } catch {
            return tell(
              type === 'spoon'
                ? t(
                    '药匙用来取固体，NaOH 在这里是水溶液。请重选液体工具。',
                    'A spatula holds solids. This NaOH is aqueous. Retry with a liquid tool.',
                  )
                : t(
                    '滴管最多装 2 mL，无法一次取足 9 mL。请选择更大量程。',
                    'The dropper holds only 2 mL. Choose a larger tool for a single 9 mL draw.',
                  ),
            )
          }
          tool = { type, v: create() }
          render()
        })
        button.insertAdjacentHTML('afterbegin', icon(type))
        button.insertAdjacentHTML(
          'beforeend',
          '<small>' + (type === 'spoon' ? t('固体', 'Solid') : info.capacity + ' mL') + '</small>',
        )
      }
    } else if (!tool.load) {
      heading(
        4,
        t('取样 ', 'Draw ') + dose.ml + ' mL',
        t(
          '输入本次体积，留意瓶内余量和工具中的样品。取样之后，烧杯读数会变吗？',
          'Enter this portion, then check the stock and the tool. Will drawing alone affect the beaker?',
        ),
      )
      controls.innerHTML =
        '<label><input id="g-ml" type="number" min="0" inputmode="decimal" step="0.1"> mL</label>'
      action('draw', t('取样', 'Draw'), () => {
        const ml = $('#g-ml').valueAsNumber
        if (ml !== dose.ml) return tell(t('请核对本次取样量 ', 'Check the portion size of ') + dose.ml + ' mL')
        withdraw(bottle, tool, ml)
        render()
      })
    } else if (guesses.length === index) {
      heading(
        4,
        t('转入前先预测', 'Predict before dispensing'),
        t(
          '样品还在工具里。转入后，pH 会怎样变化？想想累计加入的碱和起始的酸，预测错误也可以继续。',
          'The sample is still in the tool. How will pH change after transfer? Compare total base added with the starting acid. Any prediction is welcome.',
        ),
      )
      predictions().forEach((text, i) =>
        action('guess-' + i, text, () => {
          guesses.push(i)
          render()
        }),
      )
    } else if (stripGuesses.length === index) {
      heading(
        4,
        t('预测试纸颜色', 'Predict the strip colour'),
        t(
          '酸性时试纸偏红、橙或黄，中性附近为绿色，碱性时偏蓝。选出你预计转入后会看到的颜色。',
          'Acidic readings range from red to yellow. Near neutral the strip is green, and in base it turns blue. Choose the colour you expect after transfer.',
        ),
      )
      bands.forEach((_, i) => {
        const b = action('expect-' + i, color(i), () => {
          stripGuesses.push(i)
          render()
        })
        b.innerHTML = swatch(i)
      })
    } else {
      heading(
        4,
        t('转入小烧杯', 'Dispense into the beaker'),
        t('已锁定预测 · ', 'Prediction saved · ') +
          prediction(index) +
          t('。转入后观察试纸和 pH。', '. Watch the strip and meter.'),
      )
      action('add', t('全部转入', 'Dispense all') + ' · ' + tool.load.ml + ' mL', () => {
        deliver(tool, cup)
        events = phenomena(r, cup.v, 'add')
        motion.play(cup.id, events)
        render()
      })
    }

    $('.g-scroll').scrollTop = 0
  }
  render()
  dialog.showModal()
}
