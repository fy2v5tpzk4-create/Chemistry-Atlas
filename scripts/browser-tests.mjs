import { readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const suites = readdirSync('tests').filter((name) => name.endsWith('.browser.cjs')).sort()
if (!suites.length) throw Error('No browser suites found')
for (const name of suites) {
  console.log('tests/' + name)
  execFileSync(process.execPath, ['tests/' + name], { stdio: 'inherit' })
}
console.log('Chromium browser suites passed:', suites.length)
