// Keep the dependency private to this build. Never change the user's Exact checkout.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const remote = 'https://github.com/expo/exact.git'
const dir = '.work/exact'
const pin = readFileSync('exact.rev', 'utf8').trim()
if (!/^[a-f0-9]{40}$/.test(pin)) throw Error('Invalid engine pin')
const run = (cmd, ...args) => execFileSync(cmd, args, {stdio:'inherit'})
// Publish the checkout only after a successful fetch. Interrupted downloads
// must leave the next build free to retry without touching a working tree.
if (!existsSync(dir)) {
  mkdirSync('.work', {recursive:true})
  const temp = mkdtempSync('.work/exact-')
  const git = (...args) => run('git', '-C', temp, ...args)
  try {
    git('init', '--quiet')
    git('remote', 'add', 'origin', remote)
    git('fetch', '--no-tags', '--depth=1', 'origin', pin)
    git('checkout', '-q', '--detach', pin)
    renameSync(temp, dir)
  } finally {
    rmSync(temp, {recursive:true, force:true})
  }
}
const read = (...args) => execFileSync('git', ['-C', dir, ...args], {encoding:'utf8'}).trim()
if (!existsSync(dir + '/.git') || read('config', '--local', '--default', '', '--get', 'remote.origin.url') !== remote) {
  throw Error('Expected ' + remote + ' as the origin in ' + dir + '. Move the existing checkout aside and retry.')
}
if (read('rev-parse', 'HEAD') !== pin) {
  throw Error('Engine pin changed. Review local changes and check out the commit in exact.rev inside .work/exact.')
}
console.log('Exact', pin.slice(0, 12))
const cmd = process.argv[2]
if (cmd) {
  // A path dependency keeps the same package version across engine updates.
  const target = 'game/target/' + pin
  const arg = ['--manifest-path','game/Cargo.toml','--locked','--target-dir',target,'-j','4']
  if (cmd === 'test') run('cargo', 'test', ...arg)
  else if (cmd === 'build') {
    run('cargo','build', ...arg, '--release', '--target', 'wasm32-unknown-unknown')
    mkdirSync('public/runtime', {recursive:true})
    copyFileSync(target + '/wasm32-unknown-unknown/release/the_bell_below.wasm', 'public/runtime/the-bell-below.wasm')
  } else throw Error('Unknown action ' + cmd)
}
