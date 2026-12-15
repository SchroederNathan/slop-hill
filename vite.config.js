import {lightPages} from './tools/light-pages.mjs'

export default ({command})=>{
  if(command!=='build')return {server:{port:5174,strictPort:true}}
  const lighting=lightPages()
  return {
    define:{__LIGHT_PAGES__:JSON.stringify(lighting.index)},
    plugins:[{
      name:'the-bell-below-light-pages',
      writeBundle({dir}){lighting.emit(dir)},
    }],
  }
}
