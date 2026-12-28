import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { score, replay } from './src/score.js'
import { exams } from './src/content.js'

const secret = () => randomBytes(16).toString('hex')
function check(cond) {
  if (!cond) throw Error('Invalid request')
}

export function competition(now = Date.now) {
  const rooms = new Map()
  return ({ method, code, token, taskId, actions, answer }) => {
    const time = now()
    for (const [key, r] of rooms) if (time >= r.expiry) rooms.delete(key)
    if (method === 'create') {
      const task = exams.find((x) => x.id === taskId)
      check(task && rooms.size < 100)
      code = secret()
      rooms.set(code, { task, players: new Map(), start: 0, expiry: time + 3600000, seed: secret() })
    }
    const room = rooms.get(code)
    check(room)
    const { players, task, seed } = room
    if (['join', 'create'].includes(method)) {
      check(!room.start && players.size < 40)
      token = secret()
      players.set(token, { slot: players.size + 1, count: 0 })
    }
    const player = players.get(token)
    check(player)
    if (method === 'start') {
      check(player.slot === 1 && !room.start)
      room.start = time + 5000
    } else if (['progress', 'finish'].includes(method)) {
      const elapsed = (time - room.start) / 1000
      check(room.start && elapsed >= 0 && !player.result && actions?.length <= 200)
      check(Array.isArray(actions) && actions.every(a=>a.op!=='add'||typeof a.tool==='string'))
      const clean = replay(task, actions, elapsed, true).actions
      check(
        clean.length >= player.count &&
          clean.every((a, i) => i >= player.count || JSON.stringify(a) === JSON.stringify(player.log[i])),
      )
      if (method === 'finish') {
        const result = score(task, clean, elapsed, answer, true)
        check(result.success)
        player.result = { ...result, elapsed, actions: clean }
      }
      player.count = clean.length
      player.log = clean
    } else check(['join', 'create', 'poll'].includes(method))
    return {
      code,
      token,
      taskId: task.id,
      slot: player.slot,
      seed,
      now: time,
      start: room.start,
      players: Array.from(players.values(), ({ slot, count, result }) => ({
        slot,
        count,
        result: result && !player.result ? { ...result, actions: undefined } : result,
      })),
    }
  }
}

export function server(dir = process.env.STATIC_DIR || fileURLToPath(new URL('.', import.meta.url))) {
  const api = competition()
  let budget = 500,
    last = Date.now()
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    try {
      const path = req.url.split('?')[0]
      if (path === '/api/race') {
        const now = Date.now()
        budget = Math.min(500, budget + (now - last) * 0.2)
        last = now
        check(budget >= 1)
        budget--
        check(req.method === 'POST' && req.headers['content-type'] === 'application/json')
        const chunks = []
        let length = 0
        for await (const chunk of req) {
          length += chunk.length
          check(length <= 32768)
          chunks.push(chunk)
        }
        const data = api(JSON.parse(Buffer.concat(chunks).toString()))
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(data))
      } else {
        check(req.method === 'GET' || req.method === 'HEAD')
        check(/^\/(?:index\.html|sw\.js|src\/[a-zA-Z0-9_.-]+\.(?:css|js))?$/.test(path))
        const bytes = await readFile(resolve(dir, path === '/' ? 'index.html' : path.slice(1)))
        res.setHeader(
          'Content-Type',
          (path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html') +
            '; charset=utf-8',
        )
        res.end(bytes)
      }
    } catch {
      res.writeHead(400).end('Request rejected')
    }
  })
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = +(process.env.PORT || 3000),
    host = process.env.HOST || '127.0.0.1'
  server().listen(port, host, () => console.log('Chemistry Atlas http://' + host + ':' + port))
}
