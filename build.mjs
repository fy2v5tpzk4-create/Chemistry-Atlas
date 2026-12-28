import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { appearance } from './src/art.js'
import { elements } from './src/periodic.js'
import { capacityOf } from './src/inventory.js'
import { chemicals, rules } from './src/engine.js'
import { equipment } from './src/canvas.js'
mkdirSync('dist', { recursive: true })
const source = (file) => read(file, 'utf8')
// The project uses only local named imports and declaration exports.
// Isolate each module. Reject syntax outside this subset instead of dropping it.
let js = '"use strict";const modules={};\n'
for (const id of [
  'tones',
  'engine',
  'particles',
  'content',
  'storage',
  'canvas',
  'art',
  'inventory',
  'periodic',
  'warehouse',
  'score',
  'race',
  'report',
  'tutorial',
  'titration',
  'challenge',
  'practice',
  'classwork',
  'classroom',
  'main',
]) {
  let code = source('src/' + id + '.js'),
    names = []
  code = code.replace(/^import (\{[\w,\s]+\}) from '\.\/(\w+)\.js'$/gm, 'const $1=modules.$2')
  code = code.replace(/^export (function|const) (\w+)/gm, (_, kind, key) => {
    names.push(key)
    if (key === 'chemicals') names.push('rules')
    return kind + ' ' + key
  })
  if (/^(?:export|import) /m.test(code)) throw Error('Unsupported module syntax in ' + id)
  js += 'modules.' + id + '=(()=>{\n' + code + '\nreturn {' + names.join(',') + '}})();\n'
}
new Function(js)
const html = source('index.html')
  .replace('<!doctype html>', '<!doctype html>\n<!-- ' + source('LICENSE') + '-->')
  .replace(/<link rel="stylesheet" href="(.*?)"\s*\/?>/g, (_, file) => '<style>' + source(file) + '</style>')
  .replace(
    /<script type="module".*?<\/script>/,
    () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
if (
  /<link\b|<script[^>]+src=/i.test(html) ||
  !html.includes('.ca-surface') ||
  (!html.includes('#inspect{') && !html.includes('#inspect {'))
) {
  throw Error('Offline build has missing or external assets')
}
write('dist/Chemistry-Atlas.html', html)
const stocks = chemicals.map((e) => ({
  id: e.id,
  ...appearance(e),
  sandbox: capacityOf(e, false),
  task: capacityOf(e, true),
}))
write(
  'dist/database.json',
  JSON.stringify({ chemicals, rules, equipment, elements, stocks }, null, 2),
)
const fingerprint = createHash('sha256').update(html).digest('hex')
console.log(fingerprint, ' Chemistry-Atlas.html')
if (process.argv.includes('--refresh'))
  write(
    'sw.js',
    source('sw.js').replace(/^const cache=.*/, "const cache='chemistry-atlas-" + fingerprint.slice(0, 16) + "'"),
  )
