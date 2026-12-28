import { chemicals } from './engine.js'
import { exams } from './content.js'
import { compare, score, replay } from './score.js'

let room, live, liveTimer, currentLang, launchedSeed
const historyKey = 'chemistry.public.localRanks.v1'
function records() {
  try {
    const data = JSON.parse(localStorage.getItem(historyKey) || '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

async function request(method, args = {}, session = room) {
  const ctl = new AbortController()
  const id = setTimeout(() => ctl.abort(), 5000)
  try {
    const response = await fetch('/api/race', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctl.signal,
      body: JSON.stringify({ method, token: session?.token, code: session?.code, ...args }),
    })
    if (!response.ok) throw Error()
    const next = await response.json()
    if (session === room || (room?.token === next.token && next.now >= room.now)) room = next
    return next
  } finally {
    clearTimeout(id)
  }
}

function clearLive() {
  clearInterval(liveTimer)
  live?.remove()
  live = null
}
function liveStatus() {
  clearLive()
  live = document.createElement('span')
  live.style.cssText =
    'position:fixed;left:50%;top:62px;transform:translateX(-50%);padding:5px 10px;background:#164f4b;color:white;border-radius:9px;pointer-events:none;font-size:12px;z-index:10'
  document.body.append(live)
  const tick = async () => {
    const badge = live
    try {
      const r = await request('poll')
      badge.textContent =
        (currentLang === 'zh' ? '已完成 ' : 'Finished ') +
        r.players.filter((x) => x.result).length +
        '/' +
        r.players.length +
        ' · ' +
        (Math.max(0, r.now - r.start) / 1000).toFixed(0) +
        ' s'
      if (live === badge && r.players.every((x) => x.result)) clearLive()
    } catch {
      if (live === badge) clearLive()
    }
  }
  liveTimer = setInterval(tick, 2000)
  tick()
}

export function progress(seed, actions) {
  if (room?.seed === seed && room?.start) request('progress', { actions }).catch(() => {})
}

function node(parent, tag, label = '', props = {}) {
  const el = document.createElement(tag)
  el.textContent = label
  Object.assign(el, props)
  parent.appendChild(el)
  return el
}

export function race(el, { lang, start, result }) {
  currentLang = lang
  const tr = (zh, en) => (lang === 'zh' ? zh : en)
  const title = (task) => tr(...task.title)
  const day = new Date().toISOString().slice(0, 10)
  const daily = exams[Math.floor(Date.parse(day) / 86400000) % exams.length]
  const byId = (id) => exams.find((t) => t.id === id)
  let task = byId(result?.taskId) || daily,
    metric = 'total'
  const btn = (box, text, onclick, primary = false) =>
    node(box, 'button', text, { onclick, className: primary ? 'primary' : '' })
  const row = (box) => node(box, 'div', '', { className: 'row' })
  const history = records()
  el.replaceChildren()
  const msg = node(el, 'p')
  if (result && byId(result.taskId)) {
    try {
      const { taskId, actions, elapsed, answer } = result
      const grade = score(task, actions, elapsed, answer)
      if (grade.success) {
        // Never persist the free-text response.
        const entry = {
          ...grade,
          taskId,
          elapsed,
          actions: replay(task, actions, elapsed).actions,
          seed: result.seed,
        }
        if (!history.some((x) => JSON.stringify(x) === JSON.stringify(entry))) {
          history.unshift(entry)
          localStorage.setItem(historyKey, JSON.stringify(history.slice(0, 100)))
        }
      } else msg.textContent = tr('本次未达标，不计入榜单。', 'Outside tolerance. No rank.')
    } catch {
      msg.textContent = tr('无法验证或保存本次成绩。', 'Cannot verify or store this run.')
    }
  }
  const chooser = row(el)
  const select = node(chooser, 'select')
  exams.forEach((t) => node(select, 'option', title(t), { selected: task === t }))
  const launch = (t, seed) => {
    el.closest('dialog')?.close()
    start(t, seed)
  }
  btn(chooser, tr('本机轮流挑战', 'Local turns'), () => launch(task, 'local-' + task.id), true)
  btn(chooser, tr('每日挑战 ', 'Daily ') + day, () => launch(daily, day))
  node(
    el,
    'p',
    tr(
      '非官方竞技分。开始和结束均需采样。仅达标成绩上榜，保留最近 100 条。',
      'Unofficial. Sample first and last. Rankings retain 100 recent qualifying runs.',
    ),
  )
  node(el, 'small', tr('今日题目 · ', 'Today · ') + title(daily))
  const tabs = row(el)
  const board = node(el, 'div')
  const review = node(el, 'pre')
  review.style.whiteSpace = 'pre-wrap'
  function show(tableHost, list, task) {
    tableHost.replaceChildren()
    if (!list.length) {
      node(tableHost, 'small', tr('尚无记录', 'No results'))
      return
    }
    const table = node(tableHost, 'table')
    const header = node(table, 'tr')
    ;['#', tr('轮次 / 席位', 'Turn / seat'), tr('绝对误差', 'Abs. error'), 's', tr('综合', 'Total'), ''].forEach(
      (h) => node(header, 'th', h),
    )
    list.sort(compare(metric)).forEach((item, i) => {
      const r = node(table, 'tr')
      ;[i + 1, item.slot, Number(item.error.toPrecision(4)), item.elapsed.toFixed(2), item.total].forEach((x) =>
        node(r, 'td', x),
      )
      if (!item.actions) {
        node(r, 'td', '—')
        return
      }
      btn(node(r, 'td'), tr('回放', 'Replay'), () => {
        review.textContent =
          title(task) +
          '\n' +
          item.actions
            .map((a, j) => {
              const { reading: v } = replay(task, item.actions.slice(0, j + 1), item.elapsed)
              return (
                (a.t / 1000).toFixed(1) +
                's ' +
                a.op +
                ' ' +
                (a.id
                  ? a.id +
                    ' ' +
                    (chemicals.find((c) => c.id === a.id)?.phase === 's'
                      ? a.ml * a.c + ' mmol'
                      : a.ml + ' mL' + (a.id === 'H2O' ? '' : ' × ' + a.c + ' M'))
                  : '') +
                ' → ' +
                v.volume.toFixed(2) +
                ' mL · pH ' +
                (v.pH?.toFixed(2) ?? '—')
              )
            })
            .join('\n')
        review.scrollIntoView({ block: 'nearest' })
      })
    })
  }
  let dailyOnly = result?.seed === day
  const draw = () => {
    tabs.replaceChildren()
    for (const [key, label] of [
      ['total', tr('综合榜', 'Overall')],
      ['accuracy', tr('精准度榜', 'Accuracy')],
      ['speed', tr('速度榜', 'Speed')],
    ]) {
      btn(
        tabs,
        label,
        () => {
          metric = key
          draw()
          drawRoom()
        },
        metric === key,
      )
    }
    if (task === daily)
      btn(
        tabs,
        tr('仅今日挑战', 'Today only'),
        () => {
          dailyOnly = !dailyOnly
          draw()
        },
        dailyOnly,
      )
    show(
      board,
      history
        .filter((x) => x.taskId === task.id && (!dailyOnly || x.seed === day))
        .reverse()
        .map((x, i) => ({ ...x, slot: i + 1 })),
      task,
    )
  }
  select.onchange = () => {
    task = exams[select.selectedIndex]
    dailyOnly = false
    draw()
  }
  draw()
  node(el, 'h3', tr('好友与班级 · 私人房间', 'Friends & class · Private room'))
  node(
    el,
    'p',
    tr(
      '房内匿名共享操作和分数。不可撤销，完成后回到此处提交，服务器按收到时间计时。',
      'Actions and scores shared anonymously in room. No undo. Return here to submit. Time ends at server receipt.',
    ),
  )
  const notice = node(el, 'p')
  const controls = row(el),
    status = node(el, 'p'),
    results = node(el, 'div')
  let timer
  async function command(method, args) {
    notice.textContent = ''
    try {
      await request(method, args)
      if (method === 'finish') clearLive()
      drawRoom()
    } catch {
      notice.textContent = tr(
        '联机服务不可用或请求被拒绝，可继续本地挑战。',
        'Service offline or request rejected. Local turns available.',
      )
    }
  }
  function drawRoom() {
    if (!room || !el.contains(controls) || !el.isConnected || el.closest('dialog')?.open === false) return
    const { code, players, slot, taskId, seed, start, now } = room
    const t = byId(taskId)
    if (!t) return
    if (controls.dataset.code !== code) {
      controls.dataset.code = code
      controls.replaceChildren()
      node(controls, 'input', '', { value: code, readOnly: true, onclick: (e) => e.target.select() })
      if (slot === 1 && !start) btn(controls, tr('统一开赛', 'Start together'), () => command('start'), true)
      btn(controls, tr('离开', 'Leave'), () => {
        clearInterval(timer)
        clearLive()
        room = null
        race(el, { lang, start: launch, result })
      })
    }
    status.textContent =
      title(t) +
      ' · ' +
      tr('我的席位 ', 'My seat ') +
      slot +
      '\n' +
      players.map((p) => '#' + p.slot + ' ' + (p.result ? '✓' : p.count)).join(' · ')
    if (!start) return
    const mine = players[slot - 1]
    if (controls.querySelector('.primary') && !controls.dataset.started)
      controls.querySelector('.primary').remove()
    controls.dataset.started = '1'
    if (start > now) status.textContent += '\n' + Math.ceil((start - now) / 1000) + ' s'
    else if (launchedSeed !== seed && !mine.result && seed !== result?.seed && !live) {
      launchedSeed = seed
      clearInterval(timer)
      liveStatus()
      launch(t, seed)
      return
    }
    if (mine.result) controls.querySelector('.primary')?.remove()
    else if (result?.seed === seed && !controls.querySelector('.primary')) {
      btn(
        controls,
        tr('提交成绩', 'Submit score'),
        () => command('finish', { actions: result.actions, answer: result.answer }),
        true,
      )
    }
    show(
      results,
      players.filter((p) => p.result).map((p) => ({ ...p.result, slot: p.slot })),
      t,
    )
  }
  if (!room) {
    btn(controls, tr('创建房间', 'Create room'), () => command('create', { taskId: task.id }))
    const invite = node(controls, 'input', '', { placeholder: tr('邀请码', 'Invite code') })
    btn(controls, tr('加入', 'Join'), () => command('join', { code: invite.value.trim() }))
  }
  timer = setInterval(() => {
    if (!el.isConnected || !el.contains(controls) || el.closest('dialog')?.open === false) clearInterval(timer)
    else if (room) command('poll')
  }, 1000)
  drawRoom()
}
