// The usual entry is independently cacheable. The alternate launch has
// no external script or stylesheet, even if a proxy blocks /assets/.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

export function startPages(dir){
  const read=path=>readFileSync(join(dir,path),'utf8')
  const html=read('index.html')
  const entry=html.match(/<script type="module" crossorigin src="(\/assets\/index-[\w-]+\.js)"><\/script>/)
  const style=html.match(/<link rel="stylesheet" crossorigin href="(\/assets\/index-[\w-]+\.css)">/)
  const recovery=html.match(/<script id="entry-recovery">[\s\S]*?<\/script>/)
  assert(entry&&style&&recovery,'Expected one game entry, stylesheet and recovery script')
  const css=read(style[1]),js=read(entry[1])
  assert(!/<\/style/i.test(css)&&!/<\/script|<!--/i.test(js),'Unsafe inline game asset')
  // Keep the retry UI usable even if the stylesheet URL has also expired.
  const normal=html.replace(style[0],()=>'<style>'+css+'</style>')
  const backup=normal.replace(recovery[0],'').replace(entry[0],'')
    .replace('</body>',()=>'<script type="module">'+js+'</script>\n  </body>')
  assert(!/<script[^>]*\bsrc=|<link[^>]*rel="(?:stylesheet|modulepreload)"/i.test(backup),
    'The alternate launch must not depend on a separate script or stylesheet')
  writeFileSync(join(dir,'index.html'),normal)
  mkdirSync(join(dir,'play'),{recursive:true})
  writeFileSync(join(dir,'play/index.html'),backup)
}
