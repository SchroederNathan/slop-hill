// Build a single local, minified module with the profiling hooks intact.
// Compare a committed renderer with the working copy using exactly the
// same assets, Exact simulation, browser entry point and dependencies.
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {build} from 'vite'

const folder='.work/profiles'
mkdirSync(folder,{recursive:true})
const ref=process.argv[2]
const revision=ref&&execFileSync('git',['rev-parse','--verify','--end-of-options',ref+'^{commit}'],{encoding:'utf8'}).trim()
const root=revision?mkdtempSync(folder+'/source-'):'.'
try{
  if(revision){
    const input=execFileSync('git',['archive',revision,'app','world'],{maxBuffer:64*1024*1024})
    execFileSync('tar',['-xf','-','-C',root],{input})
  }
  const result=await build({
    root:resolve(root),configFile:false,publicDir:false,logLevel:'error',
    define:{'import.meta.env.DEV':'true','import.meta.env.PROD':'false'},
    build:{write:false,rolldownOptions:{input:resolve(root,'app/main.js'),output:{codeSplitting:false}}},
  })
  const chunks=result.output.filter(c=>c.type==='chunk')
  if(chunks.length!==1||!chunks[0].code.includes('window.lab='))throw Error('Missing profiling hooks')
  const path=folder+'/'+(revision||'current')+'.js'
  writeFileSync(path,chunks[0].code)
  console.log(path)
}finally{
  if(revision)rmSync(root,{recursive:true,force:true})
}
