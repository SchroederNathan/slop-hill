import {assetPages} from './tools/asset-pages.mjs'

export default ({command})=>{
  if(command!=='build')return {server:{port:5174,strictPort:true}}
  const assets=assetPages()
  return {
    define:{__ASSET_PAGES__:JSON.stringify(assets.index)},
    plugins:[{
      name:'the-bell-below-asset-pages',
      writeBundle({dir}){assets.emit(dir)},
    }],
  }
}
