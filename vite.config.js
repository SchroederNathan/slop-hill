import {lightPages} from './tools/light-pages.mjs'

export default ({command})=>{
  if(command!=='build')return {}
  const lighting=lightPages()
  return {
    define:{__LIGHT_PAGES__:JSON.stringify(lighting.index)},
    plugins:[{
      name:'low-water-light-pages',
      writeBundle({dir}){lighting.emit(dir)},
    }],
  }
}
