// Keep the dependency private to this build. Never change the user's Exact3 checkout.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const dir = '.work/exact3'
const pin = readFileSync('exact3.rev', 'utf8').trim()
if (!/^[a-f0-9]{40}$/.test(pin)) throw Error('Invalid engine pin')
const run = (cmd, ...args) => execFileSync(cmd, args, {stdio:'inherit'})
const git = (...args) => run('git', '-C', dir, ...args)
const read = (...args) => execFileSync('git', ['-C', dir, ...args], {encoding:'utf8'}).trim()
const canApply = (...args) => {
  try { execFileSync('git', ['-C', dir, 'apply', '--check', ...args], {stdio:'ignore'}); return true }
  catch { return false }
}
if (!existsSync(dir + '/.git')) {
  mkdirSync('.work', {recursive:true})
  run('git', 'init', '--quiet', dir)
  git('remote', 'add', 'origin', 'https://github.com/expo/exact3.git')
  git('fetch', '--no-tags', '--depth=1', 'origin', pin)
  git('checkout', '-q', '--detach', pin)
}
if (read('rev-parse', 'HEAD') !== pin) {
  throw Error('Engine pin changed. Review local changes and check out the commit in exact3.rev inside .work/exact3.')
}
if (existsSync('engine-patches')) {
  for (const file of readdirSync('engine-patches').filter(f => f.endsWith('.patch')).sort()) {
    const path = '../../engine-patches/' + file
    if (canApply('-R', path)) continue
    if (!canApply(path)) throw Error('Review the Exact3 patch against the pinned engine: ' + file)
    git('apply', path)
  }
}
console.log('Exact3', pin.slice(0, 12))
const cmd = process.argv[2]
if (cmd) {
  const arg = ['--manifest-path','game/Cargo.toml','--locked','-j','4']
  if (cmd === 'test') run('cargo', 'test', ...arg)
  else if (cmd === 'build') {
    run('cargo','build', ...arg, '--release', '--target', 'wasm32-unknown-unknown')
    mkdirSync('public/runtime', {recursive:true})
    copyFileSync('game/target/wasm32-unknown-unknown/release/low_water.wasm', 'public/runtime/low-water.wasm')
  } else throw Error('Unknown action ' + cmd)
}
