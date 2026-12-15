import {readFileSync,statSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {assetPages} from './tools/asset-pages.mjs'

export default async ({command})=>{
  if(command!=='build')return {server:{
    port:5174,strictPort:true,
    // Exact ships HTML fixtures of its own. Fetching an engine revision
    // should never reload a session in progress.
    watch:{ignored:['**/.work/**','**/game/target/**']},
  }}
  const assets=assetPages()
  const {texturePages}=await import('./tools/texture-pages.mjs')
  const textures=await texturePages()
  return {
    build:{rolldownOptions:{input:['index.html','trailer/index.html']}},
    define:{__ASSET_PAGES__:JSON.stringify(assets.index),__TEXTURE_PAGES__:JSON.stringify(textures.index)},
    plugins:[{
      name:'the-bell-below-asset-pages',
      writeBundle({dir}){
        assets.emit(dir)
        textures.emit(dir)
        const size=statSync(join(dir,'trailer.mp4')).size
        const handler=readFileSync('edge/trailer.js','utf8')
        writeFileSync(join(dir,'_worker.js'),handler.replace('__TRAILER_BYTES__',String(size)))
      },
    }],
  }
}
