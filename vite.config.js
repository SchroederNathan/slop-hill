import {assetPages} from './tools/asset-pages.mjs'

export default ({command})=>{
  if(command!=='build')return {server:{
    port:5174,strictPort:true,
    // Exact ships HTML fixtures of its own. Fetching an engine revision
    // should never reload a session in progress.
    watch:{ignored:['**/.work/**','**/game/target/**']},
  }}
  const assets=assetPages()
  return {
    build:{rolldownOptions:{input:['index.html','trailer/index.html']}},
    define:{__ASSET_PAGES__:JSON.stringify(assets.index)},
    plugins:[{
      name:'the-bell-below-asset-pages',
      writeBundle({dir}){assets.emit(dir)},
    }],
  }
}
