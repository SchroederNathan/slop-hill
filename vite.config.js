import {filmPages} from './tools/film-pages.mjs'
import {assetPages} from './tools/asset-pages.mjs'
import {startPages} from './tools/start-pages.mjs'

export default async ({command})=>{
  if(command!=='build')return {server:{
    port:5174,strictPort:true,
    // Exact ships HTML fixtures of its own. Fetching an engine revision
    // should never reload a session in progress.
    watch:{ignored:['**/.work/**','**/game/target/**']},
  }}
  const assets=assetPages(),film=filmPages()
  const {texturePages}=await import('./tools/texture-pages.mjs')
  const textures=await texturePages()
  return {
    build:{rolldownOptions:{input:['index.html','trailer/index.html']}},
    define:{__ASSET_PAGES__:JSON.stringify(assets.index),__TEXTURE_PAGES__:JSON.stringify(textures.index)},
    plugins:[{
      name:'slop-hill-asset-pages',
      transformIndexHtml(html){
        return html.replace('data-native-bytes="0"','data-native-bytes="'+film.bytes+'"')
      },
      writeBundle({dir}){
        startPages(dir)
        assets.emit(dir)
        textures.emit(dir)
        film.emit(dir)
      },
    }],
  }
}
