import {assetPages} from './asset-pages.mjs'
import bundles from '../world/bundles.js'
// Prepare content-addressed assets for Pages Direct Upload. "cf pages deploy"
// in cf 1.1 cannot upload a directory. After the Pages API accepts the missing
// assets, publish the manifest with cf pages deployments create.
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {extname,join,relative} from 'node:path'
import {execFileSync} from 'node:child_process'
import {blake3} from '@noble/hashes/blake3.js'

const config=JSON.parse(readFileSync('wrangler.jsonc','utf8').replace(/^\s*\/\/.*$/gm,''))
const dist=config.pages_build_output_dir
const manifest={},byHash=new Map()
const mime={html:'text/html;charset=UTF-8',js:'application/javascript',wasm:'application/wasm',json:'application/json',
  css:'text/css;charset=UTF-8',webp:'image/webp',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',
  mp4:'video/mp4',vtt:'text/vtt;charset=UTF-8',
  bin:'application/octet-stream',glb:'model/gltf-binary',woff2:'font/woff2',txt:'text/plain;charset=UTF-8',ogg:'audio/ogg',mp3:'audio/mpeg',ico:'image/x-icon'}
let size=0
for(const dirent of readdirSync(dist,{recursive:true,withFileTypes:true})){
  if(!dirent.isFile())continue
  const file=join(dirent.parentPath,dirent.name),key='/'+relative(dist,file)
  // These are deployment controls. Never serve the Function as a static file.
  if(key==='/_worker.js'||key==='/_routes.json')continue
  const ext=extname(key).slice(1)
  if(!mime[ext]||key.includes('/.')||key.includes('..'))throw Error('Unexpected build output '+key)
  const bytes=readFileSync(file)
  if(bytes.length>25*1024*1024)throw Error(key+' exceeds Pages size limit')
  const hash=Buffer.from(blake3(Buffer.from(bytes.toString('base64')+ext))).toString('hex').slice(0,32)
  manifest[key]=hash
  byHash.set(hash,{key:hash,metadata:{contentType:mime[ext]},file,size:bytes.length})
  size+=bytes.length
}
assetPages().verify(dist)
for(const key of ['/index.html','/trailer/index.html','/trailer.mp4','/trailer.vtt','/trailer/poster.webp','/runtime/the-bell-below.wasm',...bundles.map(({file})=>'/salvage/'+file)]){
  if(!manifest[key])throw Error('Incomplete game, missing '+key)
}
const files=[...byHash.values()]
mkdirSync('.work',{recursive:true})
writeFileSync('.work/pages.json',JSON.stringify({files,manifest}))
console.log(Object.keys(manifest).length+' files, '+(size/1e6).toFixed(2)+' MB'+
  ', '+files.length+' unique uploads, largest '+(Math.max(...files.map(f=>f.size))/1e6).toFixed(2)+' MB')
const command=process.argv[2]
if(['publish','preview','dry-run'].includes(command)){
  const film=byHash.get(manifest['/trailer.mp4'])
  const worker=readFileSync(join(dist,'_worker.js'),'utf8')
  if(worker!==readFileSync('edge/trailer.js','utf8').replace('__TRAILER_BYTES__',String(film.size))){
    throw Error('Rebuild the movie handler before uploading')
  }
  const rev=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
  const args=['pages','deployments','create',config.name,'--manifest',JSON.stringify(manifest),
    '--worker-js',join(dist,'_worker.js'),'--routes-json',join(dist,'_routes.json'),
    '--branch',command==='preview'?'film':'main','--commit-hash',rev,'--commit-message','The Bell Below / Morrow Quay']
  if(command==='dry-run')args.push('--dry-run')
  const result=JSON.parse(execFileSync('cf',args,{encoding:'utf8'}))
  if(result.bodyKind==='multipart')console.log('Pages manifest validated by cf')
  else console.log({id:result.id,url:result.url,environment:result.environment,status:result.latest_stage?.status})
}
