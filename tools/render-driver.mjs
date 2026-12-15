// Launch the same WebGL 2 checks across Playwright's three graphics stacks.
import {mkdirSync} from 'node:fs'
import {chromium,webkit,firefox} from 'playwright'

export const driver=process.env.DRIVER||'chromium'
const opts=driver==='chromium'?{channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']}:{}
if(driver==='firefox'&&process.platform==='darwin'){
  const home=process.cwd()+'/.work/fx-home'
  mkdirSync(home+'/Library/Application Support/Firefox/Profiles',{recursive:true})
  opts.env={...process.env,HOME:home,CFFIXED_USER_HOME:home}
}
export const launchRenderer=()=>({chromium,webkit,firefox})[driver].launch(opts)
